import { ADDRESS_PLACEHOLDER } from '../../utils/street.js';
import { Apartment, buildStatusFilter } from './apartment.model.js';

/** Story 21.4: thông tin quan trọng còn thiếu — thứ tự cố định để hiển thị "Thiếu: địa chỉ, loại căn, giá". */
export const MISSING_FIELDS = ['ADDRESS', 'TYPE', 'PRICE'] as const;
export type MissingField = (typeof MISSING_FIELDS)[number];

// AI không rõ loại căn → tạm "Căn hộ" + cờ cần kiểm tra với lý do này (gemini.service.ts)
const UNKNOWN_TYPE_REASON = 'Chưa rõ loại căn';
const blankAddress = (text?: string) => !text?.trim() || text.trim() === ADDRESS_PLACEHOLDER;

interface ApartmentLike {
  price?: number;
  priceUsd?: number;
  needsReview?: boolean;
  reviewReason?: string;
  location?: { street?: string; address?: string };
  attributes?: { propertyType?: string };
}

/**
 * - ADDRESS: không có tên đường và địa chỉ rỗng / chuỗi giữ chỗ "Đang cập nhật địa chỉ" (tin AI thiếu địa chỉ);
 * - TYPE: chưa có loại căn, hoặc AI đã đánh dấu "Chưa rõ loại căn" mà Quản lý chưa kiểm tra;
 * - PRICE: không có giá VNĐ lẫn giá USD.
 */
export function missingFields(apartment: ApartmentLike): MissingField[] {
  const missing: MissingField[] = [];
  if (blankAddress(apartment.location?.street) && blankAddress(apartment.location?.address)) missing.push('ADDRESS');
  if (!apartment.attributes?.propertyType || (apartment.needsReview && apartment.reviewReason?.startsWith(UNKNOWN_TYPE_REASON))) missing.push('TYPE');
  if (!(Number(apartment.price) > 0) && !(Number(apartment.priceUsd) > 0)) missing.push('PRICE');
  return missing;
}

/** Story 21.7: CTV chỉ được đề xuất đúng các trường thuộc mã đang thiếu của căn. */
export const SUGGESTION_KEYS: Record<MissingField, string[]> = {
  ADDRESS: ['street', 'zone', 'ward', 'coordinates'],
  TYPE: ['propertyType', 'bedrooms'],
  PRICE: ['price', 'priceUsd'],
};

/** Điều kiện MongoDB tương đương missingFields — từng mã riêng để đếm theo loại (21.6) và gộp $or cho bộ lọc. */
export const MISSING_CONDITIONS: Record<MissingField, Record<string, unknown>> = {
  ADDRESS: { 'location.street': { $in: [null, '', ADDRESS_PLACEHOLDER] }, 'location.address': { $in: [null, '', ADDRESS_PLACEHOLDER] } },
  TYPE: { $or: [{ 'attributes.propertyType': null }, { needsReview: true, reviewReason: { $regex: `^${UNKNOWN_TYPE_REASON}` } }] },
  PRICE: { price: { $not: { $gt: 0 } }, priceUsd: { $not: { $gt: 0 } } },
};
export const MISSING_INFO_FILTER = { $or: MISSING_FIELDS.map((field) => MISSING_CONDITIONS[field]) };

/** Đếm căn thiếu thông tin theo quyền xem trạng thái của vai trò (CTV không tính căn Đã thuê) — dải nhắc 21.4, tin hằng ngày 21.6. */
export async function countMissing(role?: string) {
  const statusFilter = buildStatusFilter(undefined, role);
  const base = statusFilter ? { status: statusFilter } : {};
  const [total, address, type, price] = await Promise.all(
    [MISSING_INFO_FILTER, ...MISSING_FIELDS.map((field) => MISSING_CONDITIONS[field])].map((condition) => Apartment.countDocuments({ ...base, ...condition }))
  );
  return { total, address, type, price };
}
