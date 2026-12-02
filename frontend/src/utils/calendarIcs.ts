import { Lead } from '../api/leadApi.js';
import { viewingApartmentOf } from './appointments.js';

// File lịch .ics chuẩn RFC 5545 kèm báo thức (Story 27.2 AC3) — Lịch iPhone / Google Calendar tự nhắc kể cả khi mất mạng
const CRLF = '\r\n';
const APPOINTMENT_MINUTES = 30;

// Escape ký tự đặc biệt của giá trị TEXT: \ ; , và xuống dòng
export const escapeIcsText = (value: string) => value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

const icsDate = (date: Date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); // 20261205T083000Z

/** Gập dòng dài quá 75 octet (UTF-8): dòng sau bắt đầu bằng 1 dấu cách, không cắt đôi ký tự tiếng Việt. */
export function foldIcsLine(line: string): string {
  const encoder = new TextEncoder();
  const parts: string[] = [];
  let current = '';
  let bytes = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > (parts.length ? 74 : 75)) {
      parts.push(current);
      current = '';
      bytes = 0;
    }
    current += char;
    bytes += size;
  }
  parts.push(current);
  return parts.join(`${CRLF} `);
}

export function buildAppointmentIcs(lead: Lead, appOrigin: string, now = new Date()): string {
  const start = new Date(lead.viewingAt!);
  const end = new Date(start.getTime() + APPOINTMENT_MINUTES * 60_000);
  const apartment = viewingApartmentOf(lead);
  const place = apartment?.title || apartment?.location?.street;
  const description = [
    lead.phone && `SĐT khách: ${lead.phone}`,
    lead.viewingNote && `Ghi chú: ${lead.viewingNote}`,
    `${appOrigin}/leads?openLeadId=${lead._id}`,
  ].filter(Boolean).join('\n');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ApartmentDN//Lich hen//VI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:lead-${lead._id}@apartmentdn`, // Cố định theo khách → thêm lần 2 thì Lịch cập nhật, không nhân đôi
    `DTSTAMP:${icsDate(now)}`,
    `DTSTART:${icsDate(start)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${escapeIcsText(`Xem phòng: ${lead.name}${place ? ` - ${place}` : ''}`)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    ...(apartment?.location ? [`LOCATION:${escapeIcsText(apartment.location.address || apartment.location.street || '')}`] : []),
    ...(lead.reminderOffsets ?? [30, 10]).flatMap((minutes) => [
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcsText(`Hẹn xem phòng với ${lead.name}`)}`,
      `TRIGGER:${minutes ? `-PT${minutes}M` : 'PT0M'}`,
      'END:VALARM',
    ]),
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map(foldIcsLine).join(CRLF) + CRLF;
}

const fileSlug = (name: string) =>
  name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'khach';

/** Tải file .ics → iPhone mở Lịch hỏi "Thêm sự kiện", Android mở Google Calendar. */
export function downloadAppointmentIcs(lead: Lead): void {
  const blob = new Blob([buildAppointmentIcs(lead, window.location.origin)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `lich-hen-${fileSlug(lead.name)}.ics`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
