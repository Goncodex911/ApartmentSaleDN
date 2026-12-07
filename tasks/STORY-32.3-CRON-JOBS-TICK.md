# STORY 32.3 — Lịch chạy việc định kỳ không phụ thuộc người mở app

> Thuộc Epic 29 (`docs/stories/EPIC_29_SYSTEM_AUDIT_2026_12.md`, mục H3).

## Mô tả Story
**As a** Quản lý / CTV,
**I want** việc hằng ngày (nhắc tái ký, dọn Thùng rác, cảnh báo hạn mức, tổng hợp căn thiếu tin) và nhắc lịch hẹn chạy đúng giờ kể cả khi không ai mở app,
**So that** không bỏ sót nhắc tái ký hay lịch dẫn khách xem nhà.

## Tiền điều kiện
- `runDailyJobsIfDue()` (`modules/jobs/daily-jobs.ts`) hiện chỉ được gọi ở `GET /auth/me` (`auth.controller.ts:116`). Có khóa ngày trong `job_runs` nên gọi nhiều lần vẫn chạy 1 lần/ngày.
- `scanAppointments()` (`modules/leads/appointment-reminder.service.ts:91`) chạy bằng `setInterval` mỗi phút, có cờ `scanning` chống chạy chồng.
- cron-job.org đang gọi `GET /api/v1/health` 5 phút/lần để giữ Render thức (`docs/DEPLOY_RENDER_NETLIFY.md`, Bước 8).
- `requireWebhookSecret` (header `x-webhook-secret` = `INGESTION_WEBHOOK_SECRET`) đã có sẵn.

## Tiêu chí chấp nhận (Gherkin)

**AC1 — Cổng chạy lịch**
- Given header `x-webhook-secret` đúng
- When cron-job.org gọi `POST /api/v1/jobs/tick`
- Then máy chủ chạy `runDailyJobsIfDue()` và `scanAppointments()`, trả `{ success: true, dailyRan: boolean, remindersSent: number }`.
- And sai/thiếu secret → 401; chưa cấu hình secret → 503 (hành vi sẵn có của `requireWebhookSecret`).

**AC2 — Không chạy trùng**
- Given `/jobs/tick`, `/auth/me` và `setInterval` cùng chạy trong 1 phút
- Then việc hằng ngày vẫn chỉ chạy 1 lần/ngày (khóa `job_runs`).
- And mỗi lịch hẹn chỉ nhắc 1 lần cho mỗi mốc (claim sẵn có).

**AC3 — Trang Sức khỏe cảnh báo việc hằng ngày trễ**
- Given Admin mở trang Sức khỏe hệ thống
- When `dailyJobsLastRun` khác ngày hôm nay (giờ VN) và đã qua 07:00 sáng
- Then dòng "Việc hằng ngày chạy gần nhất" hiện màu cảnh báo, kèm gợi ý "Kiểm tra job cron-job.org gọi /jobs/tick".

**AC4 — Giữ cách cũ làm dự phòng**
- `GET /auth/me` vẫn gọi `runDailyJobsIfDue()`; `setInterval` nhắc lịch vẫn chạy.

## Phạm vi kỹ thuật
**Backend**
- Mới `src/modules/jobs/jobs.routes.ts`: `router.post('/tick', requireWebhookSecret, JobsController.tick)`.
- Mới `src/modules/jobs/jobs.controller.ts`: `tick` gọi 2 hàm qua `Promise.allSettled`, lỗi chuyển cho `errorHandler`. Không có logic nghiệp vụ mới nên không cần service.
- `src/app.ts`: `app.use('/api/v1/jobs', jobsRoutes)`.

**Frontend**
- `src/pages/AdminHealthPage.tsx` (dòng ~89): so sánh `jobsLastRun` với ngày VN hôm nay → class cảnh báo + gợi ý (AC3).

**Tài liệu**
- `docs/DEPLOY_RENDER_NETLIFY.md` Bước 8: đổi job cron-job.org thành `POST https://<api>/api/v1/jobs/tick`, header `x-webhook-secret: <INGESTION_WEBHOOK_SECRET>`, 5 phút/lần (vừa giữ thức vừa chạy lịch). `.github/workflows/keep-render-awake.yml` giữ nguyên gọi `/health`.
- `.env.example`: ghi chú `INGESTION_WEBHOOK_SECRET` dùng thêm cho `/jobs/tick`.

## Kiểm thử & DoD
- Test `tests/jobs-tick.test.ts` (supertest hoặc gọi controller với mock):
  - sai secret → 401;
  - đúng secret → gọi cả 2 hàm;
  - 1 hàm lỗi, hàm kia vẫn chạy.
- Build + test 2 phía qua.
- Thử thật: `curl -X POST -H "x-webhook-secret: ..." /api/v1/jobs/tick` trên local → 200.
- Hướng dẫn chủ dự án đổi job trên cron-job.org sau khi deploy.
