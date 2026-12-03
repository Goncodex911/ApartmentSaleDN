import React, { useState } from 'react';
import * as RadioGroupPrimitive from '@radix-ui/react-radio-group';
import { Lead, LeadStage, leadApi } from '../../api/leadApi.js';
import { LEAD_STAGES, STAGES_NEED_INPUT, summarizeRequirements, formatDateTime, initialsOf, stageOf } from './leadStages.js';
import { LeadMatchesSection } from './LeadMatchesSection.js';
import { DepositApartmentPicker, DepositChoice } from './DepositApartmentPicker.js';
import { AppointmentFields, appointmentDraftFrom, appointmentPayload } from './AppointmentFields.js';
import { Phone, MessageCircle, Trash2, Send, Pencil, CalendarClock } from 'lucide-react';
import { BottomSheet } from '../layout/BottomSheet.js';
import { Button } from '../ui/Button.js';
import { Input } from '../ui/Input.js';
import { Separator } from '@/components/shadcn/separator';
import { useConfirm } from '../layout/ConfirmProvider.js';
import { useApp } from '../layout/AppShell.js';

interface LeadDetailModalProps {
  lead: Lead;
  pendingStage?: LeadStage; // Đổi sang giai đoạn cần nhập thêm thông tin (Hẹn xem / Đã cọc / Hủy)
  onClose: () => void;
  onUpdated: (lead: Lead) => void;
  onDeleted: (leadId: string) => void;
  onEdit: () => void; // Story 27.1: mở form sửa tên, SĐT, nhu cầu
}

const sectionTitle = 'text-sm font-semibold text-slate-900';

