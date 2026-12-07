import { afterEach, describe, expect, it, vi } from 'vitest';

// Story 32.5: sửa căn kèm mốc updatedAt đã thấy — lệch DB thì 409, không ghi
const save = vi.fn(async () => undefined);
const T = new Date('2026-12-07T08:00:00.123Z');
const doc = () => ({ _id: 'apt-1', title: 'Căn A', status: 'AVAILABLE', price: 10, images: [], updatedAt: T, set: vi.fn(), save });
const findById = vi.fn(async () => doc());
vi.mock('../src/modules/apartments/apartment.model.js', () => ({ Apartment: { findById }, buildStatusFilter: vi.fn(), isPrivilegedRole: () => true }));
vi.mock('../src/modules/reports/report-closing.js', () => ({ closeOpenReports: vi.fn(async () => 0), refreshVerification: vi.fn(), TRUST_STEP: 5 }));
vi.mock('../src/modules/apartments/missing-info.js', () => ({ missingFields: () => [] }));
vi.mock('../src/modules/audit/audit.service.js', () => ({ AuditService: { log: vi.fn(), logApartmentUpdate: vi.fn() } }));
vi.mock('../src/modules/audit/audit-diff.js', () => ({ snapshotFields: () => new Map(), diffFields: () => ({}) }));
vi.mock('../src/modules/realtime/realtime.bus.js', () => ({ publishApartmentEvent: vi.fn() }));
vi.mock('../src/modules/leads/lead-matching.service.js', () => ({ LeadMatchingService: {} }));

const { ApartmentService } = await import('../src/modules/apartments/apartment.service.js');
const user = { id: 'manager-1', role: 'MANAGER' } as any;

afterEach(() => vi.clearAllMocks());

describe('ApartmentService.update — chống ghi đè (Story 32.5)', () => {
  it('mốc updatedAt khớp → lưu', async () => {
    await ApartmentService.update('apt-1', { title: 'Căn B' }, user, { expectedUpdatedAt: new Date(T.toISOString()) });
    expect(save).toHaveBeenCalled();
  });

  it('người khác vừa sửa (mốc lệch) → 409, không lưu', async () => {
    await expect(ApartmentService.update('apt-1', { title: 'Căn B' }, user, { expectedUpdatedAt: new Date('2026-12-07T07:59:00Z') })).rejects.toMatchObject({ status: 409, code: 'APARTMENT_CHANGED' });
    expect(save).not.toHaveBeenCalled();
  });

  it('không gửi mốc (bản app cũ, luồng nội bộ) → lưu như cũ', async () => {
    await ApartmentService.update('apt-1', { title: 'Căn B' }, user);
    expect(save).toHaveBeenCalled();
  });
});
