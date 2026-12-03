import { Lead, LeadStage, LeadRequirements } from '../../api/leadApi.js';

// 5 giai đoạn phễu khách hàng (Story 6.1 - AC1)
// short: nhãn ngắn cho tab điện thoại; avatar: nền chữ cái đầu của thẻ khách (Story 28.1) — chữ / nền đạt tương phản ≥ 4.5:1
export const LEAD_STAGES: { key: LeadStage; label: string; short: string; accent: string; avatar: string }[] = [
  { key: 'NEW', label: 'Mới liên hệ', short: 'Mới', accent: 'border-sky-400 bg-sky-50 text-sky-800', avatar: 'bg-sky-100 text-sky-800' },
  { key: 'CONSULTING', label: 'Đang tư vấn', short: 'Tư vấn', accent: 'border-indigo-400 bg-indigo-50 text-indigo-800', avatar: 'bg-indigo-100 text-indigo-800' },
  { key: 'VIEWING', label: 'Hẹn xem phòng', short: 'Hẹn xem', accent: 'border-amber-400 bg-amber-50 text-amber-900', avatar: 'bg-amber-100 text-amber-900' },
  { key: 'DEPOSITED', label: 'Đã đặt cọc', short: 'Đã cọc', accent: 'border-emerald-400 bg-emerald-50 text-emerald-800', avatar: 'bg-emerald-100 text-emerald-800' },
  { key: 'LOST', label: 'Hủy / Không hợp', short: 'Hủy', accent: 'border-slate-300 bg-slate-100 text-slate-700', avatar: 'bg-slate-200 text-slate-700' },
];
export const stageOf = (stage: LeadStage) => LEAD_STAGES.find((item) => item.key === stage) ?? LEAD_STAGES[0];

// Giai đoạn cần nhập thêm thông tin trước khi chuyển (ngày hẹn / căn đã cọc — Story 14.8 / lý do hủy)
export const STAGES_NEED_INPUT: LeadStage[] = ['VIEWING', 'DEPOSITED', 'LOST'];

export const stageLabel = (stage: LeadStage) => stageOf(stage).label;

/** Chữ cái đầu cho avatar: "Nguyễn Thị Lan" → "NL", "Lan" → "LA". */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '?';
  const letters = words.length > 1 ? words[0][0] + words[words.length - 1][0] : words[0].slice(0, 2);
  return letters.toUpperCase();
}

/** Tìm khách theo tên (không phân biệt hoa thường) hoặc SĐT (bỏ khoảng trắng / dấu chấm). */
export function filterLeads(leads: Lead[], query: string): Lead[] {
  const keyword = query.trim().toLowerCase();
  if (!keyword) return leads;
  const digits = keyword.replace(/[\s.]/g, '');
  return leads.filter((lead) => lead.name.toLowerCase().includes(keyword) || (!!digits && !!lead.phone?.replace(/[\s.]/g, '').includes(digits)));
}

// Cùng quy tắc với backend (utils/validators.ts) → báo lỗi ngay khi rời ô, không đợi bấm Lưu
export const isVnPhone = (value: string) => /^(?:\+?84|0)[35789]\d{8}$/.test(value.replace(/[\s.]/g, ''));

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });

export const formatTime = (iso: string) => new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

const AMENITY_SHORT: Record<string, string> = { pool: 'hồ bơi', allowPets: 'nuôi pet', privateWasher: 'máy giặt riêng', elevator: 'thang máy' };
// "2026-12-01" (ô chọn ngày) → "01/12"; chữ tự do của khách cũ / chat AI giữ nguyên
const moveInText = (value: string) => (/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value.slice(8, 10)}/${value.slice(5, 7)}` : value);
const budgetText = (req: LeadRequirements) =>
  req.budgetCurrency === 'USD' ? `≤ $${req.maxBudget}` : `≤ ${Number((req.maxBudget! / 1_000_000).toFixed(1))}tr`;

/** Tóm tắt nhu cầu khách thành 1 dòng ngắn: "Mỹ An, An Hải · ≤ 7tr · 2PN · hồ bơi · nuôi pet" */
export function summarizeRequirements(req: LeadRequirements): string {
  return [
    [...(req.zones || []), ...(req.districts || [])].join(', '),
    req.maxBudget && budgetText(req),
    req.bedrooms !== undefined && req.bedrooms !== null && (req.bedrooms === 0 ? 'Studio' : `${req.bedrooms}PN`),
    req.moveInDate && `vào ở ${moveInText(req.moveInDate)}`,
    ...(req.amenities || []).map((key) => AMENITY_SHORT[key]),
    req.allowPets && !req.amenities?.includes('allowPets') && 'nuôi pet',
    req.carParking && 'ô tô',
  ]
    .filter(Boolean)
    .join(' · ');
}
