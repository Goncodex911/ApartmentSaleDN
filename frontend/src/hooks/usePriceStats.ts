import { useEffect, useMemo, useState } from 'react';
import { apartmentApi, PriceStats } from '../api/apartmentApi.js';
import { ApartmentFilterValues, toParams } from './useApartmentSearch.js';

/**
 * Story 25.6: số liệu biểu đồ giá theo các lọc KHÁC đang chọn trong Bộ lọc (bỏ chính lọc giá).
 * Đổi lọc → chờ 300ms rồi tải lại, hủy request cũ; lỗi → `error` (giao diện ẩn biểu đồ, thanh trượt vẫn dùng được).
 */
export function usePriceStats(filters: ApartmentFilterValues, query: string) {
  const [stats, setStats] = useState<PriceStats | null>(null);
  const [error, setError] = useState(false);
  const { page: _page, limit: _limit, minPrice: _min, maxPrice: _max, ...params } = toParams(filters, 1);
  const key = JSON.stringify({ ...params, q: query || undefined });
  const request = useMemo(() => JSON.parse(key) as Record<string, unknown>, [key]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      apartmentApi
        .getPriceStats(request, controller.signal)
        .then((data) => {
          setStats(data);
          setError(false);
        })
        .catch(() => !controller.signal.aborted && setError(true));
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [request]);

  return { stats, error };
}
