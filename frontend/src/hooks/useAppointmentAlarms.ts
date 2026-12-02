import { useCallback, useEffect, useRef, useState } from 'react';
import { Lead, leadApi } from '../api/leadApi.js';
import { APPOINTMENT_REMINDER, AppointmentReminderDetail } from '../api/realtimeStream.js';
import { pendingAlarms } from '../utils/appointments.js';

const RECHECK_GAP_MS = 60_000; // Quay lại app liên tục → tối đa 1 lần tải danh sách / phút

// Mỗi lần nhắc 1 khóa riêng: CTV bấm X bỏ qua lần nhắc 30 phút thì lần nhắc 10 phút vẫn hiện
export const alarmKey = (lead: Lead) => `${lead._id}:${lead.viewingAt}:${lead.remindedOffsets?.join(',')}:${lead.snoozeUntil ?? ''}`;

/** Thêm lịch vào cuối hàng đợi: bỏ lịch đã có trong hàng và lần nhắc CTV đã đóng. */
export const mergeAlarmQueue = (queue: Lead[], incoming: Lead[], dismissed: Set<string>) => {
  const queued = new Set(queue.map((lead) => lead._id));
  return [...queue, ...incoming.filter((lead) => !queued.has(lead._id) && !dismissed.has(alarmKey(lead)) && queued.add(lead._id))];
};

/**
 * Hàng đợi hộp báo thức (Story 27.5 AC1): nghe sự kiện SSE `appointment.reminder`, và tự kiểm tra
 * lịch đến hạn chưa xử lý khi app vừa tải / quay lại từ nền. Nhiều lịch cùng lúc → xếp hàng lần lượt.
 */
export function useAppointmentAlarms() {
  const [queue, setQueue] = useState<Lead[]>([]);
  const dismissed = useRef(new Set<string>());
  const lastCheck = useRef(0);

  const enqueue = useCallback((leads: Lead[]) => {
    setQueue((current) => mergeAlarmQueue(current, leads, dismissed.current));
  }, []);

  useEffect(() => {
    const check = () => {
      if (document.visibilityState !== 'visible' || Date.now() - lastCheck.current < RECHECK_GAP_MS) return;
      // Mở từ nút "Nhắc lại / Đã nhận" của thông báo đẩy → trang Khách hàng đang xử lý thao tác đó
      if (new URLSearchParams(window.location.search).has('action')) return;
      lastCheck.current = Date.now();
      leadApi.list().then((leads) => enqueue(pendingAlarms(leads, Date.now()))).catch(() => undefined);
    };
    const onReminder = (event: Event) => {
      const { leadId } = (event as CustomEvent<AppointmentReminderDetail>).detail;
      leadApi.getById(leadId).then((lead) => enqueue([lead])).catch(() => undefined);
    };
    check();
    document.addEventListener('visibilitychange', check);
    window.addEventListener(APPOINTMENT_REMINDER, onReminder);
    return () => {
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener(APPOINTMENT_REMINDER, onReminder);
    };
  }, [enqueue]);

  /** Bỏ lịch đang hiện khỏi hàng đợi (đã thao tác hoặc bấm đóng). */
  const dismiss = useCallback((lead: Lead) => {
    dismissed.current.add(alarmKey(lead));
    setQueue((current) => current.filter((item) => item._id !== lead._id));
  }, []);

  return { current: queue[0], remaining: Math.max(0, queue.length - 1), dismiss };
}
