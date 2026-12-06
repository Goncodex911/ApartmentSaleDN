import { beforeEach, describe, expect, it, vi } from 'vitest';

// Story 30.1: chỉ kiểm logic đề xuất sửa — giả lập DB / thông báo / nhật ký
const exists = vi.fn();
const create = vi.fn();
vi.mock('../src/modules/reports/listing-report.model.js', () => ({ ListingReport: { exists, create }, SUGGESTION_REASONS: ['MISSING_INFO', 'EDIT_SUGGESTION'], REPORT_REASONS: ['RENTED', 'PRICE_CHANGED', 'UNREACHABLE', 'WRONG_PHOTOS', 'MISSING_INFO', 'EDIT_SUGGESTION'] }));
vi.mock('../src/modules/notifications/notification.service.js', () => ({ NotificationService: { notifyManagers: vi.fn().mockResolvedValue(undefined) } }));
vi.mock('../src/modules/audit/audit.service.js', () => ({ AuditService: { log: vi.fn() } }));
vi.mock('../src/modules/apartments/apartment.service.js', () => ({ ApartmentService: {} }));
vi.mock('../src/modules/auth/user.model.js', () => ({ User: {} }));

const { suggestEdit } = await import('../src/modules/reports/missing-info-suggestion.js');
const { createReportSchema } = await import('../src/modules/reports/listing-report.validation.js');

const apartment = { _id: 'apt1', title: 'Căn 2PN Sơn Trà' } as any;
const actor = { id: 'ctv1' } as any;

beforeEach(() => {
  exists.mockReset().mockResolvedValue(null);
  create.mockReset().mockResolvedValue({});
});

describe('suggestEdit (Story 30.1)', () => {
  it('đề xuất Tiêu đề / SĐT → tạo báo cáo EDIT_SUGGESTION', async () => {
    await suggestEdit(apartment, actor, { title: 'Căn 2PN gần biển', ownerPhone: '0905123456' });
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ reason: 'EDIT_SUGGESTION', suggestion: { title: 'Căn 2PN gần biển', ownerPhone: '0905123456' } }));
  });

  it('đề xuất giá (Story 31.3) → được', async () => {
    await suggestEdit(apartment, actor, { price: 16_000_000, priceUsd: 640 });
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ suggestion: { price: 16_000_000, priceUsd: 640 } }));
  });

  it('trường ngoài danh sách (vị trí…) → 400, không tạo', async () => {
    await expect(suggestEdit(apartment, actor, { street: 'Hoàng Kế Viêm' })).rejects.toMatchObject({ status: 400 });
    expect(create).not.toHaveBeenCalled();
  });

  it('đang có đề xuất / báo lỗi mở → 409', async () => {
    exists.mockResolvedValue({ _id: 'r1' });
    await expect(suggestEdit(apartment, actor, { title: 'Căn 2PN gần biển' })).rejects.toMatchObject({ status: 409 });
  });

  it('kiểm tra dữ liệu: SĐT sai định dạng / thiếu đề xuất → lỗi', () => {
    expect(createReportSchema.safeParse({ reason: 'EDIT_SUGGESTION', suggestion: { ownerPhone: '123' } }).success).toBe(false);
    expect(createReportSchema.safeParse({ reason: 'EDIT_SUGGESTION' }).success).toBe(false);
    expect(createReportSchema.safeParse({ reason: 'EDIT_SUGGESTION', suggestion: { ownerPhone: '0905 123 456' } }).success).toBe(true);
  });
});
