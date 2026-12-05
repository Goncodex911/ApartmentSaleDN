import React from 'react';
import { isUsdMismatch, suggestUsd } from '../../utils/priceInput.js';

/** Story 29.4: dưới ô Giá USD — ô trống thì gợi ý điền từ giá VNĐ; đã điền mà lệch > 30% thì cảnh báo. */
export const UsdHint: React.FC<{ usd: string; vnd: number; onFill: (usd: string) => void }> = ({ usd, vnd, onFill }) => {
  const suggested = suggestUsd(vnd);
  if (!(suggested > 0)) return null;
  if (!usd)
    return (
      <button type="button" onClick={() => onFill(String(suggested))} className="min-h-[44px] text-sm font-semibold text-indigo-700 hover:underline">
        ≈ ${suggested} — điền
      </button>
    );
  return isUsdMismatch(Number(usd), vnd) ? <p className="text-xs font-medium text-amber-800">USD không khớp giá VNĐ (≈ ${suggested})</p> : null;
};
