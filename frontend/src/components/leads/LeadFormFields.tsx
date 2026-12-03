import React from 'react';
import { Check, ChevronDown, Phone, User } from 'lucide-react';
import { ToggleChip } from '../apartment/formFields.js';
import { OTHER_ZONE, PROPERTY_TYPES, ZONES } from '../../utils/danang.js';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/shadcn/collapsible';
import { BUDGET_PRESETS, Currency, LeadDraft, toggleItem } from './leadForm.js';
import { LeadAmenity } from '../../api/leadApi.js';
import { isVnPhone } from './leadStages.js';

const LEAD_ZONES = ZONES.filter((zone) => zone !== OTHER_ZONE);
const ROOMS = [
  { value: 0, label: 'Studio' },
  { value: 1, label: '1PN' },
  { value: 2, label: '2PN' },
  { value: 3, label: '3PN+' },
];
const AMENITIES: { key: LeadAmenity; label: string }[] = [
  { key: 'pool', label: 'Hồ bơi' },
  { key: 'allowPets', label: 'Nuôi thú cưng' },
  { key: 'privateWasher', label: 'Máy giặt riêng' },
  { key: 'elevator', label: 'Thang máy' },
];

// Ô nhập không viền nằm trong khối trắng (kiểu form iOS) — chữ 16px trên điện thoại để iPhone không tự phóng to
const rowInput = 'flex-1 min-w-0 h-12 bg-transparent text-base text-slate-900 placeholder:text-slate-500 focus:outline-none';
const pressable = 'cursor-pointer transition-[background-color,border-color,color,transform] duration-100 active:scale-[0.97] motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40';
const segment = (on: boolean) =>
  `${pressable} rounded-lg text-sm font-semibold ${on ? 'bg-white text-indigo-800 shadow-sm' : 'text-slate-700 hover:text-slate-900'}`;

/** Nhóm kiểu "inset grouped": tiêu đề nhỏ phía trên + khối trắng bo góc. */
const Group: React.FC<{ title: string; id?: string; children: React.ReactNode; className?: string }> = ({ title, id, children, className = 'p-4 space-y-3' }) => (
  <section aria-labelledby={id} className="space-y-1.5">
    <h2 id={id} className="px-4 text-xs font-semibold uppercase tracking-wide text-slate-600">{title}</h2>
    <div className={`rounded-2xl bg-white border border-slate-200/80 ${className}`}>{children}</div>
  </section>
);

interface LeadFormFieldsProps {
  draft: LeadDraft;
  onChange: (patch: Partial<LeadDraft>) => void;
  isEdit: boolean;
  errors: { name?: string; phone?: string };
  onErrors: (errors: { name?: string; phone?: string }) => void;
  nameRef: React.RefObject<HTMLInputElement>;
}

