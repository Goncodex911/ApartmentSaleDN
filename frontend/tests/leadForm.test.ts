import { describe, expect, it } from 'vitest';
import { budgetAmount, draftFromLead, isDraftDirty, requirementsOf, toggleItem } from '../src/components/leads/leadForm';
import type { Lead } from '../src/api/leadApi';

describe('budgetAmount', () => {
  it('VNĐ nhập theo triệu, chấp nhận dấu phẩy', () => {
    expect(budgetAmount('7.5', 'VND')).toBe(7_500_000);
    expect(budgetAmount('7,5', 'VND')).toBe(7_500_000);
  });
  it('USD giữ nguyên', () => expect(budgetAmount('500', 'USD')).toBe(500));
  it('trống / 0 / chữ → không đặt', () => {
    expect(budgetAmount('', 'VND')).toBeUndefined();
    expect(budgetAmount('0', 'VND')).toBeUndefined();
    expect(budgetAmount('abc', 'USD')).toBeUndefined();
  });
});

describe('draftFromLead / requirementsOf', () => {
  const lead = { _id: 'a', name: 'Lan', phone: '0905123456', requirements: { zones: ['Mỹ An'], maxBudget: 7_000_000, budgetCurrency: 'VND', bedrooms: 2, amenities: [], propertyTypes: [] } } as unknown as Lead;
  it('khách có sẵn → hiển thị ngân sách theo triệu', () => expect(draftFromLead(lead).budget).toBe('7'));
  it('lưu lại đúng như cũ, sửa khách không gửi districts', () => {
    const req = requirementsOf(draftFromLead(lead), true);
    expect(req).toMatchObject({ zones: ['Mỹ An'], maxBudget: 7_000_000, budgetCurrency: 'VND', bedrooms: 2 });
    expect('districts' in req).toBe(false);
  });
  it('thêm mới gửi districts rỗng, không ngân sách thì không gửi đơn vị', () => {
    const req = requirementsOf(draftFromLead(), false);
    expect(req.districts).toEqual([]);
    expect(req.budgetCurrency).toBeUndefined();
  });
});

describe('isDraftDirty / toggleItem', () => {
  it('chưa nhập gì → không hỏi khi rời trang', () => expect(isDraftDirty(draftFromLead(), draftFromLead())).toBe(false));
  it('gõ tên → có thay đổi', () => expect(isDraftDirty({ ...draftFromLead(), name: 'A' }, draftFromLead())).toBe(true));
  it('bật / tắt 1 mục', () => {
    expect(toggleItem(['a'], 'b')).toEqual(['a', 'b']);
    expect(toggleItem(['a', 'b'], 'a')).toEqual(['b']);
  });
});
