import webpush from 'web-push';
import { z } from 'zod';
import { PushSubscription } from './push-subscription.model.js';

/**
 * Thông báo đẩy Web Push (Story 27.3) — tự mã hóa payload + ký VAPID qua gói `web-push`, không cần Firebase / OneSignal.
 * Thiếu biến VAPID → tự tắt êm: API push-key trả enabled=false, các kênh khác (Telegram, trong app) vẫn chạy.
 */
export const MAX_DEVICES_PER_USER = 10;
const PUSH_TTL_SECONDS = 60 * 60; // Máy tắt mạng quá 1 giờ → bỏ, nhắc lịch cũ không còn ý nghĩa

let configured: boolean | undefined;
function isConfigured(): boolean {
  if (configured !== undefined) return configured;
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;
  configured = Boolean(VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY && VAPID_SUBJECT);
  if (configured) webpush.setVapidDetails(VAPID_SUBJECT!, VAPID_PUBLIC_KEY!, VAPID_PRIVATE_KEY!);
  else console.warn('[web-push] Thiếu VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY / VAPID_SUBJECT → tắt thông báo đẩy');
  return configured;
}

const base64Url = z.string().regex(/^[A-Za-z0-9_-]+=*$/, 'Khóa thiết bị không hợp lệ').max(200);
export const pushSubscribeSchema = z.object({
  endpoint: z.url().startsWith('https://', 'Endpoint phải là https').max(1000),
  keys: z.object({ p256dh: base64Url, auth: base64Url }),
});
export const pushUnsubscribeSchema = pushSubscribeSchema.pick({ endpoint: true });

export interface PushPayload {
  title: string;
  body: string;
  tag?: string;
  url?: string;
  leadId?: string;
  actions?: { action: string; title: string }[];
}

export class WebPushService {
  static publicKey() {
    return isConfigured() ? { enabled: true, publicKey: process.env.VAPID_PUBLIC_KEY! } : { enabled: false, publicKey: null };
  }

  /** Lưu thiết bị; quá 10 thiết bị / người → xóa thiết bị cũ nhất. */
  static async subscribe(userId: string, input: z.infer<typeof pushSubscribeSchema>, userAgent?: string) {
    await PushSubscription.updateOne(
      { endpoint: input.endpoint },
      { $set: { userId, keys: input.keys, userAgent: userAgent?.slice(0, 300) } },
      { upsert: true }
    );
    const stale = await PushSubscription.find({ userId }).sort({ createdAt: -1 }).skip(MAX_DEVICES_PER_USER).select('_id').lean();
    if (stale.length) await PushSubscription.deleteMany({ _id: { $in: stale.map((item) => item._id) } });
  }

  static async unsubscribe(userId: string, endpoint: string) {
    await PushSubscription.deleteOne({ userId, endpoint });
  }

  /** Khóa tài khoản / đăng xuất mọi thiết bị → máy cũ không nhận thông báo nữa. */
  static async removeAllForUser(userId: string) {
    await PushSubscription.deleteMany({ userId });
  }

  /** Gửi tới mọi thiết bị của 1 người; trả số thiết bị nhận thành công. Không bao giờ ném lỗi. */
  static async sendToUser(userId: string, payload: PushPayload): Promise<number> {
    if (!isConfigured()) return 0;
    const devices = await PushSubscription.find({ userId }).lean();
    const body = JSON.stringify(payload);
    const results = await Promise.all(
      devices.map(async (device) => {
        try {
          await webpush.sendNotification({ endpoint: device.endpoint, keys: device.keys }, body, { TTL: PUSH_TTL_SECONDS, urgency: 'high' });
          await PushSubscription.updateOne({ _id: device._id }, { $set: { lastSuccessAt: new Date() } });
          return 1;
        } catch (err) {
          // 404 / 410: người dùng đã gỡ app / thu hồi quyền → bỏ thiết bị
          const status = (err as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410) await PushSubscription.deleteOne({ _id: device._id }).catch(() => undefined);
          else console.warn(`[web-push] Gửi lỗi (${status ?? 'mạng'})`);
          return 0;
        }
      })
    );
    return results.reduce<number>((sum, ok) => sum + ok, 0);
  }
}
