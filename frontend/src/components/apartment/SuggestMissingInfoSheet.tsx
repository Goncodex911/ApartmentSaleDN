import React, { lazy, Suspense, useState } from 'react';
import { Check } from 'lucide-react';
import { Apartment, GeoPlace } from '../../api/apartmentApi.js';
import { reportApi, Suggestion } from '../../api/reportApi.js';
import { BottomSheet } from '../layout/BottomSheet.js';
import { Button } from '../ui/Button.js';
import { fieldClass } from '../ui/Input.js';
import { OTHER_ZONE, PROPERTY_TYPES, ZONES } from '../../utils/danang.js';
import { Field, ToggleChip } from './formFields.js';
import { AddressSearchField } from './AddressSearchField.js';
import { RoomCountPicker } from './RoomCountPicker.js';
import { PriceField } from './PriceField.js';
import { UsdHint } from './UsdHint.js';

const LocationPicker = lazy(() => import('./LocationPicker.js').then((m) => ({ default: m.LocationPicker })));
const PICKABLE_ZONES = ZONES.filter((zone) => zone !== OTHER_ZONE); // "Khác" bắt chọn quận → để Quản lý tự nhập

/**
 * Story 21.7: CTV đề xuất thông tin còn thiếu (CTV không sửa được căn) — chỉ hiện ô của mã đang thiếu.
 * Quản lý duyệt ở trang Kiểm duyệt; toạ độ chỉ gửi khi CTV đã xác nhận ghim.
 */
export const SuggestMissingInfoSheet: React.FC<{ apartment: Apartment; onSent: () => void; onClose: () => void }> = ({ apartment, onSent, onClose }) => {
  const missing = apartment.missingFields || [];
  const [form, setForm] = useState({ street: '', zone: '', ward: '', propertyType: '', price: '', priceUsd: '', note: '' });
  const [bedrooms, setBedrooms] = useState<number | ''>('');
  const [pinned, setPinned] = useState<[number, number]>();
  const [pickerStart, setPickerStart] = useState<[number, number]>();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const set = (patch: Partial<typeof form>) => setForm((current) => ({ ...current, ...patch }));

  const fillFromPlace = (place: GeoPlace) =>
    setForm((current) => ({
      ...current,
      street: current.street || place.street || '',
      ward: current.ward || place.ward || '',
      zone: current.zone || (place.zone && (PICKABLE_ZONES as readonly string[]).includes(place.zone) ? place.zone : ''),
    }));

  // Chỉ gửi ô đã điền; số → number (máy chủ từ chối trường ngoài mã đang thiếu)
  const suggestion: Suggestion = Object.fromEntries(
    Object.entries({
      street: form.street.trim(),
      zone: form.zone,
      ward: form.ward.trim(),
      coordinates: pinned,
      propertyType: form.propertyType,
      bedrooms: form.propertyType === 'STUDIO' ? 0 : bedrooms === '' ? undefined : bedrooms,
      price: Number(form.price) > 0 ? Number(form.price) : undefined,
      priceUsd: Number(form.priceUsd) > 0 ? Number(form.priceUsd) : undefined,
    }).filter(([, value]) => value !== undefined && value !== '')
  );
  const canSend = Object.keys(suggestion).length > 0;

  const send = async () => {
    setSending(true);
    setError('');
    try {
      await reportApi.report(apartment._id, { reason: 'MISSING_INFO', suggestion, note: form.note.trim() || undefined });
      onSent();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không gửi được, vui lòng thử lại');
      setSending(false);
    }
  };

  return (
    <BottomSheet
      title="Đề xuất bổ sung thông tin"
      onClose={onClose}
      showClose
      footer={<Button className="w-full" size="lg" disabled={!canSend} loading={sending} onClick={send}>Gửi Quản lý duyệt</Button>}
    >
      <div className="px-4 pb-4 space-y-4">
        <p className="text-sm text-slate-600">Điền thông tin bạn biết chắc. Quản lý duyệt đúng → bạn được cộng 5 điểm tín nhiệm.</p>
        {error && <p role="alert" className="p-3 rounded-xl bg-rose-50 text-sm text-rose-700">{error}</p>}

        {missing.includes('ADDRESS') && (
          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-900">Địa chỉ</h3>
            <AddressSearchField onPick={fillFromPlace} onConfirm={setPinned} onAdjust={setPickerStart} />
            {pinned && (
              <p className="flex items-center gap-1 text-xs font-medium text-emerald-800">
                <Check className="w-4 h-4" aria-hidden /> Đã xác nhận vị trí trên bản đồ
              </p>
            )}
            <div role="radiogroup" aria-label="Khu vực" className="flex flex-wrap gap-2">
              {PICKABLE_ZONES.map((zone) => (
                <ToggleChip key={zone} checked={form.zone === zone} onChange={(on) => set({ zone: on ? zone : '' })}>{zone}</ToggleChip>
              ))}
            </div>
            <Field label="Tên đường">
              <input value={form.street} onChange={(e) => set({ street: e.target.value })} placeholder="Hoàng Kế Viêm" className={fieldClass} />
            </Field>
          </section>
        )}

        {missing.includes('TYPE') && (
          <section className="space-y-2">
            <Field label="Loại căn">
              <select value={form.propertyType} onChange={(e) => set({ propertyType: e.target.value })} className={fieldClass}>
                <option value="">Chọn loại căn</option>
                {PROPERTY_TYPES.map((type) => <option key={type.id} value={type.id}>{type.vi}</option>)}
              </select>
            </Field>
            {form.propertyType && form.propertyType !== 'STUDIO' && <RoomCountPicker label="Phòng ngủ" value={bedrooms} options={[1, 2, 3, 4, 5]} onChange={setBedrooms} />}
          </section>
        )}

        {missing.includes('PRICE') && (
          <div className="grid grid-cols-2 gap-3 items-start">
            <Field label="Giá thuê (đ/tháng)">
              <PriceField value={form.price} onChange={(price) => set({ price })} />
            </Field>
            <Field label="Hoặc giá USD">
              <input type="number" inputMode="numeric" min={0} value={form.priceUsd} onChange={(e) => set({ priceUsd: e.target.value })} placeholder="320" className={fieldClass} />
              <UsdHint usd={form.priceUsd} vnd={Number(form.price)} onFill={(priceUsd) => set({ priceUsd })} />
            </Field>
          </div>
        )}

        <label className="block space-y-1">
          <span className="text-sm font-medium text-slate-700">Ghi chú (tùy chọn)</span>
          <textarea value={form.note} onChange={(e) => set({ note: e.target.value.slice(0, 200) })} rows={2} placeholder="VD: Chủ nhà xác nhận qua Zalo chiều nay" className={`${fieldClass} h-auto py-2`} />
        </label>
      </div>

      {pickerStart && (
        <Suspense fallback={null}>
          <LocationPicker
            initial={pickerStart}
            onClose={() => setPickerStart(undefined)}
            onConfirm={(coordinates) => {
              setPinned(coordinates);
              setPickerStart(undefined);
            }}
          />
        </Suspense>
      )}
    </BottomSheet>
  );
};
