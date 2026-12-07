# EPIC 29 — Rà soát toàn hệ thống (07/12/2026) & khắc phục

> Nhánh rà soát: `feat/story-31-send-status-price` (commit `d8b8ae5`). Phạm vi: backend `src/` (19 module), frontend `src/`, cấu hình deploy (Render free + Netlify).

## 0. Tình trạng chung

| Kiểm tra | Kết quả |
|---|---|
| Typecheck backend (`tsc --noEmit`) | Sạch |
| Typecheck + build frontend (`vite build`) | Sạch, chunk chính **660 kB** |
| Test backend (vitest) | 222/222 qua |
| Test frontend (vitest) | 111/111 qua |
| Lint | **Không có** — cả 2 phía chưa cài ESLint, `npm run lint` không tồn tại |

Những phần đã làm tốt, không cần sửa: phân quyền route (mọi route đều có `authMiddleware`/`requireRoles` hoặc `requireWebhookSecret`), che SĐT chủ nhà thống nhất qua `ApartmentService.maskApartment`, CTV chỉ xem được Lead/tin của mình (lọc `ctvId` trong truy vấn, không lộ tồn tại), regex từ input đều đã escape, chống bấm duyệt 2 lần (claim `status: PENDING`), xử lý 409 của Telegram khi deploy chồng.

---

## 1. Danh sách vấn đề (xếp theo mức độ)

### 🔴 CAO — dễ gây sập / mất dữ liệu

**H1. Route upload cũ giữ file trong RAM, dễ làm sập máy chủ (OOM)**
- `backend/src/modules/apartments/apartment.routes.ts:18-25` + `middlewares/upload.ts`: `multer.memoryStorage()`, 10 file × 25 MB → một request có thể chiếm tới 250 MB RAM; Render free chỉ có 512 MB.
- Frontend **không còn gọi** route này (`apartmentApi.uploadMedia` không có nơi dùng; mọi nơi đã chuyển sang `/upload-signature` tải thẳng lên Cloudinary — Story 10.2).
- Hậu quả nếu bị gọi (script, bản app cũ còn cache, kẻ xấu có tài khoản CTV): tiến trình bị kill → bot Telegram, bộ đón tin, SSE đều rớt.
- Sửa: xóa route `/upload-media`, `ApartmentController.uploadMedia`, `ApartmentService.uploadMedia`, `middlewares/upload.ts`, `apartmentApi.uploadMedia`, mục `MulterError` trong `error.ts`, gỡ package `multer` nếu không còn ai dùng. **Diff âm.**

**H2. Khóa mã hóa phiên Telegram dính vào `JWT_SECRET`**
- `backend/src/utils/crypto.util.ts:6`: `scryptSync(JWT_SECRET, 'salt_telegram_userbot_session', 32)`.
- Đổi `JWT_SECRET` (khi nghi lộ khóa, hoặc tạo lại Blueprint Render — `render.yaml` để `generateValue: true`) → **toàn bộ phiên Telegram cá nhân không giải mã được**, bộ đón tin chết im lặng, Quản lý phải đăng nhập lại hết.
- Ngược lại: lộ `JWT_SECRET` = lộ luôn quyền đọc mọi phiên Telegram (truy cập toàn bộ tài khoản Telegram của Quản lý).
- Sửa: biến mới `SESSION_ENCRYPTION_KEY` (thêm vào `.env.example`, `render.yaml`); giải mã thử khóa mới, lỗi thì thử khóa cũ (từ `JWT_SECRET`) rồi mã hóa lại bằng khóa mới.

**H3. Việc định kỳ phụ thuộc "có người mở app" và "máy chủ còn thức"**
- Việc hằng ngày (nhắc tái ký, dọn Thùng rác, cảnh báo hạn mức, tổng hợp căn thiếu tin) chỉ chạy khi có người gọi `GET /auth/me` (`auth.controller.ts:116`). Cuối tuần / ngày lễ không ai mở app → không chạy.
- Khóa ngày được ghi **trước** khi chạy (`jobs/daily-jobs.ts:35`); một việc lỗi (VD Mongo chập chờn) → hôm đó không chạy lại.
- Nhắc lịch hẹn (`leads/appointment-reminder.service.ts:120`) là `setInterval` trong tiến trình: phụ thuộc hoàn toàn vào cron-job.org giữ Render thức; job đó tắt/lỗi → **khách đến xem nhà mà CTV không được nhắc**.
- Sửa (nhỏ): thêm `POST /api/v1/jobs/tick` bảo vệ bằng `requireWebhookSecret`, chạy `runDailyJobsIfDue()` + `scanAppointments()`. Đổi job cron-job.org đang ping `/health` sang gọi `/jobs/tick` → vừa giữ thức vừa bảo đảm lịch. Trang Sức khỏe cảnh báo khi `lastDailyRun` cũ hơn 1 ngày.

### 🟠 TRUNG BÌNH — logic có lỗ hổng / trải nghiệm chưa chỉn chu

**M1. Duyệt tin CTV có thể tạo căn trùng**
- `submissions/submission.service.ts:101-130`: nếu `ApartmentService.create` thành công nhưng `submission.save()` lỗi → `catch` trả tin về `PENDING` trong khi căn đã nằm trong kho → Quản lý bấm duyệt lại → **2 căn giống nhau**.
- Sửa: trong `catch`, chỉ trả về `PENDING` khi chưa tạo được căn; đã có `apartmentId` thì ghi `apartmentId` bằng `updateOne` rồi mới ném lỗi.

