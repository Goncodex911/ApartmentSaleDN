import { Router } from 'express';
import { requireWebhookSecret } from '../../middlewares/webhook-secret.js';
import { JobsController } from './jobs.controller.js';

export const jobsRoutes = Router();

// POST /api/v1/jobs/tick — cổng chạy lịch cho cron-job.org (Story 32.3), bắt buộc header x-webhook-secret
jobsRoutes.post('/tick', requireWebhookSecret, JobsController.tick);
