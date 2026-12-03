import { Lead, LeadAmenity, LeadRequirements } from '../../api/leadApi.js';

export type Currency = 'VND' | 'USD';

/** Dữ liệu đang nhập trên form khách — mọi ô giữ dạng chữ như người dùng gõ. */
export interface LeadDraft {
  name: string;
  phone: string;
  zones: string[];
  currency: Currency;
  budget: string; // VNĐ theo triệu ("7.5"), USD đúng số tiền
  bedrooms?: number;
  amenities: LeadAmenity[];
  propertyTypes: string[];
  moveInDate: string;
  note: string; // Chỉ dùng khi thêm mới
}

// Gợi ý ngân sách 1 chạm (Story 28.2 AC3)
export const BUDGET_PRESETS: Record<Currency, number[]> = { VND: [5, 7, 10, 15], USD: [300, 500, 800, 1000] };

export function draftFromLead(lead?: Lead): LeadDraft {
  const saved = lead?.requirements;
  const currency = saved?.budgetCurrency ?? 'VND';
  return {
    name: lead?.name ?? '',
    phone: lead?.phone ?? '',
    zones: saved?.zones ?? [],
    currency,
    budget: saved?.maxBudget ? String(currency === 'VND' ? saved.maxBudget / 1_000_000 : saved.maxBudget) : '',
    bedrooms: saved?.bedrooms ?? undefined,
    amenities: saved?.amenities ?? [],
    propertyTypes: saved?.propertyTypes ?? [],
    moveInDate: saved?.moveInDate ?? '',
    note: '',
  };
}

/** Ngân sách gửi API: VNĐ nhập theo triệu (7.5 → 7.500.000), USD giữ nguyên; trống / ≤ 0 → không đặt. */
export function budgetAmount(budget: string, currency: Currency): number | undefined {
  const amount = Number(budget.replace(',', '.'));
  return amount > 0 ? Math.round(currency === 'VND' ? amount * 1_000_000 : amount) : undefined;
}

export function requirementsOf(draft: LeadDraft, isEdit: boolean): Partial<LeadRequirements> {
  const maxBudget = budgetAmount(draft.budget, draft.currency);
  return {
    ...(isEdit ? {} : { districts: [] }), // Sửa khách: giữ khu vực gõ tay cũ
    zones: draft.zones,
    maxBudget,
    budgetCurrency: maxBudget ? draft.currency : undefined,
    bedrooms: draft.bedrooms,
    amenities: draft.amenities,
    propertyTypes: draft.propertyTypes,
    moveInDate: draft.moveInDate || undefined,
  };
}

/** Đã nhập / sửa gì so với lúc mở form chưa → rời trang thì hỏi trước (Story 28.2 AC5). */
export const isDraftDirty = (draft: LeadDraft, initial: LeadDraft) => JSON.stringify(draft) !== JSON.stringify(initial);

export const toggleItem = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((value) => value !== item) : [...list, item]);
