import { Schema, model, Document, Types } from 'mongoose';

export const LEAD_STAGES = ['NEW', 'CONSULTING', 'VIEWING', 'DEPOSITED', 'LOST'] as const;
export type LeadStage = (typeof LEAD_STAGES)[number];
// Khách còn đang tìm phòng → được nhận gợi ý ghép căn (Story 6.3)
export const OPEN_LEAD_STAGES: LeadStage[] = ['NEW', 'CONSULTING', 'VIEWING'];
export const MAX_NOTES_PER_LEAD = 200;

// Tiện ích khách bắt buộc phải có (Story 11.1)
export const LEAD_AMENITIES = ['pool', 'allowPets', 'privateWasher', 'elevator'] as const;
export type LeadAmenity = (typeof LEAD_AMENITIES)[number];

// Lịch hẹn xem phòng & báo thức (Story 27.1)
export const APPOINTMENT_STATUSES = ['UPCOMING', 'ACKNOWLEDGED', 'SNOOZED', 'DONE'] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];
export const REMINDER_OFFSETS = [0, 5, 10, 15, 30, 60, 120, 1440] as const; // Phút trước giờ hẹn
export const DEFAULT_REMINDER_OFFSETS = [30, 10];

export interface ILeadRequirements {
  districts: string[]; // Khu vực gõ tay (khách cũ, chat AI) — vẫn dùng khi ghép
  zones?: string[]; // Khu vực theo danh sách ZONES (Story 11.1)
  propertyTypes?: string[];
  maxBudget?: number;
  budgetCurrency?: 'VND' | 'USD'; // Không có = VNĐ
  amenities?: LeadAmenity[];
  moveInDate?: string;
  bedrooms?: number;
  allowPets?: boolean;
  carParking?: boolean;
}

export interface ILeadNote {
  _id?: Types.ObjectId;
  content: string;
  isSystem: boolean; // Ghi chú do hệ thống tự sinh (chuyển giai đoạn, AI chat...)
  createdAt: Date;
}

// Khách hàng trong phễu CRM của từng CTV (Story 6.1)
export interface ILead extends Document {
  ctvId: Types.ObjectId;
  name: string;
  phone?: string;
  source: 'MANUAL' | 'AI_CHAT';
  stage: LeadStage;
  viewingAt?: Date;
  viewingApartmentId?: Types.ObjectId;
  viewingNote?: string;
  reminderOffsets: number[];
  remindedOffsets: number[]; // Mốc đã nhắc → bộ quét không gửi trùng (Story 27.4)
  appointmentStatus?: AppointmentStatus;
  snoozeUntil?: Date;
  lostReason?: string;
  depositedApartmentId?: Types.ObjectId;
  requirements: ILeadRequirements;
  notes: ILeadNote[];
  lastActivityAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const leadSchema = new Schema<ILead>(
  {
    ctvId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, trim: true },
    source: { type: String, enum: ['MANUAL', 'AI_CHAT'], default: 'MANUAL' },
    stage: { type: String, enum: LEAD_STAGES, default: 'NEW' },
    viewingAt: { type: Date },
    viewingApartmentId: { type: Schema.Types.ObjectId, ref: 'Apartment' },
    viewingNote: { type: String, trim: true, maxlength: 300 },
    reminderOffsets: { type: [Number], enum: REMINDER_OFFSETS, default: () => [...DEFAULT_REMINDER_OFFSETS] },
    remindedOffsets: { type: [Number], default: [] },
    appointmentStatus: { type: String, enum: APPOINTMENT_STATUSES },
    snoozeUntil: { type: Date },
    lostReason: { type: String, trim: true },
    depositedApartmentId: { type: Schema.Types.ObjectId, ref: 'Apartment' },
    requirements: {
      districts: { type: [String], default: [] },
      zones: { type: [String], default: undefined },
      propertyTypes: { type: [String], default: undefined },
      maxBudget: { type: Number },
      budgetCurrency: { type: String, enum: ['VND', 'USD'] },
      amenities: { type: [String], enum: LEAD_AMENITIES, default: undefined },
      moveInDate: { type: String, trim: true },
      bedrooms: { type: Number },
      allowPets: { type: Boolean },
      carParking: { type: Boolean },
    },
    notes: [
      {
        content: { type: String, required: true, trim: true },
        isSystem: { type: Boolean, default: false },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    lastActivityAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

leadSchema.index({ ctvId: 1, lastActivityAt: -1 });
leadSchema.index({ stage: 1 }); // So khớp căn mới với khách đang mở (Story 6.3)
// Bộ quét nhắc lịch mỗi phút (Story 27.4)
leadSchema.index({ appointmentStatus: 1, viewingAt: 1 });
leadSchema.index({ appointmentStatus: 1, snoozeUntil: 1 });

/** Thêm ghi chú mới lên đầu danh sách, chỉ giữ MAX_NOTES_PER_LEAD ghi chú gần nhất. */
export function pushLeadNote(lead: ILead, content: string, isSystem = false): void {
  lead.notes.unshift({ content, isSystem, createdAt: new Date() });
  if (lead.notes.length > MAX_NOTES_PER_LEAD) lead.notes.splice(MAX_NOTES_PER_LEAD);
  lead.lastActivityAt = new Date();
}

export const Lead = model<ILead>('Lead', leadSchema);
