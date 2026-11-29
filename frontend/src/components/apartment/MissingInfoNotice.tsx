import React, { useEffect, useRef } from 'react';
import { AlertTriangle } from 'lucide-react';
import { MissingField } from '../../api/apartmentApi.js';
import { missingText } from '../../utils/apartmentLabels.js';

interface MissingInfoNoticeProps {
  fields: MissingField[];
  autoFocus: boolean;
}

/** Khung nhắc thông tin còn thiếu đầu form sửa (Story 21.5) và tự cuộn tới ô thiếu đầu tiên. */
export const MissingInfoNotice: React.FC<MissingInfoNoticeProps> = ({ fields, autoFocus }) => {
  const ref = useRef<HTMLDivElement>(null);

  // Chỉ chạy 1 lần khi mở form: cuộn tới ô thiếu đầu tiên (trừ khi có notice ưu tiên thêm ảnh)
  useEffect(() => {
    if (!autoFocus || !ref.current) return;
    const target = ref.current.closest('form')?.querySelector<HTMLElement>('[data-missing="true"]');
    if (!target) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    target.querySelector<HTMLElement>('input, select')?.focus({ preventScroll: true });
  }, []);

  if (!fields.length) return null;
  const summary = missingText(fields);

  return (
    <div
      ref={ref}
      role="status"
      className="flex items-start gap-2 p-3 rounded-xl border border-amber-200 bg-amber-50 text-sm font-medium text-amber-900"
    >
      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" aria-hidden />
      <span>Còn thiếu: {summary[0].toUpperCase() + summary.slice(1)}</span>
    </div>
  );
};