**M2. ~~Tác vụ cào tin Telegram mất khi deploy~~ — không cần sửa**
- Tiến trình lưu trong RAM (`ingestion/telegram-scrape-task.service.ts:36`), nhưng `frontend/src/hooks/useScrapeTask.ts:41` đã xử lý 404 (dừng hỏi, báo lỗi); cào lại không sinh trùng nhờ `TelegramScrapedMessage`. Phát hiện khi viết story (07/12/2026), không tạo story.

**M3. Ba luồng chia sẻ chồng chéo, hành vi khác nhau**
- `utils/shareChannel.ts → dispatchZaloShare`: tải **4** ảnh thành file rời bằng `<a download>`, nội dung từ `generateZaloPost`.
- `components/apartment/SendToCustomerButton.tsx` (Story 31.1): khay Chia sẻ, **10** ảnh, nội dung từ `buildShareText`.
- `components/apartment/DownloadPhotosButton.tsx` + `ZaloPostStudioModal` + `WhatsAppPreviewModal` + `MultiChannelSharePopover`.
- CTV gặp 3 nút, 3 kiểu nội dung, 2 giới hạn ảnh khác nhau. Gộp lại trong **Epic 30** (luồng gửi nhóm dùng chung 1 lõi).

**M4. Chunk JS chính 660 kB**
- Báo cáo QA cũ `PERF-01` mới làm một phần (`App.tsx` có lazy route), nhưng modal nặng (Zalo Studio, Lead, Map QA…) vẫn nằm trong bundle chính. CTV mở app bằng 4G lần đầu chậm.
- Sửa: `React.lazy` cho modal/sheet lớn mở theo thao tác; kiểm tra lại bằng `vite build`.

**M5. Sửa căn đồng thời ghi đè nhau không báo**
- `apartments/apartment.service.ts:116`: đọc → sửa → `save()`, không kiểm tra phiên bản. 2 Quản lý (hoặc Quản lý duyệt đề xuất sửa giá của CTV — Story 31.3 — trong lúc người khác đang mở form) cùng sửa 1 trường → người sau ghi đè, không ai biết.
- Sửa: client gửi `updatedAt` đã thấy; khác DB → 409 "Căn vừa được người khác sửa, tải lại".

### 🟡 THẤP — nợ kỹ thuật, vi phạm quy chuẩn `WORKING_RULES.md`

| # | Vấn đề | Vị trí | Đề xuất |
|---|---|---|---|
| L1 | Không có ESLint (quy tắc mục 4 yêu cầu lint) → không bắt được unused import, thiếu deps của hook | `frontend/`, `backend/` | Cài `eslint` + `typescript-eslint` + `eslint-plugin-react-hooks`, cấu hình tối thiểu |
| L2 | File > 300 dòng | `MapQAPage.tsx` (440), `apartmentApi.ts` (355), `apartment.service.ts` (354), `telegram-harvest.service.ts` (330) | Tách khi sửa tới, không tách riêng |
| L3 | `any` nhiều (BE 104, FE 53); `maskApartment` trả `any` nên TypeScript không chặn được việc lỡ trả `ownerContact` cho CTV | `apartment.service.ts:48` | Gõ kiểu trả về cho `maskApartment` trước, phần còn lại sửa dần |
| L4 | API chưa có header bảo mật (helmet) | `app.ts` | Thêm vài header bằng tay (`X-Content-Type-Options`, `Referrer-Policy`), không cần package |
| L5 | Bộ giới hạn tần suất, cache phiên lưu RAM → reset sau mỗi deploy; chỉ đúng khi chạy 1 bản | `middlewares/rate-limit.ts`, `auth.ts` | Ghi nhận; chỉ đổi sang Redis khi chạy nhiều bản |
| L6 | 8 `console.log` ở backend — đều là log khởi động/kết nối, riêng `telegram-harvest.service.ts:251` log mỗi bài mới | | Giữ log khởi động; dòng 251 đổi sang ghi `IngestionEvent` hoặc bỏ |

---

## 2. Story đề xuất

| Story | File | Nội dung | Ưu tiên | Ước lượng |
|---|---|---|---|---|
| 32.1 | `tasks/STORY-32.1-REMOVE-RAM-UPLOAD-ROUTE.md` | Xóa route upload RAM (H1) | Cao | Nhỏ (diff âm) |
| 32.2 | `tasks/STORY-32.2-SESSION-ENCRYPTION-KEY.md` | Khóa mã hóa phiên riêng + chuyển phiên cũ (H2) | Cao | Nhỏ |
| 32.3 | `tasks/STORY-32.3-CRON-JOBS-TICK.md` | `/jobs/tick` cho cron + cảnh báo việc hằng ngày trễ (H3) | Cao | Nhỏ |
| 32.4 | `tasks/STORY-32.4-APPROVE-NO-DUPLICATE.md` | Duyệt tin không tạo căn trùng (M1) | Trung bình | Nhỏ |
| 32.5 | `tasks/STORY-32.5-STALE-EDIT-GUARD.md` | Chống ghi đè khi sửa căn đồng thời (M5) | Trung bình | Vừa |
| ~~32.6~~ | `tasks/STORY-32.6-SPLIT-MAIN-BUNDLE.md` | ~~Giảm bundle chính (M4)~~ — **đóng**: 214 kB gzip, chủ yếu thư viện lõi | — | — |
| 32.7 | `tasks/STORY-32.7-ESLINT-SETUP.md` | ESLint + sửa lỗi lint (L1) | Thấp | Vừa |

L2–L6 không tách story riêng: sửa khi đụng tới file liên quan.

M3 (gộp luồng chia sẻ) làm trong Epic 30.

## DoD chung
- Typecheck + build 2 phía sạch, test cũ vẫn qua, logic mới (M1, M5, H3) có test.
- Biến môi trường mới có trong `.env.example` + `render.yaml` + `EXTERNAL_CONFIG.md`.
