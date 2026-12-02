import React from 'react';
import { Lead } from '../../api/leadApi.js';
import { ToggleChip } from '../apartment/formFields.js';
import { Input } from '../ui/Input.js';
import { DepositApartmentPicker } from './DepositApartmentPicker.js';

export interface AppointmentDraft {
  viewingAt: string; // Giá trị ô datetime-local (giờ máy)
  viewingApartmentId: string; // '' = không chọn căn
  viewingNote: string;
  reminderOffsets: number[];
}

export const REMINDER_OPTIONS = [
  { value: 1440, label: '1 ngày' },
  { value: 120, label: '2 giờ' },
  { value: 60, label: '1 giờ' },
  { value: 30, label: '30 phút' },
  { value: 15, label: '15 phút' },
  { value: 10, label: '10 phút' },
  { value: 5, label: '5 phút' },
  { value: 0, label: 'Đúng giờ' },
];
const MAX_REMINDERS = 4;

// ISO → "YYYY-MM-DDTHH:mm" theo giờ máy cho ô datetime-local
const toLocalInput = (iso?: string) => {
  if (!iso) return '';
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

const apartmentIdOf = (lead: Lead) => (typeof lead.viewingApartmentId === 'object' ? lead.viewingApartmentId._id : lead.viewingApartmentId) ?? '';

/** Điền sẵn lịch đang có (đổi lịch) hoặc mốc nhắc mặc định (hẹn mới). */
export const appointmentDraftFrom = (lead: Lead, defaultOffsets = [30, 10]): AppointmentDraft =>
  lead.stage === 'VIEWING'
    ? {
        viewingAt: toLocalInput(lead.viewingAt),
        viewingApartmentId: apartmentIdOf(lead),
        viewingNote: lead.viewingNote ?? '',
        reminderOffsets: lead.reminderOffsets?.length ? lead.reminderOffsets : defaultOffsets,
      }
    : { viewingAt: '', viewingApartmentId: '', viewingNote: '', reminderOffsets: defaultOffsets };

export const appointmentPayload = (draft: AppointmentDraft) => ({
  viewingAt: new Date(draft.viewingAt).toISOString(),
  viewingApartmentId: draft.viewingApartmentId,
  viewingNote: draft.viewingNote.trim(),
  reminderOffsets: draft.reminderOffsets,
});

/** Ô nhập lịch hẹn: giờ, căn hẹn xem, ghi chú, mốc nhắc (Story 27.1 AC3). */
export const AppointmentFields: React.FC<{ leadId: string; value: AppointmentDraft; onChange: (draft: AppointmentDraft) => void }> = ({ leadId, value, onChange }) => {
  const set = (patch: Partial<AppointmentDraft>) => onChange({ ...value, ...patch });
  const toggleOffset = (offset: number, on: boolean) => {
    const next = on ? [...value.reminderOffsets, offset] : value.reminderOffsets.filter((item) => item !== offset);
    if (next.length >= 1 && next.length <= MAX_REMINDERS) set({ reminderOffsets: next });
  };

  return (
    <div className="space-y-3">
      <Input type="datetime-local" aria-label="Giờ hẹn xem phòng" value={value.viewingAt} onChange={(e) => set({ viewingAt: e.target.value })} />
      <fieldset className="space-y-1.5">
        <legend className="text-xs font-semibold text-slate-600">Nhắc trước (tối đa {MAX_REMINDERS} mốc)</legend>
        <div className="flex flex-wrap gap-2">
          {REMINDER_OPTIONS.map((option) => (
            <ToggleChip key={option.value} checked={value.reminderOffsets.includes(option.value)} onChange={(on) => toggleOffset(option.value, on)}>
              {option.label}
            </ToggleChip>
          ))}
        </div>
      </fieldset>
      <Input aria-label="Ghi chú lịch hẹn" placeholder="Ghi chú hẹn: gặp ở sảnh, mang CCCD..." maxLength={300} value={value.viewingNote} onChange={(e) => set({ viewingNote: e.target.value })} />
      <DepositApartmentPicker
        leadId={leadId}
        value={value.viewingApartmentId}
        onChange={(viewingApartmentId) => set({ viewingApartmentId })}
        prompt="Hẹn xem căn nào? (không bắt buộc)"
        noneDetail="Chưa chốt căn"
      />
    </div>
  );
};
