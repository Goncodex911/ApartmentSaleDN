# STORY 26.5: Lưới An Toàn Tiến Trình + Thời Gian Chờ MongoDB (Process Guards & Mongo Timeouts)

**Bối cảnh:** `docs/stories/EPIC_26_SYSTEM_STABILITY.md` (mục 4).
**Độ khó:** Dễ — **Claude làm**.

---

## 1. Mô tả Story
* **Là một:** Project Owner vận hành hệ thống.
* **Tôi muốn:** Một lỗi lẻ (thư viện Telegram, mất mạng tới DB) không làm sập cả máy chủ, và lỗi DB báo nhanh, rõ.
* **Để:** Người dùng không bị mất kết nối cả hệ thống vì 1 sự cố nhỏ.

## 2. Tiền điều kiện
* `server.ts` chưa có `process.on('unhandledRejection' | 'uncaughtException')`.
* `config/db.ts`: `mongoose.connect(uri)` không tùy chọn.

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Lời hứa bị từ chối không ai bắt
* **When** có `unhandledRejection`
* **Then** ghi log `[Process] Lỗi chưa xử lý:` (thông điệp đã `sanitize`, không lộ token) + `record('mongo' | …)` nếu nhận ra; **máy chủ tiếp tục chạy**.

### AC2 — Ngoại lệ đồng bộ chưa bắt
* **When** có `uncaughtException`
* **Then** ghi log rồi tắt êm (`shutdown` hiện có: dừng bot, đóng Telegram cá nhân, đóng server) và thoát mã 1 → Render tự khởi động lại (trạng thái tiến trình có thể đã hỏng, không chạy tiếp).

### AC3 — Thời gian chờ MongoDB
* **Then** `mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000, socketTimeoutMS: 45_000, maxPoolSize: 10 })`.
* **And** `mongoose.connection` có `disconnected` / `reconnected` → log + `record('mongo', …)` để trang Sức khỏe hệ thống thấy.
* **And** lỗi kết nối DB khi đang chạy (`MongoServerSelectionError`, `MongoNetworkError`) → `errorHandler` trả **503** "Cơ sở dữ liệu tạm thời không phản hồi, thử lại sau ít giây" thay vì 500.

## 4. Phạm vi Kỹ thuật
* **Sửa** `backend/src/server.ts` (AC1, AC2 — dùng lại `shutdown`).
* **Sửa** `backend/src/config/db.ts` (AC3).
* **Sửa** `backend/src/middlewares/error.ts` (503 cho lỗi kết nối DB, nhận theo `err.name`).
* **Tạo / sửa** test `errorHandler`: lỗi `name = 'MongoServerSelectionError'` → 503.

## 5. Kiểm thử & DoD
* [ ] Test errorHandler đạt.
* [ ] Thử tay máy dev: tắt mạng / sai `MONGODB_URI` khi đang chạy → API trả 503 trong ≤ 10 giây, máy chủ không chết.
* [ ] `npm test` + `npm run build` đạt.
