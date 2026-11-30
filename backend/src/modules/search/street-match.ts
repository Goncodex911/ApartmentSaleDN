import { Apartment, buildStatusFilter } from '../apartments/apartment.model.js';
import { buildDiacriticRegex } from './slang.dictionary.js';
import { canonicalDistrict } from './district.js';
import { toSearchTokens, findPhrase } from './text-tokens.js';

const CACHE_MS = 60_000;
// Tên đường trùng hẳn tên quận / khu vực (thường là dữ liệu nhập nhầm ô) → để bộ phân tích hiểu là quận / khu vực như cũ
const ZONE_NAMES = ['my an', 'an hai', 'khue my', 'hoa xuan'];
const WORD_START = `(?:^|[\\s,.;:!?()/'"-])`;
const WORD_END = `(?=$|[\\s,.;:!?()/'"-])`;

let cache: { at: number; streets: string[] } | null = null;

/**
 * Story 25.1: danh sách tên đường đang có trong kho (căn chưa xóa), cache 60 giây trong bộ nhớ.
 * Căn ở đường mới tạo chưa vào cache thì vẫn tìm được qua bộ phân tích từ khóa cũ — chỉ chậm "khớp đúng đường" tối đa 60 giây.
 */
export async function getKnownStreets(): Promise<string[]> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.streets;
  const values = await Apartment.distinct('location.street', { deletedAt: null });
  const streets = values.filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
  cache = { at: Date.now(), streets };
  return streets;
}

// Bỏ chữ "Đường" / "Đ." đứng đầu tên đường đã lưu ("Đường An Thượng 26" ≡ "An Thượng 26")
const streetTokensOf = (street: string) => {
  const tokens = toSearchTokens(street);
  return ['duong', 'd', 'street'].includes(tokens[0]) ? tokens.slice(1) : tokens;
};

const isZoneOrDistrict = (tokens: string[]) => {
  const joined = tokens.join(' ');
  return ZONE_NAMES.includes(joined) || toSearchTokens(canonicalDistrict(joined) || '').join(' ') === joined;
};

/**
 * Tìm tên đường DÀI NHẤT trong kho nằm trọn trong câu gõ (so nguyên từ, không dấu; số là 1 từ riêng
 * → "an thuong 2" không khớp "An Thượng 26"). Trả tên đường + phần chữ còn lại để phân tích tiếp; không khớp → null.
 */
export function matchStreet(query: string, streets: string[]): { street: string; rest: string } | null {
  const tokens = toSearchTokens(query);
  let best: { street: string; size: number; at: [number, number] } | null = null;
  for (const street of streets) {
    const streetTokens = streetTokensOf(street);
    const size = streetTokens.join('').length; // Độ dài tên không dấu — tên dài hơn thắng ("nguyen van thoai" > "nguyen van")
    if (size < 3 || (best && size <= best.size) || isZoneOrDistrict(streetTokens)) continue;
    const at = findPhrase(tokens, streetTokens.join(' ')); // [vị trí từ đầu, số từ trong câu gõ] — nhận cả kiểu viết liền "anthuong26"
    if (at) best = { street, size, at };
  }
  if (!best) return null;
  const [start, length] = best.at;
  const rest = tokens.filter((_, i) => i < start || i >= start + length).join(' ');
  return { street: best.street, rest };
}

/** Điều kiện MongoDB: ô Tên đường hoặc địa chỉ (căn cũ) chứa nguyên cụm tên đường, có ranh giới từ, không phân biệt dấu. */
export function streetCondition(street: string) {
  const pattern = streetTokensOf(street).map(buildDiacriticRegex).join('[\\s.,-]+');
  const rx = new RegExp(`${WORD_START}${pattern}${WORD_END}`, 'i');
  return { $or: [{ 'location.street': rx }, { 'location.address': rx }] };
}

const countCache = new Map<string, { at: number; counts: { street: string; count: number }[] }>();

/**
 * Story 25.3: gợi ý tên đường có trong kho khi gõ ở ô tìm Bảng hàng — chỉ tên đường + số căn người dùng được xem
 * (CTV không đếm căn Đã thuê), không lộ số nhà / chủ nhà. Đếm 1 lần mỗi 60 giây theo vai trò, lọc chữ trong bộ nhớ.
 * Thứ tự: khớp đầu tên trước, rồi khớp đầu 1 từ bất kỳ; cùng nhóm thì đường nhiều căn trước.
 */
export async function suggestStreets(query: string, role?: string) {
  const key = role || 'guest';
  let entry = countCache.get(key);
  if (!entry || Date.now() - entry.at >= CACHE_MS) {
    const status = buildStatusFilter(undefined, role);
    const rows: { _id: string; count: number }[] = await Apartment.aggregate([
      { $match: { deletedAt: null, 'location.street': { $nin: [null, ''] }, ...(status && { status }) } },
      { $group: { _id: '$location.street', count: { $sum: 1 } } },
    ]);
    entry = { at: Date.now(), counts: rows.map((row) => ({ street: row._id, count: row.count })) };
    countCache.set(key, entry);
  }
  const typed = toSearchTokens(query).join(' ');
  return entry.counts
    .map((item) => {
      const name = streetTokensOf(item.street).join(' ');
      const rank = name.startsWith(typed) ? 0 : ` ${name}`.includes(` ${typed}`) ? 1 : -1;
      return { ...item, rank };
    })
    .filter((item) => item.rank >= 0)
    .sort((a, b) => a.rank - b.rank || b.count - a.count)
    .slice(0, 6)
    .map(({ street, count }) => ({ street, count }));
}
