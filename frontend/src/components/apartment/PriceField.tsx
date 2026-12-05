import React, { useState } from 'react';
import { formatPrice, isPriceSuspicious, parsePrice } from '../../utils/priceInput.js';
import { inputClass } from './formFields.js';

const STEP = 500_000;
const stepClass = 'flex-1 h-11 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 active:bg-slate-100 transition-colors duration-100';

/**
 * Story 29.4: ô giá thuê gõ tắt theo triệu ("16", "16,5", "16tr") hoặc gõ đủ ("16.000.000").
 * Hiện ngay số đầy đủ bên dưới để khỏi đếm số 0; cảnh báo giá bất thường. `value` / `onChange` là chuỗi số đồng
 * ("16000000", trống = chưa nhập) → form cũ vẫn dùng Number(value) như trước.
 */
export const PriceField: React.FC<{ value: string; onChange: (value: string) => void; placeholder?: string; autoFocus?: boolean; unit?: string }> = ({
  value,
  onChange,
  placeholder = 'VD 8 hoặc 8,5 (triệu)',
  autoFocus,
  unit = 'đ/tháng',
}) => {
  const [text, setText] = useState(() => formatPrice(Number(value)));
  const amount = Number(value);

  const type = (next: string) => {
    setText(next);
    onChange(String(parsePrice(next) ?? ''));
  };
  const step = (delta: number) => {
    const next = Math.max(0, amount + delta);
    setText(formatPrice(next));
    onChange(next > 0 ? String(next) : '');
  };

  return (
    <div className="space-y-1">
      <input type="text" inputMode="decimal" autoComplete="off" value={text} onChange={(e) => type(e.target.value)} placeholder={placeholder} autoFocus={autoFocus} className={inputClass} />
      {amount > 0 && <p className="text-sm font-semibold text-slate-900" aria-live="polite">= {formatPrice(amount)} {unit}</p>}
      {isPriceSuspicious(amount) && <p className="text-xs font-medium text-amber-800">Giá có vẻ sai — kiểm tra lại số 0</p>}
      <div className="flex gap-2">
        <button type="button" onClick={() => step(-STEP)} disabled={!(amount > 0)} className={`${stepClass} disabled:opacity-40`} aria-label="Giảm 500 nghìn">−500k</button>
        <button type="button" onClick={() => step(STEP)} className={stepClass} aria-label="Tăng 500 nghìn">+500k</button>
      </div>
    </div>
  );
};
