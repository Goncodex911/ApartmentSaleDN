import { describe, expect, it } from 'vitest';
import { buildAppointmentIcs, escapeIcsText, foldIcsLine } from '../src/utils/calendarIcs';
import type { Lead } from '../src/api/leadApi';

const lead = {
  _id: 'abc123',
  name: 'Chị Lan',
  phone: '0905123456',
  stage: 'VIEWING',
  viewingAt: '2026-12-05T08:30:00.000Z',
  viewingNote: 'Gặp ở sảnh; mang CCCD, nhé',
  reminderOffsets: [30, 10, 0],
  viewingApartmentId: { _id: 'apt1', title: '1PN An Thượng', location: { street: 'An Thượng 26', address: '12 An Thượng 26' } },
} as unknown as Lead;

describe('calendarIcs — file lịch hẹn (Story 27.2 AC3)', () => {
  const ics = buildAppointmentIcs(lead, 'https://app.example', new Date('2026-12-01T00:00:00.000Z'));

  it('đủ khung VEVENT, UID cố định theo khách, giờ UTC, kết thúc +30 phút', () => {
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics).toContain('UID:lead-abc123@apartmentdn');
    expect(ics).toContain('DTSTAMP:20261201T000000Z');
    expect(ics).toContain('DTSTART:20261205T083000Z');
    expect(ics).toContain('DTEND:20261205T090000Z');
    expect(ics).toContain('SUMMARY:Xem phòng: Chị Lan - 1PN An Thượng');
    expect(ics).toContain('LOCATION:12 An Thượng 26');
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });

  it('mỗi mốc nhắc 1 VALARM', () => {
    expect(ics.match(/BEGIN:VALARM/g)).toHaveLength(3);
    expect(ics).toContain('TRIGGER:-PT30M');
    expect(ics).toContain('TRIGGER:-PT10M');
    expect(ics).toContain('TRIGGER:PT0M');
  });

  it('chỉ dùng CRLF, không dòng nào quá 75 octet', () => {
    expect(ics.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
    for (const line of ics.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  });

  it('escape \\ ; , và xuống dòng', () => {
    expect(escapeIcsText('a\\b;c,d\ne')).toBe('a\\\\b\\;c\\,d\\ne');
  });

  it('gập dòng không cắt đôi ký tự tiếng Việt, ghép lại ra đúng chuỗi gốc', () => {
    const line = `DESCRIPTION:${'Ồ'.repeat(60)}`;
    const folded = foldIcsLine(line);
    expect(folded.split('\r\n ').join('')).toBe(line);
    expect(folded).not.toContain('�');
  });
});