// Chi tiết khách (Story 6.1, làm lại Story 28.1 AC4): đầu thẻ có avatar + giai đoạn, ô chọn giai đoạn ≥ 44px, dòng thời gian ghi chú
export const LeadDetailModal: React.FC<LeadDetailModalProps> = ({ lead, pendingStage, onClose, onUpdated, onDeleted, onEdit }) => {
  const [targetStage, setTargetStage] = useState<LeadStage | null>(pendingStage ?? null);
  const defaultOffsets = useApp().user?.reminderPreferences?.defaultOffsets; // Story 27.5: mốc nhắc mặc định cá nhân
  const [appointment, setAppointment] = useState(() => appointmentDraftFrom(lead, defaultOffsets));
  const [lostReason, setLostReason] = useState('');
  const [deposit, setDeposit] = useState<DepositChoice>();
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const confirm = useConfirm();
  const stage = stageOf(lead.stage);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Có lỗi xảy ra, vui lòng thử lại');
    } finally {
      setBusy(false);
    }
  };

  const changeStage = (next: LeadStage) =>
    run(async () => {
      const updated = await leadApi.changeStage(lead._id, {
        stage: next,
        ...(next === 'VIEWING' ? appointmentPayload(appointment) : {}),
        lostReason: next === 'LOST' ? lostReason.trim() : undefined,
        depositedApartmentId: next === 'DEPOSITED' && deposit ? deposit : undefined,
      });
      setTargetStage(null);
      onUpdated(updated);
    });

  const pickStage = (next: LeadStage) => {
    if (next === 'VIEWING') setAppointment(appointmentDraftFrom(lead, defaultOffsets)); // Chọn lại "Hẹn xem" = đổi lịch (Story 27.1)
    if (STAGES_NEED_INPUT.includes(next)) setTargetStage(next);
    else if (next !== lead.stage) changeStage(next);
    else setTargetStage(null);
  };

  const addNote = () =>
    run(async () => {
      onUpdated(await leadApi.addNote(lead._id, note.trim()));
      setNote('');
    });

  const finishAppointment = () => run(async () => onUpdated(await leadApi.appointmentAction(lead._id, 'done')));

  const deleteLead = async () => {
    if (!(await confirm({ title: `Xóa khách "${lead.name}"?`, description: 'Không thể hoàn tác.', confirmText: 'Xóa khách', tone: 'danger' }))) return;
    run(async () => {
      await leadApi.remove(lead._id);
      onDeleted(lead._id);
    });
  };

  const summary = summarizeRequirements(lead.requirements);
  const canConfirm = targetStage === 'VIEWING' ? !!appointment.viewingAt : targetStage === 'DEPOSITED' ? deposit !== undefined : !!lostReason.trim();

  return (
    // Story 12.3: bảng trượt dùng chung — mở 50%, kéo lên 90% để xem hết ghi chú / căn phù hợp
    <BottomSheet title={lead.name} onClose={onClose} snapPoints={[0.5, 0.9]} showClose wide expanded={!!targetStage}>
      <div className="space-y-4 text-sm">
        <div className="flex items-center gap-3">
          <span aria-hidden className={`w-12 h-12 shrink-0 rounded-full flex items-center justify-center text-base font-bold ${stage.avatar}`}>
            {initialsOf(lead.name)}
          </span>
          <div className="flex-1 min-w-0 space-y-1">
            <span className={`inline-flex px-2 py-0.5 rounded-full border text-xs font-semibold ${stage.accent}`}>{stage.label}</span>
            <p className="text-sm text-slate-600">{summary || 'Chưa ghi nhu cầu'}</p>
          </div>
          <Button variant="outline" icon={Pencil} aria-label="Sửa thông tin khách" onClick={onEdit} className="w-11 px-0 shrink-0" />
        </div>

        {lead.phone && (
          <div className="grid grid-cols-2 gap-2">
            <a href={`tel:${lead.phone}`} className="h-11 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 text-white font-semibold text-sm transition-transform duration-100 active:scale-[0.98] motion-reduce:transform-none">
              <Phone className="w-4 h-4" aria-hidden /> Gọi {lead.phone}
            </a>
            <a href={`https://zalo.me/${lead.phone}`} target="_blank" rel="noopener noreferrer" className="h-11 flex items-center justify-center gap-1.5 rounded-xl bg-blue-700 text-white font-semibold text-sm transition-transform duration-100 active:scale-[0.98] motion-reduce:transform-none">
              <MessageCircle className="w-4 h-4" aria-hidden /> Chat Zalo
            </a>
          </div>
        )}

        {lead.stage === 'VIEWING' && lead.viewingAt && lead.appointmentStatus !== 'DONE' && !targetStage && (
          <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200">
            <CalendarClock className="w-5 h-5 text-amber-800" aria-hidden />
            <span className="flex-1 min-w-0 text-sm font-semibold text-amber-900">
              Hẹn xem {formatDateTime(lead.viewingAt)}
              {lead.viewingNote && <span className="block text-sm font-normal text-amber-900">{lead.viewingNote}</span>}
            </span>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => pickStage('VIEWING')}>Đổi lịch</Button>
            <Button size="sm" loading={busy} onClick={finishAppointment}>Đã xong</Button>
          </div>
        )}

        {error && <p role="alert" className="p-3 rounded-xl bg-rose-50 text-rose-700 text-sm">{error}</p>}

        {lead.stage !== 'DEPOSITED' && lead.stage !== 'LOST' && <LeadMatchesSection leadId={lead._id} onLeadUpdated={onUpdated} />}

        <Separator />

        {/* Chọn giai đoạn: ô to ≥ 44px, phím mũi tên chuyển qua lại (radiogroup) */}
        <section className="space-y-2">
          <h3 id={`stage-${lead._id}`} className={sectionTitle}>Giai đoạn</h3>
          <RadioGroupPrimitive.Root
            aria-labelledby={`stage-${lead._id}`}
            value={targetStage ?? lead.stage}
            onValueChange={(value) => pickStage(value as LeadStage)}
            disabled={busy}
            className="grid grid-cols-2 sm:grid-cols-5 gap-2"
          >
            {LEAD_STAGES.map((item) => (
              <RadioGroupPrimitive.Item
                key={item.key}
                value={item.key}
                className={`min-h-[44px] px-3 rounded-xl border text-sm font-semibold cursor-pointer transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.98] motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-60 ${
                  item.key === 'LOST' ? 'col-span-2 sm:col-span-1' : ''
                } ${(targetStage ?? lead.stage) === item.key ? `border-l-4 ${item.accent}` : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}
              >
                {item.label}
              </RadioGroupPrimitive.Item>
            ))}
          </RadioGroupPrimitive.Root>

          {targetStage && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-3 animate-in fade-in duration-200 motion-reduce:animate-none">
              {targetStage === 'VIEWING' ? (
                <AppointmentFields leadId={lead._id} value={appointment} onChange={setAppointment} />
              ) : targetStage === 'DEPOSITED' ? (
                <DepositApartmentPicker leadId={lead._id} value={deposit} onChange={setDeposit} />
              ) : (
                <Input autoFocus label="Lý do khách hủy / không hợp" placeholder="VD: Chê giá cao, đã thuê chỗ khác…" value={lostReason} onChange={(e) => setLostReason(e.target.value)} />
              )}
              <div className="flex gap-2">
                <Button className="flex-1" disabled={!canConfirm} loading={busy} onClick={() => changeStage(targetStage)}>Xác nhận</Button>
                <Button variant="outline" onClick={() => setTargetStage(null)}>Hủy</Button>
              </div>
            </div>
          )}
        </section>

        <Separator />

        {/* Ghi chú nhanh + dòng thời gian (mới nhất ở trên) */}
        <section className="space-y-2">
          <h3 className={sectionTitle}>Ghi chú</h3>
          <div className="flex gap-2">
            <Input
              wrapperClassName="flex-1"
              aria-label="Ghi chú nhanh"
              placeholder="VD: Khách muốn xem tối thứ 7..."
              value={note}
              maxLength={1000}
              onChange={(e) => setNote(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && note.trim() && !busy && addNote()}
            />
            <Button aria-label="Thêm ghi chú" icon={Send} loading={busy} disabled={!note.trim()} onClick={addNote} className="w-11 px-0" />
          </div>
          <ol className="max-h-64 overflow-y-auto border-l-2 border-slate-200 ml-1.5 pl-4 space-y-3">
            {lead.notes.map((item) => (
              <li key={item._id} className="relative">
                <span aria-hidden className={`absolute -left-[1.4rem] top-1.5 w-2.5 h-2.5 rounded-full ring-2 ring-white ${item.isSystem ? 'bg-slate-400' : 'bg-indigo-500'}`} />
                <time dateTime={item.createdAt} className="block text-xs text-slate-600">{formatDateTime(item.createdAt)}</time>
                <p className={item.isSystem ? 'text-sm text-slate-600 italic' : 'text-sm text-slate-800'}>{item.content}</p>
              </li>
            ))}
            {lead.notes.length === 0 && <li className="text-sm text-slate-600">Chưa có ghi chú.</li>}
          </ol>
        </section>

        <Separator />

        <Button variant="ghost" icon={Trash2} onClick={deleteLead} disabled={busy} className="text-rose-700 hover:bg-rose-50 hover:text-rose-800">
          Xóa khách
        </Button>
      </div>
    </BottomSheet>
  );
};
