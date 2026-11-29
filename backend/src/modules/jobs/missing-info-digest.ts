import { SystemConfigService } from '../admin/system-config.service.js';
import { countMissing } from '../apartments/missing-info.js';
import { NotificationService } from '../notifications/notification.service.js';

/** "5 thiếu giá · 4 thiếu địa chỉ · 3 thiếu loại căn" — bỏ mục bằng 0. */
export const digestBody = (counts: { address: number; type: number; price: number }) =>
  [
    counts.price && `${counts.price} thiếu giá`,
    counts.address && `${counts.address} thiếu địa chỉ`,
    counts.type && `${counts.type} thiếu loại căn`,
  ]
    .filter(Boolean)
    .join(' · ');

/**
 * Story 21.6: mỗi ngày 1 tin tổng hợp cho Quản lý (khóa ngày của runDailyJobsIfDue bảo đảm không gửi lặp).
 * Không báo từng căn mới thiếu thông tin (tránh spam khi cào Telegram); CTV xem dải nhắc trên Bảng hàng.
 */
export async function sendMissingInfoDigest() {
  if ((await SystemConfigService.get()).missingInfoDigest === false) return;
  const counts = await countMissing('MANAGER');
  if (!counts.total) return;
  await NotificationService.notifyRoles(['MANAGER'], {
    type: 'MISSING_INFO_DIGEST',
    title: `Còn ${counts.total} căn thiếu thông tin`,
    body: digestBody(counts),
  });
}
