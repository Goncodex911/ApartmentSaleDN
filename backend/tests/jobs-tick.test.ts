import { afterEach, describe, expect, it, vi } from 'vitest';

const runDailyJobsIfDue = vi.fn();
const scanAppointments = vi.fn();
vi.mock('../src/modules/jobs/daily-jobs.js', () => ({ runDailyJobsIfDue }));
vi.mock('../src/modules/leads/appointment-reminder.service.js', () => ({ scanAppointments }));

const { JobsController } = await import('../src/modules/jobs/jobs.controller.js');
const { requireWebhookSecret } = await import('../src/middlewares/webhook-secret.js');

const mockRes = () => {
  const res: any = { status: vi.fn(() => res), json: vi.fn(() => res) };
  return res;
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  runDailyJobsIfDue.mockReset();
  scanAppointments.mockReset();
});

describe('POST /jobs/tick (Story 32.3)', () => {
  it('sai secret → 401, không chạy việc nào', () => {
    vi.stubEnv('INGESTION_WEBHOOK_SECRET', 'dung');
    const res = mockRes();
    const next = vi.fn();
    requireWebhookSecret({ get: () => 'sai' } as any, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('chạy cả việc hằng ngày và nhắc lịch hẹn', async () => {
    runDailyJobsIfDue.mockResolvedValue(true);
    scanAppointments.mockResolvedValue(2);
    const res = mockRes();
    await JobsController.tick({} as any, res, vi.fn());
    expect(res.json).toHaveBeenCalledWith({ success: true, dailyRan: true, remindersSent: 2 });
  });

  it('1 việc lỗi thì việc kia vẫn chạy, vẫn trả 200', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    runDailyJobsIfDue.mockRejectedValue(new Error('Mongo chập chờn'));
    scanAppointments.mockResolvedValue(1);
    const res = mockRes();
    await JobsController.tick({} as any, res, vi.fn());
    expect(scanAppointments).toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ success: true, dailyRan: false, remindersSent: 1 });
  });
});
