import React from 'react';
import { fieldClass } from '../ui/Input.js';

// Chuẩn điện thoại (Story 8.1): chữ 16px, ô cao 44px — Story 12.1 gom về `fieldClass` của bộ thành phần dùng chung
export const inputClass = fieldClass;

/** Đánh dấu ô còn thiếu (Story 21.5): viền vàng + chữ "Cần bổ sung", giữ nguyên DOM bọc để không mất focus khi gõ. */
export const MissingFieldWrap: React.FC<{ missing?: boolean; children: React.ReactNode }> = ({ missing, children }) => (
  <div data-missing={missing ? 'true' : undefined}>
    <div className={missing ? 'flex rounded-xl ring-2 ring-amber-400' : undefined}>{children}</div>
    {missing && <p className="mt-1 text-xs font-medium text-amber-800">Cần bổ sung</p>}
  </div>
);

/** Nhãn + ô nhập; `required` thêm dấu * cho nhãn; `missing` đánh dấu ô cần bổ sung. */
export const Field: React.FC<{ label: string; required?: boolean; missing?: boolean; className?: string; children: React.ReactNode }> = ({
  label,
  required,
  missing,
  className = '',
  children,
}) => (
  <label className={`block space-y-1 ${className}`}>
    <span className="text-sm font-medium text-slate-700">
      {label}
      {required && <span className="text-rose-600"> *</span>}
    </span>
    {missing !== undefined ? <MissingFieldWrap missing={missing}>{children}</MissingFieldWrap> : children}
  </label>
);

/** Nhóm trường có tiêu đề. */
export const FormSection: React.FC<{ title: string; children: React.ReactNode; tone?: 'default' | 'private' }> = ({ title, children, tone = 'default' }) => (
  <section className={`space-y-3 ${tone === 'private' ? 'p-3 -mx-1 rounded-xl bg-amber-50' : ''}`}>
    <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
    {children}
  </section>
);

/** Chip bật/tắt (thay ô tick nhỏ): vùng bấm 44px. */
export const ToggleChip: React.FC<{ checked: boolean; onChange: (checked: boolean) => void; children: React.ReactNode }> = ({
  checked,
  onChange,
  children,
}) => (
  <button
    type="button"
    aria-pressed={checked}
    onClick={() => onChange(!checked)}
    // Story 24.5: chuyển màu + co 0.96 khi nhấn
    className={`min-h-[44px] px-4 rounded-full border text-sm cursor-pointer transition-[background-color,border-color,color,transform] duration-base ease-spring active:duration-fast active:scale-[0.96] motion-reduce:transform-none ${
      checked ? 'border-brand-accent bg-brand-accent text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
    }`}
  >
    {children}
  </button>
);

/** Chuỗi trong ô nhập → số; ô trống → `empty` (undefined khi tạo mới, null khi sửa để xóa giá trị cũ). */
export const numberOr = (value: string, empty: null | undefined) => (value.trim() === '' ? empty : Number(value));
export const textOr = (value: string, empty: null | undefined) => value.trim() || empty;
