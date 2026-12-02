# STORY 27.4: Bộ Quét Hẹn Giờ & Bắn Báo Thức Đa Kênh (Push + Telegram Có Nút Bấm)

**Bối cảnh:** `docs/stories/EPIC_27_LEAD_APPOINTMENT_ALARMS.md` (Story 27.4, Rủi ro 3–4).
**Độ khó:** Trung bình – Khó — **Claude làm**. Ưu tiên **P0**.

---

## 1. Mô tả Story
* **Là một:** Hệ thống.
* **Tôi muốn:** Mỗi phút tự tìm lịch hẹn đến mốc nhắc và gửi qua mọi kênh CTV đã bật.
* **Để:** Đúng mốc là điện thoại CTV nhận thông báo / rung.

## 2. Tiền điều kiện
* Story 27.1 (trường lịch hẹn + `LeadService.appointmentAction`), 27.3 (`WebPushService.sendToUser` — thiếu VAPID thì bỏ qua kênh này).
* Epic 26: cron-job.org gọi `/api/v1/health` mỗi 5 phút → Render không ngủ.
* `TelegramService.pollUpdates` chỉ xử lý `update.message | channel_post`; `sendMessage` chưa có `reply_markup`. User có `telegramChatId` khi đã liên kết bot (Story 6.2).
* `realtime.bus.ts` chỉ phát sự kiện chung cho mọi người (căn hộ, thông báo chung).

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Bộ quét mỗi 60 giây
* **Then** `appointment-reminder.service.ts` chạy `setInterval` 60 giây trong `server.ts` (`unref`, khóa chống chạy chồng trong tiến trình; dừng khi `shutdown`).
* **And** tìm `Lead` `stage: 'VIEWING'`, `appointmentStatus ∈ {UPCOMING, SNOOZED}`, `viewingAt` trong cửa sổ **[now − 2 giờ, now + 24 giờ + 1 phút]**:
  * `SNOOZED` và `snoozeUntil ≤ now` → nhắc "⏰ Báo lại lịch hẹn", đặt `UPCOMING`, xóa `snoozeUntil`.
  * `UPCOMING` → mốc lớn nhất trong `reminderOffsets` thỏa `viewingAt − offset ≤ now` và chưa có trong `remindedOffsets` → gửi **1 lần** cho mốc đó, đồng thời đánh dấu **mọi mốc ≤ mốc vừa gửi chưa gửi** (máy chủ khởi động lại trễ không bắn dồn 3 tin một lúc).
  * Đánh dấu bằng `findOneAndUpdate({ _id, remindedOffsets: { $ne: offset } }, { $addToSet: … })` **trước khi gửi** → 2 tiến trình chạy chồng lúc deploy cũng không gửi trùng.
* **And** quá giờ hẹn > 2 tiếng → không nhắc nữa.

### AC2 — Telegram có nút bấm
* **Given** chủ khách có `telegramChatId`
* **Then** gửi tin:
  `⏰ NHẮC LỊCH HẸN (còn 10 phút)` / `👤 Khách: Chị Lan — 0905…` / `🏢 Căn: 1PN An Thượng (7,5tr)` / `🕒 Lúc: 15:30 hôm nay` / ghi chú (nếu có)
  kèm `inline_keyboard`: `[✅ Đã nhận]` (`appt_ack:<leadId>`) và `[⏰ Nhắc lại 10p]` (`appt_snooze:<leadId>:10`).
* **And** `pollUpdates` xử lý `update.callback_query`: tìm user theo `telegramChatId === from.id` **và** lead thuộc user đó (`ctvId`) → gọi `LeadService.appointmentAction`; `answerCallbackQuery` + `editMessageText` ("✅ Đã nhận lúc 15:21" / "⏰ Sẽ nhắc lại lúc 15:31"). Không khớp chủ → trả "Không có quyền", không đổi dữ liệu.
* **And** `callback_data` ≤ 64 byte (Telegram giới hạn).

### AC3 — Thông báo trong app, SSE riêng từng người, Web Push
* **Then** tạo `Notification` loại mới `APPOINTMENT_REMINDER` (`leadId`, `apartmentId`) → chuông trong app mở thẳng khách (27.1 AC5).
* **And** `realtime.bus.ts` thêm `publishUserEvent(userId, 'appointment.reminder', payload)`; `realtime.controller.ts` chỉ gửi sự kiện có `userId` **khớp** người đang kết nối; sự kiện riêng **không** vào bộ đệm phát lại chung (`eventsAfter`) để không lộ sang người khác.
* **And** gọi `WebPushService.sendToUser(userId, { title, body, tag: 'lead-appt-<id>', url: '/leads?openLeadId=<id>', actions: [snooze, ack] })`.
* **And** nội dung mọi kênh: thông tin **khách của chính CTV**; căn hẹn xem chỉ tên căn / tên đường / giá — **không bao giờ** SĐT chủ nhà.
* **And** 1 kênh lỗi (Telegram chặn bot, push 410…) không làm hỏng kênh khác; ghi `record('telegram' | …)` như các chỗ khác.

## 4. Phạm vi Kỹ thuật
* **Tạo** `backend/src/modules/leads/appointment-reminder.service.ts` (quét + chọn mốc — tách hàm thuần `dueOffset(lead, now)` để test), `appointment-message.ts` (dựng nội dung các kênh).
* **Sửa** `server.ts` (khởi động / dừng bộ quét), `modules/ingestion/telegram.service.ts` (`sendMessage` nhận `replyMarkup`; xử lý `callback_query` → tách `telegram-callback.ts` vì file đang 275 dòng), `modules/realtime/realtime.bus.ts` + `realtime.controller.ts`, `notification.model.ts` (loại mới).
* **Frontend:** `api/realtimeStream.ts` nhận sự kiện `appointment.reminder` (phát `window` event cho 27.5); `NotificationBell` biểu tượng / điều hướng loại mới.
* **Test:** `backend/tests/appointment-reminder.test.ts` — chọn mốc đúng, khởi động trễ không bắn dồn, snooze đến hạn, quá 2 giờ bỏ qua, SSE không gửi sự kiện của người khác, callback Telegram sai chủ bị từ chối.

## 5. Kiểm thử & DoD
* [ ] Đặt lịch +12 phút, mốc `[10]` → ~2 phút sau nhận Telegram + thông báo trong app; bấm "Nhắc lại 10p" trong Telegram → 10 phút sau nhận lại.
* [ ] 2 CTV cùng mở app: CTV B **không** nhận sự kiện lịch hẹn của CTV A.
* [ ] Khởi động lại máy chủ giữa chừng → không gửi trùng.
* [ ] `npm test` + `npm run build` đạt; file ≤ 300 dòng; comment tiếng Việt.
