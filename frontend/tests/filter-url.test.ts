import { describe, expect, it } from 'vitest';
import { EMPTY_FILTERS, filtersFromSearch, filtersToSearch } from '../src/hooks/useApartmentSearch.js';

// Story 23.1: bộ lọc ↔ URL (dùng chung Bảng hàng & trang Bản đồ)
describe('filtersToSearch / filtersFromSearch', () => {
  it('bộ lọc mặc định → URL rỗng', () => {
    expect(filtersToSearch(EMPTY_FILTERS, '').toString()).toBe('');
  });

  it('khứ hồi đủ loại giá trị (chuỗi, mảng, boolean, địa điểm, từ khóa)', () => {
    const filters = { ...EMPTY_FILTERS, priceRange: '5m_8m', zones: ['An Hải', 'Mỹ An'], pool: true, missingInfo: true, radiusKm: '3', place: { name: 'Hồ Nghinh, Sơn Trà', lat: 16.0756, lng: 108.2429 } };
    const back = filtersFromSearch(filtersToSearch(filters, 'studio dưới 6tr'));
    expect(back).toEqual({ filters, query: 'studio dưới 6tr' });
  });

  it('giá trị lạ / hỏng trên URL bị bỏ qua, không lỗi', () => {
    const { filters } = filtersFromSearch(new URLSearchParams('place=abc,xyz,Nowhere&pool=yes&foo=bar'));
    expect(filters.place).toBeNull();
    expect(filters.pool).toBe(false);
  });
});
