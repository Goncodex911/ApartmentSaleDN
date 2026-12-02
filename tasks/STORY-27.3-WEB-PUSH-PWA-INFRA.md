# STORY 27.3: Hạ Tầng Web Push PWA (VAPID, Đăng Ký Thiết Bị, Service Worker Riêng)

**Bối cảnh:** `docs/stories/EPIC_27_LEAD_APPOINTMENT_ALARMS.md` (Phần 2, Story 27.3).
**Độ khó:** Trung bình – Khó — **Claude làm**. Ưu tiên **P1**.

---

## 1. Mô tả Story
* **Là một:** CTV dùng app trên điện thoại.
* **Tôi muốn:** Nhận thông báo đẩy ngay cả khi đã đóng app / khóa màn hình.
* **Để:** Biết sắp tới giờ hẹn mà không phải mở app kiểm tra.

## 2. Tiền điều kiện
* `frontend/vite.config.ts` dùng `VitePWA` chế độ `generateSW` (`registerType: 'prompt'`, `runtimeCaching` ảnh Cloudinary + API `/apartments`).
* Icon có sẵn `frontend/public/icons/icon-192.png`.
* Giới hạn nền tảng (Epic Phần 2.1): iPhone cần **iOS 16.4+** và **đã Thêm vào Màn hình chính** mới nhận Web Push.

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Khóa VAPID & lưu thiết bị
* **Given** biến `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (backend)
* **Then** `WebPushService` dùng gói `web-push` (mã hóa payload + ký VAPID theo chuẩn — tự viết bằng `crypto` quá dài và dễ sai; gói không phụ thuộc Firebase / OneSignal, 0 VND).
* **And** thiếu biến → Web Push **tự tắt êm** (log 1 lần, API `push-key` trả `{ enabled: false }`), các kênh khác vẫn chạy.
* **And** collection `push_subscriptions`: `{ userId, endpoint (unique), keys: { p256dh, auth }, userAgent, createdAt, lastSuccessAt }`, tối đa **10 thiết bị / người** (thêm thiết bị thứ 11 → xóa thiết bị cũ nhất); nhà cung cấp trả **404 / 410** → xóa bản ghi.
* **And** khóa tài khoản / đăng xuất mọi thiết bị (Story 16.4) → xóa subscription của người đó.

### AC2 — API (cần đăng nhập)
* `GET /api/v1/notifications/push-key` → `{ enabled, publicKey }` (public key lấy từ backend — **không cần** biến `VITE_VAPID_PUBLIC_KEY`, bớt 1 chỗ cấu hình).
* `POST /api/v1/notifications/push-subscribe` (validate `endpoint` là `https://`, keys base64url), `DELETE /api/v1/notifications/push-subscribe` (`{ endpoint }`).
* `POST /api/v1/notifications/push-test` → gửi 1 thông báo thử tới **các thiết bị của chính người gọi**; giới hạn 5 lần / 10 phút.

### AC3 — Service Worker riêng (`injectManifest`)
* **Then** `VitePWA` chuyển sang `strategies: 'injectManifest'`, `srcDir: 'src'`, `filename: 'sw.ts'`; **giữ nguyên hành vi** đang có: precache, `cleanupOutdatedCaches`, cache ảnh Cloudinary (50 mục / 30 ngày), `NetworkFirst` API `/apartments`, nhận `SKIP_WAITING` khi người dùng bấm cập nhật (`registerType: 'prompt'`), dọn dữ liệu offline khi đăng xuất (Story 9.1) vẫn chạy.
* **And** `push`: đọc JSON `{ title, body, tag, url, actions?, leadId? }` → `showNotification` với `requireInteraction: true`, `renotify: true`, `tag`, `vibrate: [500, 200, 500, 200, 500]`, icon / badge app, nút hành động (nếu có).
* **And** `notificationclick`: bấm thân thông báo → focus tab đang mở và điều hướng tới `url`, chưa có tab thì `clients.openWindow(url)`; nút hành động → mở `url` kèm `&action=<snooze|ack>` để app thực hiện sau khi mở (SW không giữ token đăng nhập → không gọi API thẳng từ SW).

### AC4 — Giao diện bật thông báo
* **Then** `ProfileModal` (cạnh mục Telegram) có khối **Thông báo trên máy này**: nút **Bật thông báo nhắc lịch**, **Gửi chuông thử**, **Tắt trên máy này**; trạng thái rõ: `Đã bật` / `Đã từ chối — mở Cài đặt trình duyệt để cho phép` / `Máy chủ chưa bật Web Push` / `Trình duyệt không hỗ trợ`.
* **And** iPhone đang mở bằng Safari thường (không `standalone`): hướng dẫn "Thêm vào Màn hình chính trước, rồi mở app từ biểu tượng để bật thông báo — hoặc dùng Telegram / Lịch điện thoại".
* **And** chỉ xin quyền khi người dùng **bấm nút** (không tự bật hộp xin quyền lúc mở app).

## 4. Phạm vi Kỹ thuật
* **Backend:** cài `web-push`; tạo `modules/notifications/push-subscription.model.ts`, `web-push.service.ts` (`sendToUser(userId, payload)`), route + controller trong `notification.routes.ts`; `.env.example` thêm 3 biến VAPID kèm chú thích; cập nhật `EXTERNAL_CONFIG.md` (tạo khóa bằng `npx web-push generate-vapid-keys`, điền vào Render).
* **Frontend:** `vite.config.ts` (`injectManifest`), tạo `src/sw.ts` (chuyển cấu hình Workbox sang code), `api/notificationApi.ts` (push-key / subscribe / test), `hooks/usePushSubscription.ts`, khối giao diện trong `ProfileModal` (tách component nếu file > 250 dòng — hiện 218 dòng).
* **Test:** backend — xóa subscription khi 410, giới hạn 10 thiết bị, tắt êm khi thiếu VAPID; frontend — hàm phát hiện iOS chưa `standalone`.

## 5. Kiểm thử & DoD
* [ ] Bản build: PWA vẫn cài được, offline vẫn xem Bảng hàng, cập nhật bản mới vẫn hỏi người dùng (không vỡ Story 9.1).
* [ ] Android Chrome (đã đóng app): "Gửi chuông thử" → hiện thông báo + rung; bấm vào mở đúng trang.
* [ ] iPhone iOS 16.4+ đã cài PWA: nhận thông báo thử; Safari thường: hiện đúng hướng dẫn.
* [ ] `npm test` + `npm run build` (backend, frontend) đạt; không lộ VAPID private key ra frontend.
