import { EventEmitter } from 'events';
import { randomBytes } from 'crypto';
import { maskPhonesInText } from '../../utils/phone-text.js';

export type RealtimeEventType = 'apartment.created' | 'apartment.status' | 'apartment.price' | 'apartment.flagged' | 'announcement.changed';

type ApartmentEventData = { id: string; status: string; price: number; priceUsd?: number; label: string; by?: string; flagged?: boolean };
export interface RealtimeEvent {
  id: string; // "<mã lần khởi động>-<số thứ tự>" — client gửi lại qua Last-Event-ID để nhận bù
  type: RealtimeEventType;
  data: ApartmentEventData | Record<string, never>; // Story 16.9: announcement.changed không kèm dữ liệu (app tự tải lại)
}

type ApartmentLike = { _id: unknown; title: string; status: string; price: number; priceUsd?: number; verification?: unknown };

// Render free chạy 1 máy chủ → giữ sự kiện trong bộ nhớ là đủ; khởi động lại thì mã khởi động đổi → client tải lại danh sách
const BOOT_ID = randomBytes(4).toString('hex');
const BUFFER_SIZE = 200;
const buffer: RealtimeEvent[] = [];
let sequence = 0;

export const realtimeBus = new EventEmitter();
realtimeBus.setMaxListeners(0); // Mỗi người đang mở app là 1 listener

export const currentEventId = () => `${BOOT_ID}-${sequence}`;

// Phát 1 sự kiện cho mọi người đang kết nối + giữ trong bộ đệm để gửi bù khi nối lại
function emit(type: RealtimeEventType, data: RealtimeEvent['data']) {
  sequence += 1;
  const event: RealtimeEvent = { id: currentEventId(), type, data };
  buffer.push(event);
  if (buffer.length > BUFFER_SIZE) buffer.shift();
  realtimeBus.emit('event', event);
}

/**
 * Story 27.4: sự kiện RIÊNG của 1 người (VD nhắc lịch hẹn khách của CTV đó).
 * Không vào bộ đệm phát lại chung → không bao giờ gửi bù nhầm sang người khác.
 */
export interface UserEvent {
  userId: string;
  type: 'appointment.reminder';
  data: Record<string, unknown>;
}
export const publishUserEvent = (userId: string, type: UserEvent['type'], data: UserEvent['data']) =>
  realtimeBus.emit('user-event', { userId, type, data } satisfies UserEvent);

/** Story 16.9: báo mọi người đang mở app tải lại dải thông báo chung (gửi mới / thu hồi). */
export const publishAnnouncementChanged = () => emit('announcement.changed', {});

/** Phát sự kiện căn hộ (Story 11.4). Tên căn che SĐT vì tin gốc có thể chứa SĐT chủ nhà. */
export function publishApartmentEvent(type: RealtimeEventType, apartment: ApartmentLike, by?: string): void {
  emit(type, {
    id: String(apartment._id),
    status: apartment.status,
    price: apartment.price,
    priceUsd: apartment.priceUsd,
    label: maskPhonesInText(apartment.title).slice(0, 80),
    by,
    flagged: Boolean(apartment.verification), // Story 13.6: nhãn "Chờ xác minh" trên thẻ
  });
}

/**
 * Sự kiện phát sau mốc lastId. Trả null khi không gửi bù được (máy chủ đã khởi động lại, hoặc mốc quá cũ đã rơi khỏi bộ đệm)
 * → client phải tải lại toàn bộ danh sách.
 */
export function eventsAfter(lastId: string): RealtimeEvent[] | null {
  const [bootId, rawSeq] = lastId.split('-');
  const lastSeq = Number(rawSeq);
  if (bootId !== BOOT_ID || !Number.isInteger(lastSeq) || lastSeq > sequence) return null;
  const oldestSeq = sequence - buffer.length + 1;
  if (lastSeq < oldestSeq - 1) return null;
  return buffer.filter((event) => Number(event.id.split('-')[1]) > lastSeq);
}
