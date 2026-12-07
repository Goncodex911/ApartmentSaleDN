import { useEffect, useState } from 'react';
import { Lead, ViewingApartment } from '../api/leadApi.js';

// Lịch hẹn xem phòng (Story 27.2): hàm thuần chia nhóm + đếm ngược, tính theo giờ Việt Nam
const VN_TIME_ZONE = 'Asia/Ho_Chi_Minh';
export const vnDayKey = (date: Date) => date.toLocaleDateString('en-CA', { timeZone: VN_TIME_ZONE }); // "2026-12-05"

export const viewingApartmentOf = (lead: Lead): ViewingApartment | undefined =>
  typeof lead.viewingApartmentId === 'object' ? lead.viewingApartmentId : undefined;

/** Khách đang Hẹn xem, có giờ hẹn, chưa xong. */
export const hasOpenAppointment = (lead: Lead) => lead.stage === 'VIEWING' && !!lead.viewingAt && lead.appointmentStatus !== 'DONE';

export const minutesUntil = (iso: string, now: number) => Math.round((new Date(iso).getTime() - now) / 60_000);

const durationText = (minutes: number) =>
  minutes >= 60 ? `${Math.floor(minutes / 60)} giờ${minutes % 60 ? ` ${minutes % 60} phút` : ''}` : `${minutes} phút`;

/** "Còn 25 phút" / "Còn 2 giờ 5 phút" / "Đến giờ hẹn" / "Trễ 5 phút". */
export function countdownText(iso: string, now: number): string {
  const minutes = minutesUntil(iso, now);
  if (minutes === 0) return 'Đến giờ hẹn';
  return minutes > 0 ? `Còn ${durationText(minutes)}` : `Trễ ${durationText(-minutes)}`;
}

export interface AppointmentGroups {
  overdue: Lead[]; // Quá giờ mà chưa bấm "Đã xong"
  today: Lead[];
  upcoming: Lead[]; // Ngày mai trở đi
}

export function groupAppointments(leads: Lead[], now: number): AppointmentGroups {
  const today = vnDayKey(new Date(now));
  const groups: AppointmentGroups = { overdue: [], today: [], upcoming: [] };
  const sorted = leads.filter(hasOpenAppointment).sort((a, b) => a.viewingAt!.localeCompare(b.viewingAt!));
  for (const lead of sorted) {
    const at = new Date(lead.viewingAt!);
    if (at.getTime() < now) groups.overdue.push(lead);
    else if (vnDayKey(at) === today) groups.today.push(lead);
    else groups.upcoming.push(lead);
  }
  return groups;
}

const ALARM_LOOKBACK_MS = 2 * 3600_000; // Khớp bộ quét máy chủ: quá giờ hẹn > 2 tiếng thì thôi nhắc

/**
 * Lịch đã qua mốc nhắc mà CTV chưa xử lý (Story 27.5 AC1) — dùng khi app vừa mở / quay lại từ nền
 * (thông báo đẩy hoặc SSE có thể đã lỡ lúc app chạy nền).
 */
export function pendingAlarms(leads: Lead[], now: number): Lead[] {
  return leads
    .filter((lead) => {
      if (!hasOpenAppointment(lead)) return false;
      const at = new Date(lead.viewingAt!).getTime();
      if (now - at > ALARM_LOOKBACK_MS) return false;
      if (lead.appointmentStatus === 'SNOOZED') return !!lead.snoozeUntil && new Date(lead.snoozeUntil).getTime() <= now;
      return lead.appointmentStatus === 'UPCOMING' && (lead.reminderOffsets ?? []).some((offset) => at - offset * 60_000 <= now);
    })
    .sort((a, b) => a.viewingAt!.localeCompare(b.viewingAt!));
}

/** Link chỉ đường Google Maps: ưu tiên link bản đồ của căn, sau đó tọa độ, cuối cùng địa chỉ. */
export function directionsUrl(apartment?: ViewingApartment): string | undefined {
  const location = apartment?.location;
  if (!location) return undefined;
  if (location.mapUrl) return location.mapUrl;
  const destination = location.coordinates ? `${location.coordinates[1]},${location.coordinates[0]}` : location.address || location.street;
  return destination ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${destination}${location.coordinates ? '' : ', Đà Nẵng'}`)}` : undefined;
}

/** Đồng hồ dùng chung cho đếm ngược — cập nhật mỗi 30 giây. */
export function useNow(intervalMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}
