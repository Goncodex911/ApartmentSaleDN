import { apiClient } from './client.js';
import { Apartment } from './apartmentApi.js';

export type LeadStage = 'NEW' | 'CONSULTING' | 'VIEWING' | 'DEPOSITED' | 'LOST';

export type LeadAmenity = 'pool' | 'allowPets' | 'privateWasher' | 'elevator';

export interface LeadRequirements {
  districts: string[]; // Khu vực gõ tay (khách cũ, chat AI)
  zones?: string[]; // Story 11.1
  propertyTypes?: string[];
  maxBudget?: number;
  budgetCurrency?: 'VND' | 'USD';
  amenities?: LeadAmenity[];
  moveInDate?: string;
  bedrooms?: number;
  allowPets?: boolean;
  carParking?: boolean;
}

export interface LeadNote {
  _id: string;
  content: string;
  isSystem: boolean;
  createdAt: string;
}

// Lịch hẹn xem phòng & báo thức (Story 27.1)
export type AppointmentStatus = 'UPCOMING' | 'ACKNOWLEDGED' | 'SNOOZED' | 'DONE';
export type AppointmentAction = 'acknowledge' | 'snooze' | 'done';
export interface ViewingApartment {
  _id: string;
  title: string;
  price?: number;
  location?: { street?: string; address?: string; mapUrl?: string; coordinates?: [number, number] }; // [kinh độ, vĩ độ]
}

export interface Lead {
  _id: string;
  name: string;
  phone?: string;
  source: 'MANUAL' | 'AI_CHAT';
  stage: LeadStage;
  viewingAt?: string;
  viewingApartmentId?: string | ViewingApartment; // Danh sách khách trả kèm căn hẹn xem (Story 27.2)
  viewingNote?: string;
  reminderOffsets?: number[];
  remindedOffsets?: number[];
  appointmentStatus?: AppointmentStatus;
  snoozeUntil?: string;
  lostReason?: string;
  requirements: LeadRequirements;
  notes: LeadNote[];
  lastActivityAt: string;
  createdAt: string;
}

export interface CreateLeadPayload {
  name: string;
  phone?: string;
  requirements?: Partial<LeadRequirements>;
  note?: string;
}

export interface ChangeStagePayload {
  stage: LeadStage;
  viewingAt?: string;
  viewingApartmentId?: string; // '' = bỏ chọn căn
  viewingNote?: string;
  reminderOffsets?: number[];
  lostReason?: string;
  depositedApartmentId?: string; // Story 14.8: căn khách đã cọc → báo Quản lý xác nhận
}

// Story 11.1: điểm phù hợp khách ↔ căn
export interface LeadMatch {
  score: number;
  reasons: string[];
}
export interface LeadMatchedApartment extends LeadMatch {
  apartment: Apartment;
}

const unwrap = <T,>(promise: Promise<{ data: { data: T } }>) => promise.then((res) => res.data.data);

// Phễu khách hàng (Story 6.1) — backend chỉ trả khách của người đang đăng nhập
export const leadApi = {
  list: () => unwrap<Lead[]>(apiClient.get('/leads')),
  getById: (id: string) => unwrap<Lead>(apiClient.get(`/leads/${id}`)),
  getMatches: (id: string) => unwrap<LeadMatchedApartment[]>(apiClient.get(`/leads/${id}/matches`)),
  getMatchScore: (id: string, apartmentId: string) => unwrap<LeadMatch>(apiClient.get(`/leads/${id}/matches/${apartmentId}`)),
  create: (payload: CreateLeadPayload) => unwrap<Lead>(apiClient.post('/leads', payload)),
  update: (id: string, payload: Partial<CreateLeadPayload>) => unwrap<Lead>(apiClient.patch(`/leads/${id}`, payload)),
  changeStage: (id: string, payload: ChangeStagePayload) => unwrap<Lead>(apiClient.patch(`/leads/${id}/stage`, payload)),
  appointmentAction: (id: string, action: AppointmentAction, snoozeMinutes?: number) =>
    unwrap<Lead>(apiClient.patch(`/leads/${id}/appointment-action`, { action, snoozeMinutes })),
  addNote: (id: string, content: string) => unwrap<Lead>(apiClient.post(`/leads/${id}/notes`, { content })),
  remove: (id: string) => apiClient.delete(`/leads/${id}`),
};
