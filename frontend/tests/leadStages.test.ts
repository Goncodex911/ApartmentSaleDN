import { describe, expect, it } from 'vitest';
import { filterLeads, initialsOf, isVnPhone } from '../src/components/leads/leadStages';
import { nearestSegment } from '../src/utils/statusSlider';
import type { Lead } from '../src/api/leadApi';

const lead = (name: string, phone?: string) => ({ _id: name, name, phone }) as Lead;

describe('initialsOf', () => {
  it('lấy chữ đầu của từ đầu và từ cuối', () => expect(initialsOf('Nguyễn Thị Lan')).toBe('NL'));
  it('tên 1 từ → 2 chữ đầu', () => expect(initialsOf('lan')).toBe('LA'));
  it('tên rỗng → ?', () => expect(initialsOf('   ')).toBe('?'));
});

describe('filterLeads', () => {
  const leads = [lead('Chị Lan', '0905 123 456'), lead('Anh Minh', '0912.000.111'), lead('Bác Hòa')];
  it('ô tìm trống → giữ nguyên', () => expect(filterLeads(leads, '  ')).toBe(leads));
  it('tìm theo tên không phân biệt hoa thường', () => expect(filterLeads(leads, 'LAN').map((l) => l.name)).toEqual(['Chị Lan']));
  it('tìm theo SĐT bỏ dấu cách / dấu chấm', () => {
    expect(filterLeads(leads, '0905123').map((l) => l.name)).toEqual(['Chị Lan']);
    expect(filterLeads(leads, '0912 000').map((l) => l.name)).toEqual(['Anh Minh']);
  });
});

describe('isVnPhone', () => {
  it.each(['0905123456', '0905 123 456', '+84905123456', '84 905.123.456'])('hợp lệ: %s', (value) => expect(isVnPhone(value)).toBe(true));
  it.each(['090512345', '0105123456', 'abc', ''])('không hợp lệ: %s', (value) => expect(isVnPhone(value)).toBe(false));
});

describe('nearestSegment', () => {
  it('thả chậm → ô gần nhất', () => {
    expect(nearestSegment(40, 0, 100, 4)).toBe(0);
    expect(nearestSegment(160, 0, 100, 4)).toBe(2);
  });
  it('vuốt nhanh → theo quán tính sang ô kế', () => expect(nearestSegment(40, 0.5, 100, 4)).toBe(1));
  it('kẹp trong 0..count-1', () => {
    expect(nearestSegment(250, 5, 100, 4)).toBe(3);
    expect(nearestSegment(10, -5, 100, 4)).toBe(0);
  });
});