/** Các nhóm trường của trang Thêm / Sửa khách (Story 28.2 AC3, AC4). */
export const LeadFormFields: React.FC<LeadFormFieldsProps> = ({ draft, onChange, isEdit, errors, onErrors, nameRef }) => {
  const phoneRef = React.useRef<HTMLInputElement>(null);
  const [showMore, setShowMore] = React.useState(Boolean(draft.amenities.length || draft.propertyTypes.length || draft.moveInDate));
  const errorText = errors.name || errors.phone;

  return (
    <div className="space-y-6">
      <Group title="Liên hệ" id="lead-contact" className="divide-y divide-slate-200">
        <label className="flex items-center gap-3 px-4 first:rounded-t-2xl last:rounded-b-2xl transition-colors focus-within:bg-indigo-50/60">
          <User className="w-5 h-5 shrink-0 text-slate-500" aria-hidden />
          <span className="sr-only">Tên khách (bắt buộc)</span>
          <input
            ref={nameRef}
            value={draft.name}
            placeholder="Tên khách *"
            autoComplete="off"
            enterKeyHint="next"
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errorText ? 'lead-contact-error' : undefined}
            onChange={(e) => {
              onChange({ name: e.target.value });
              if (errors.name) onErrors({ ...errors, name: undefined });
            }}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              e.preventDefault(); // Enter ở ô Tên → sang ô SĐT, chưa lưu
              phoneRef.current?.focus();
            }}
            className={rowInput}
          />
        </label>
        <label className="flex items-center gap-3 px-4 first:rounded-t-2xl last:rounded-b-2xl transition-colors focus-within:bg-indigo-50/60">
          <Phone className="w-5 h-5 shrink-0 text-slate-500" aria-hidden />
          <span className="sr-only">Số điện thoại</span>
          <input
            ref={phoneRef}
            type="tel"
            inputMode="tel"
            value={draft.phone}
            placeholder="Số điện thoại"
            autoComplete="off"
            aria-invalid={errors.phone ? true : undefined}
            aria-describedby={errorText ? 'lead-contact-error' : undefined}
            onChange={(e) => {
              onChange({ phone: e.target.value });
              if (errors.phone) onErrors({ ...errors, phone: undefined });
            }}
            onBlur={() => onErrors({ ...errors, phone: draft.phone.trim() && !isVnPhone(draft.phone) ? 'Số điện thoại chưa đúng (VD: 0905 123 456)' : undefined })}
            className={rowInput}
          />
        </label>
      </Group>
      {errorText && (
        <p id="lead-contact-error" role="alert" className="-mt-4 px-4 text-sm text-rose-700">
          {[errors.name, errors.phone].filter(Boolean).join(' · ')}
        </p>
      )}

      <Group title="Khu vực mong muốn">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {LEAD_ZONES.map((zone) => {
            const on = draft.zones.includes(zone);
            return (
              <button
                key={zone}
                type="button"
                aria-pressed={on}
                onClick={() => onChange({ zones: toggleItem(draft.zones, zone) })}
                className={`${pressable} min-h-[44px] px-3 rounded-xl border text-sm flex items-center justify-center gap-1.5 ${
                  on ? 'border-indigo-600 bg-indigo-50 text-indigo-800 font-semibold' : 'border-slate-200 text-slate-700 hover:border-slate-300'
                }`}
              >
                {on && <Check className="w-4 h-4 shrink-0" aria-hidden />}
                <span className="truncate">{zone}</span>
              </button>
            );
          })}
        </div>
      </Group>

      <Group title="Ngân sách & phòng">
        <div className="space-y-2">
          <label htmlFor="lead-budget" className="block text-sm font-medium text-slate-700">Ngân sách tối đa / tháng</label>
          <div className="flex gap-2">
            <input
              id="lead-budget"
              type="number"
              min="0"
              step={draft.currency === 'VND' ? '0.1' : '10'}
              inputMode="decimal"
              placeholder={draft.currency === 'VND' ? 'VD: 7.5' : 'VD: 500'}
              value={draft.budget}
              onChange={(e) => onChange({ budget: e.target.value })}
              className="flex-1 min-w-0 h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-base text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
            />
            <div role="group" aria-label="Đơn vị tiền" className="grid grid-cols-2 shrink-0 p-1 rounded-xl bg-slate-100">
              {(['VND', 'USD'] as Currency[]).map((unit) => (
                <button key={unit} type="button" aria-pressed={draft.currency === unit} onClick={() => onChange({ currency: unit })} className={`${segment(draft.currency === unit)} px-3 min-h-[36px]`}>
                  {unit === 'VND' ? 'Triệu đ' : 'USD'}
                </button>
              ))}
            </div>
          </div>
          <div role="group" aria-label="Chọn nhanh ngân sách" className="flex gap-2">
            {BUDGET_PRESETS[draft.currency].map((value) => {
              const on = Number(draft.budget) === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onChange({ budget: on ? '' : String(value) })}
                  className={`${pressable} flex-1 min-h-[44px] rounded-full border text-sm tabular-nums ${on ? 'border-indigo-600 bg-indigo-50 text-indigo-800 font-semibold' : 'border-slate-200 text-slate-700'}`}
                >
                  {draft.currency === 'VND' ? `${value}tr` : `$${value}`}
                </button>
              );
            })}
          </div>
        </div>
        <div className="space-y-2">
          <p id="lead-rooms" className="text-sm font-medium text-slate-700">Số phòng ngủ</p>
          <div role="group" aria-labelledby="lead-rooms" className="grid grid-cols-4 p-1 rounded-xl bg-slate-100">
            {ROOMS.map((room) => (
              <button
                key={room.value}
                type="button"
                aria-pressed={draft.bedrooms === room.value}
                onClick={() => onChange({ bedrooms: draft.bedrooms === room.value ? undefined : room.value })} // Chạm lại = bỏ chọn
                className={`${segment(draft.bedrooms === room.value)} min-h-[44px]`}
              >
                {room.label}
              </button>
            ))}
          </div>
        </div>
      </Group>

      <Collapsible open={showMore} onOpenChange={setShowMore} className="space-y-1.5">
        <CollapsibleTrigger className={`${pressable} group w-full min-h-[44px] px-4 flex items-center justify-between rounded-2xl bg-white border border-slate-200/80 text-sm font-semibold text-indigo-800`}>
          Thêm tiêu chí (tiện ích, loại hình, ngày dọn vào)
          <ChevronDown className="w-5 h-5 transition-transform duration-200 group-data-[state=open]:rotate-180 motion-reduce:transition-none" aria-hidden />
        </CollapsibleTrigger>
        <CollapsibleContent className="rounded-2xl bg-white border border-slate-200/80 p-4 space-y-4">
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-slate-700">Tiện ích bắt buộc</legend>
            <div className="flex flex-wrap gap-2">
              {AMENITIES.map((item) => (
                <ToggleChip key={item.key} checked={draft.amenities.includes(item.key)} onChange={() => onChange({ amenities: toggleItem(draft.amenities, item.key) })}>
                  {item.label}
                </ToggleChip>
              ))}
            </div>
          </fieldset>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-slate-700">Loại hình</legend>
            <div className="flex flex-wrap gap-2">
              {PROPERTY_TYPES.map((type) => (
                <ToggleChip key={type.id} checked={draft.propertyTypes.includes(type.id)} onChange={() => onChange({ propertyTypes: toggleItem(draft.propertyTypes, type.id) })}>
                  {type.vi}
                </ToggleChip>
              ))}
            </div>
          </fieldset>
          <label className="block space-y-1">
            <span className="block text-sm font-medium text-slate-700">Ngày dự kiến dọn vào</span>
            <input type="date" value={draft.moveInDate} onChange={(e) => onChange({ moveInDate: e.target.value })} className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-base text-slate-900 focus:outline-none focus:border-ring focus:ring-2 focus:ring-ring/20" />
          </label>
        </CollapsibleContent>
      </Collapsible>

      {!isEdit && (
        <Group title="Ghi chú đầu tiên" className="p-0">
          <label htmlFor="lead-note" className="sr-only">Ghi chú đầu tiên</label>
          <textarea
            id="lead-note"
            rows={3}
            maxLength={1000}
            value={draft.note}
            placeholder="VD: Khách đi làm ca tối, cần chỗ yên tĩnh"
            onChange={(e) => onChange({ note: e.target.value })}
            className="block w-full px-4 py-3 rounded-2xl bg-transparent text-base text-slate-900 placeholder:text-slate-500 resize-none focus:outline-none focus:ring-2 focus:ring-ring/30"
          />
        </Group>
      )}
    </div>
  );
};
