# STORY 27.1: Vá CRM Khách Hàng & Nâng Cấp Dữ Liệu Lịch Hẹn (Lead CRM Fixes & Appointment Data)

**Bối cảnh:** `docs/stories/EPIC_27_LEAD_APPOINTMENT_ALARMS.md` (Phần 1.1, Story 27.1).
**Độ khó:** Trung bình — **Claude làm**. Ưu tiên **P0**.
**Điều chỉnh khi phân rã:** API thao tác lịch hẹn (`acknowledge / snooze / done`, Epic ghi ở 27.5 AC1) **chuyển lên story này** vì 27.2 (nút "Đã xong") và 27.4 (nút bấm trong Telegram) cần dùng trước.

---

## 1. Mô tả Story
* **Là một:** CTV / Quản lý.
* **Tôi muốn:** Sửa được thông tin khách, đặt / đổi giờ hẹn xem phòng, gắn căn sẽ dẫn xem, chọn nhắc trước bao lâu, và bấm thông báo là mở đúng khách.
* **Để:** Dữ liệu khách và lịch hẹn luôn đúng, không phải xóa khách tạo lại.

## 2. Tiền điều kiện (đã đối chiếu code 03/12/2026)
* Backend có sẵn `PATCH /api/v1/leads/:id` (`LeadService.update`: tên, SĐT, `requirements`) nhưng `frontend/src/api/leadApi.ts` **chưa có** `update`; `LeadDetailModal` không có nút Sửa.
* `LeadDetailModal.tsx:56` — `if (stage === lead.stage) return;` → đang ở "Hẹn xem phòng" không đổi được giờ.
* `lead.model.ts` chỉ có `viewingAt?: Date`; index hiện có: `{ ctvId, lastActivityAt }`, `{ stage }`.
* `NotificationBell.tsx:102` — thông báo khách chỉ `navigate('/leads')`.

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Sửa thông tin khách
* **Given** CTV mở chi tiết khách của mình
* **When** bấm **Sửa thông tin**, đổi Tên / SĐT / Khu vực / Ngân sách / Số phòng / Tiện ích / Ngày dọn vào rồi Lưu
* **Then** gọi `leadApi.update` → `PATCH /leads/:id`; thẻ Kanban và chi tiết cập nhật ngay; form tái dùng phần chọn tiêu chí của `LeadFormModal` (tách component dùng chung, không chép code).
* **And** khách của CTV khác → 404 như hiện tại (`findOwnLead`).

### AC2 — Dữ liệu lịch hẹn trên `Lead`
* **Then** `lead.model.ts` thêm:
  * `viewingApartmentId?: ObjectId` (ref Apartment), `viewingNote?: string` (≤ 300 ký tự)
  * `reminderOffsets: number[]` — mỗi phần tử thuộc `0 | 5 | 10 | 15 | 30 | 60 | 120 | 1440`, mặc định `[30, 10]`, tối đa 4 mốc
  * `remindedOffsets: number[]`, `appointmentStatus?: 'UPCOMING' | 'ACKNOWLEDGED' | 'SNOOZED' | 'DONE'`, `snoozeUntil?: Date`
* **And** index `{ appointmentStatus: 1, viewingAt: 1 }` và `{ appointmentStatus: 1, snoozeUntil: 1 }` (bộ quét 27.4).
* **And** mỗi lần đặt / đổi `viewingAt`: `appointmentStatus = 'UPCOMING'`, xóa `remindedOffsets`, `snoozeUntil`.
* **And** chuyển khách **ra khỏi** `VIEWING` (Đã cọc / Hủy / Đang tư vấn) → `appointmentStatus = 'DONE'` (không nhắc nữa).

