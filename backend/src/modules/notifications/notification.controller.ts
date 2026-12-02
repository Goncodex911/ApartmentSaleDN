import { asyncHandler } from '../../utils/async-handler.js';
import { NotificationService } from './notification.service.js';
import { WebPushService, pushSubscribeSchema, pushUnsubscribeSchema } from './web-push.service.js';

export class NotificationController {
  // GET /api/v1/notifications — 30 thông báo gần nhất + số chưa đọc
  static list = asyncHandler(async (req, res) => {
    res.status(200).json({ success: true, data: await NotificationService.listForUser(req.user!.id) });
  });

  // PATCH /api/v1/notifications/read-all
  static markAllRead = asyncHandler(async (req, res) => {
    await NotificationService.markAllRead(req.user!.id);
    res.status(200).json({ success: true });
  });

  // GET /api/v1/notifications/push-key — khóa công khai VAPID (Story 27.3)
  static pushKey = asyncHandler(async (_req, res) => {
    res.status(200).json({ success: true, data: WebPushService.publicKey() });
  });

  // POST /api/v1/notifications/push-subscribe — lưu thiết bị bật thông báo đẩy
  static pushSubscribe = asyncHandler(async (req, res) => {
    const input = pushSubscribeSchema.parse(req.body);
    await WebPushService.subscribe(req.user!.id, input, req.get('user-agent'));
    res.status(201).json({ success: true });
  });

  // DELETE /api/v1/notifications/push-subscribe — tắt thông báo đẩy trên máy này
  static pushUnsubscribe = asyncHandler(async (req, res) => {
    const { endpoint } = pushUnsubscribeSchema.parse(req.body);
    await WebPushService.unsubscribe(req.user!.id, endpoint);
    res.status(200).json({ success: true });
  });

  // POST /api/v1/notifications/push-test — gửi chuông thử tới các thiết bị của chính người gọi
  static pushTest = asyncHandler(async (req, res) => {
    const delivered = await WebPushService.sendToUser(req.user!.id, {
      title: 'Chuông thử ApartmentDN',
      body: 'Thông báo nhắc lịch hẹn đã hoạt động trên máy này.',
      tag: 'push-test',
      url: '/leads',
    });
    res.status(200).json({ success: true, data: { delivered } });
  });

  // PATCH /api/v1/notifications/:id/read
  static markRead = asyncHandler(async (req, res) => {
    await NotificationService.markRead(String(req.params.id), req.user!.id);
    res.status(200).json({ success: true });
  });
}
