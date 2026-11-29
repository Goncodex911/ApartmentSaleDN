# STORY 21.7: CTV Đề Xuất Bổ Sung Thông Tin Thiếu → Quản Lý Duyệt 1 Chạm (CTV Missing-Info Suggestion)

**Bối cảnh:** `docs/stories/EPIC_21_IN_APP_ADDRESS_AI_EDIT_MISSING_INFO.md` (mục C, Story 21.7). **Project Owner chọn: CTV đề xuất → Quản lý duyệt (29/11/2026).**
Đã kiểm tra trên `main` 8fda217:
* CTV **không** sửa được căn (`PUT /apartments/:id` chỉ ADMIN / MANAGER — `apartment.routes.ts` dòng 50).
* Hệ thống **báo lỗi tin** (`modules/reports/`): `REPORT_REASONS = ['RENTED','PRICE_CHANGED','UNREACHABLE','WRONG_PHOTOS']`, trường `newPrice`, `status OPEN|RESOLVED|DISMISSED`, index duy nhất 1 báo cáo OPEN / người / căn; `resolve` có hành động `MARK_RENTED | UPDATE_PRICE | DISMISS`, cộng / trừ điểm tin cậy `TRUST_STEP` (`report-closing.ts`); route `POST /reports/:apartmentId` (mọi vai trò, có `reportLimit`), `POST /reports/:apartmentId/resolve` (Quản lý).
* Trang Kiểm duyệt `ModerationPage.tsx` (76 dòng); sheet báo lỗi `ReportListingSheet.tsx` (72 dòng).
* Báo lỗi đủ 2 người → cờ "Chờ xác minh" (`refreshVerification`, Story 13.6).

**Độ khó:** Khó (dữ liệu từ CTV ghi vào kho qua duyệt, quyền, điểm tin cậy) — **Claude làm**. **Làm sau Story 21.4** (`missingFields`) và **21.1** (ô tìm địa chỉ).

---

## 1. Mô tả Story (User Story)
* **Là một:** CTV biết giá / địa chỉ / loại căn của căn đang thiếu.
* **Tôi muốn:** Gửi thông tin đó cho Quản lý.
* **Để:** Căn được bổ sung mà tôi không cần quyền sửa căn.

---

## 2. Tiền điều kiện (Pre-conditions)
* Story 21.4 (`missingFields`), 21.1 (`AddressSearchField`) đã xong.

---

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Form đề xuất
* **Given** CTV mở chi tiết căn có `missingFields`
* **When** bấm **Đề xuất bổ sung**
* **Then** mở sheet chỉ gồm **các ô đang thiếu**: `ADDRESS` → ô tìm địa chỉ (21.1) + Khu vực + Tên đường; `TYPE` → Loại căn (+ Phòng ngủ); `PRICE` → Giá VNĐ / tháng hoặc USD; kèm Ghi chú (≤ 200 ký tự). Phải điền ít nhất 1 ô thiếu mới gửi được.

### AC2 — Lưu đề xuất
* **Then** `POST /reports/:apartmentId` với `reason: 'MISSING_INFO'` + `suggestion { street?, zone?, ward?, coordinates?, propertyType?, bedrooms?, price?, priceUsd? }` (Zod: chỉ nhận trường thuộc mã đang thiếu của căn, số dương, `zone` thuộc danh mục, toạ độ trong Đà Nẵng).
* **And** **không** tính vào ngưỡng "Chờ xác minh" (đề xuất không phải báo tin sai).
* **And** Quản lý nhận thông báo "CTV đề xuất bổ sung: <tiêu đề căn>" (tiêu đề đã che SĐT).
* **And** tối đa 1 đề xuất OPEN / CTV / căn (index sẵn có); gửi lần 2 → 409 "Bạn đã gửi đề xuất cho căn này, chờ Quản lý duyệt".

### AC3 — Quản lý duyệt
* **Given** Quản lý mở đề xuất ở trang Kiểm duyệt (hoặc chi tiết căn)
* **Then** thấy từng trường: **giá trị hiện tại → giá trị đề xuất**, tên CTV, ghi chú.
* **When** bấm **Áp dụng**
* **Then** ghi các trường đề xuất vào căn qua `ApartmentService.update` (vị trí đi qua `prepareLocation`; toạ độ đề xuất → `EXACT` chỉ khi CTV đã xác nhận ghim), đóng đề xuất `RESOLVED`, CTV **+TRUST_STEP**, ghi Nhật ký.
* **When** bấm **Bỏ qua** → `DISMISSED`, không đổi điểm (tùy chọn "Đề xuất sai" → −TRUST_STEP như báo lỗi sai).
* **And** API mới `POST /reports/:apartmentId/resolve` hành động `APPLY_SUGGESTION` (kèm `reportId`), chỉ Quản lý / Admin.

### AC4 — Đã đủ trước khi duyệt
* **Given** căn đã được bổ sung đủ các mã mà đề xuất nhắm tới
* **Then** đề xuất tự đóng `RESOLVED` với ghi chú "Đã có người bổ sung" khi Quản lý lưu căn (mở rộng `closeFixedReports`), không cộng điểm.

### AC5 — Bảo mật
* **Then** đề xuất không chứa / trả về SĐT chủ; CTV chỉ thấy đề xuất của chính mình; `suggestion` chỉ ghi các trường cho phép (không ghi được `ownerContact`, `status`, `managerId`…).

---

## 4. Phạm vi Kỹ thuật (Technical Scope)

### Backend
* **`listing-report.model.ts`**: thêm `MISSING_INFO` vào `REPORT_REASONS`; trường `suggestion` (subdocument chỉ các khóa AC2).
* **`listing-report.validation.ts`**: `createReportSchema` → union theo `reason` (giữ nguyên lý do cũ); `resolveReportSchema` thêm `APPLY_SUGGESTION` + `reportId`.
* **`listing-report.service.ts`**: `report()` kiểm tra `suggestion` khớp `missingFields(apartment)`; bỏ qua `refreshFlag` với `MISSING_INFO`; `resolve()` nhánh `APPLY_SUGGESTION`; `queue()` trả kèm đề xuất.
* **`report-closing.ts`** / `apartment.service.ts` `closeFixedReports`: đóng đề xuất khi căn hết thiếu (AC4).
* Giữ file ≤ 300 dòng (tách `missing-info-suggestion.ts` nếu cần).

### Frontend
* **Tạo `frontend/src/components/apartment/SuggestMissingInfoSheet.tsx`** (dùng `BottomSheet`, `AddressSearchField`, `RoomCountPicker`).
* **`ApartmentDetailModal.tsx`**: nút Đề xuất bổ sung (khung "Còn thiếu" từ 21.4).
* **`ModerationPage.tsx`** (+ component thẻ đề xuất): hiển thị hiện tại → đề xuất, nút Áp dụng / Bỏ qua.
* **`api/` báo lỗi**: hàm gửi đề xuất / áp dụng.

---

## 5. Kiểm thử & Định nghĩa Hoàn thành (DoD)
* [ ] Test: validate `suggestion` (trường ngoài mã thiếu bị từ chối, giá âm, zone sai, toạ độ ngoài Đà Nẵng) + nhánh áp dụng chỉ ghi trường cho phép.
* [ ] `npm test`, `npm run build` backend + frontend đạt.
* [ ] Thử thật: CTV đề xuất giá cho căn thiếu giá → Quản lý thấy, Áp dụng → căn có giá, hết nhãn "Thiếu", CTV được cộng điểm; gửi lần 2 bị chặn.
* [ ] File ≤ 300 dòng, không `console.log`.
