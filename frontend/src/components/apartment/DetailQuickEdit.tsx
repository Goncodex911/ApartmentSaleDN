import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Apartment, QuickPatch, apartmentApi } from '../../api/apartmentApi.js';
import { Suggestion, reportApi } from '../../api/reportApi.js';
import { formatVnd } from '../../utils/format.js';
import { usdText } from '../../utils/apartmentLabels.js';
import { InlineEditable } from './InlineEditable.js';
import { PriceField } from './PriceField.js';
import { UsdHint } from './UsdHint.js';
import { inputClass } from './formFields.js';

/**
 * Story 30.1 / 31.3: Tiêu đề, Giá, SĐT chủ ở chi tiết căn — nhấp 2 lần để sửa.
 * Quản lý / Admin: lưu thẳng (không xóa cờ "Cần kiểm tra" của tin AI). CTV: gửi đề xuất cho Quản lý duyệt (ô SĐT để trống — không lộ số đã che).
 */
interface Props {
  apartment: Apartment;
  canManage: boolean;
  onChanged?: () => void; // Quản lý lưu xong → trang danh sách tải lại
}

function quickSaver({ apartment, canManage, onChanged }: Props) {
  return async (patch: QuickPatch, suggestion: Suggestion) => {
    if (canManage) {
      try {
        await apartmentApi.quickUpdate(apartment._id, patch, apartment.updatedAt);
      } catch (err: any) {
        if (err.response?.data?.code === 'APARTMENT_CHANGED') onChanged?.(); // Story 32.5: tải bản mới, ô sửa hiện lỗi từ máy chủ
        throw err;
      }
      toast.success('Đã lưu');
      onChanged?.();
    } else {
      await reportApi.report(apartment._id, { reason: 'EDIT_SUGGESTION', suggestion });
      toast.success('Đã gửi đề xuất cho Quản lý');
    }
  };
}

export const EditableTitle: React.FC<Props> = (props) => {
  const save = quickSaver(props);
  const [title, setTitle] = useState(props.apartment.title);
  useEffect(() => setTitle(props.apartment.title), [props.apartment.title]);
  return (
    <InlineEditable
      label="Tiêu đề"
      initialValue={title}
      suggest={!props.canManage}
      onSubmit={async (value) => {
        await save({ title: value }, { title: value });
        if (props.canManage) setTitle(value);
      }}
    >
      <h2 className="text-lg font-bold text-slate-900 leading-snug">{title}</h2>
    </InlineEditable>
  );
};

type PriceDraft = { price: string; usd: string };
const toText = (value?: number) => (value ? String(value) : '');

/** Story 31.3: giá thuê (ô gõ tắt theo triệu) + giá USD (gợi ý / đối chiếu từ giá VNĐ). */
export const EditablePrice: React.FC<Props> = (props) => {
  const save = quickSaver(props);
  const [shown, setShown] = useState({ price: props.apartment.price, usd: props.apartment.priceUsd });
  useEffect(() => setShown({ price: props.apartment.price, usd: props.apartment.priceUsd }), [props.apartment.price, props.apartment.priceUsd]);
  const initial: PriceDraft = { price: toText(shown.price), usd: toText(shown.usd) };

  const submit = async (draft: PriceDraft) => {
    const price = Number(draft.price);
    const usd = Number(draft.usd) > 0 ? Math.round(Number(draft.usd)) : undefined;
    // CTV chỉ gửi trường đã đổi (đề xuất không xóa được giá USD); Quản lý xóa trống ô USD = bỏ giá USD (null)
    const suggestion: Suggestion = { ...(draft.price !== initial.price && { price }), ...(usd && draft.usd !== initial.usd && { priceUsd: usd }) };
    if (!props.canManage && !Object.keys(suggestion).length) throw new Error('Đề xuất chỉ dùng để sửa giá, không xóa được giá USD');
    await save({ price, priceUsd: usd ?? null }, suggestion);
    if (props.canManage) setShown({ price, usd });
  };

  return (
    <InlineEditable<PriceDraft>
      label="Giá thuê"
      initialValue={initial}
      suggest={!props.canManage}
      canSubmit={(draft) => Number(draft.price) > 0}
      onSubmit={submit}
      renderEditor={(draft, setDraft) => (
        <div className="space-y-2">
          <PriceField value={draft.price} onChange={(price) => setDraft({ ...draft, price })} autoFocus />
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Giá USD (tùy chọn)</span>
            <input type="number" inputMode="numeric" min={0} value={draft.usd} onChange={(e) => setDraft({ ...draft, usd: e.target.value })} placeholder="660" className={inputClass} />
            <UsdHint usd={draft.usd} vnd={Number(draft.price)} onFill={(usd) => setDraft({ ...draft, usd })} />
          </label>
        </div>
      )}
    >
      <p className="text-2xl font-bold text-slate-900">
        {formatVnd(shown.price)}
        <span className="text-sm font-normal text-slate-500">/tháng</span>
        {shown.usd ? <span className="ml-2 text-base font-medium text-slate-500">{usdText(shown.usd)}</span> : null}
      </p>
    </InlineEditable>
  );
};

export const EditableOwner: React.FC<Props & { isCtv: boolean }> = ({ isCtv, ...props }) => {
  const save = quickSaver(props);
  const owner = props.apartment.ownerContact;
  const [phone, setPhone] = useState(owner?.phone ?? '');
  useEffect(() => setPhone(owner?.phone ?? ''), [owner?.phone]);
  return (
    <InlineEditable
      label="SĐT chủ"
      inputMode="tel"
      initialValue={props.canManage ? phone : ''}
      suggest={!props.canManage}
      onSubmit={async (value) => {
        await save({ ownerContact: { phone: value } }, { ownerPhone: value });
        if (props.canManage) setPhone(value);
      }}
    >
      {phone ? (
        <p className="text-sm text-slate-700">
          {[owner?.name, phone].filter(Boolean).join(' · ')}
          {isCtv && <span className="text-slate-500"> (đã ẩn số)</span>}
        </p>
      ) : (
        <p className="text-sm text-slate-600">{owner?.name && `${owner.name} · `}Chưa có SĐT chủ (Nguồn liên kết / Đang cập nhật)</p>
      )}
    </InlineEditable>
  );
};
