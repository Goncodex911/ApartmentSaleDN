import { describe, expect, it } from 'vitest';
import { buildDepositGuide } from '../src/utils/depositGuide';

const empty = { bank: '', number: '', holder: '' };

describe('buildDepositGuide (Story 30.3)', () => {
  it('có số tiền VND + USD quy đổi + 3 cách có VND', () => {
    const text = buildDepositGuide('2BR near Son Tra', 16_000_000, empty);
    expect(text).toContain('Amount: 16,000,000 VND (≈ $640)');
    expect(text).toMatch(/ATM[\s\S]*passport[\s\S]*Wise/);
  });

  it('chưa điền tài khoản → hẹn gửi sau; điền rồi → hiện đủ', () => {
    expect(buildDepositGuide('A', 8_000_000, empty)).toContain('We will send you the bank account details.');
    const text = buildDepositGuide('A', 8_000_000, { bank: 'Vietcombank', number: '0123', holder: 'NGUYEN VAN A' });
    expect(text).toContain('Bank: Vietcombank\nAccount number: 0123\nAccount holder: NGUYEN VAN A');
  });
});
