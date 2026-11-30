import { Response } from 'express';
import { ISearchOptions, SearchService } from './search.service.js';
import { findMapPins } from './map-pins.service.js';
import { GeocodingService } from './geocoding.service.js';
import { AuthRequest } from '../../middlewares/auth.js';
import { asyncHandler } from '../../utils/async-handler.js';
import { PROPERTY_TYPES, ZONES } from '../apartments/listing-taxonomy.js';
import { NEW_AMENITY_KEYS } from './slang.dictionary.js';
import { POIS } from './landmarks.data.js';
import { searchPlaces, suggestPlaces } from './geo-search.service.js';
import { suggestStreets } from './street-match.js';
import { getPriceStats } from './price-stats.service.js';
import { countMissing } from '../apartments/missing-info.js';

// Ép kiểu tham số query: qs có thể tạo object/mảng (?x[$ne]=1) → chỉ nhận chuỗi
const text = (value: unknown) => (typeof value === 'string' && value ? value : undefined);
const num = (value: unknown) => (text(value) !== undefined && Number.isFinite(Number(value)) ? Number(value) : undefined);
// Danh sách cách nhau bởi dấu phẩy, chỉ giữ giá trị có trong danh mục (Story 8.4)
const list = (value: unknown, allowed: readonly string[]) => {
  const items = (text(value) || '').split(',').filter((item) => allowed.includes(item));
  return items.length ? items : undefined;
};
/**
 * Story 15.3: khung nhìn "minLng,minLat,maxLng,maxLat" — 4 số hợp lệ, min < max, cạnh tối đa 1 độ (~110km).
 * Sai định dạng → bỏ qua (không lỗi), bản đồ dùng bộ lọc thường.
 */
function parseBbox(value: unknown): ISearchOptions['bbox'] {
  const parts = (text(value) || '').split(',').map(Number);
  if (parts.length !== 4 || !parts.every(Number.isFinite)) return undefined;
  const [minLng, minLat, maxLng, maxLat] = parts;
  const valid = minLng >= -180 && maxLng <= 180 && minLat >= -90 && maxLat <= 90 && minLng < maxLng && minLat < maxLat && maxLng - minLng <= 1 && maxLat - minLat <= 1;
  return valid ? [minLng, minLat, maxLng, maxLat] : undefined;
}
const bool = (value: unknown) => (value === 'true' ? true : value === 'false' ? false : undefined);

/**
 * Tìm kiếm bằng câu tự nhiên AI (Story 4.4) — POST & GET /api/v1/apartments/search/natural
 */
async function runNaturalSearch(req: AuthRequest, res: Response) {
  const queryText = String(req.body?.query || text(req.query.q) || '').slice(0, 300);
  const result = await SearchService.searchNatural(queryText, {
    page: num(req.query.page) ?? 1,
    limit: num(req.query.limit) ?? 12,
    userRole: req.user?.role,
  });
  res.status(200).json({
    success: true,
    data: result.items,
    pagination: result.pagination,
    naturalAnalysis: result.naturalAnalysis,
    meta: result.meta,
  });
}

// Story 20.7: diện tích m² hợp lệ 1–10 000; sai → 400 (không lọc lặng lẽ sai)
const AREA_MAX = 10_000;
function parseArea(query: AuthRequest['query']) {
  const [minArea, maxArea] = [num(query.minArea), num(query.maxArea)];
  const invalid = [minArea, maxArea].some((value) => value !== undefined && (value <= 0 || value > AREA_MAX));
  if (invalid || (minArea !== undefined && maxArea !== undefined && minArea >= maxArea)) {
    throw { status: 400, message: 'Diện tích không hợp lệ: nhập số dương, "từ" nhỏ hơn "đến"' };
  }
  return { minArea, maxArea };
}

/** Tham số bộ lọc dùng chung cho danh sách và bản đồ (Story 11.2). */
const parseSearchOptions = (req: AuthRequest): ISearchOptions => {
  const query = req.query;
  return {
    q: text(query.q),
    district: text(query.district),
    minPrice: num(query.minPrice),
    maxPrice: num(query.maxPrice),
    ...parseArea(query),
    status: text(query.status),
    bedrooms: num(query.bedrooms),
    furnishing: text(query.furnishing),
    zones: list(query.zones, ZONES),
    propertyTypes: list(query.propertyTypes, PROPERTY_TYPES),
    page: num(query.page) ?? 1,
    limit: num(query.limit) ?? 12,
    userRole: req.user?.role,
    lat: num(query.lat),
    lng: num(query.lng),
    radiusKm: num(query.radiusKm),
    landmark: text(query.landmark),
    bbox: parseBbox(query.bbox),
    needsLocation: bool(query.needsLocation),
    missingInfo: bool(query.missingInfo),
    priceRange: text(query.priceRange),
    roomType: text(query.roomType),
    elevator: bool(query.elevator),
    allowPets: bool(query.allowPets),
    carParking: bool(query.carParking),
    balcony: bool(query.balcony),
    pcccStandard: bool(query.pcccStandard),
    nearBeach: bool(query.nearBeach),
    pool: bool(query.pool),
    ...Object.fromEntries(NEW_AMENITY_KEYS.map((key) => [key, bool(query[key])])), // Story 8.5: gym, seaView, riverView...
  };
};

