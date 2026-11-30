import { describe, expect, it } from 'vitest';
import { matchStreet, streetCondition } from '../src/modules/search/street-match.js';
import { QueryAnalyzer } from '../src/modules/search/query-analyzer.js';

// Tên đường giả lập "có trong kho" — gồm các ca dễ nhầm với quận / khu vực / điểm mốc / giá
const STREETS = [
  'An Thượng 2', 'An Thượng 26', 'Mỹ An 10', 'Ngũ Hành Sơn', 'Mỹ Khê 3', '2 Tháng 9', 'Hải Phòng',
  'Chương Dương', 'Nguyễn Văn', 'Nguyễn Văn Thoại', 'Đường Hồ Xuân Hương', 'Hải Châu', 'Mỹ An',
];

describe('matchStreet (Story 25.1)', () => {
  it.each([
    ['An Thượng 2', 'An Thượng 2', ''],
    ['an thuong 26', 'An Thượng 26', ''],
    ['Đường An Thượng 26', 'An Thượng 26', 'duong'],
    ['Mỹ An 10', 'Mỹ An 10', ''],
    ['Mỹ Khê 3', 'Mỹ Khê 3', ''],
    ['2 tháng 9', '2 Tháng 9', ''],
    ['Hải Phòng', 'Hải Phòng', ''],
    ['Chương Dương', 'Chương Dương', ''],
    ['2pn An Thượng 26 view biển', 'An Thượng 26', '2pn view bien'],
    ['nguyễn văn thoại', 'Nguyễn Văn Thoại', ''], // Tên dài nhất thắng
    ['Hồ Xuân Hương', 'Đường Hồ Xuân Hương', ''], // Chữ "Đường" lưu trong dữ liệu không bắt buộc gõ
  ])('"%s" → %s', (query, street, rest) => {
    expect(matchStreet(query, STREETS)).toEqual({ street, rest });
  });

  // Tên đường trùng hẳn tên quận / khu vực → để bộ phân tích hiểu là quận / khu như cũ
  it.each(['An Thượng 20', 'studio gần biển dưới 6tr', 'Hải Châu', 'Mỹ An', 'ngu hanh son', 'an thuong'])('"%s" → không khớp tên đường', (query) => {
    expect(matchStreet(query, STREETS)).toBeNull();
  });
});

describe('streetCondition (Story 25.1)', () => {
  const rx = (street: string) => (streetCondition(street).$or[0]['location.street'] as RegExp);
  it('khớp nguyên cụm, không phân biệt dấu, có ranh giới số', () => {
    expect(rx('An Thượng 2').test('An Thượng 2')).toBe(true);
    expect(rx('An Thượng 2').test('An Thượng 26')).toBe(false);
    expect(rx('An Thượng 26').test('K12/3 an thuong 26, Mỹ An')).toBe(true);
    expect(rx('Hồ Xuân Hương').test('Đường Hồ Xuân Hương')).toBe(true);
  });
});

describe('QueryAnalyzer — tên đường chưa có trong kho (Story 25.2)', () => {
  it.each([
    ['An Hải 5', 'an hai 5'], // Khu + số = tên đường, không lọc cả khu An Hải
    ['Mỹ An 10', 'my an 10'],
    ['2 Tháng 9', '2 thang 9'], // Không còn thành câu rỗng → ra cả kho
    ['30 tháng 4', '30 thang 4'],
    ['Hải Phòng', 'hai phong'],
    ['Chương Dương', 'chuong duong'],
    ['Đống Đa', 'dong da'],
    ['Lê Duẩn 7tr', 'le duan'], // Số có đơn vị vẫn là giá
    ['căn Mỹ An', 'Mỹ An'], // Tên khu đứng riêng vẫn là khu vực
    ['dưới 5 triệu', ''],
    ['phòng 2pn', ''],
  ])('"%s" → từ khóa "%s"', (query, cleaned) => {
    expect(QueryAnalyzer.analyze(query).cleanedQuery).toBe(cleaned);
  });
});
