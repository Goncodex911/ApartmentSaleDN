import { z } from 'zod';
import { isValidObjectId } from 'mongoose';
import { vnPhone } from '../../utils/validators.js';
import { LEAD_AMENITIES, LEAD_STAGES, REMINDER_OFFSETS } from './lead.model.js';
import { PROPERTY_TYPES, ZONES } from '../apartments/listing-taxonomy.js';

const requirementsSchema = z.object({
  districts: z.array(z.string().trim().min(1).max(50)).max(10).optional(),
  zones: z.array(z.enum(ZONES)).max(ZONES.length).optional(),
  propertyTypes: z.array(z.enum(PROPERTY_TYPES)).max(PROPERTY_TYPES.length).optional(),
  maxBudget: z.number().positive('Ngân sách phải lớn hơn 0').optional(),
  budgetCurrency: z.enum(['VND', 'USD']).optional(),
  amenities: z.array(z.enum(LEAD_AMENITIES)).max(LEAD_AMENITIES.length).optional(),
  moveInDate: z.string().trim().max(50).optional(),
  bedrooms: z.number().int().min(0).max(10).optional(),
  allowPets: z.boolean().optional(),
  carParking: z.boolean().optional(),
});

// Mốc nhắc trước giờ hẹn (phút) — tối đa 4 mốc, chỉ trong danh sách cho phép (Story 27.1)
export const reminderOffsetsSchema = z
  .array(z.number().refine((value) => (REMINDER_OFFSETS as readonly number[]).includes(value), 'Mốc nhắc không hợp lệ'))
  .min(1, 'Chọn ít nhất 1 mốc nhắc')
  .max(4, 'Tối đa 4 mốc nhắc');
const objectId = (message: string) => z.string().refine(isValidObjectId, message);

const noteContent = z.string().trim().min(1, 'Ghi chú không được để trống').max(1000, 'Ghi chú tối đa 1000 ký tự');

export const createLeadSchema = z.object({
  name: z.string().trim().min(1, 'Vui lòng nhập tên khách').max(100),
  phone: vnPhone('Số điện thoại khách không hợp lệ').optional().or(z.literal('')),
  requirements: requirementsSchema.optional(),
  note: noteContent.optional(),
});

export const updateLeadSchema = createLeadSchema.omit({ note: true }).partial();

export const changeStageSchema = z
  .object({
    stage: z.enum(LEAD_STAGES),
    viewingAt: z.iso.datetime().optional(),
    viewingApartmentId: objectId('Mã căn hẹn xem không hợp lệ').or(z.literal('')).optional(), // '' = bỏ chọn căn
    viewingNote: z.string().trim().max(300, 'Ghi chú hẹn tối đa 300 ký tự').optional(),
    reminderOffsets: reminderOffsetsSchema.optional(),
    lostReason: z.string().trim().max(300).optional(),
    depositedApartmentId: objectId('Mã căn hộ không hợp lệ').optional(),
  })
  .refine((data) => data.stage !== 'VIEWING' || !!data.viewingAt, {
    message: 'Vui lòng chọn ngày giờ hẹn xem phòng',
    path: ['viewingAt'],
  })
  .refine((data) => data.stage !== 'LOST' || !!data.lostReason, {
    message: 'Vui lòng nhập lý do khách hủy / không hợp',
    path: ['lostReason'],
  });

export const addNoteSchema = z.object({ content: noteContent });

// Thao tác nhanh trên lịch hẹn: Đã nhận / Báo lại / Đã xong (Story 27.1 AC4)
export const SNOOZE_MINUTES = [5, 10, 15, 30] as const;
export const appointmentActionSchema = z.object({
  action: z.enum(['acknowledge', 'snooze', 'done']),
  snoozeMinutes: z.number().refine((value) => (SNOOZE_MINUTES as readonly number[]).includes(value), 'Thời gian báo lại không hợp lệ').optional(),
});

export type CreateLeadInput = z.infer<typeof createLeadSchema>;
export type UpdateLeadInput = z.infer<typeof updateLeadSchema>;
export type ChangeStageInput = z.infer<typeof changeStageSchema>;
export type AppointmentActionInput = z.infer<typeof appointmentActionSchema>;
