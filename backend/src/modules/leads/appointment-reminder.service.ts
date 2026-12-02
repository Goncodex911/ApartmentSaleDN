import { Types } from 'mongoose';
import { ILead, Lead } from './lead.model.js';
import { DEFAULT_SNOOZE_MINUTES, VIEWING_APARTMENT } from './lead-appointment.js';
import { ReminderLead, buildReminderMessage, reminderKeyboard } from './appointment-message.js';
import { DEFAULT_REMINDER_PREFERENCES, User } from '../auth/user.model.js';
import { Notification } from '../notifications/notification.model.js';
import { WebPushService } from '../notifications/web-push.service.js';
import { TelegramService } from '../ingestion/telegram.service.js';
import { publishUserEvent } from '../realtime/realtime.bus.js';

/**
 * Bộ quét nhắc lịch hẹn (Story 27.4): mỗi 60 giây tìm lịch đến mốc nhắc rồi gửi qua mọi kênh CTV đã bật.
 * Render free: cron-job.org gọi /health mỗi 5 phút nên máy chủ không ngủ (Epic 26).
 */
const SCAN_INTERVAL_MS = 60_000;
const LOOKBACK_MS = 2 * 3600_000; // Quá giờ hẹn > 2 tiếng → thôi nhắc
const LOOKAHEAD_MS = (24 * 60 + 1) * 60_000; // Mốc xa nhất 1 ngày

type ScanLead = Pick<ILead, 'appointmentStatus' | 'viewingAt' | 'snoozeUntil' | 'reminderOffsets' | 'remindedOffsets'>;
export type DueReminder = { kind: 'snooze' } | { kind: 'offset'; offsets: number[] };

/**
 * Lịch này có cần nhắc lúc `now` không (hàm thuần để test).
 * Nhiều mốc cùng đến hạn (máy chủ khởi động lại trễ) → gửi 1 tin và đánh dấu tất cả, không bắn dồn.
 */
export function dueReminder(lead: ScanLead, now: Date): DueReminder | null {
  if (!lead.viewingAt || now.getTime() - lead.viewingAt.getTime() > LOOKBACK_MS) return null;
  if (lead.appointmentStatus === 'SNOOZED') return lead.snoozeUntil && lead.snoozeUntil <= now ? { kind: 'snooze' } : null;
  if (lead.appointmentStatus !== 'UPCOMING') return null;
  const reminded = new Set(lead.remindedOffsets ?? []);
  const offsets = (lead.reminderOffsets ?? []).filter(
    (offset) => !reminded.has(offset) && lead.viewingAt!.getTime() - offset * 60_000 <= now.getTime()
  );
  return offsets.length ? { kind: 'offset', offsets } : null;
}

/**
 * Giành quyền gửi bằng 1 lệnh cập nhật nguyên tử TRƯỚC khi gửi → 2 tiến trình chạy chồng lúc deploy cũng không gửi trùng.
 * Điều kiện kèm viewingAt / snoozeUntil cũ: CTV vừa đổi lịch giữa chừng thì lần quét này bỏ qua.
 */
async function claim(lead: ScanLead & { _id: Types.ObjectId }, due: DueReminder): Promise<boolean> {
  const claimed =
    due.kind === 'snooze'
      ? await Lead.findOneAndUpdate(
          { _id: lead._id, appointmentStatus: 'SNOOZED', snoozeUntil: lead.snoozeUntil },
          { $set: { appointmentStatus: 'UPCOMING' }, $unset: { snoozeUntil: 1 } }
        )
      : await Lead.findOneAndUpdate(
          { _id: lead._id, appointmentStatus: 'UPCOMING', viewingAt: lead.viewingAt, remindedOffsets: { $nin: due.offsets } },
          { $addToSet: { remindedOffsets: { $each: due.offsets } } }
        );
  return Boolean(claimed);
}

/** Gửi mọi kênh; 1 kênh lỗi (Telegram chặn bot, push 410…) không ảnh hưởng kênh khác. */
async function dispatch(lead: ReminderLead & { ctvId: Types.ObjectId; viewingApartmentId?: unknown }, due: DueReminder, now: Date) {
  const userId = String(lead.ctvId);
  const leadId = String(lead._id);
  const user = await User.findById(userId).select('telegramChatId status reminderPreferences').lean();
  if (!user || user.status !== 'ACTIVE') return;
  // Story 27.5: tôn trọng cài đặt cá nhân (tắt Telegram, thời gian báo lại)
  const preferences = { ...DEFAULT_REMINDER_PREFERENCES, ...user.reminderPreferences };
  const snoozeMinutes = preferences.snoozeMinutes || DEFAULT_SNOOZE_MINUTES;
  const message = buildReminderMessage(lead, now, due.kind === 'snooze');
  const apartmentId = (lead.viewingApartmentId as { _id?: unknown } | undefined)?._id;

  const results = await Promise.allSettled([
    Notification.create({ userId, type: 'APPOINTMENT_REMINDER', title: message.title, body: message.body, leadId, apartmentId }),
    (async () => publishUserEvent(userId, 'appointment.reminder', { leadId, title: message.title, body: message.body }))(), // async: lỗi đồng bộ cũng thành rejected
    WebPushService.sendToUser(userId, {
      title: message.title,
      body: message.body,
      tag: `lead-appt-${leadId}`,
      url: `/leads?openLeadId=${leadId}`,
      leadId,
      actions: [
        { action: 'snooze', title: `Nhắc lại ${snoozeMinutes}p` },
        { action: 'ack', title: 'Đã nhận' },
      ],
    }),
    user.telegramChatId && preferences.telegram
      ? TelegramService.sendToChat(user.telegramChatId, message.telegramText, reminderKeyboard(leadId, snoozeMinutes))
      : Promise.resolve(),
  ]);
  for (const result of results) if (result.status === 'rejected') console.warn('[Nhắc lịch] 1 kênh gửi lỗi:', (result.reason as Error)?.message);
}

let scanning = false;

/** 1 lượt quét. Khóa trong tiến trình: lượt trước chưa xong thì bỏ lượt này. */
export async function scanAppointments(now = new Date()): Promise<number> {
  if (scanning) return 0;
  scanning = true;
  try {
    const leads = await Lead.find({
      stage: 'VIEWING',
      $or: [
        { appointmentStatus: 'UPCOMING', viewingAt: { $gte: new Date(now.getTime() - LOOKBACK_MS), $lte: new Date(now.getTime() + LOOKAHEAD_MS) } },
        { appointmentStatus: 'SNOOZED', snoozeUntil: { $lte: now }, viewingAt: { $gte: new Date(now.getTime() - LOOKBACK_MS) } },
      ],
    })
      .select('ctvId name phone viewingAt viewingNote viewingApartmentId reminderOffsets remindedOffsets appointmentStatus snoozeUntil')
      .populate(VIEWING_APARTMENT)
      .lean();

    let sent = 0;
    for (const lead of leads) {
      const due = dueReminder(lead, now);
      if (!due || !(await claim(lead, due))) continue;
      await dispatch(lead as typeof lead & ReminderLead, due, now);
      sent += 1;
    }
    return sent;
  } finally {
    scanning = false;
  }
}

/** Khởi động bộ quét; trả hàm dừng (gọi khi shutdown). */
export function startAppointmentReminders(): () => void {
  const timer = setInterval(() => {
    scanAppointments().catch((err) => console.error('[Nhắc lịch] Lỗi quét:', err?.message));
  }, SCAN_INTERVAL_MS);
  timer.unref();
  return () => clearInterval(timer);
}
