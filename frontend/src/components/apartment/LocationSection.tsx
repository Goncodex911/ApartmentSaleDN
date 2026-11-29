import React, { lazy, Suspense, useState } from 'react';
import { Check, Crosshair, Link2 } from 'lucide-react';
import { Apartment, GeoPlace } from '../../api/apartmentApi.js';
import { OTHER_DISTRICTS, OTHER_ZONE, ZONES, Zone } from '../../utils/danang.js';
import { Field, FormSection, ToggleChip, inputClass, textOr } from './formFields.js';
import { AddressSearchField } from './AddressSearchField.js';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/shadcn/collapsible';

const LocationPicker = lazy(() => import('./LocationPicker.js').then((m) => ({ default: m.LocationPicker }))); // Leaflet chỉ tải khi mở

export interface LocationFormValues {
  street: string;
  houseNumber: string;
  mapUrl: string;
  ward: string;
  zone: Zone | '';
  district: string; // Chỉ dùng khi khu vực "Khác"
  buildingName: string; // Story 15.7
  pinned?: [number, number]; // Story 15.7: chỉ có khi vừa đặt ghim trong lần mở form này → gửi lên = vị trí chính xác
}

export const toLocationForm = (apartment?: Apartment | null): LocationFormValues => ({
  street: apartment?.location?.street || '',
  houseNumber: apartment?.location?.houseNumber || '',
  mapUrl: apartment?.location?.mapUrl || '',
  ward: apartment?.location?.ward || '',
  zone: apartment?.location?.zone || '', // Không chọn sẵn: tránh lưu nhầm khu vực
  district: apartment?.location?.district || '',
  buildingName: apartment?.location?.buildingName || '',
});

export const isLocationComplete = (form: LocationFormValues) =>
  Boolean(form.street.trim() && form.zone && (form.zone !== OTHER_ZONE || OTHER_DISTRICTS.includes(form.district)));

/**
 * Phần `location` của payload. Backend tự ghép địa chỉ nội bộ (số nhà + tên đường, Story 8.3)
 * và tự suy ra quận từ khu vực (Story 8.4) — chỉ gửi quận khi khu vực "Khác".
 */
export const fromLocationForm = (form: LocationFormValues, empty: null | undefined, city = 'Đà Nẵng') => ({
  street: form.street.trim(),
  houseNumber: textOr(form.houseNumber, empty),
  mapUrl: textOr(form.mapUrl, empty),
  ward: textOr(form.ward, empty),
  zone: form.zone,
  district: form.zone === OTHER_ZONE ? form.district : undefined,
  buildingName: textOr(form.buildingName, empty),
  coordinates: form.pinned, // Không gửi tọa độ cũ: chỉ ghim mới đặt mới thành vị trí chính xác
  city,
});

