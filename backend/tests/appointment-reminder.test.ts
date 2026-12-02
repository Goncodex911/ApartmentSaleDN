import { EventEmitter } from 'events';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { dueReminder } from '../src/modules/leads/appointment-reminder.service.js';
import { buildReminderMessage, reminderKeyboard } from '../src/modules/leads/appointment-message.js';
import { RealtimeController } from '../src/modules/realtime/realtime.controller.js';
import { publishUserEvent } from '../src/modules/realtime/realtime.bus.js';
import { User } from '../src/modules/auth/user.model.js';
import { LeadService } from '../src/modules/leads/lead.service.js';
import { handleCallbackQuery } from '../src/modules/ingestion/telegram-callback.js';

const viewingAt = new Date('2026-12-05T08:30:00.000Z'); // 15:30 giờ VN
const minutesBefore = (minutes: number) => new Date(viewingAt.getTime() - minutes * 60_000);
const upcoming = (extra = {}) => ({ appointmentStatus: 'UPCOMING' as const, viewingAt, reminderOffsets: [30, 10], remindedOffsets: [] as number[], ...extra });

describe('dueReminder — chọn mốc nhắc (Story 27.4)', () => {
  it('chưa tới mốc → không nhắc; tới mốc 30 → chỉ mốc 30', () => {
    expect(dueReminder(upcoming(), minutesBefore(31))).toBeNull();
    expect(dueReminder(upcoming(), minutesBefore(30))).toEqual({ kind: 'offset', offsets: [30] });
  });

  it('mốc 30 đã gửi → tới mốc 10 mới nhắc tiếp', () => {
    expect(dueReminder(upcoming({ remindedOffsets: [30] }), minutesBefore(20))).toBeNull();
    expect(dueReminder(upcoming({ remindedOffsets: [30] }), minutesBefore(10))).toEqual({ kind: 'offset', offsets: [10] });
  });

  it('máy chủ khởi động trễ: 2 mốc cùng đến hạn → 1 lần nhắc, đánh dấu cả 2', () => {
    expect(dueReminder(upcoming(), minutesBefore(5))).toEqual({ kind: 'offset', offsets: [30, 10] });
  });

  it('báo lại đến hạn / chưa đến hạn', () => {
    const snoozed = upcoming({ appointmentStatus: 'SNOOZED', snoozeUntil: minutesBefore(5) });
    expect(dueReminder(snoozed, minutesBefore(6))).toBeNull();
    expect(dueReminder(snoozed, minutesBefore(5))).toEqual({ kind: 'snooze' });
  });

  it('quá giờ hẹn > 2 tiếng, đã nhận, đã xong → không nhắc', () => {
    expect(dueReminder(upcoming(), new Date(viewingAt.getTime() + 121 * 60_000))).toBeNull();
    expect(dueReminder(upcoming({ appointmentStatus: 'ACKNOWLEDGED' }), minutesBefore(5))).toBeNull();
    expect(dueReminder(upcoming({ appointmentStatus: 'DONE' }), minutesBefore(5))).toBeNull();
  });
});

describe('buildReminderMessage', () => {
  it('đủ khách / căn / giờ, tính "còn N phút" theo giờ thật', () => {
    const lead = {
      _id: 'x',
      name: 'Chị Lan',
      phone: '0905123456',
      viewingAt,
      viewingNote: 'Gặp ở sảnh',
      viewingApartmentId: { title: '1PN An Thượng', price: 7_500_000, location: { street: 'An Thượng 26' } },
    };
    const { telegramText, title } = buildReminderMessage(lead, minutesBefore(10), false);
    expect(title).toBe('⏰ Nhắc lịch hẹn (còn 10 phút)');
    expect(telegramText).toContain('👤 Khách: Chị Lan — 0905123456');
    expect(telegramText).toContain('🏢 Căn: 1PN An Thượng · An Thượng 26 (7,5tr)');
    expect(telegramText).toContain('🕒 Lúc: 15:30 hôm nay');
    expect(telegramText).toContain('📝 Gặp ở sảnh');
  });

  it('callback_data ≤ 64 byte', () => {
    const keyboard = reminderKeyboard('0123456789abcdef01234567', 30);
    for (const button of keyboard.inline_keyboard[0]) expect(Buffer.byteLength(button.callback_data)).toBeLessThanOrEqual(64);
  });
});

