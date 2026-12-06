import { IApartment } from '../apartments/apartment.model.js';
import { ApartmentService } from '../apartments/apartment.service.js';
import { updateApartmentSchema } from '../apartments/apartment.validation.js';
import { missingFields, SUGGESTION_KEYS } from '../apartments/missing-info.js';
import { AuditActor, AuditService } from '../audit/audit.service.js';
import { User } from '../auth/user.model.js';
import { NotificationService } from '../notifications/notification.service.js';
import { maskPhonesInText } from '../../utils/phone-text.js';
import { ListingReport, SUGGESTION_REASONS } from './listing-report.model.js';
import { TRUST_STEP } from './report-closing.js';
import { SuggestionInput } from './listing-report.validation.js';

/**
 * Story 21.7: CTV gửi thông tin còn thiếu của căn (không có quyền sửa căn) → Quản lý duyệt.
 * Chỉ nhận trường thuộc mã đang thiếu; 1 báo cáo mở / người / căn (index sẵn có) → không ghi đè báo lỗi khác của CTV.
 */
export async function suggestMissingInfo(apartment: IApartment, actor: AuditActor, suggestion: SuggestionInput, note = '') {
  const missing = missingFields(apartment);
  if (!missing.length) throw { status: 409, message: 'Căn đã đủ thông tin, không cần đề xuất' };
  const allowed = new Set(missing.flatMap((field) => SUGGESTION_KEYS[field]));
  if (Object.keys(suggestion).some((key) => !allowed.has(key))) throw { status: 400, message: 'Chỉ đề xuất được thông tin căn đang thiếu' };
  await createSuggestion(apartment, actor, 'MISSING_INFO', suggestion, note, 'CTV đề xuất bổ sung thông tin căn');
}

/** Story 30.1 / 31.3: CTV nhấp 2 lần vào Tiêu đề / SĐT chủ / Giá ở chi tiết căn → đề xuất sửa (không có quyền sửa căn). */
const EDIT_KEYS = new Set(['title', 'ownerPhone', 'price', 'priceUsd']); // Story 31.3: thêm giá
export async function suggestEdit(apartment: IApartment, actor: AuditActor, suggestion: SuggestionInput, note = '') {
  if (Object.keys(suggestion).some((key) => !EDIT_KEYS.has(key))) throw { status: 400, message: 'Chỉ đề xuất sửa được Tiêu đề, SĐT chủ hoặc Giá' };
  await createSuggestion(apartment, actor, 'EDIT_SUGGESTION', suggestion, note, 'CTV đề xuất sửa thông tin căn');
}

// 1 báo cáo mở / người / căn (index sẵn có) → không ghi đè báo lỗi / đề xuất khác của CTV
async function createSuggestion(apartment: IApartment, actor: AuditActor, reason: 'MISSING_INFO' | 'EDIT_SUGGESTION', suggestion: SuggestionInput, note: string, title: string) {
  const pending = { status: 409, message: 'Bạn đang có đề xuất hoặc báo lỗi chờ xử lý cho căn này' };
  if (await ListingReport.exists({ apartmentId: apartment._id, reporterId: actor.id, status: 'OPEN' })) throw pending;
  await ListingReport.create({ apartmentId: apartment._id, reporterId: actor.id, reason, note, suggestion }).catch((err) => {
    throw err.code === 11000 ? pending : err; // Bấm 2 lần cùng lúc
  });

  NotificationService.notifyManagers({ type: 'MISSING_INFO_SUGGESTED', title, body: maskPhonesInText(apartment.title), apartmentId: String(apartment._id) }).catch(() => undefined);
  AuditService.log(actor, 'CREATE_REPORT', { type: 'APARTMENT', id: apartment._id, title: apartment.title }, { reason });
}

/**
 * Quản lý áp dụng 1 đề xuất: ghi qua ApartmentService.update (validate lại bằng schema sửa căn, vị trí qua prepareLocation),
 * đóng đúng đề xuất này và +5 điểm cho người đề xuất. Đề xuất khác của căn đã đủ thông tin tự đóng trong closeFixedReports.
 */
export async function applySuggestion(apartment: IApartment, reportId: string, actor: AuditActor) {
  const report = await ListingReport.findOne({ _id: reportId, apartmentId: apartment._id, status: 'OPEN', reason: { $in: SUGGESTION_REASONS } }).lean();
  if (!report?.suggestion) throw { status: 409, message: 'Đề xuất này đã được xử lý' };

  const { street, zone, ward, coordinates, propertyType, bedrooms, price, priceUsd, title, ownerPhone } = report.suggestion;
  const location = Object.fromEntries(Object.entries({ street, zone, ward, coordinates }).filter(([, value]) => value !== undefined));
  const attributes = Object.fromEntries(Object.entries({ propertyType, bedrooms }).filter(([, value]) => value !== undefined));
  const update = updateApartmentSchema.parse({
    ...(price && { price }),
    ...(priceUsd && { priceUsd }),
    ...(title && { title }),
    ...(ownerPhone && { ownerContact: { phone: ownerPhone } }), // Gán riêng ownerContact.phone, giữ tên / ghi chú chủ
    ...(Object.keys(location).length && { location }),
    ...(Object.keys(attributes).length && { attributes }),
  });
  await ApartmentService.update(String(apartment._id), update, actor);

  await ListingReport.updateOne({ _id: report._id }, { $set: { status: 'RESOLVED', resolvedBy: actor.id, resolvedAt: new Date() } });
  const rewarded = String(report.reporterId) !== actor.id;
  if (rewarded) await User.updateOne({ _id: report.reporterId }, { $inc: { trustScore: TRUST_STEP } });
  AuditService.log(actor, 'RESOLVE_REPORT', { type: 'APARTMENT', id: apartment._id, title: apartment.title }, { action: 'APPLY_SUGGESTION', reporters: 1 });
  return { reporters: rewarded ? 1 : 0, trustDelta: rewarded ? TRUST_STEP : 0 };
}
