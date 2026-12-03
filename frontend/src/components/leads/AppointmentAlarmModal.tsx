import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { BellOff, Check, Clock, MessageCircle, Navigation, Phone, X } from 'lucide-react';
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from '@/components/shadcn/alert-dialog';
import { ReminderPreferences } from '../../api/authApi.js';
import { AppointmentAction, Lead, leadApi } from '../../api/leadApi.js';
import { useAppointmentAlarms } from '../../hooks/useAppointmentAlarms.js';
import { playAlarm, unlockAlarmSound } from '../../utils/alarmSound.js';
import { countdownText, directionsUrl, viewingApartmentOf } from '../../utils/appointments.js';
import { formatDateTime } from './leadStages.js';

const actionClass = 'min-h-[44px] flex items-center justify-center gap-1.5 px-3 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 active:bg-slate-50';

interface AlarmDialogProps {
  lead: Lead;
  remaining: number;
  preferences?: ReminderPreferences;
  onDone: (lead: Lead) => void;
}

/** 1 lịch hẹn đến giờ: chuông + rung, nút xử lý 1 chạm (Story 27.5 AC1–AC2). */
const AlarmDialog: React.FC<AlarmDialogProps> = ({ lead, remaining, preferences, onDone }) => {
  const [muted, setMuted] = useState(preferences?.sound === false);
  const [busy, setBusy] = useState(false);
  const apartment = viewingApartmentOf(lead);
  const mapLink = directionsUrl(apartment);
  const snoozeMinutes = preferences?.snoozeMinutes ?? 10;

  useEffect(() => {
    navigator.vibrate?.([300, 150, 300]); // iPhone không hỗ trợ → bỏ qua êm
  }, []);
  useEffect(() => (muted ? undefined : playAlarm()), [muted]);

  const act = async (action: AppointmentAction) => {
    setBusy(true);
    try {
      await leadApi.appointmentAction(lead._id, action, action === 'snooze' ? snoozeMinutes : undefined);
      if (action === 'snooze') toast.success(`Sẽ nhắc lại sau ${snoozeMinutes} phút`);
      onDone(lead);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không cập nhật được lịch hẹn, vui lòng thử lại');
      setBusy(false);
    }
  };

  return (
    <AlertDialog open onOpenChange={(open) => !open && onDone(lead)}>
      <AlertDialogContent className="w-[calc(100%-2rem)] max-w-md rounded-2xl shadow-dialog gap-3 motion-reduce:animate-none">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase text-amber-700">Nhắc lịch hẹn · {countdownText(lead.viewingAt!, Date.now())}</p>
            <AlertDialogTitle className="text-xl">{lead.name}</AlertDialogTitle>
          </div>
          <div className="flex shrink-0">
            {!muted && (
              <button type="button" aria-label="Tắt tiếng chuông" onClick={() => setMuted(true)} className="w-11 h-11 flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100">
                <BellOff className="w-5 h-5" aria-hidden />
              </button>
            )}
            <button type="button" aria-label="Đóng" onClick={() => onDone(lead)} className="w-11 h-11 flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100">
              <X className="w-5 h-5" aria-hidden />
            </button>
          </div>
        </div>
        <AlertDialogDescription asChild>
          <div className="space-y-1 text-sm text-slate-700">
            <p className="flex items-center gap-1.5 font-semibold"><Clock className="w-4 h-4" aria-hidden /> {formatDateTime(lead.viewingAt!)}</p>
            {apartment && <p>{apartment.title}{apartment.location?.address && ` · ${apartment.location.address}`}</p>}
            {lead.viewingNote && <p className="italic text-slate-600">{lead.viewingNote}</p>}
          </div>
        </AlertDialogDescription>

        <div className="grid grid-cols-3 gap-2">
          {lead.phone && <a href={`tel:${lead.phone}`} className={actionClass}><Phone className="w-4 h-4" aria-hidden /> Gọi</a>}
          {lead.phone && (
            <a href={`https://zalo.me/${lead.phone}`} target="_blank" rel="noopener noreferrer" className={actionClass}><MessageCircle className="w-4 h-4" aria-hidden /> Zalo</a>
          )}
          {mapLink && <a href={mapLink} target="_blank" rel="noopener noreferrer" className={actionClass}><Navigation className="w-4 h-4" aria-hidden /> Chỉ đường</a>}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" disabled={busy} onClick={() => act('snooze')} className={actionClass}>Báo lại {snoozeMinutes} phút</button>
          <button type="button" disabled={busy} onClick={() => act('acknowledge')} className={`${actionClass} border-emerald-700 bg-emerald-700 text-white active:bg-emerald-800`}>
            <Check className="w-4 h-4" aria-hidden /> Đã nhận
          </button>
        </div>
        {remaining > 0 && <p className="text-xs text-slate-600 text-center">Còn {remaining} lịch hẹn khác đang chờ</p>}
      </AlertDialogContent>
    </AlertDialog>
  );
};

/** Gắn trong AppShell (tải lười): nghe nhắc lịch, mở khóa âm thanh ở lần chạm đầu tiên trong phiên. */
const AppointmentAlarmModal: React.FC<{ preferences?: ReminderPreferences }> = ({ preferences }) => {
  const { current, remaining, dismiss } = useAppointmentAlarms();

  useEffect(() => {
    window.addEventListener('pointerdown', unlockAlarmSound, { once: true });
    return () => window.removeEventListener('pointerdown', unlockAlarmSound);
  }, []);

  return current ? <AlarmDialog key={current._id} lead={current} remaining={remaining} preferences={preferences} onDone={dismiss} /> : null;
};

export default AppointmentAlarmModal;
