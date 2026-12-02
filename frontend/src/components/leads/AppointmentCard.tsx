import React, { useState } from 'react';
import { toast } from 'sonner';
import { CalendarPlus, Check, Clock, MessageCircle, Navigation, Phone } from 'lucide-react';
import { Lead, leadApi } from '../../api/leadApi.js';
import { countdownText, directionsUrl, minutesUntil, viewingApartmentOf } from '../../utils/appointments.js';
import { downloadAppointmentIcs } from '../../utils/calendarIcs.js';
import { formatDateTime } from './leadStages.js';

interface AppointmentCardProps {
  lead: Lead;
  now: number;
  onOpen: (lead: Lead) => void;
  onReschedule: (lead: Lead) => void;
  onUpdated: (lead: Lead) => void;
}

const actionClass =
  'min-h-[44px] flex items-center justify-center gap-1.5 px-3 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 active:bg-slate-50 disabled:opacity-50';

/** Thẻ lịch hẹn cho thực địa: gọi / Zalo / chỉ đường / đổi giờ / đã xong / thêm vào Lịch (Story 27.2 AC2). */
export const AppointmentCard: React.FC<AppointmentCardProps> = ({ lead, now, onOpen, onReschedule, onUpdated }) => {
  const [busy, setBusy] = useState(false);
  const apartment = viewingApartmentOf(lead);
  const mapLink = directionsUrl(apartment);
  const overdue = minutesUntil(lead.viewingAt!, now) < 0;

  const markDone = async () => {
    setBusy(true);
    try {
      onUpdated(await leadApi.appointmentAction(lead._id, 'done'));
      toast.success(`Đã xong lịch hẹn với ${lead.name}`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không cập nhật được lịch hẹn, vui lòng thử lại');
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className={`p-3 rounded-2xl border bg-white shadow-sm space-y-2.5 ${overdue ? 'border-rose-300' : 'border-slate-200'}`}>
      <button type="button" onClick={() => onOpen(lead)} className="w-full text-left space-y-1">
        <span className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-base font-bold text-slate-900">
            <Clock className="w-4 h-4 text-slate-500" aria-hidden /> {formatDateTime(lead.viewingAt!)}
          </span>
          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${overdue ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'}`}>
            {countdownText(lead.viewingAt!, now)}
          </span>
        </span>
        <span className="block font-semibold text-slate-800">{lead.name}</span>
        {apartment && (
          <span className="block text-sm text-slate-600 truncate">
            {apartment.title}
            {apartment.location?.street && ` · ${apartment.location.street}`}
          </span>
        )}
        {lead.viewingNote && <span className="block text-xs text-slate-600 italic">{lead.viewingNote}</span>}
      </button>

      <div className="grid grid-cols-3 gap-2">
        {lead.phone ? (
          <>
            <a href={`tel:${lead.phone}`} className={actionClass}><Phone className="w-4 h-4" aria-hidden /> Gọi</a>
            <a href={`https://zalo.me/${lead.phone}`} target="_blank" rel="noopener noreferrer" className={actionClass}>
              <MessageCircle className="w-4 h-4" aria-hidden /> Zalo
            </a>
          </>
        ) : (
          <span className="col-span-2 self-center text-xs text-slate-500">Chưa có SĐT khách</span>
        )}
        {mapLink ? (
          <a href={mapLink} target="_blank" rel="noopener noreferrer" className={actionClass}><Navigation className="w-4 h-4" aria-hidden /> Chỉ đường</a>
        ) : (
          <span />
        )}
        <button type="button" onClick={() => onReschedule(lead)} className={actionClass}><Clock className="w-4 h-4" aria-hidden /> Đổi giờ</button>
        <button type="button" onClick={() => downloadAppointmentIcs(lead)} className={actionClass}><CalendarPlus className="w-4 h-4" aria-hidden /> Vào Lịch</button>
        <button type="button" disabled={busy} onClick={markDone} className={`${actionClass} border-emerald-600 text-emerald-700`}>
          <Check className="w-4 h-4" aria-hidden /> Đã xong
        </button>
      </div>
    </article>
  );
};
