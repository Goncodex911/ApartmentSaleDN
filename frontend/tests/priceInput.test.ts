import { describe, expect, it } from 'vitest';
import { clampPrice, formatPrice, isPriceSuspicious, isUsdMismatch, parsePrice, priceRangeLabel, suggestUsd } from '../src/utils/priceInput';

describe('parsePrice (Story 25.6)', () => {
  it.each([
    ['8', 8_000_000],
    ['8tr', 8_000_000],
    ['8,5 triệu', 8_500_000],
    ['8.5tr', 8_500_000],
    ['10.000.000', 10_000_000],
    ['10000000', 10_000_000],
    ['2.500', 2_500], // ≥ 1.000 → hiểu là đồng (chưa làm tròn bước)
    ['abc', null],
    ['', null],
  ])('"%s" → %s', (text, value) => expect(parsePrice(text)).toBe(value));
});

describe('clampPrice / formatPrice / priceRangeLabel', () => {
  it('làm tròn bước 500 nghìn, chặn 0 … 30 triệu', () => {
    expect(clampPrice(8_240_000)).toBe(8_000_000);
    expect(clampPrice(8_260_000)).toBe(8_500_000);
    expect(clampPrice(-5)).toBe(0);
    expect(clampPrice(90_000_000)).toBe(30_000_000);
  });
  it('định dạng kiểu Việt Nam', () => expect(formatPrice(10_000_000)).toBe('10.000.000'));
  it.each([
    [8_000_000, 15_000_000, '8 – 15 triệu'],
    [8_500_000, 30_000_000, 'Từ 8,5 triệu'],
    [0, 15_000_000, 'Đến 15 triệu'],
    [0, 30_000_000, ''],
  ])('%i – %i → "%s"', (min, max, label) => expect(priceRangeLabel(min, max)).toBe(label));
});

describe('Kiểm tra giá khi nhập (Story 29.4)', () => {
  it.each([
    [16_000_000, false],
    [1_600_000, false],
    [160_000, true], // thiếu 2 số 0
    [1_600_000_000, true], // thừa 2 số 0
    [0, false], // chưa nhập
  ])('%s → nghi sai: %s', (vnd, expected) => expect(isPriceSuspicious(vnd)).toBe(expected));

  it('gợi ý USD làm tròn 10', () => expect(suggestUsd(16_000_000)).toBe(640));

  it('USD lệch giá VNĐ > 30% → cảnh báo', () => {
    expect(isUsdMismatch(620, 16_000_000)).toBe(false);
    expect(isUsdMismatch(62, 16_000_000)).toBe(true);
    expect(isUsdMismatch(0, 16_000_000)).toBe(false);
  });

  it('gõ tắt trong ô giá', () => {
    expect(parsePrice('16')).toBe(16_000_000);
    expect(parsePrice('16,5')).toBe(16_500_000);
    expect(parsePrice('16.000.000')).toBe(16_000_000);
  });
});
