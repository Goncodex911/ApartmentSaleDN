# STORY 26.6: Giao Diện Tự Thử Lại Khi Máy Chủ Đang Khởi Động (Frontend Wake & Retry)

**Bối cảnh:** `docs/stories/EPIC_26_SYSTEM_STABILITY.md` (mục 1). Dự phòng khi 26.1 lỡ nhịp (cron-job.org trễ, Render deploy).
**Độ khó:** Trung bình — **Claude làm**.

---

## 1. Mô tả Story
* **Là một:** CTV mở app lúc máy chủ vừa ngủ dậy / đang deploy.
* **Tôi muốn:** App tự chờ và tải lại, báo "Máy chủ đang khởi động…" thay vì lỗi.
* **Để:** Không phải tự bấm tải lại nhiều lần, không tưởng app hỏng.

## 2. Tiền điều kiện
* `frontend/src/api/client.ts` (axios) — chưa thử lại khi 502 / 503 / 504 / mất kết nối.
* Netlify cắt request chuyển tiếp sau ~26 giây (trả 502/504, thân không phải JSON của backend).

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Tự thử lại an toàn
* **When** request **GET** nhận 502 / 503 / 504 **không** kèm `code` của backend (do Netlify / Render), hoặc lỗi mạng khi `navigator.onLine`
* **Then** tự thử lại tối đa 3 lần, chờ 3s → 6s → 10s; thành công thì người dùng không thấy lỗi.
* **And** **không** tự thử lại POST / PUT / PATCH / DELETE (tránh tạo trùng căn, gửi trùng tin) và lỗi 503 có `code` (VD `AI_BUSY` — Story 26.2).

### AC2 — Báo đang khởi động
* **When** đang chờ thử lại
* **Then** hiện thông báo nổi (toast hiện có của Epic 22) "Máy chủ đang khởi động, đợi vài giây…" — chỉ 1 thông báo dù nhiều request cùng chờ; tự ẩn khi thành công.
* **And** hết lượt thử lại → thông điệp "Không kết nối được máy chủ, thử lại sau" (không phải "Lỗi máy chủ nội bộ").

### AC3 — Đánh thức sớm
* **When** app mở (AppShell mount)
* **Then** gọi `GET /health` 1 lần (im lặng, `SILENT_URLS`) để máy chủ bắt đầu thức trong lúc người dùng đăng nhập / nhìn màn hình.

## 4. Phạm vi Kỹ thuật
* **Tạo** `frontend/src/api/retry.ts` (~50 dòng): `shouldRetry(error)`, `retryDelay(attempt)`; interceptor gắn vào `apiClient` (đăng ký sau interceptor thanh tiến trình — không đếm 2 lần).
* **Sửa** `client.ts` (gắn interceptor, thêm `/health` vào `SILENT_URLS`), `AppShell.tsx` (AC3), dùng toast hiện có.
* **Tạo** `frontend/tests/retry.test.ts`.

## 5. Kiểm thử & DoD
* [ ] Test: GET 504 không `code` → thử lại; POST 504 → không; 503 `AI_BUSY` → không; lần thứ 4 → dừng.
* [ ] Thử tay: tắt backend dev, mở app, bật lại sau 8 giây → danh sách tự hiện.
* [ ] `npm test` + `npm run build` đạt; ngân sách bundle chính không tăng quá 1KB.
