import { describe, expect, it } from 'vitest';
import { Apartment, APARTMENT_STATUSES, statusRank } from '../src/modules/apartments/apartment.model.js';

describe('Thứ tự trạng thái trong danh sách (Story 34.1)', () => {
  it('Trống → Sắp trống → Đã cọc → Đã thuê', () => {
    const shuffled = ['RENTED', 'AVAILABLE', 'DEPOSITED', 'UPCOMING'];
    expect(shuffled.sort((a, b) => statusRank(a) - statusRank(b))).toEqual(['AVAILABLE', 'UPCOMING', 'DEPOSITED', 'RENTED']);
  });

  it('căn Trống xa hơn vẫn đứng trước căn Đã thuê gần hơn (cách sắp của tìm quanh điểm mốc)', () => {
    const items = [
      { status: 'RENTED', distanceKm: 0.2 },
      { status: 'AVAILABLE', distanceKm: 0.9 },
      { status: 'AVAILABLE', distanceKm: 0.4 },
    ];
    const sorted = items.sort((a, b) => statusRank(a.status) - statusRank(b.status) || a.distanceKm - b.distanceKm);
    expect(sorted.map((item) => `${item.status}:${item.distanceKm}`)).toEqual(['AVAILABLE:0.4', 'AVAILABLE:0.9', 'RENTED:0.2']);
  });

  it('enum trạng thái của model chính là danh sách thứ tự (thêm trạng thái mới không bị sót khi sắp)', () => {
    expect((Apartment.schema.path('status') as unknown as { enumValues: string[] }).enumValues).toEqual([...APARTMENT_STATUSES]);
  });
});
