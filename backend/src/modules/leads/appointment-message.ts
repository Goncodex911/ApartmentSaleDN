// Nội dung nhắc lịch hẹn cho mọi kênh (Story 27.4 AC2–AC3).
// Chỉ thông tin khách của chính CTV + tên căn / đường / giá — KHÔNG BAO GIỜ SĐT chủ nhà (tên căn đã che SĐT khi populate).

const VN_TIME_ZONE = 'Asia/Ho_Chi_Minh';

export interface ReminderLead {
  _id: unknown;
  name: string;
  phone?: string;
  viewingAt: Date;
  viewingNote?: string;
  viewingApartmentId?: unknown; // Đã populate: { title, price, location.street }
}

const vnDay = (date: Date) => date.toLocaleDateString('en-CA', { timeZone: VN_TIME_ZONE });
const vnTime = (date: Date) => date.toLocaleTimeString('vi-VN', { timeZone: VN_TIME_ZONE, hour: '2-digit', minute: '2-digit', hour12: false });

const durationText = (minutes: number) =>
  minutes >= 60 ? `${Math.floor(minutes / 60)} giờ${minutes % 60 ? ` ${minutes % 60} phút` : ''}` : `${minutes} phút`;

/** "còn 10 phút" / "đến giờ" / "trễ 5 phút" — tính theo giờ thật lúc gửi (máy chủ khởi động trễ vẫn đúng). */
export function timingText(viewingAt: Date, now: Date): string {
  const minutes = Math.round((viewingAt.getTime() - now.getTime()) / 60_000);
  if (minutes === 0) return 'đến giờ';
  return minutes > 0 ? `còn ${durationText(minutes)}` : `trễ ${durationText(-minutes)}`;
}

/** "15:30 hôm nay" / "09:00 ngày mai" / "09:00 07/12". */
export function whenText(viewingAt: Date, now: Date): string {
  const tomorrow = new Date(now.getTime() + 24 * 3600_000);
  const day =
    vnDay(viewingAt) === vnDay(now)
      ? 'hôm nay'
      : vnDay(viewingAt) === vnDay(tomorrow)
        ? 'ngày mai'
        : viewingAt.toLocaleDateString('vi-VN', { timeZone: VN_TIME_ZONE, day: '2-digit', month: '2-digit' });
  return `${vnTime(viewingAt)} ${day}`;
}

const priceText = (price?: number) => (price ? ` (${String(Number((price / 1_000_000).toFixed(1))).replace('.', ',')}tr)` : '');

function apartmentText(lead: ReminderLead): string | undefined {
  const apartment = lead.viewingApartmentId as { title?: string; price?: number; location?: { street?: string } } | undefined;
  if (!apartment?.title) return undefined;
  return `${apartment.title}${apartment.location?.street ? ` · ${apartment.location.street}` : ''}${priceText(apartment.price)}`;
}

export function buildReminderMessage(lead: ReminderLead, now: Date, snoozed: boolean) {
  const timing = timingText(lead.viewingAt, now);
  const apartment = apartmentText(lead);
  const customer = `${lead.name}${lead.phone ? ` — ${lead.phone}` : ''}`;
  const title = snoozed ? `⏰ Báo lại lịch hẹn (${timing})` : `⏰ Nhắc lịch hẹn (${timing})`;
  const body = [customer, whenText(lead.viewingAt, now), apartment].filter(Boolean).join(' · ');
  const telegramText = [
    `⏰ ${snoozed ? 'BÁO LẠI' : 'NHẮC'} LỊCH HẸN (${timing})`,
    `👤 Khách: ${customer}`,
    apartment && `🏢 Căn: ${apartment}`,
    `🕒 Lúc: ${whenText(lead.viewingAt, now)}`,
    lead.viewingNote && `📝 ${lead.viewingNote}`,
  ]
    .filter(Boolean)
    .join('\n');
  return { title, body, telegramText };
}

/** Nút bấm dưới tin Telegram — callback_data tối đa 64 byte (Telegram giới hạn). */
export const reminderKeyboard = (leadId: string, snoozeMinutes: number) => ({
  inline_keyboard: [
    [
      { text: '✅ Đã nhận', callback_data: `appt_ack:${leadId}` },
      { text: `⏰ Nhắc lại ${snoozeMinutes}p`, callback_data: `appt_snooze:${leadId}:${snoozeMinutes}` },
    ],
  ],
});