export class SearchController {
  /**
   * GET /api/v1/apartments/search — Tìm kiếm mờ thông minh, hiểu tiếng lóng, bán kính GPS & Bộ lọc 1-chạm
   */
  // Tìm câu tự nhiên chỉ qua /search/natural (có giới hạn tần suất Gemini) — Story 14.4 bỏ cờ ?natural=true đi vòng qua giới hạn
  static search = asyncHandler(async (req, res) => {
    const result = await SearchService.search(parseSearchOptions(req));
    res.status(200).json({ success: true, data: result.items, pagination: result.pagination, meta: result.meta });
  });

  /** GET /api/v1/apartments/search/pins — ghim bản đồ theo cùng bộ lọc (Story 11.2) */
  static pins = asyncHandler(async (req, res) => {
    res.status(200).json({ success: true, data: await findMapPins(parseSearchOptions(req)) });
  });

  /**
   * GET /api/v1/apartments/search/pins/natural?q= — ghim bản đồ theo câu tự nhiên ("studio Hải Châu dưới 6tr"),
   * cùng cách hiểu với danh sách (Story 19.7). Gọi Gemini → đi qua giới hạn tần suất như /natural.
   */
  static naturalPins = asyncHandler(async (req: AuthRequest, res) => {
    const options = parseSearchOptions(req);
    const queryText = String(options.q || '').slice(0, 300);
    const { searchOptions } = await SearchService.naturalOptions(queryText, { ...options, q: undefined });
    res.status(200).json({ success: true, data: await findMapPins({ ...searchOptions, bbox: options.bbox }) });
  });

  static searchNatural = asyncHandler(runNaturalSearch);

  /** GET /api/v1/apartments/search/geo/suggest?q= — gợi ý địa chỉ khi gõ trong form (Story 21.1) */
  static geoSuggest = asyncHandler(async (req, res) => {
    const query = text(req.query.q)?.trim() ?? '';
    const kind = req.query.kind === 'street' ? 'street' : undefined; // Story 23.2: trang Bản đồ ưu tiên tên đường
    const minLength = kind ? 2 : 3;
    if (query.length < minLength || query.length > 120) throw { status: 400, message: `Nhập từ ${minLength} đến 120 ký tự để gợi ý địa chỉ` };
    res.status(200).json({ success: true, data: await suggestPlaces(query, kind) });
  });

  /** GET /api/v1/apartments/search/price-stats — biểu đồ phân bố giá theo bộ lọc, bỏ qua lọc giá (Story 25.5) */
  static priceStats = asyncHandler(async (req: AuthRequest, res) => {
    res.status(200).json({ success: true, data: await getPriceStats(parseSearchOptions(req)) });
  });

  /** GET /api/v1/apartments/search/streets?q= — gợi ý tên đường có trong kho cho ô tìm Bảng hàng (Story 25.3) */
  static streets = asyncHandler(async (req: AuthRequest, res) => {
    const query = text(req.query.q)?.trim() ?? '';
    if (query.length < 2 || query.length > 80) throw { status: 400, message: 'Nhập từ 2 đến 80 ký tự để gợi ý tên đường' };
    res.status(200).json({ success: true, data: await suggestStreets(query, req.user?.role) });
  });

  /** GET /api/v1/apartments/search/missing-count — số căn còn thiếu thông tin theo quyền xem (Story 21.4) */
  static missingCount = asyncHandler(async (req: AuthRequest, res) => {
    res.status(200).json({ success: true, data: await countMissing(req.user?.role) });
  });

  /** GET /api/v1/apartments/search/geo?q= — tìm địa chỉ / dán link Google Maps trên bản đồ đặt vị trí (Story 20.4) */
  static geo = asyncHandler(async (req, res) => {
    const query = text(req.query.q)?.trim() ?? '';
    if (query.length < 2 || query.length > 500) throw { status: 400, message: 'Nhập từ 2 ký tự để tìm địa chỉ' };
    res.status(200).json({ success: true, data: await searchPlaces(query) });
  });

  /** GET /api/v1/apartments/search/pois — tiện ích Đà Nẵng cho lớp phủ bản đồ (Story 15.4); "phố Tây" chỉ dùng cho trang khách */
  static getPois = asyncHandler(async (_req, res) => {
    res.status(200).json({ success: true, data: POIS.filter((poi) => poi.group !== 'NIGHTLIFE') });
  });

  /**
   * GET /api/v1/apartments/search/landmarks — Danh sách trường đại học, bãi biển, bệnh viện & trung tâm thương mại tại Đà Nẵng
   */
  static getLandmarks = asyncHandler(async (_req, res) => {
    res.status(200).json({ success: true, data: GeocodingService.getLandmarks() });
  });
}
