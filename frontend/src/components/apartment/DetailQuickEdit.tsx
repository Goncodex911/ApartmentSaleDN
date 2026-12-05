import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Apartment, apartmentApi } from '../../api/apartmentApi.js';
import { reportApi } from '../../api/reportApi.js';
import { InlineEditable } from './InlineEditable.js';

/**
 * Story 30.1: Tiêu đề + SĐT chủ ở chi tiết căn — nhấp 2 lần để sửa.
 * Quản lý / Admin: lưu thẳng (không xóa cờ "Cần kiểm tra" của tin AI). CTV: gửi đề xuất cho Quản lý duyệt (ô SĐT để trống — không lộ số đã che).
 */
interface Props {
  apartment: Apartment;
  canManage: boolean;
  onChanged?: () => void; // Quản lý lưu xong → trang danh sách tải lại
}

function quickSaver({ apartment, canManage, onChanged }: Props) {
  return async (field: 'title' | 'ownerPhone', value: string) => {
    if (canManage) {
      await apartmentApi.quickUpdate(apartment._id, field === 'title' ? { title: value } : { ownerContact: { phone: value } });
      toast.success('Đã lưu');
      onChanged?.();
    } else {
      await reportApi.report(apartment._id, { reason: 'EDIT_SUGGESTION', suggestion: field === 'title' ? { title: value } : { ownerPhone: value } });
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
        await save('title', value);
        if (props.canManage) setTitle(value);
      }}
    >
      <h2 className="text-lg font-bold text-slate-900 leading-snug">{title}</h2>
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
        await save('ownerPhone', value);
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