describe('SSE sự kiện riêng (Story 27.4 AC3)', () => {
  it('chỉ gửi cho đúng người, người khác không nhận', () => {
    const connect = (userId: string) => {
      const writes: string[] = [];
      const req = Object.assign(new EventEmitter(), { user: { id: userId, role: 'CTV' }, get: () => undefined });
      const res = { set: vi.fn(), flushHeaders: vi.fn(), write: (chunk: string) => writes.push(chunk), end: vi.fn() };
      RealtimeController.stream(req as never, res as never);
      return { writes, close: () => req.emit('close') };
    };
    const ctvA = connect('A');
    const ctvB = connect('B');
    publishUserEvent('A', 'appointment.reminder', { leadId: 'lead-a' });
    expect(ctvA.writes.some((chunk) => chunk.includes('lead-a'))).toBe(true);
    expect(ctvB.writes.some((chunk) => chunk.includes('lead-a'))).toBe(false);
    ctvA.close();
    ctvB.close();
  });
});

describe('Nút Telegram — sai chủ bị từ chối (Story 27.4 AC2)', () => {
  afterEach(() => vi.restoreAllMocks());

  it('người bấm không phải chủ khách → "Không có quyền", không đổi dữ liệu', async () => {
    const calls: { url: string; body: any }[] = [];
    vi.stubGlobal('fetch', async (url: string, init: { body: string }) => {
      calls.push({ url, body: JSON.parse(init.body) });
      return new Response('{}');
    });
    vi.spyOn(User, 'findOne').mockReturnValue({ select: () => ({ lean: async () => ({ _id: 'B' }) }) } as never);
    const action = vi.spyOn(LeadService, 'appointmentAction').mockRejectedValue({ status: 404, message: 'Không tìm thấy khách hàng' });

    await handleCallbackQuery('token', { id: 'q1', data: 'appt_ack:0123456789abcdef01234567', from: { id: 99 } });
    expect(action).toHaveBeenCalledWith('0123456789abcdef01234567', 'B', { action: 'acknowledge' });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toContain('answerCallbackQuery');
    expect(calls[0].body.text).toBe('Không có quyền với lịch hẹn này');
    vi.unstubAllGlobals();
  });
});

describe('scanAppointments — tôn trọng cài đặt cá nhân (Story 27.5)', () => {
  afterEach(() => vi.restoreAllMocks());

  const setup = async (reminderPreferences: Record<string, unknown> | undefined) => {
    const { Lead } = await import('../src/modules/leads/lead.model.js');
    const { Notification } = await import('../src/modules/notifications/notification.model.js');
    const { WebPushService } = await import('../src/modules/notifications/web-push.service.js');
    const { TelegramService } = await import('../src/modules/ingestion/telegram.service.js');
    const lead = { _id: 'lead1', ctvId: 'ctv1', name: 'Chị Lan', ...upcoming() };
    vi.spyOn(Lead, 'find').mockReturnValue({ select: () => ({ populate: () => ({ lean: async () => [lead] }) }) } as never);
    vi.spyOn(Lead, 'findOneAndUpdate').mockResolvedValue({} as never);
    vi.spyOn(User, 'findById').mockReturnValue({
      select: () => ({ lean: async () => ({ status: 'ACTIVE', telegramChatId: '99', reminderPreferences }) }),
    } as never);
    vi.spyOn(Notification, 'create').mockResolvedValue({} as never);
    const push = vi.spyOn(WebPushService, 'sendToUser').mockResolvedValue(1);
    const telegram = vi.spyOn(TelegramService, 'sendToChat').mockResolvedValue();
    return { push, telegram };
  };

  it('tắt Telegram → không gửi Telegram, kênh khác vẫn gửi', async () => {
    const { push, telegram } = await setup({ telegram: false, sound: true, defaultOffsets: [30, 10], snoozeMinutes: 15 });
    const { scanAppointments } = await import('../src/modules/leads/appointment-reminder.service.js');
    expect(await scanAppointments(minutesBefore(10))).toBe(1);
    expect(telegram).not.toHaveBeenCalled();
    expect(push).toHaveBeenCalledWith('ctv1', expect.objectContaining({ actions: expect.arrayContaining([{ action: 'snooze', title: 'Nhắc lại 15p' }]) }));
  });

  it('chưa cài đặt (mặc định) → gửi Telegram kèm nút báo lại 10p', async () => {
    const { telegram } = await setup(undefined);
    const { scanAppointments } = await import('../src/modules/leads/appointment-reminder.service.js');
    await scanAppointments(minutesBefore(10));
    expect(telegram).toHaveBeenCalledWith('99', expect.stringContaining('NHẮC LỊCH HẸN'), expect.objectContaining({ inline_keyboard: expect.anything() }));
    const keyboard = telegram.mock.calls[0][2] as { inline_keyboard: { callback_data: string }[][] };
    expect(keyboard.inline_keyboard[0][1].callback_data).toBe('appt_snooze:lead1:10');
  });
});
