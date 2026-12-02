import { Router } from 'express';
import { authMiddleware } from '../../middlewares/auth.js';
import { NotificationController } from './notification.controller.js';
import { rateLimit } from '../../middlewares/rate-limit.js';
import { AuthRequest } from '../../middlewares/auth.js';

// Thông báo trong app (Story 6.3): frontend hỏi định kỳ 30 giây
const router = Router();
router.use(authMiddleware);

router.get('/', NotificationController.list);
router.patch('/read-all', NotificationController.markAllRead);
// Web Push (Story 27.3) — đặt trước '/:id/...' cho dễ đọc
const pushTestLimit = rateLimit({ windowMs: 10 * 60_000, max: 5, message: 'Bạn gửi thử quá nhiều, vui lòng chờ 10 phút', key: (req) => `push-test:${(req as AuthRequest).user!.id}` });
router.get('/push-key', NotificationController.pushKey);
router.post('/push-subscribe', NotificationController.pushSubscribe);
router.delete('/push-subscribe', NotificationController.pushUnsubscribe);
router.post('/push-test', pushTestLimit, NotificationController.pushTest);
router.patch('/:id/read', NotificationController.markRead);

export const notificationRoutes = router;
