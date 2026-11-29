# STORY 21.5: Form Sửa Đánh Dấu Ô Còn Thiếu (Edit Form Missing-Field Highlight)

**Bối cảnh:** `docs/stories/EPIC_21_IN_APP_ADDRESS_AI_EDIT_MISSING_INFO.md` (mục C, Story 21.5).
Đã kiểm tra trên `main` 8fda217:
* `ApartmentModal.tsx` **đúng 300 dòng** (giới hạn) → mọi thêm thắt phải tách component.
* Ô cần đánh dấu: Tên đường (`LocationSection.tsx`), Loại căn (`ApartmentRoomFields.tsx`), Giá thuê (khối "Giá thuê" trong `ApartmentModal.tsx`).
* `toLocationForm` lấy `street` từ `apartment.location.street` — căn thiếu địa chỉ có `street` rỗng nhưng `address` = "Đang cập nhật địa chỉ".

**Độ khó:** Dễ (chỉ hiển thị) — **giao Antigravity**, Claude rà diff + build. **Làm sau Story 21.4** (cần `missingFields`).

---

## 1. Mô tả Story (User Story)
* **Là một:** Quản lý mở căn thiếu thông tin.
* **Tôi muốn:** Form chỉ rõ ô nào cần điền.
* **Để:** Bổ sung nhanh, không phải dò cả form.

---

## 2. Tiền điều kiện (Pre-conditions)
* Story 21.4 đã xong (`Apartment.missingFields`).

---

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Thông báo & đánh dấu
* **Given** mở form sửa căn có `missingFields` khác rỗng
* **Then** đầu form có khung vàng "Còn thiếu: Địa chỉ, Giá thuê" (biểu tượng + chữ).
* **And** mỗi ô thiếu (Tên đường / Loại căn / Giá thuê) có viền vàng + dòng chữ nhỏ **"Cần bổ sung"** dưới ô (không chỉ dựa màu); viền mất khi ô đã có giá trị.
* **And** khi form mở, tự cuộn tới ô thiếu đầu tiên và đặt focus (cuộn tức thì nếu `prefers-reduced-motion`).
* **But** nếu form mở với `focusSection='media'` (Story 21.3) thì ưu tiên cuộn tới Ảnh, chỉ hiện đánh dấu.

### AC2 — Bỏ chữ giữ chỗ
* **Given** địa chỉ đang là "Đang cập nhật địa chỉ"
* **Then** ô Tên đường hiển thị **rỗng** (không bắt người dùng xóa chữ giữ chỗ).

### AC3 — Không đổi dữ liệu
* **Then** validate, giá trị mặc định, payload gửi API **không đổi**.
* **And** `ApartmentModal.tsx` ≤ 300 dòng (tách `MissingInfoNotice.tsx` hoặc tương đương).

---

## 4. Phạm vi Kỹ thuật (Technical Scope)

### Frontend
* **Tạo `frontend/src/components/apartment/MissingInfoNotice.tsx`** (khung đầu form, nhận `missingFields`).
* **`ApartmentModal.tsx`**: render notice, truyền cờ thiếu xuống các mục; cuộn tới ô đầu tiên.
* **`LocationSection.tsx`**, **`ApartmentRoomFields.tsx`**, khối Giá thuê: prop `missing?: boolean` → class viền + dòng "Cần bổ sung".
* **`LocationSection.tsx`** `toLocationForm`: không đổi (street đã rỗng) — chỉ đảm bảo không đổ `address` placeholder vào ô.
* Không đổi backend.

---

## 5. Kiểm thử & Định nghĩa Hoàn thành (DoD)
* [ ] `npm run build` (frontend) đạt.
* [ ] Thử tay: mở căn thiếu giá + địa chỉ → khung vàng, 2 ô viền vàng, cuộn tới Tên đường; điền xong viền mất; lưu bình thường.
* [ ] File ≤ 300 dòng, không `console.log`, không import thừa.
* [ ] Claude rà diff của Antigravity trước khi báo cáo.
