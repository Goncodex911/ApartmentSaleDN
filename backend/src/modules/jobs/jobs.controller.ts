import { asyncHandler } from '../../utils/async-handler.js';
import { runDailyJobsIfDue } from './daily-jobs.js';
import { scanAppointments } from '../leads/appointment-reminder.service.js';

export class JobsController {
  /**
   * Story 32.3: cron-job.org gọi 5 phút/lần → việc hằng ngày + nhắc lịch hẹn chạy kể cả khi không ai mở app.
   * Gọi chồng với /auth/me hay bộ quét mỗi phút vẫn an toàn (khóa ngày job_runs, claim từng mốc nhắc).
   * 1 việc lỗi không chặn việc kia; lỗi chỉ ghi log, cron vẫn nhận 200 để không bị tự tắt job.
   */
  static tick = asyncHandler(async (_req, res) => {
    const [daily, reminders] = await Promise.allSettled([runDailyJobsIfDue(), scanAppointments()]);
    for (const result of [daily, reminders]) {
      if (result.status === 'rejected') console.error('[Lịch chạy] Lỗi:', result.reason?.message || result.reason);
    }
    res.status(200).json({
      success: true,
      dailyRan: daily.status === 'fulfilled' && daily.value,
      remindersSent: reminders.status === 'fulfilled' ? reminders.value : 0,
    });
  });
}
