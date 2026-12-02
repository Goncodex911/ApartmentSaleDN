import { ILead, pushLeadNote } from './lead.model.js';
import { AppointmentActionInput, ChangeStageInput } from './lead.validation.js';
import { maskPhonesInText } from '../../utils/phone-text.js';

export const DEFAULT_SNOOZE_MINUTES = 10;

// Story 27.2: căn hẹn xem trả kèm khách — chỉ tên căn / địa chỉ / giá, KHÔNG SĐT chủ (tiêu đề tin gốc có thể chứa SĐT → che)
export const VIEWING_APARTMENT = {
  path: 'viewingApartmentId',
  select: 'title price location.street location.address location.mapUrl location.coordinates',
  transform: (doc: any) => doc && { ...(doc.toObject?.() ?? doc), title: maskPhonesInText(doc.title) },
};

/**
 * Đặt / đổi lịch hẹn xem phòng (Story 27.1 AC2–AC3).
 * Giờ hẹn mới (hoặc vừa chuyển sang Hẹn xem) → nhắc lại từ đầu: UPCOMING, xóa mốc đã nhắc và báo lại.
 */
export function scheduleAppointment(lead: ILead, input: ChangeStageInput, wasViewing: boolean): void {
  const viewingAt = new Date(input.viewingAt!);
  if (!wasViewing || !lead.appointmentStatus || lead.viewingAt?.getTime() !== viewingAt.getTime()) {
    lead.viewingAt = viewingAt;
    lead.appointmentStatus = 'UPCOMING';
    lead.remindedOffsets = [];
    lead.snoozeUntil = undefined;
  }
  if (input.viewingApartmentId !== undefined) lead.set('viewingApartmentId', input.viewingApartmentId || undefined);
  if (input.viewingNote !== undefined) lead.viewingNote = input.viewingNote || undefined;
  if (input.reminderOffsets) lead.reminderOffsets = [...new Set(input.reminderOffsets)].sort((a, b) => b - a);
}

/** Đã nhận / Báo lại N phút / Đã xong — dùng chung cho app, Telegram, thông báo đẩy (Story 27.1 AC4). */
export function applyAppointmentAction(lead: ILead, input: AppointmentActionInput, now = new Date()): void {
  if (lead.stage !== 'VIEWING' || !lead.viewingAt) throw { status: 400, message: 'Khách chưa có lịch hẹn' };
  // Nút cũ trên Telegram / thông báo bấm sau khi đã xong → không làm lịch sống lại
  if (lead.appointmentStatus === 'DONE' && input.action !== 'done') throw { status: 400, message: 'Lịch hẹn đã hoàn thành' };

  if (input.action === 'snooze') {
    lead.appointmentStatus = 'SNOOZED';
    lead.snoozeUntil = new Date(now.getTime() + (input.snoozeMinutes ?? DEFAULT_SNOOZE_MINUTES) * 60_000);
    return;
  }
  lead.snoozeUntil = undefined;
  if (input.action === 'acknowledge') {
    lead.appointmentStatus = 'ACKNOWLEDGED';
    return;
  }
  if (lead.appointmentStatus !== 'DONE') pushLeadNote(lead, 'Đã hoàn thành buổi hẹn xem phòng', true);
  lead.appointmentStatus = 'DONE';
}
