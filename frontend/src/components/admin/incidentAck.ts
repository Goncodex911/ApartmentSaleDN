import type { ServiceStatus } from '../../api/adminApi.js';
import { notifyHealthChanged } from './adminNav.js';

/**
 * Story 29.3: Admin bấm "Đã biết" sự cố → ẩn khỏi dải cảnh báo đỏ. Lưu trên máy (localStorage), mỗi máy bấm riêng.
 * Đánh dấu gắn với TRẠNG THÁI lúc bấm: đổi loại lỗi (Lỗi → Cần thay key) hoặc hồi phục rồi lỗi lại → báo lại.
 */
type Service = ServiceStatus['service'];
type Ack = { state: ServiceStatus['state']; at: string };
const KEY = 'admin-incident-acks';

function readAcks(): Partial<Record<Service, Ack>> {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
}
const writeAcks = (acks: Partial<Record<Service, Ack>>) => localStorage.setItem(KEY, JSON.stringify(acks));

export const ackOf = (status: ServiceStatus): Ack | undefined => {
  const ack = readAcks()[status.service];
  return ack?.state === status.state ? ack : undefined;
};

export function acknowledge(status: ServiceStatus) {
  writeAcks({ ...readAcks(), [status.service]: { state: status.state, at: new Date().toISOString() } });
  notifyHealthChanged();
}

export function unacknowledge(service: Service) {
  const acks = readAcks();
  delete acks[service];
  writeAcks(acks);
  notifyHealthChanged();
}

/** Dịch vụ đã về Bình thường → xóa đánh dấu, lần lỗi sau dải đỏ hiện lại. */
export function clearRecovered(services: ServiceStatus[]) {
  const acks = readAcks();
  const recovered = services.filter((item) => item.state === 'OK' && acks[item.service]);
  if (!recovered.length) return;
  recovered.forEach((item) => delete acks[item.service]);
  writeAcks(acks);
}
