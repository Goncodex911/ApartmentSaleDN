import { describe, expect, it } from 'vitest';
import { titleEn } from '../src/utils/listingEn';

// Gửi khách tiếng Anh: giữ đúng tiêu đề trong hệ thống (phản hồi Quản lý / CTV 02/12/2026)
const listing: any = {
  attributes: { propertyType: 'ONE_BED', bedrooms: 1 },
  location: { zone: 'Khuê Mỹ', district: 'Ngũ Hành Sơn' },
};

describe('titleEn', () => {
  it('tiêu đề tiếng Anh → giữ nguyên, bỏ dấu tên riêng', () => {
    expect(titleEn({ ...listing, title: 'Brand-New 1BR apartment in Khuê Mỹ' })).toBe('Brand-New 1BR apartment in Khue My');
  });
  it('tiêu đề tiếng Việt → tiêu đề tiếng Anh tự sinh', () => {
    expect(titleEn({ ...listing, title: 'Cho thuê căn hộ 1PN Khuê Mỹ' })).toMatch(/^1BR .* for rent – /);
  });
  it('không có tiêu đề → tự sinh', () => {
    expect(titleEn({ ...listing, title: '' })).toMatch(/for rent/);
  });
});
