import { describe, expect, it } from 'vitest';
import { pendingAlarms } from '../src/utils/appointments';
import { alarmKey, mergeAlarmQueue } from '../src/hooks/useAppointmentAlarms';
import type { Lead } from '../src/api/leadApi';

const viewingAt = '2026-12-05T08:30:00.000Z';
const at = new Date(viewingAt).getTime();
const make = (id: string, extra: Partial<Lead> = {}) =>
  ({ _id: id, name: id, stage: 'VIEWING', viewingAt, appointmentStatus: 'UPCOMING', reminderOffsets: [30, 10], ...extra }) as Lead;

describe('pendingAlarms — lịch đến hạn khi mở lại app (Story 27.5)', () => {
  it('đã qua mốc nhắc & chưa xử lý → hiện; chưa tới mốc / đã nhận / đã xong → không', () => {
    const now = at - 20 * 60_000; // Còn 20 phút: đã qua mốc 30
    const ids = pendingAlarms(
      [make('due'), make('early', { reminderOffsets: [10] }), make('ack', { appointmentStatus: 'ACKNOWLEDGED' }), make('done', { appointmentStatus: 'DONE' })],
      now
    ).map((lead) => lead._id);
    expect(ids).toEqual(['due']);
  });

  it('báo lại: chỉ hiện khi tới giờ báo lại', () => {
    const snoozed = make('snoozed', { appointmentStatus: 'SNOOZED', snoozeUntil: new Date(at - 5 * 60_000).toISOString() });
    expect(pendingAlarms([snoozed], at - 6 * 60_000)).toHaveLength(0);
    expect(pendingAlarms([snoozed], at - 5 * 60_000)).toHaveLength(1);
  });

  it('quá giờ hẹn > 2 tiếng → thôi', () => {
    expect(pendingAlarms([make('old')], at + 121 * 60_000)).toHaveLength(0);
  });
});

describe('mergeAlarmQueue — nhiều lịch cùng lúc xếp hàng', () => {
  it('giữ thứ tự, không trùng, bỏ lần nhắc đã đóng', () => {
    const first = make('a');
    const dismissedLead = make('c', { remindedOffsets: [30] });
    const queue = mergeAlarmQueue([first], [make('a'), make('b'), make('b'), dismissedLead], new Set([alarmKey(dismissedLead)]));
    expect(queue.map((lead) => lead._id)).toEqual(['a', 'b']);
  });

  it('đã đóng lần nhắc 30 phút → lần nhắc 10 phút vẫn hiện', () => {
    const dismissed = new Set([alarmKey(make('a', { remindedOffsets: [30] }))]);
    expect(mergeAlarmQueue([], [make('a', { remindedOffsets: [30, 10] })], dismissed)).toHaveLength(1);
  });
});
