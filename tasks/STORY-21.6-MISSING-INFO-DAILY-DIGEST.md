# STORY 21.6: Thông Báo Hằng Ngày Cho Quản Lý Về Căn Thiếu Thông Tin (Missing-Info Daily Digest)

**Bối cảnh:** `docs/stories/EPIC_21_IN_APP_ADDRESS_AI_EDIT_MISSING_INFO.md` (mục C, Story 21.6).
Đã kiểm tra trên `main` 8fda217:
* `daily-jobs.ts` `runDailyJobsIfDue`: khóa theo ngày giờ VN (`JobRun` id `daily`) → mỗi ngày chạy đúng 1 lần dù nhiều máy chủ; chạy danh sách `jobs` bằng `Promise.allSettled`.
* `NotificationService.notify / notifyRoles`; `NOTIFICATION_TYPES` (`notification.model.ts`) là enum.
* `NotificationBell.tsx` điều hướng theo `item.type` (dòng ~80–97).
* Cấu hình hệ thống: `admin/system-config.model.ts` + `system-config.service.ts` (`updateSettingsSchema`), trang `AdminSettingsPage`.

**Độ khó:** Trung bình — **Claude làm**. **Làm sau Story 21.4** (dùng `MISSING_INFO_FILTER`).

---

## 1. Mô tả Story (User Story)
* **Là một:** Quản lý.
* **Tôi muốn:** Mỗi ngày được nhắc 1 lần số căn còn thiếu thông tin.
* **Để:** Không bỏ sót căn nhập tự động bị thiếu.

---

## 2. Tiền điều kiện (Pre-conditions)
* Story 21.4 đã xong.

---

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Tin tổng hợp hằng ngày
* **Given** việc hằng ngày chạy lần đầu trong ngày (giờ VN) và có căn thiếu thông tin (không tính căn trong Thùng rác)
* **Then** mỗi tài khoản **MANAGER** đang hoạt động nhận **1 thông báo** loại mới `MISSING_INFO_DIGEST`: tiêu đề "Còn 12 căn thiếu thông tin", nội dung "5 thiếu giá · 4 thiếu địa chỉ · 3 thiếu loại căn" (bỏ mục bằng 0).
* **And** bấm thông báo → mở `/apartments` và bật bộ lọc `missingInfo` (truyền qua `location.state`).

### AC2 — Không làm phiền
* **Then** không có căn thiếu → không gửi.
* **And** khóa ngày của `runDailyJobsIfDue` bảo đảm tối đa 1 tin / người / ngày; không gửi cho CTV (CTV thấy dải nhắc 21.4).
* **And** căn mới từ Telegram / AI bị thiếu thông tin **không** gửi thông báo riêng từng căn.

### AC3 — Bật / tắt
* **Given** Admin vào Cấu hình hệ thống
* **Then** có công tắc **"Nhắc Quản lý căn thiếu thông tin mỗi ngày"** (mặc định bật); tắt → việc hằng ngày bỏ qua bước này.

### AC4 — An toàn khi lỗi
* **Then** bước này lỗi không làm hỏng các việc hằng ngày khác (đã có `Promise.allSettled`), ghi log lỗi ngắn như các việc khác.

---

## 4. Phạm vi Kỹ thuật (Technical Scope)

### Backend
* **`notification.model.ts`**: thêm `MISSING_INFO_DIGEST` vào `NOTIFICATION_TYPES`.
* **Tạo `backend/src/modules/jobs/missing-info-digest.ts`**: `sendMissingInfoDigest()` — 1 aggregate đếm theo từng mã thiếu (dùng điều kiện từ `missing-info.ts`), rồi `notifyRoles(['MANAGER'], …)`.
* **`daily-jobs.ts`**: thêm job `['Nhắc căn thiếu thông tin', sendMissingInfoDigest()]` khi cấu hình bật.
* **`system-config.model.ts` / `system-config.service.ts`**: trường `missingInfoDigest: boolean` (mặc định `true`) + validate trong `updateSettingsSchema`.

### Frontend
* **`NotificationBell.tsx`**: `MISSING_INFO_DIGEST` → `navigate('/apartments', { state: { missingInfo: true } })`.
* **`ApartmentsPage.tsx`**: đọc `state.missingInfo` → bật bộ lọc (cùng cơ chế `openApartmentId`).
* **`AdminSettingsPage.tsx`**: công tắc AC3.

---

## 5. Kiểm thử & Định nghĩa Hoàn thành (DoD)
* [ ] Test hàm thuần tạo nội dung tin ("5 thiếu giá · 4 thiếu địa chỉ", bỏ mục 0, tổng 0 → không gửi).
* [ ] `npm test`, `npm run build` backend + frontend đạt.
* [ ] Thử thật: tạo căn thiếu giá → ngày hôm sau mở app (tài khoản Quản lý) nhận 1 thông báo; bấm → Bảng hàng lọc đúng; Admin tắt → không gửi.
* [ ] File ≤ 300 dòng, không `console.log` (ngoài log lỗi chuẩn của việc hằng ngày).
