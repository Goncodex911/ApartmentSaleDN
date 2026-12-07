import { Apartment, IncludedService } from '../api/apartmentApi.js';
import { OTHER_ZONE, propertyTypeLabel } from './danang.js';
import { amenityLabels } from './amenities.js';

// Dữ liệu tối thiểu để mô tả căn bằng tiếng Anh — dùng được cho cả Apartment (CTV) và PublicListing (trang khách)
export type ListingInfo = Pick<Apartment, 'price' | 'priceUsd' | 'minLeaseMonths' | 'status' | 'availableDate' | 'fees'> & {
  includedServices?: IncludedService[];
  attributes: Apartment['attributes'];
  location: { street?: string; zone?: string; ward?: string; district: string; city: string };
};

/** Bỏ dấu cho khách nước ngoài dễ đọc: "Ngũ Hành Sơn" → "Ngu Hanh Son". */
export const toAscii = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');

export const formatVndEn = (value?: number) => `${new Intl.NumberFormat('en-US').format(value || 0)} VND`;

export const placeEn = ({ location }: Pick<ListingInfo, 'location'>) => {
  // Story 8.4: khu vực theo cách gọi của khách; căn cũ / khu "Khác" → phường, quận
  if (location.zone && location.zone !== OTHER_ZONE) return toAscii(location.zone);
  const places = [location.ward, location.district === 'Chưa rõ' ? '' : location.district].filter(Boolean) as string[];
  return (places.length ? places : [location.city]).map(toAscii).join(', ');
};

/** Dòng địa chỉ gửi khách: tên đường (không số nhà — Story 8.3) + phường, quận, thành phố. */
export const addressEn = (listing: Pick<ListingInfo, 'location'>) =>
  [listing.location.street && toAscii(listing.location.street), placeEn(listing), toAscii(listing.location.city)].filter(Boolean).join(', ');

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;
export const bedroomsEn = (bedrooms: number) => (bedrooms === 0 ? 'Studio' : plural(bedrooms, 'bedroom'));
export const minStayEn = (months: number) => plural(months, 'month');
export const dateEn = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

/** Tiêu đề tiếng Anh tự sinh (tiêu đề gốc do AI viết tiếng Việt): "2BR Apartment for rent – My An, Ngu Hanh Son". */
export const headlineEn = ({ attributes, ...listing }: Pick<ListingInfo, 'attributes' | 'location'>) => {
  const type = propertyTypeLabel(attributes.propertyType, 'en') || 'Apartment';
  const isStudio = attributes.propertyType === 'STUDIO' || attributes.bedrooms === 0;
  return `${isStudio ? 'Studio' : `${attributes.bedrooms}BR ${type}`} for rent – ${placeEn(listing)}`;
};

// Từ tiếng Việt (sau khi tách dấu NFD): có đ hoặc dấu phụ / dấu thanh (ă â ê ô ơ ư, sắc huyền hỏi ngã nặng)
const VIETNAMESE_WORD = /đ|[\u0300-\u036f]/i;

/**
 * Tiêu đề gửi khách / trang khách bản tiếng Anh: GIỮ NGUYÊN tiêu đề trong hệ thống nếu tiêu đề viết tiếng Anh
 * (VD "Brand-New 1BR apartment in Khue My"); bỏ dấu tên riêng cho khách nước ngoài dễ đọc.
 * Tiêu đề tiếng Việt (quá nửa số từ có dấu, VD "Cho thuê căn 2PN Mỹ An") → tiêu đề tiếng Anh tự sinh như cũ.
 */
export const titleEn = (listing: Pick<ListingInfo, 'attributes' | 'location'> & { title?: string }) => {
  const title = listing.title?.trim() || '';
  const words = title.normalize('NFD').split(/\s+/).filter(Boolean);
  const vietnamese = words.filter((word) => VIETNAMESE_WORD.test(word)).length;
  return title && vietnamese * 2 <= words.length ? toAscii(title) : headlineEn(listing);
};

export const FURNISHING_EN: Record<Apartment['attributes']['furnishing'], string> = {
  FULL: 'Fully furnished',
  BASIC: 'Basic furniture',
  EMPTY: 'Unfurnished',
};

const beachEn = (meters: number) => (meters < 1000 ? `${meters}m` : `${(meters / 1000).toFixed(1).replace('.0', '')}km`);

/** Tiện ích tiếng Anh: khoảng cách biển (khách hỏi đầu tiên) + danh mục tiện ích chung (Story 8.5). */
export function amenitiesEn(listing: Pick<ListingInfo, 'attributes' | 'includedServices'>): string[] {
  const beach = listing.attributes.distanceToBeachM;
  return [...(beach != null ? [`${beachEn(beach)} to the beach`] : []), ...amenityLabels(listing)];
}

export function feesEn({ fees }: Pick<ListingInfo, 'fees'>): string[] {
  return [
    fees?.electricity && `Electricity ${formatVndEn(fees.electricity)}/kWh`,
    fees?.water && `Water ${formatVndEn(fees.water)}`,
    fees?.service && `Service ${formatVndEn(fees.service)}/month`,
    fees?.parkingMotor && `Parking ${formatVndEn(fees.parkingMotor)}/month`,
  ].filter(Boolean) as string[];
}
