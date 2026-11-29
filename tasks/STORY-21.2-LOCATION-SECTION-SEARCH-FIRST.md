# STORY 21.2: Form Vị Trí — Tìm Địa Chỉ Là Mặc Định, Dán Link Thành Tùy Chọn Phụ (Location Section Search-First)

**Bối cảnh:** `docs/stories/EPIC_21_IN_APP_ADDRESS_AI_EDIT_MISSING_INFO.md` (mục A, Story 21.2).
Hiện trạng `LocationSection.tsx` (main 8fda217): đầu mục là radiogroup 2 tab `MODES` ("Nhập địa chỉ" / "Dán link Maps"); tab link hiện ô `Link Google Maps (nội bộ)`; cuối mục có câu "Không cần link: chi tiết căn tự mở Google Maps theo địa chỉ…".

**Độ khó:** Dễ (chỉ bố cục 1 file) — **giao Antigravity**, Claude rà diff + build. **Làm sau Story 21.1** (cần `AddressSearchField`).

---

## 1. Mô tả Story (User Story)
* **Là một:** Người nhập căn.
* **Tôi muốn:** Mục Vị trí mở ra là ô tìm địa chỉ ngay.
* **Để:** Không bị dẫn sang luồng mở Google Maps copy link.

---

## 2. Tiền điều kiện (Pre-conditions)
* Story 21.1 đã xong.

---

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Thứ tự mới
* **Given** mở form thêm / sửa căn
* **Then** mục Vị trí theo thứ tự: **Tìm địa chỉ** (21.1) → Khu vực → (Quận nếu "Khác") → Tên đường → Số nhà / Phường → Tên tòa → nút "Đặt vị trí trên bản đồ" + trạng thái độ chính xác.
* **And** không còn 2 tab "Nhập địa chỉ / Dán link Maps".

### AC2 — Link Google Maps là tùy chọn phụ
* **Then** dưới nút bản đồ có dòng thu gọn **"Có sẵn link Google Maps?"** (nút cao ≥ 44px); bấm → mở ô dán link (giữ nguyên ô hiện tại).
* **Given** căn đã có `mapUrl` (hoặc vừa được điền từ 21.1 / `LocationPicker`) → dòng phụ **mở sẵn** và hiện link.

### AC3 — Không đổi dữ liệu
* **Then** bỏ câu hướng dẫn nhắc dán link; giữ câu "Trang gửi khách hiện địa chỉ đầy đủ…".
* **And** `toLocationForm` / `fromLocationForm` / dữ liệu gửi API **không đổi**.

---

## 4. Phạm vi Kỹ thuật (Technical Scope)

### Frontend
* **`frontend/src/components/apartment/LocationSection.tsx`**: bỏ `MODES` + state `mode` → thay bằng state `showLink` (mặc định `Boolean(value.mapUrl)`); sắp xếp lại JSX theo AC1; chỗ `setMode('MAP_LINK')` trong `onConfirm` đổi thành `setShowLink(true)`.
* Không đổi backend.

---

## 5. Kiểm thử & Định nghĩa Hoàn thành (DoD)
* [ ] `npm run build` (frontend) đạt.
* [ ] Thử tay: tạo căn mới không thấy tab link; sửa căn có link → dòng phụ mở sẵn; lưu dữ liệu như cũ.
* [ ] File ≤ 300 dòng, không `console.log`, không import thừa (`Link2`, `MapPin` nếu không còn dùng).
* [ ] Claude rà diff của Antigravity trước khi báo cáo.
