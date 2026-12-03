import React, { useState } from 'react';
import * as RadioGroupPrimitive from '@radix-ui/react-radio-group';
import { ChevronDown } from 'lucide-react';
import { Lead, LeadAmenity, LeadRequirements, leadApi } from '../../api/leadApi.js';
import { ToggleChip } from '../apartment/formFields.js';
import { OTHER_ZONE, PROPERTY_TYPES, ZONES } from '../../utils/danang.js';
import { BottomSheet } from '../layout/BottomSheet.js';
import { Button } from '../ui/Button.js';
import { Input, Textarea } from '../ui/Input.js';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/shadcn/collapsible';
import { isVnPhone } from './leadStages.js';

interface LeadFormModalProps {
  lead?: Lead; // Có = sửa thông tin khách (Story 27.1)
  onClose: () => void;
  onSaved: (lead: Lead) => void;
}

const LEAD_ZONES = ZONES.filter((zone) => zone !== OTHER_ZONE);
const ROOMS = [
  { value: 0, label: 'Studio' },
  { value: 1, label: '1PN' },
  { value: 2, label: '2PN' },
  { value: 3, label: '3PN+' },
];
const LEAD_AMENITY_OPTIONS: { key: LeadAmenity; label: string }[] = [
  { key: 'pool', label: 'Hồ bơi' },
  { key: 'allowPets', label: 'Nuôi thú cưng' },
  { key: 'privateWasher', label: 'Máy giặt riêng' },
  { key: 'elevator', label: 'Thang máy' },
];
const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((value) => value !== item) : [...list, item]);

const Group: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <fieldset className="space-y-1.5">
    <legend className="text-sm font-medium text-slate-700">{label}</legend>
    <div className="flex flex-wrap gap-2">{children}</div>
  </fieldset>
);

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="space-y-3">
    <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">{title}</h3>
    {children}
  </section>
);

/**
 * Thêm / sửa khách & nhu cầu tìm phòng (Story 6.1 → 11.1 → 28.1 AC5): 2 nhóm "Liên hệ" và "Nhu cầu", ô có nhãn,
 * SĐT kiểm tra ngay khi rời ô; tiện ích bắt buộc, loại hình, ngày dọn vào nằm trong "Thêm tiêu chí".
 */
