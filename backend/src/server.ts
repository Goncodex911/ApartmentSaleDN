import './config/env.js'; // Nạp .env TRƯỚC mọi module khác (xem giải thích trong config/env.ts)
import { app } from './app.js';
import { connectDB } from './config/db.js';
import { TelegramService } from './modules/ingestion/telegram.service.js';
import { TelegramUserbotService } from './modules/ingestion/telegram-userbot.service.js';
import { TelegramHarvestService } from './modules/ingestion/telegram-harvest.service.js';
import { sanitize } from './modules/health/service-health.js';
import { startAppointmentReminders } from './modules/leads/appointment-reminder.service.js';

const PORT = process.env.PORT || 5000;

async function startServer() {
  await connectDB();
  let stopReminders = () => {};
  const server = app.listen(PORT, () => {
    console.log(`[Server] Máy chủ đang chạy tại http://localhost:${PORT}`);
    // Khởi động bot Telegram nếu có token cấu hình
    TelegramService.start();
    // Story 19.2: bật lại bộ đón tin Telegram cá nhân đang bật trước khi máy chủ tắt (Render ngủ / deploy).
    // Chờ 45 giây: Render deploy chạy chồng bản cũ vài chục giây — 2 máy chủ cùng dùng 1 phiên Telegram dễ bị Telegram thu hồi phiên
    setTimeout(() => {
      TelegramHarvestService.resumeListeners().catch((err) => console.error('[Telegram] Không bật lại được bộ đón tin:', err?.message));
    }, 45_000).unref();
    stopReminders = startAppointmentReminders(); // Story 27.4: quét nhắc lịch hẹn mỗi phút
    // Dọn ảnh tin CTV (Story 8.6) + nhắc tái ký (Story 11.5) chạy theo ngày ở modules/jobs/daily-jobs.ts
  });

  // Xử lý tắt êm ái khi dừng server
  let stopping = false;
  const shutdown = async (exitCode = 0) => {
    if (stopping) return;
    stopping = true;
    console.log('[Server] Đang dừng máy chủ...');
    // Kết nối SSE (Story 11.4) giữ server.close chờ mãi → sau 10 giây thoát luôn
    setTimeout(() => process.exit(exitCode), 10_000).unref();
    TelegramService.stop();
    stopReminders();
    // Đóng kết nối Telegram cá nhân trước khi bản mới (deploy) mở lại bằng cùng phiên → tránh Telegram thu hồi phiên
    await TelegramUserbotService.disconnectAll().catch(() => undefined);
    server.close(() => {
      process.exit(exitCode);
    });
  };

  process.on('SIGINT', () => void shutdown());
  process.on('SIGTERM', () => void shutdown());

  // Story 26.5: lưới an toàn — 1 lời hứa bị từ chối không ai bắt (VD thư viện Telegram) KHÔNG làm sập cả máy chủ
  process.on('unhandledRejection', (reason: any) => {
    console.error('[Process] Lỗi chưa xử lý:', sanitize(String(reason?.stack || reason?.message || reason)));
  });
  // Ngoại lệ đồng bộ chưa bắt: trạng thái tiến trình có thể đã hỏng → tắt êm, Render tự khởi động lại
  process.on('uncaughtException', (err) => {
    console.error('[Process] Ngoại lệ chưa bắt, khởi động lại máy chủ:', sanitize(String(err?.stack || err)));
    void shutdown(1);
  });
}

startServer();

