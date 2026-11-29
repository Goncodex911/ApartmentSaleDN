import React from 'react';
import { X } from 'lucide-react';
import { ApartmentFilterValues, EMPTY_FILTERS } from '../../hooks/useApartmentSearch.js';
import { tapFeedback } from '../../utils/haptics.js';
import { activeChips } from './filterChips.js';

interface ActiveFilterChipsProps {
  filters: ApartmentFilterValues;
  query: string;
  aiSummary?: string;
  onApply: (next: ApartmentFilterValues) => void;
  onClearQuery: () => void;
}

/** Hàng chip bộ lọc đang bật (bấm × bỏ từng lọc) — dùng chung Bảng hàng & trang Bản đồ (Story 23.1). */
export const ActiveFilterChips: React.FC<ActiveFilterChipsProps> = ({ filters, query, aiSummary, onApply, onClearQuery }) => {
  const chips = activeChips(filters);
  if (!query && !chips.length) return null;
  return (
    <div className="flex gap-2 overflow-x-auto scrollbar-none -mx-4 px-4">
      {query && (
        <button type="button" onClick={onClearQuery} className="shrink-0 h-10 px-3 flex items-center gap-1 rounded-full bg-slate-200 text-sm text-slate-800">
          "{query}"{aiSummary && ` → ${aiSummary}`} <X className="w-3.5 h-3.5" aria-hidden />
        </button>
      )}
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={() => {
            tapFeedback();
            onApply({ ...filters, ...chip.clear });
          }}
          className="shrink-0 h-10 px-3 flex items-center gap-1 rounded-full bg-indigo-50 text-sm text-indigo-800"
        >
          {chip.label} <X className="w-3.5 h-3.5" aria-hidden />
        </button>
      ))}
      {chips.length > 1 && (
        <button type="button" onClick={() => onApply(EMPTY_FILTERS)} className="shrink-0 h-10 px-2 text-sm text-slate-600 underline">
          Xóa tất cả
        </button>
      )}
    </div>
  );
};
