import { afterEach, describe, expect, it, vi } from 'vitest';

// Story 32.4: duyệt tin CTV lỗi giữa chừng không được sinh căn trùng
const findOneAndUpdate = vi.fn();
const updateOne = vi.fn(async () => ({}));
const create = vi.fn();
vi.mock('../src/modules/submissions/submission.model.js', () => ({ ListingSubmission: { findOneAndUpdate, updateOne }, MAX_PENDING_PER_CTV: 10 }));
vi.mock('../src/modules/apartments/apartment.service.js', () => ({ ApartmentService: { create } }));
vi.mock('../src/modules/apartments/apartment.model.js', () => ({ Apartment: {}, isPrivilegedRole: () => true }));
vi.mock('../src/modules/dedup/dedup.service.js', () => ({ DedupService: {} }));
vi.mock('../src/modules/dedup/similar-apartment.js', () => ({}));
vi.mock('../src/modules/notifications/notification.service.js', () => ({ NotificationService: { notify: vi.fn(async () => undefined) } }));
vi.mock('../src/modules/auth/user.model.js', () => ({ User: {} }));
vi.mock('../src/modules/audit/audit.service.js', () => ({ AuditService: { log: vi.fn() } }));

const { SubmissionService } = await import('../src/modules/submissions/submission.service.js');

const manager = { id: 'manager-1', role: 'MANAGER' } as any;
const claimed = (save: () => Promise<unknown>) => ({
  _id: 'sub-1',
  ctvId: 'ctv-1',
  data: { title: 'Căn A', images: [] },
  set: vi.fn(),
  save,
});

afterEach(() => vi.clearAllMocks());

describe('SubmissionService.approve (Story 32.4)', () => {
  it('tạo căn lỗi → trả tin về Chờ duyệt để duyệt lại', async () => {
    findOneAndUpdate.mockResolvedValue(claimed(async () => undefined));
    create.mockRejectedValue(new Error('Mongo chập chờn'));
    await expect(SubmissionService.approve('sub-1', manager)).rejects.toThrow('Mongo chập chờn');
    expect(updateOne).toHaveBeenCalledWith({ _id: 'sub-1' }, expect.objectContaining({ $set: { status: 'PENDING' } }));
  });

  it('căn đã tạo nhưng lưu tin lỗi → giữ Đã duyệt, ghi lại apartmentId', async () => {
    findOneAndUpdate.mockResolvedValue(claimed(async () => Promise.reject(new Error('save lỗi'))));
    create.mockResolvedValue({ _id: 'apt-9' });
    await expect(SubmissionService.approve('sub-1', manager)).rejects.toMatchObject({ status: 500 });
    expect(updateOne).toHaveBeenCalledTimes(1);
    expect(updateOne).toHaveBeenCalledWith({ _id: 'sub-1' }, { $set: { apartmentId: 'apt-9', merged: false } });
  });
});
