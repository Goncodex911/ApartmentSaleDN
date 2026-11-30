import '../config/env.js';
import { writeFileSync } from 'node:fs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { Apartment } from '../modules/apartments/apartment.model.js';
import { SearchService } from '../modules/search/search.service.js';

/**
 * Story 25.2: rà ô tìm Bảng hàng theo tên đường — CHỈ ĐỌC, không ghi DB.
 * Với mỗi tên đường đang có trong kho: tìm như Quản lý gõ đúng tên đó, so với danh sách căn thật của đường.
 * Kèm danh sách căn có tên đường / địa chỉ nghi viết tắt ("Ng.", "Đ.", "Tr.") để Quản lý sửa tay.
 * Chạy: npm run audit-street-search  → in tổng kết + xuất audit-street-search-<ngày>.csv (không commit file này)
 */
const ABBREVIATION = /(^|[\s,])\p{L}{1,3}\.(?=\s*\p{L})/u;
await connectDB();

const groups: { _id: string; ids: string[] }[] = await Apartment.aggregate([
  { $match: { deletedAt: null, 'location.street': { $nin: [null, ''] } } },
  { $group: { _id: '$location.street', ids: { $push: { $toString: '$_id' } } } },
  { $sort: { _id: 1 } },
]);

const rows: string[][] = [];
for (const group of groups) {
  const result = await SearchService.search({ q: group._id, userRole: 'ADMIN', limit: 50 });
  const found = new Set(result.items.map((item: any) => String(item._id)));
  // Đường > 50 căn: so theo tổng số (không tải hết từng trang)
  const hit = group.ids.length > 50 ? Math.min(result.pagination.total, group.ids.length) : group.ids.filter((id) => found.has(id)).length;
  const reason = result.meta.street ? 'khớp tên đường' : result.meta.landmark ? `hiểu là điểm mốc ${result.meta.landmark.name}` : result.meta.recognizedDistrict ? `hiểu là quận ${result.meta.recognizedDistrict}` : 'phân tích từ khóa';
  if (hit < group.ids.length || result.pagination.total > group.ids.length) {
    rows.push([group._id, String(group.ids.length), String(hit), String(result.pagination.total), reason]);
  }
}

const abbreviated = await Apartment.find(
  { deletedAt: null, $or: [{ 'location.street': ABBREVIATION }, { 'location.address': ABBREVIATION }] },
  { title: 1, 'location.street': 1, 'location.address': 1 }
).lean();

// CSV chỉ có tên đường / số lượng / mã căn — không SĐT, không địa chỉ chủ nhà
const cell = (value: string) => `"${value.replace(/"/g, '""')}"`;
const file = `audit-street-search-${new Date().toISOString().slice(0, 10)}.csv`;
writeFileSync(
  file,
  '﻿' +
    [
      ['Tên đường', 'Số căn của đường', 'Tìm ra', 'Tổng kết quả', 'Cách hiểu câu gõ'],
      ...rows,
      [],
      ['Căn nghi viết tắt tên đường', '_id', 'Tên đường', 'Tiêu đề'],
      ...abbreviated.map((a) => ['', String(a._id), a.location?.street || '', a.title]),
    ]
      .map((row) => row.map(cell).join(','))
      .join('\n')
);

console.log(`CHỈ ĐỌC: ${groups.length} tên đường — ${groups.length - rows.length} tìm đúng, ${rows.length} thiếu căn hoặc lẫn đường khác; ${abbreviated.length} căn nghi viết tắt. Chi tiết: ${file}`);
rows.slice(0, 20).forEach((row) => console.log(`- ${row[0]}: có ${row[1]} căn, tìm ra ${row[2]}, tổng ${row[3]} (${row[4]})`));
await mongoose.disconnect();
