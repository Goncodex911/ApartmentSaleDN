import { z } from 'zod';
import { REPORT_REASONS } from './listing-report.model.js';
import { PROPERTY_TYPES, ZONES } from '../apartments/listing-taxonomy.js';
import { isValidDanangCoordinates } from '../../utils/google-maps.js';
import { vnPhone } from '../../utils/validators.js';

// Story 21.7: CTV đề xuất bổ sung — chỉ các trường dưới đây (strict: không ghi được ownerContact, status…)
const suggestionSchema = z
  .object({
    street: z.string().trim().min(2, 'Tên đường quá ngắn').max(100).optional(),
    zone: z.enum(ZONES).optional(),
    ward: z.string().trim().max(60).optional(),
    coordinates: z
      .tuple([z.number(), z.number()])
      .refine(([lng, lat]) => isValidDanangCoordinates(lng, lat), 'Vị trí phải nằm trong Đà Nẵng')
      .optional(),
    propertyType: z.enum(PROPERTY_TYPES).optional(),
    bedrooms: z.number().int().min(0).max(20).optional(),
    price: z.number().positive('Giá phải lớn hơn 0').max(1_000_000_000).optional(),
    priceUsd: z.number().positive('Giá USD phải lớn hơn 0').max(100_000).optional(),
    title: z.string().trim().min(5, 'Tiêu đề phải có ít nhất 5 ký tự').max(200).optional(), // Story 30.1
    ownerPhone: vnPhone('SĐT chủ không đúng định dạng VN').optional(), // Story 30.1
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, 'Vui lòng điền ít nhất 1 thông tin còn thiếu');
export type SuggestionInput = z.infer<typeof suggestionSchema>;

export const createReportSchema = z
  .object({
    reason: z.enum(REPORT_REASONS, 'Vui lòng chọn lý do'),
    note: z.string().trim().max(200, 'Ghi chú tối đa 200 ký tự').optional(),
    newPrice: z.number().positive('Giá mới phải lớn hơn 0').optional(), // Chỉ dùng khi lý do "Chủ tăng giá"
    suggestion: suggestionSchema.optional(), // Chỉ dùng khi lý do MISSING_INFO / EDIT_SUGGESTION
  })
  .refine((data) => (data.reason !== 'MISSING_INFO' && data.reason !== 'EDIT_SUGGESTION') || !!data.suggestion, { message: 'Vui lòng điền thông tin đề xuất', path: ['suggestion'] });
export type CreateReportInput = z.infer<typeof createReportSchema>;

// MARK_RENTED: đã cho thuê · UPDATE_PRICE: sửa giá · DISMISS: tin vẫn đúng (wrongReport = báo sai → trừ điểm người báo)
// APPLY_SUGGESTION (Story 21.7): áp dụng 1 đề xuất bổ sung của CTV
export const resolveReportSchema = z
  .object({
    action: z.enum(['MARK_RENTED', 'UPDATE_PRICE', 'DISMISS', 'APPLY_SUGGESTION']),
    price: z.number().positive('Giá mới phải lớn hơn 0').optional(),
    wrongReport: z.boolean().default(false),
    reportId: z.string().regex(/^[a-f\d]{24}$/i, 'Mã đề xuất không hợp lệ').optional(),
  })
  .refine((data) => data.action !== 'UPDATE_PRICE' || !!data.price, { message: 'Vui lòng nhập giá mới', path: ['price'] })
  .refine((data) => data.action !== 'APPLY_SUGGESTION' || !!data.reportId, { message: 'Thiếu mã đề xuất', path: ['reportId'] });
export type ResolveReportInput = z.infer<typeof resolveReportSchema>;