// Nhóm "Vị trí": khách chỉ thấy tên đường + khu vực; số nhà & link map chỉ nội bộ
// Story 21.2: tìm địa chỉ làm mặc định; link Google Maps thu gọn thành tùy chọn phụ
export const LocationSection: React.FC<{ value: LocationFormValues; onChange: (next: LocationFormValues) => void; saved?: Apartment['location']; missing?: boolean }> = ({ value, onChange, saved, missing = false }) => {
  const set = (patch: Partial<LocationFormValues>) => onChange({ ...value, ...patch });
  const [showLink, setShowLink] = useState(() => Boolean(value.mapUrl));
  const [picking, setPicking] = useState(false);
  const [pickerStart, setPickerStart] = useState<[number, number]>(); // Story 21.1: mở bản đồ lớn tại điểm gợi ý vừa chọn
  // Story 15.7: độ chính xác hiện có (căn cũ chưa có trường → có link Maps coi là chính xác)
  const exact = Boolean(value.pinned) || saved?.geoPrecision === 'EXACT' || (!saved?.geoPrecision && Boolean(saved?.mapUrl));

  // Story 21.1: chọn gợi ý → chỉ điền ô đang trống (không ghi đè ô người dùng đã gõ)
  const fillFromPlace = (place: GeoPlace, query: string) => {
    const patch: Partial<LocationFormValues> = {};
    if (!value.street.trim() && place.street) patch.street = place.street;
    if (!value.ward.trim() && place.ward) patch.ward = place.ward;
    if (!value.zone && place.zone && (ZONES as readonly string[]).includes(place.zone)) patch.zone = place.zone as Zone;
    if (place.source === 'GOOGLE_LINK') {
      patch.mapUrl = query;
      setShowLink(true);
    }
    set(patch);
  };

  return (
    <FormSection title="Vị trí">
      <AddressSearchField
        onPick={fillFromPlace}
        onConfirm={(pinned) => set({ pinned })}
        onAdjust={(start) => {
          setPickerStart(start);
          setPicking(true);
        }}
      />
      <div className="space-y-1">
        <span className="text-sm font-medium text-slate-700">
          Khu vực<span className="text-rose-600"> *</span>
        </span>
        <div role="radiogroup" aria-label="Khu vực" className="flex flex-wrap gap-2">
          {ZONES.map((zone) => (
            <ToggleChip key={zone} checked={value.zone === zone} onChange={() => set({ zone })}>
              {zone}
            </ToggleChip>
          ))}
        </div>
      </div>
      {value.zone === OTHER_ZONE && (
        <Field label="Quận" required>
          <select value={value.district} onChange={(e) => set({ district: e.target.value })} className={inputClass}>
            <option value="">Chọn quận</option>
            {OTHER_DISTRICTS.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </Field>
      )}
      <Field label="Tên đường" required missing={missing}>
        <input value={value.street} onChange={(e) => set({ street: e.target.value })} placeholder="Hoàng Kế Viêm" className={inputClass} />
      </Field>
      <div className="grid grid-cols-2 gap-3 items-end">
        <Field label="Số nhà / kiệt">
          <input value={value.houseNumber} onChange={(e) => set({ houseNumber: e.target.value })} placeholder="K12/4" autoComplete="off" className={inputClass} />
        </Field>
        <Field label="Phường">
          <input value={value.ward} onChange={(e) => set({ ward: e.target.value })} placeholder="Mỹ An" className={inputClass} />
        </Field>
      </div>
      <Field label="Tên tòa nhà / dự án">
        <input value={value.buildingName} onChange={(e) => set({ buildingName: e.target.value })} placeholder="VD: Monarchy, Hiyori" maxLength={100} className={inputClass} />
      </Field>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setPicking(true)}
          className="min-h-[44px] inline-flex items-center gap-1.5 px-4 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 active:bg-slate-100 transition-colors duration-100"
        >
          <Crosshair className="w-4 h-4" aria-hidden /> {exact ? 'Sửa vị trí trên bản đồ' : 'Đặt vị trí trên bản đồ'}
        </button>
        <span className={`inline-flex items-center gap-1 text-xs ${exact ? 'text-emerald-800' : 'text-amber-800'}`}>
          {exact ? <Check className="w-4 h-4" aria-hidden /> : null}
          {value.pinned ? 'Đã đặt vị trí chính xác' : exact ? 'Đã có vị trí chính xác' : 'Chưa có vị trí chính xác — nên đặt để bản đồ hiện đúng'}
        </span>
      </div>
      {/* Story 22.5: thu gọn ô nhập link Google Maps bằng shadcn Collapsible */}
      <Collapsible open={showLink} onOpenChange={setShowLink}>
        {!showLink && (
          <CollapsibleTrigger asChild>
            <button
              type="button"
              className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-medium text-indigo-700 hover:text-indigo-800 cursor-pointer"
            >
              <Link2 className="w-4 h-4" aria-hidden />
              Có sẵn link Google Maps?
            </button>
          </CollapsibleTrigger>
        )}
        <CollapsibleContent>
          <Field label="Link Google Maps (nội bộ)">
            <input
              type="url"
              inputMode="url"
              value={value.mapUrl}
              onChange={(e) => set({ mapUrl: e.target.value })}
              placeholder="https://maps.app.goo.gl/..."
              autoComplete="off"
              className={inputClass}
            />
          </Field>
        </CollapsibleContent>
      </Collapsible>
      <p className="-mt-1 text-xs text-slate-600">
        Trang gửi khách hiện địa chỉ đầy đủ và vị trí trên bản đồ. Link Google Maps chỉ Quản lý, CTV xem được.
      </p>
      {picking && (
        <Suspense fallback={null}>
          <LocationPicker
            initial={pickerStart || value.pinned || saved?.coordinates}
            onClose={() => {
              setPicking(false);
              setPickerStart(undefined);
            }}
            onConfirm={(pinned, info) => {
              const patch: Partial<LocationFormValues> = { pinned };
              if (!value.street.trim() && info?.street) patch.street = info.street;
              if (!value.zone && info?.zone) patch.zone = info.zone;
              if (!value.ward?.trim() && info?.ward) patch.ward = info.ward;
              // Story 20.4: định vị bằng link Google Maps dán trên bản đồ → lưu link cho nút Chỉ đường
              if (info?.mapUrl) {
                patch.mapUrl = info.mapUrl;
                setShowLink(true);
              }
              set(patch);
              setPicking(false);
              setPickerStart(undefined);
            }}
          />
        </Suspense>
      )}
    </FormSection>
  );
};
