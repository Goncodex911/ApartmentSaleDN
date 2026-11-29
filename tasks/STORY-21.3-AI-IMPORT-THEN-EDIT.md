# STORY 21.3: Nhập Tin AI Xong → Mở Form Sửa Căn Vừa Tạo (AI Import Then Edit)

**Bối cảnh:** `docs/stories/EPIC_21_IN_APP_ADDRESS_AI_EDIT_MISSING_INFO.md` (mục B, Story 21.3).
Đã kiểm tra trên `main` 8fda217:
* `AppShell.tsx` giữ state `panel` và render cả `QuickPasteModal` (dòng ~108) lẫn `ApartmentModal` (dòng ~117); sau khi lưu phát `APARTMENTS_CHANGED` để Bảng hàng tải lại.
* `QuickPasteModal.tsx`: kết quả `created` / `duplicate` / `rejected`; có `MergeResultCard` (Story 20.2) với `onView`, `onChanged`.
* Kết quả tạo mới có `apartmentId`; trùng có `masterApartmentId`; "có thể trùng" có `possibleDuplicateOf`.
* `apartmentApi.getApartmentById(id)` có sẵn (Quản lý: bản đầy đủ, ghi nhật ký xem SĐT chủ — Story 13.3).

**Độ khó:** Trung bình (điều phối nhiều modal) — **Claude làm**.

---

## 1. Mô tả Story (User Story)
* **Là một:** Quản lý nhập tin bằng AI.
* **Tôi muốn:** Được đưa thẳng tới form sửa căn vừa tạo.
* **Để:** Thêm ảnh và chỉnh thông tin ngay, không phải tìm lại căn trong Bảng hàng.

---

## 2. Tiền điều kiện (Pre-conditions)
* Story 20.1, 20.2 đã có (kết quả `possibleDuplicateOf`, `MergeResultCard`).

---

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Căn mới → form sửa
* **Given** dán tin và kết quả là "Đã thêm căn mới" (không có `possibleDuplicateOf`)
* **Then** đóng hộp Nhập tin, tải `GET /apartments/:id`, mở **form Sửa căn**, cuộn tới mục **Ảnh & video**, đầu form có dòng nhắc "Căn vừa nhập bằng AI — thêm ảnh và kiểm tra thông tin".
* **And** trong lúc tải hiện trạng thái đang mở (không màn trắng); tải lỗi → giữ hộp Nhập tin + báo "Không mở được căn vừa tạo, tìm trong Bảng hàng".

### AC2 — Căn "có thể trùng"
* **Given** kết quả có `possibleDuplicateOf`
* **Then** hiện thẻ **Giữ là căn riêng / Gộp vào căn này** (20.2) trước; chọn **Giữ riêng** thành công → mở form sửa như AC1; chọn **Gộp** → không mở form.

### AC3 — Tin trùng đã gộp
* **Given** kết quả "Tin trùng — đã gộp"
* **Then** không tự mở form; thẻ kết quả có thêm nút **"Thêm ảnh / sửa căn này"** → mở form sửa căn Master (như AC1, không có dòng nhắc AI).

### AC4 — Không phải tin cho thuê
* **Then** giữ hộp Nhập tin như cũ, không mở gì.

### AC5 — Đóng / lưu form
* **Then** đóng form không lưu → căn vẫn còn, Bảng hàng tự tải lại (`APARTMENTS_CHANGED`); lưu → như hiện nay.

---

## 4. Phạm vi Kỹ thuật (Technical Scope)

### Frontend
* **`frontend/src/components/layout/AppShell.tsx`**: state căn đang sửa (`editingId` / `editingApartment` + `fromAi`); hàm `openEdit(id, fromAi)` tải căn rồi mở `ApartmentModal`.
* **`QuickPasteModal.tsx`**: prop `onEdit(apartmentId, fromAi)`; gọi khi AC1; truyền xuống `MergeResultCard`.
* **`MergeResultCard.tsx`**: nút "Thêm ảnh / sửa căn này" (AC3); sau "Giữ riêng" thành công gọi `onEdit` (AC2).
* **`ApartmentModal.tsx`**: prop `notice?: string` (dòng nhắc) + `focusSection?: 'media'` (cuộn tới `PhotoUploader` khi mở, tôn trọng `prefers-reduced-motion`). Giữ file ≤ 300 dòng.
* Không đổi backend.

---

## 5. Kiểm thử & Định nghĩa Hoàn thành (DoD)
* [ ] `npm run build` (frontend) đạt.
* [ ] Thử thật: dán tin mới → vào thẳng form sửa ở mục Ảnh; dán tin trùng → nút sửa căn Master; dán tin "có thể trùng" → Giữ riêng → form sửa; dán tin rác → không mở gì.
* [ ] File ≤ 300 dòng, không `console.log`.
