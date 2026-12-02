import { describe, expect, it } from 'vitest';
import { Types } from 'mongoose';
import { Lead } from '../src/modules/leads/lead.model.js';
import { applyAppointmentAction, scheduleAppointment } from '../src/modules/leads/lead-appointment.js';
import { appointmentActionSchema, changeStageSchema } from '../src/modules/leads/lead.validation.js';

const at = '2026-12-05T08:30:00.000Z';
const newLead = (extra: Record<string, unknown> = {}) => new Lead({ ctvId: new Types.ObjectId(), name: 'Chị Lan', ...extra });

describe('scheduleAppointment — đặt / đổi lịch hẹn (Story 27.1)', () => {
  it('lần đầu hẹn: UPCOMING, mốc nhắc mặc định 30 & 10 phút', () => {
    const lead = newLead();
    scheduleAppointment(lead, { stage: 'VIEWING', viewingAt: at }, false);
    expect(lead.appointmentStatus).toBe('UPCOMING');
    expect(lead.viewingAt?.toISOString()).toBe(at);
    expect([...lead.reminderOffsets]).toEqual([30, 10]);
  });

  it('đổi giờ: nhắc lại từ đầu (xóa mốc đã nhắc, hủy báo lại)', () => {
    const lead = newLead({ stage: 'VIEWING', viewingAt: at, appointmentStatus: 'SNOOZED', remindedOffsets: [30], snoozeUntil: new Date() });
    scheduleAppointment(lead, { stage: 'VIEWING', viewingAt: '2026-12-05T10:00:00.000Z', reminderOffsets: [10, 60, 10] }, true);
    expect(lead.appointmentStatus).toBe('UPCOMING');
    expect([...lead.remindedOffsets]).toEqual([]);
    expect(lead.snoozeUntil).toBeUndefined();
    expect([...lead.reminderOffsets]).toEqual([60, 10]);
  });

  it('giữ nguyên giờ, chỉ sửa ghi chú: không nhắc lại mốc đã gửi', () => {
    const lead = newLead({ stage: 'VIEWING', viewingAt: at, appointmentStatus: 'ACKNOWLEDGED', remindedOffsets: [30] });
    scheduleAppointment(lead, { stage: 'VIEWING', viewingAt: at, viewingNote: 'Gặp ở sảnh', viewingApartmentId: '' }, true);
    expect(lead.appointmentStatus).toBe('ACKNOWLEDGED');
    expect([...lead.remindedOffsets]).toEqual([30]);
    expect(lead.viewingNote).toBe('Gặp ở sảnh');
    expect(lead.viewingApartmentId).toBeUndefined();
  });
});

describe('applyAppointmentAction — Đã nhận / Báo lại / Đã xong (Story 27.1 AC4)', () => {
  const now = new Date('2026-12-05T08:00:00.000Z');
  const viewing = () => newLead({ stage: 'VIEWING', viewingAt: at, appointmentStatus: 'UPCOMING' });

  it('báo lại: SNOOZED, snoozeUntil = now + số phút (mặc định 10)', () => {
    const lead = viewing();
    applyAppointmentAction(lead, { action: 'snooze', snoozeMinutes: 15 }, now);
    expect(lead.appointmentStatus).toBe('SNOOZED');
    expect(lead.snoozeUntil?.getTime()).toBe(now.getTime() + 15 * 60_000);
    applyAppointmentAction(lead, { action: 'snooze' }, now);
    expect(lead.snoozeUntil?.getTime()).toBe(now.getTime() + 10 * 60_000);
  });

  it('đã nhận: ACKNOWLEDGED, xóa báo lại', () => {
    const lead = viewing();
    applyAppointmentAction(lead, { action: 'snooze' }, now);
    applyAppointmentAction(lead, { action: 'acknowledge' }, now);
    expect(lead.appointmentStatus).toBe('ACKNOWLEDGED');
    expect(lead.snoozeUntil).toBeUndefined();
  });

  it('đã xong: DONE + ghi chú hệ thống 1 lần; nút báo lại cũ không làm lịch sống lại', () => {
    const lead = viewing();
    applyAppointmentAction(lead, { action: 'done' }, now);
    applyAppointmentAction(lead, { action: 'done' }, now);
    expect(lead.appointmentStatus).toBe('DONE');
    expect(lead.notes.filter((note) => note.content === 'Đã hoàn thành buổi hẹn xem phòng')).toHaveLength(1);
    expect(() => applyAppointmentAction(lead, { action: 'snooze' }, now)).toThrow();
  });

  it('khách chưa hẹn xem → lỗi 400', () => {
    expect(() => applyAppointmentAction(newLead(), { action: 'acknowledge' })).toThrowError(
      expect.objectContaining({ status: 400, message: 'Khách chưa có lịch hẹn' })
    );
  });
});

describe('validation lịch hẹn', () => {
  it('chặn mốc nhắc lạ, quá 4 mốc, thời gian báo lại lạ', () => {
    expect(changeStageSchema.safeParse({ stage: 'VIEWING', viewingAt: at, reminderOffsets: [7] }).success).toBe(false);
    expect(changeStageSchema.safeParse({ stage: 'VIEWING', viewingAt: at, reminderOffsets: [0, 5, 10, 15, 30] }).success).toBe(false);
    expect(changeStageSchema.safeParse({ stage: 'VIEWING', viewingAt: at, reminderOffsets: [1440, 0] }).success).toBe(true);
    expect(appointmentActionSchema.safeParse({ action: 'snooze', snoozeMinutes: 7 }).success).toBe(false);
    expect(appointmentActionSchema.safeParse({ action: 'drop' }).success).toBe(false);
  });
});
