import { describe, expect, it } from 'vitest';
import { countdownText, directionsUrl, groupAppointments } from '../src/utils/appointments';
import type { Lead } from '../src/api/leadApi';

const make = (id: string, viewingAt: string, extra: Partial<Lead> = {}) =>
  ({ _id: id, name: id, stage: 'VIEWING', viewingAt, appointmentStatus: 'UPCOMING', ...extra }) as Lead;

// 10:00 sáng 05/12 giờ Việt Nam
const now = new Date('2026-12-05T03:00:00.000Z').getTime();

describe('groupAppointments — chia nhóm theo giờ Việt Nam (Story 27.2)', () => {
  it('quá giờ / hôm nay / sắp tới, bỏ DONE và khách không hẹn', () => {
    const groups = groupAppointments(
      [
        make('tomorrow', '2026-12-05T17:30:00.000Z'), // 00:30 ngày 06/12 giờ VN → sắp tới
        make('late', '2026-12-05T02:00:00.000Z'),
        make('tonight', '2026-12-05T13:00:00.000Z'), // 20:00 hôm nay giờ VN
        make('soon', '2026-12-05T03:30:00.000Z'),
        make('done', '2026-12-05T04:00:00.000Z', { appointmentStatus: 'DONE' }),
        make('consulting', '2026-12-05T04:00:00.000Z', { stage: 'CONSULTING' }),
      ],
      now
    );
    expect(groups.overdue.map((lead) => lead._id)).toEqual(['late']);
    expect(groups.today.map((lead) => lead._id)).toEqual(['soon', 'tonight']);
    expect(groups.upcoming.map((lead) => lead._id)).toEqual(['tomorrow']);
  });
});

describe('countdownText', () => {
  it('còn / đến giờ / trễ', () => {
    expect(countdownText('2026-12-05T03:25:00.000Z', now)).toBe('Còn 25 phút');
    expect(countdownText('2026-12-05T05:05:00.000Z', now)).toBe('Còn 2 giờ 5 phút');
    expect(countdownText('2026-12-05T03:00:00.000Z', now)).toBe('Đến giờ hẹn');
    expect(countdownText('2026-12-05T02:55:00.000Z', now)).toBe('Trễ 5 phút');
  });
});

describe('directionsUrl', () => {
  it('ưu tiên link bản đồ, rồi tọa độ [kinh độ, vĩ độ], rồi địa chỉ', () => {
    expect(directionsUrl({ _id: '1', title: 'A', location: { mapUrl: 'https://maps.app/x' } })).toBe('https://maps.app/x');
    expect(directionsUrl({ _id: '1', title: 'A', location: { coordinates: [108.2, 16.05] } })).toContain('destination=16.05%2C108.2');
    expect(directionsUrl({ _id: '1', title: 'A' })).toBeUndefined();
  });
});