### AC3 — Đặt / đổi lịch khi đang "Hẹn xem phòng"
* **Given** khách đang ở `VIEWING`
* **When** bấm **Đổi lịch / Sửa giờ hẹn**
* **Then** mở ô nhập: ngày giờ, căn dẫn xem (chọn từ "Căn phù hợp" hoặc tìm căn — tái dùng `DepositApartmentPicker` nếu được), ghi chú điểm hẹn, mốc nhắc trước (chip chọn nhiều).
* **And** lưu qua `PATCH /leads/:id/stage` (stage giữ `VIEWING`) — backend cho phép gửi lại `VIEWING` khi đã ở `VIEWING`, ghi 1 ghi chú hệ thống "Đổi lịch hẹn → 18:00 05/12".
* **And** chuyển từ cột khác sang `VIEWING` dùng cùng ô nhập này (có thêm căn / ghi chú / mốc nhắc).

### AC4 — API thao tác lịch hẹn (chuyển từ 27.5)
* **When** `PATCH /api/v1/leads/:id/appointment-action` với `{ action: 'acknowledge' | 'snooze' | 'done', snoozeMinutes?: 5 | 10 | 15 | 30 }` (chỉ chủ khách `ctvId`)
* **Then** `acknowledge` → `ACKNOWLEDGED`; `snooze` → `SNOOZED`, `snoozeUntil = now + snoozeMinutes (mặc định 10)`; `done` → `DONE` + ghi chú hệ thống "Đã hoàn thành buổi hẹn xem phòng".
* **And** khách không ở `VIEWING` / không có `viewingAt` → 400 "Khách chưa có lịch hẹn".
* **And** logic nằm ở `LeadService.appointmentAction` (27.4 gọi lại từ nút Telegram).

### AC5 — Mở thẳng khách từ thông báo + tìm khách
* **When** bấm thông báo có `leadId` (trừ `APARTMENT_MATCH` giữ hành vi cũ)
* **Then** `navigate('/leads?openLeadId=<id>')` → `LeadsPage` tự mở `LeadDetailModal` của khách đó rồi xóa tham số khỏi URL; khách không còn → thông báo "Không tìm thấy khách".
* **And** đầu `LeadsPage` có ô tìm theo **Tên / SĐT** (lọc phía máy trên danh sách đã tải, bỏ dấu, chữ ≥ 16px, xóa nhanh).

## 4. Phạm vi Kỹ thuật
* **Backend:** `lead.model.ts` (AC2), `lead.validation.ts` (`changeStageSchema` thêm `viewingApartmentId`, `viewingNote`, `reminderOffsets`; `appointmentActionSchema`), `lead.service.ts` (`changeStage` cho đổi lịch, reset trạng thái nhắc; `appointmentAction`), `lead.controller.ts` + `lead.routes.ts` (`PATCH /:id/appointment-action`).
* **Frontend:** `api/leadApi.ts` (`update`, `appointmentAction`, kiểu mới), `components/leads/LeadDetailModal.tsx` (Sửa, Đổi lịch), tách `LeadRequirementsFields.tsx` từ `LeadFormModal`, tạo `AppointmentFormSheet.tsx` (ô nhập lịch hẹn), `LeadsPage.tsx` (tìm kiếm, `openLeadId`), `NotificationBell.tsx`.
* **Test:** `backend/tests/lead-appointment.test.ts` — đổi `viewingAt` reset trạng thái; ra khỏi `VIEWING` → `DONE`; snooze tính đúng `snoozeUntil`; validation mốc nhắc.

## 5. Kiểm thử & DoD
* [ ] Sửa tên / SĐT / ngân sách lưu đúng, không mất tiêu chí khác.
* [ ] Đang "Hẹn xem phòng" đổi 16:00 → 18:00 được, có ghi chú lịch sử.
* [ ] Bấm thông báo khách mới → mở đúng chi tiết khách.
* [ ] `npm test` + `npm run build` (backend, frontend) đạt; file ≤ 300 dòng (`LeadDetailModal` đang 167 dòng — tách component nếu vượt); comment tiếng Việt.
