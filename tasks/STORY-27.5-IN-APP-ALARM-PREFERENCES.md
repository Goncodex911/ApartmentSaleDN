# STORY 27.5: Hộp Báo Thức Trong App, Âm Thanh / Báo Lại & Cài Đặt Nhắc Lịch Cá Nhân

**Bối cảnh:** `docs/stories/EPIC_27_LEAD_APPOINTMENT_ALARMS.md` (Story 27.5, Rủi ro 2).
**Độ khó:** Trung bình — **Claude làm**; phần cài đặt trong `ProfileModal` có thể giao **Antigravity**. Ưu tiên **P1**.
**Điều chỉnh khi phân rã:** API `appointment-action` (Epic 27.5 AC1) đã chuyển lên **Story 27.1 AC4**.

---

## 1. Mô tả Story
* **Là một:** CTV đang mở app (điện thoại / máy tính).
* **Tôi muốn:** Đến giờ nhắc thì hiện ngay hộp báo thức có chuông, rung và nút xử lý 1 chạm; tự chọn kênh nhắc và mốc nhắc mặc định.
* **Để:** Phản ứng ngay với lịch hẹn, và chỉ nhận nhắc theo cách mình muốn.

## 2. Tiền điều kiện
* 27.1 (API `appointment-action`), 27.4 (sự kiện SSE `appointment.reminder` riêng từng người), 27.3 (bật / tắt Web Push trên máy).
* Hộp thoại shadcn (Story 22.2), `navigator.vibrate` (Android; iPhone không hỗ trợ — bỏ qua êm).

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Hộp Báo thức Trong App
* **When** nhận `appointment.reminder` (SSE), **hoặc** app vừa mở lại từ nền / vừa tải mà có lịch `UPCOMING | SNOOZED` đã qua mốc nhắc và chưa xử lý
* **Then** `AppointmentAlarmModal` (gắn trong `AppShell`) hiện: tên khách, giờ hẹn, "Còn 10 phút" / "Trễ 5 phút", căn + địa chỉ (không SĐT chủ), ghi chú.
* **And** nút (≥ 44px): **Gọi khách** (`tel:`), **Zalo**, **Chỉ đường**, **Báo lại 10 phút** (`snooze`), **Đã nhận** (`acknowledge`); nhiều lịch cùng lúc → xếp hàng, xử lý xong hiện cái tiếp.
* **And** mở từ thông báo đẩy có `&action=snooze|ack` (27.3 AC3) → thực hiện thao tác đó rồi mở chi tiết khách.

### AC2 — Chuông & rung
* **Then** chuông 3 nhịp ngắn bằng **Web Audio API** (oscillator, 0 KB file âm thanh), lặp tới khi bấm, **tự dừng sau 15 giây**; nút tắt tiếng ngay trên hộp.
* **And** `AudioContext` mở khóa ở lần chạm đầu tiên trong phiên; bị trình duyệt chặn → không báo lỗi, vẫn rung + hiện hộp.
* **And** `navigator.vibrate([300, 150, 300])` nếu có; `prefers-reduced-motion` → không hiệu ứng lắc / phóng.

### AC3 — Cài đặt nhắc lịch cá nhân (`User.reminderPreferences`)
* **Then** `ProfileModal` có khối **Nhắc lịch hẹn**:
  * Telegram (mặc định bật nếu đã liên kết), Âm thanh trong app (mặc định bật), Web Push máy này (nút của 27.3).
  * Mốc nhắc mặc định: `30p & 10p` (mặc định) / `60p & 15p` / `15p & đúng giờ` / `10p`; thời gian báo lại mặc định `5 / 10 / 15` phút.
* **And** backend lưu `reminderPreferences: { telegram: boolean, sound: boolean, defaultOffsets: number[], snoozeMinutes: 5|10|15 }` qua API hồ sơ hiện có (validate như 27.1).
* **And** bộ quét 27.4 **tôn trọng** `telegram: false` (không gửi Telegram); ô nhập lịch hẹn 27.1 lấy `defaultOffsets` làm mặc định; nút báo lại dùng `snoozeMinutes`.

## 4. Phạm vi Kỹ thuật
* **Tạo** `frontend/src/components/leads/AppointmentAlarmModal.tsx`, `frontend/src/utils/alarmSound.ts` (Web Audio, mở khóa, tự dừng), `hooks/useAppointmentAlarms.ts` (nghe sự kiện, hàng đợi, kiểm tra khi `visibilitychange`).
* **Sửa** `components/layout/AppShell.tsx` (gắn hộp, tải lười), `ProfileModal.tsx` (khối cài đặt — tách `ReminderSettingsSection.tsx`), `backend/src/modules/auth/user.model.ts` + validation hồ sơ, `appointment-reminder.service.ts` (tôn trọng cài đặt).
* **Test:** frontend — hàng đợi nhiều lịch, chọn lịch đến hạn khi mở lại app; backend — tắt Telegram thì không gửi.

## 5. Kiểm thử & DoD
* [ ] Đang mở app tới mốc nhắc → hộp hiện + chuông (đã chạm màn hình trước đó) + rung (Android); tự im sau 15 giây.
* [ ] Bấm "Báo lại 10 phút" → 10 phút sau hộp hiện lại (và Telegram nếu bật).
* [ ] Tắt Telegram trong cài đặt → không nhận tin Telegram, các kênh khác vẫn nhận.
* [ ] `npm test` + `npm run build` đạt; bundle chính không tăng quá 2KB (hộp báo thức tải lười); file ≤ 300 dòng.
