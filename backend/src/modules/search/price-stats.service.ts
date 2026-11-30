import { Apartment } from '../apartments/apartment.model.js';
import { ISearchOptions, SearchService } from './search.service.js';

export const PRICE_STEP = 1_000_000; // Mỗi cột biểu đồ = 1 triệu
export const PRICE_CAP = 30_000_000; // ≥ 30 triệu dồn vào cột cuối ("30 triệu+")
const BUCKETS = PRICE_CAP / PRICE_STEP;
const CACHE_MS = 60_000;
const CACHE_MAX = 200;
const EARTH_RADIUS_KM = 6378.1;
const cache = new Map<string, { at: number; data: PriceStats }>();

export interface PriceStats {
  count: number;
  average: number; // Làm tròn tới 100.000đ
  min: number;
  max: number;
  bucketSize: number;
  buckets: number[];
}

/** Giá → số thứ tự cột (0 … 29); từ 30 triệu trở lên vào cột cuối. */
export const bucketOf = (price: number) => Math.min(BUCKETS - 1, Math.max(0, Math.floor(price / PRICE_STEP)));

/**
 * Story 25.5: phân bố giá + giá trung bình theo bộ lọc hiện tại, BỎ QUA chính lọc giá (biểu đồ luôn thấy đủ phân bố).
 * Chỉ trả số liệu tổng hợp, không trả căn nào; trạng thái căn theo vai trò (CTV không tính căn Đã thuê) qua FilterBuilder.
 */
export async function getPriceStats(options: ISearchOptions): Promise<PriceStats> {
  const { priceRange: _range, minPrice: _min, maxPrice: _max, page: _page, limit: _limit, ...rest } = options;
  const key = JSON.stringify(rest);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.data;

  const { filter, resolvedLandmark, radiusKm } = await SearchService.buildContext(rest);
  if (resolvedLandmark && radiusKm) {
    filter['location.coordinates'] = { $geoWithin: { $centerSphere: [resolvedLandmark.coordinates, radiusKm / EARTH_RADIUS_KM] } };
  }
  const [result] = await Apartment.aggregate([
    { $match: { ...filter, price: { ...filter.price, $gt: 0 } } },
    {
      $facet: {
        summary: [{ $group: { _id: null, count: { $sum: 1 }, average: { $avg: '$price' }, min: { $min: '$price' }, max: { $max: '$price' } } }],
        buckets: [{ $group: { _id: { $min: [BUCKETS - 1, { $floor: { $divide: ['$price', PRICE_STEP] } }] }, n: { $sum: 1 } } }],
      },
    },
  ]);

  const summary = result?.summary?.[0];
  const buckets = Array<number>(BUCKETS).fill(0);
  for (const row of result?.buckets || []) buckets[bucketOf(row._id * PRICE_STEP)] += row.n;
  const data: PriceStats = {
    count: summary?.count || 0,
    average: summary ? Math.round(summary.average / 100_000) * 100_000 : 0,
    min: summary?.min || 0,
    max: summary?.max || 0,
    bucketSize: PRICE_STEP,
    buckets,
  };
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value!);
  cache.set(key, { at: Date.now(), data });
  return data;
}
