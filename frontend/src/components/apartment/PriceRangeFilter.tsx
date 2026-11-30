import React, { useEffect, useId, useState } from 'react';
import { PriceStats } from '../../api/apartmentApi.js';
import { Slider } from '../shadcn/slider.js';
import { tapFeedback } from '../../utils/haptics.js';
import { PRICE_MAX, PRICE_STEP, clampPrice, formatPrice, parsePrice } from '../../utils/priceInput.js';

const HAPTIC_MARK = 5_000_000; // Rung nhẹ mỗi khi kéo qua mốc tròn 5 triệu

interface PriceRangeFilterProps {
  min: number;
  max: number; // PRICE_MAX = "30 triệu+" (không giới hạn trên)
  onChange: (min: number, max: number) => void;
  stats: PriceStats | null;
  error: boolean;
}

const maxText = (max: number) => (max >= PRICE_MAX ? `${formatPrice(PRICE_MAX)}+` : formatPrice(max));
const valueText = (value: number) => (value >= PRICE_MAX ? 'Từ 30 triệu đồng trở lên' : `${(value / 1_000_000).toLocaleString('vi-VN')} triệu đồng`);

/** Ô Tối thiểu / Tối đa: gõ tự do (tự thêm dấu chấm), Enter / rời ô mới áp dụng. */
const PriceField: React.FC<{ label: string; text: string; onText: (t: string) => void; onCommit: () => void }> = ({ label, text, onText, onCommit }) => {
  const id = useId();
  return (
    <div className="flex-1 space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-slate-900">{label}</label>
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode="numeric"
          enterKeyHint="done"
          value={text}
          onChange={(e) => onText(/[a-zA-Zà-ỹ,]/.test(e.target.value) ? // Gõ tắt "8tr", "8,5" → giữ nguyên tới lúc áp dụng
            e.target.value : formatPrice(Number(e.target.value.replace(/\D/g, ''))))}
          onBlur={onCommit}
          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), onCommit())}
          className="w-full h-12 pl-3 pr-8 text-base tabular-nums bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-600 underline" aria-hidden>đ</span>
      </div>
    </div>
  );
};

/**
 * Story 25.6: "Giá mỗi tháng" — biểu đồ phân bố giá + thanh trượt 2 đầu + 2 ô số.
 * Kéo bám tay, ô số và màu cột đổi ngay trong lúc kéo (phản hồi liên tục, không đợi thả tay).
 */
export const PriceRangeFilter: React.FC<PriceRangeFilterProps> = ({ min, max, onChange, stats, error }) => {
  const [minText, setMinText] = useState(formatPrice(min));
  const [maxTextValue, setMaxText] = useState(maxText(max));
  // Giá trị đổi từ ngoài (kéo thanh trượt, Xóa lọc) → cập nhật ô số
  useEffect(() => setMinText(formatPrice(min)), [min]);
  useEffect(() => setMaxText(maxText(max)), [max]);

  const slide = ([nextMin, nextMax]: number[]) => {
    if (Math.floor(nextMin / HAPTIC_MARK) !== Math.floor(min / HAPTIC_MARK) || Math.floor(nextMax / HAPTIC_MARK) !== Math.floor(max / HAPTIC_MARK)) tapFeedback();
    onChange(nextMin, nextMax);
  };

  // Gõ xong: hiểu cách gõ tắt, chặn khung, tối thiểu > tối đa thì đổi chỗ; ô trống = bỏ giới hạn đầu đó
  const commit = () => {
    const a = clampPrice(parsePrice(minText) ?? 0);
    const b = clampPrice(parsePrice(maxTextValue) ?? PRICE_MAX);
    const [lowRaw, highRaw] = a <= b ? [a, b] : [b, a];
    // 2 đầu cách nhau ít nhất 1 bước và không vượt khung (gõ tối thiểu 30 triệu → 29,5 – 30 triệu+)
    const high = Math.min(PRICE_MAX, Math.max(highRaw, lowRaw + PRICE_STEP));
    const low = Math.min(lowRaw, high - PRICE_STEP);
    onChange(low, high);
    setMinText(formatPrice(low));
    setMaxText(maxText(high));
  };

  const peak = Math.max(1, ...(stats?.buckets || []));
  const inRange = (i: number) => (i + 1) * (stats?.bucketSize || 1_000_000) > min && (max >= PRICE_MAX || i * (stats?.bucketSize || 1_000_000) <= max);

  return (
    <section className="space-y-3" aria-labelledby="price-filter-title">
      <h3 id="price-filter-title" className="text-sm font-semibold text-slate-900">Giá mỗi tháng (VNĐ)</h3>
      {error ? null : !stats ? (
        <div className="space-y-3" aria-busy="true">
          <div className="h-4 w-3/4 rounded bg-slate-200 animate-pulse motion-reduce:animate-none" />
          <div className="h-16 rounded-lg bg-slate-100 animate-pulse motion-reduce:animate-none" />
        </div>
      ) : stats.count === 0 ? (
        <p className="text-sm text-slate-600">Chưa có căn phù hợp các lọc khác.</p>
      ) : (
        <>
          <p className="text-sm text-slate-600">
            Giá trung bình là <strong className="font-semibold text-brand-accent tabular-nums">{formatPrice(stats.average)} đ</strong> / tháng dựa trên{' '}
            <strong className="font-semibold text-slate-900 tabular-nums">{stats.count}</strong> căn
          </p>
          {/* Biểu đồ: px-3 = bán kính nút kéo → cột đầu / cuối thẳng hàng tâm 2 đầu thanh trượt */}
          <div className="flex items-end gap-[3px] h-16 px-3" aria-hidden>
            {stats.buckets.map((n, i) => (
              <span
                key={i}
                className={`flex-1 rounded-t-full transition-colors duration-fast ${inRange(i) ? 'bg-brand-accent' : 'bg-slate-300'}`}
                style={{ height: n ? `${Math.max(8, (n / peak) * 100)}%` : '2px' }}
              />
            ))}
          </div>
        </>
      )}
      <Slider
        min={0}
        max={PRICE_MAX}
        step={PRICE_STEP}
        minStepsBetweenThumbs={1}
        value={[min, max]}
        onValueChange={slide}
        thumbLabels={['Giá tối thiểu', 'Giá tối đa']}
        thumbValueText={valueText}
      />
      <div className="flex gap-3">
        <PriceField label="Tối thiểu" text={minText} onText={setMinText} onCommit={commit} />
        <PriceField label="Tối đa" text={maxTextValue} onText={setMaxText} onCommit={commit} />
      </div>
    </section>
  );
};
