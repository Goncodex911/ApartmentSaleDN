// Story 25.6: khoảng giá thanh trượt — 0 … 30 triệu, bước 500 nghìn; đầu phải ở 30 triệu = "không giới hạn trên"
export const PRICE_MAX = 30_000_000;
export const PRICE_STEP = 500_000;

/** "10000000" → "10.000.000" (để trống khi 0 / không có). */
export const formatPrice = (value: number) => (value > 0 ? value.toLocaleString('vi-VN') : '');

/**
 * Chữ người dùng gõ → số đồng; hiểu cách gõ tắt: "8" / "8tr" / "8,5 triệu" → 8.000.000 / 8.500.000 (số < 1.000 hiểu là triệu).
 * Không có chữ số → null.
 */
export function parsePrice(text: string): number | null {
  const lower = text.toLowerCase().trim();
  const million = /tr|triệu|m\b/.test(lower);
  const digits = lower.replace(/(tr|triệu|m)\b.*$/, '').replace(/[^\d,.]/g, '');
  if (!/\d/.test(digits)) return null;
  // Có đơn vị triệu hoặc số nhỏ → dấu , / . là phần thập phân; ngược lại là dấu ngăn cách hàng nghìn
  const short = million || Number(digits.replace(/[.,]/g, '')) < 1_000;
  const value = short ? Number(digits.replace(',', '.')) * 1_000_000 : Number(digits.replace(/[.,]/g, ''));
  return Number.isFinite(value) ? Math.round(value) : null;
}

/** Đưa giá trị về khung hợp lệ, làm tròn theo bước thanh trượt. */
export const clampPrice = (value: number) => Math.min(PRICE_MAX, Math.max(0, Math.round(value / PRICE_STEP) * PRICE_STEP));

const million = (value: number) => `${(value / 1_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} triệu`;

/** Nhãn chip lọc: "8 – 15 triệu", "Từ 8 triệu", "Đến 15 triệu"; không lọc → ''. */
export function priceRangeLabel(min: number, max: number): string {
  const hasMax = max > 0 && max < PRICE_MAX;
  if (min > 0 && hasMax) return `${(min / 1_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} – ${million(max)}`;
  if (min > 0) return `Từ ${million(min)}`;
  return hasMax ? `Đến ${million(max)}` : '';
}

// Link cũ (trước Story 25.6) dùng mã khoảng giá cố định → đổi sang min / max
export const LEGACY_PRICE_RANGES: Record<string, [number, number]> = {
  under_5m: [0, 5_000_000],
  '5m_8m': [5_000_000, 8_000_000],
  '8m_12m': [8_000_000, 12_000_000],
  '12m_20m': [12_000_000, 20_000_000],
  above_20m: [20_000_000, 0],
  above_12m: [12_000_000, 0],
};

// Story 29.4: kiểm tra giá thuê khi nhập (cảnh báo, không chặn lưu)
export const USD_VND_RATE = 25_000; // Khớp mặc định USD_VND_RATE của backend
const SANE_MIN = 1_000_000;
const SANE_MAX = 200_000_000;

/** Giá / tháng ngoài khoảng 1 – 200 triệu → gần như chắc thừa / thiếu số 0. */
export const isPriceSuspicious = (vnd: number) => vnd > 0 && (vnd < SANE_MIN || vnd > SANE_MAX);

/** Giá VNĐ → USD gợi ý, làm tròn 10 USD. */
export const suggestUsd = (vnd: number, rate = USD_VND_RATE) => Math.round(vnd / rate / 10) * 10;

/** USD quy đổi lệch giá VNĐ quá 30% → nhiều khả năng gõ nhầm 1 trong 2 ô. */
export const isUsdMismatch = (usd: number, vnd: number, rate = USD_VND_RATE) => usd > 0 && vnd > 0 && Math.abs(usd * rate - vnd) / vnd > 0.3;