export const LeadFormModal: React.FC<LeadFormModalProps> = ({ lead, onClose, onSaved }) => {
  const saved = lead?.requirements;
  const [name, setName] = useState(lead?.name ?? '');
  const [phone, setPhone] = useState(lead?.phone ?? '');
  const [phoneError, setPhoneError] = useState('');
  const [zones, setZones] = useState<string[]>(saved?.zones ?? []);
  const [currency, setCurrency] = useState<'VND' | 'USD'>(saved?.budgetCurrency ?? 'VND');
  // VNĐ hiển thị theo triệu như lúc nhập
  const [budget, setBudget] = useState(saved?.maxBudget ? String(currency === 'VND' ? saved.maxBudget / 1_000_000 : saved.maxBudget) : '');
  const [bedrooms, setBedrooms] = useState<number | undefined>(saved?.bedrooms);
  const [amenities, setAmenities] = useState<LeadAmenity[]>(saved?.amenities ?? []);
  const [propertyTypes, setPropertyTypes] = useState<string[]>(saved?.propertyTypes ?? []);
  const [moveInDate, setMoveInDate] = useState(saved?.moveInDate ?? '');
  const [note, setNote] = useState('');
  // Đang sửa khách có sẵn tiêu chí phụ → mở sẵn để thấy
  const [showMore, setShowMore] = useState(Boolean(saved?.amenities?.length || saved?.propertyTypes?.length || saved?.moveInDate));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const checkPhone = () => setPhoneError(phone.trim() && !isVnPhone(phone) ? 'Số điện thoại chưa đúng (VD: 0905 123 456)' : '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phone.trim() && !isVnPhone(phone)) return checkPhone();
    setSaving(true);
    setError('');
    try {
      const amount = Number(budget.replace(',', '.'));
      // VNĐ nhập theo triệu (7.5 → 7.500.000), USD nhập đúng số tiền
      const maxBudget = amount > 0 ? Math.round(currency === 'VND' ? amount * 1_000_000 : amount) : undefined;
      const requirements: Partial<LeadRequirements> = {
        ...(lead ? {} : { districts: [] }), // Sửa khách: giữ khu vực gõ tay cũ
        zones,
        maxBudget,
        budgetCurrency: maxBudget ? currency : undefined,
        bedrooms,
        amenities,
        propertyTypes,
        moveInDate: moveInDate || undefined,
      };
      onSaved(
        lead
          ? await leadApi.update(lead._id, { name: name.trim(), phone: phone.trim(), requirements })
          : await leadApi.create({ name: name.trim(), phone: phone.trim() || undefined, requirements, note: note.trim() || undefined })
      );
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không lưu được khách, vui lòng thử lại');
    } finally {
      setSaving(false);
    }
  };

  return (
    // Story 12.3: bảng trượt dùng chung; nút Lưu ghim đáy nằm ngoài <form> nên gắn qua thuộc tính form="lead-form"
    <BottomSheet
      title={lead ? 'Sửa thông tin khách' : 'Thêm khách hàng'}
      onClose={onClose}
      snapPoints={[0.9]}
      showClose
      footer={<Button type="submit" form="lead-form" size="lg" className="w-full" loading={saving} disabled={!name.trim()}>Lưu khách</Button>}
    >
      <form id="lead-form" onSubmit={handleSubmit} noValidate className="space-y-5 text-sm">
        {error && <p role="alert" className="p-3 rounded-xl bg-rose-50 text-rose-700 text-sm">{error}</p>}

        <Section title="Liên hệ">
          <Input label="Tên khách *" required autoFocus autoComplete="off" placeholder="VD: Chị Lan" value={name} onChange={(e) => setName(e.target.value)} />
          <Input
            label="Số điện thoại"
            type="tel"
            inputMode="tel"
            autoComplete="off"
            placeholder="VD: 0905 123 456"
            value={phone}
            error={phoneError}
            onChange={(e) => {
              setPhone(e.target.value);
              if (phoneError) setPhoneError(''); // Đang sửa → bỏ báo lỗi cũ, kiểm tra lại khi rời ô
            }}
            onBlur={checkPhone}
          />
        </Section>

        <Section title="Nhu cầu">
          <Group label="Khu vực mong muốn">
            {LEAD_ZONES.map((zone) => (
              <ToggleChip key={zone} checked={zones.includes(zone)} onChange={() => setZones((list) => toggle(list, zone))}>{zone}</ToggleChip>
            ))}
          </Group>

          <div className="space-y-1">
            <label htmlFor="lead-budget" className="block text-sm font-medium text-slate-700">Ngân sách tối đa / tháng</label>
            <div className="flex gap-2">
              <Input
                id="lead-budget"
                wrapperClassName="flex-1"
                type="number"
                min="0"
                step={currency === 'VND' ? '0.1' : '10'}
                inputMode="decimal"
                placeholder={currency === 'VND' ? 'VD: 7.5 (triệu)' : 'VD: 500'}
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
              />
              {/* Chọn đơn vị dạng nút chia đôi (segmented) — radiogroup: phím mũi tên đổi qua lại */}
              <RadioGroupPrimitive.Root
                aria-label="Đơn vị tiền"
                value={currency}
                onValueChange={(value) => setCurrency(value as 'VND' | 'USD')}
                className="flex shrink-0 p-1 rounded-xl bg-slate-100"
              >
                {(['VND', 'USD'] as const).map((unit) => (
                  <RadioGroupPrimitive.Item
                    key={unit}
                    value={unit}
                    className="h-9 px-3 rounded-lg text-sm font-semibold text-slate-600 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 data-[state=checked]:bg-white data-[state=checked]:text-indigo-800 data-[state=checked]:shadow-sm"
                  >
                    {unit === 'VND' ? 'Triệu đ' : 'USD'}
                  </RadioGroupPrimitive.Item>
                ))}
              </RadioGroupPrimitive.Root>
            </div>
          </div>

          <Group label="Số phòng ngủ">
            {ROOMS.map((room) => (
              <ToggleChip key={room.value} checked={bedrooms === room.value} onChange={(on) => setBedrooms(on ? room.value : undefined)}>{room.label}</ToggleChip>
            ))}
          </Group>

          <Collapsible open={showMore} onOpenChange={setShowMore}>
            <CollapsibleTrigger className="group h-11 flex items-center gap-1 text-sm font-semibold text-indigo-800 cursor-pointer">
              Thêm tiêu chí
              <ChevronDown className="w-4 h-4 transition-transform duration-200 group-data-[state=open]:rotate-180 motion-reduce:transition-none" aria-hidden />
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-3 pt-1">
              <Group label="Tiện ích bắt buộc">
                {LEAD_AMENITY_OPTIONS.map((item) => (
                  <ToggleChip key={item.key} checked={amenities.includes(item.key)} onChange={() => setAmenities((list) => toggle(list, item.key))}>{item.label}</ToggleChip>
                ))}
              </Group>
              <Group label="Loại hình">
                {PROPERTY_TYPES.map((type) => (
                  <ToggleChip key={type.id} checked={propertyTypes.includes(type.id)} onChange={() => setPropertyTypes((list) => toggle(list, type.id))}>{type.vi}</ToggleChip>
                ))}
              </Group>
              <Input label="Ngày dự kiến dọn vào" type="date" value={moveInDate} onChange={(e) => setMoveInDate(e.target.value)} />
              {!lead && <Textarea label="Ghi chú đầu tiên" rows={2} placeholder="VD: Khách đi làm ca tối, cần chỗ yên tĩnh" value={note} onChange={(e) => setNote(e.target.value)} />}
            </CollapsibleContent>
          </Collapsible>
        </Section>
      </form>
    </BottomSheet>
  );
};
