# STORY 21.4: Nhận Diện & Hiển Thị Căn Thiếu Thông Tin (Missing-Info Detection & Display)

**Bối cảnh:** `docs/stories/EPIC_21_IN_APP_ADDRESS_AI_EDIT_MISSING_INFO.md` (mục C, Story 21.4).
Đã kiểm tra trên `main` 8fda217:
* Tin thiếu địa chỉ lưu `location.address = ADDRESS_PLACEHOLDER` ("Đang cập nhật địa chỉ", `utils/street.ts`), `street` rỗng.
* Loại căn AI không rõ → `propertyType = 'APARTMENT'` + `reviewReason = 'Chưa rõ loại căn (tạm để Căn hộ)'` (`gemini.service.ts`).
* Thiếu giá → `price = 0` (có thể có `priceUsd`).
* `maskApartment(doc, role)` (`apartment.service.ts`) là điểm chung trả căn cho mọi vai trò; CTV **không** nhận `reviewReason`.
* Bộ lọc mẫu: `needsLocation` (`filter.builder.ts`, Story 15.7).

**Độ khó:** Trung bình — **Claude làm**.

---

## 1. Mô tả Story (User Story)
* **Là một:** CTV / Quản lý.
* **Tôi muốn:** Thấy ngay căn nào còn thiếu địa chỉ, loại căn hoặc giá.
* **Để:** Biết cần bổ sung gì và không gửi khách căn thiếu thông tin.

---

## 2. Tiền điều kiện (Pre-conditions)
* Không có.

---

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Định nghĩa thiếu thông tin (hàm thuần)
| Mã | Thiếu khi |
|---|---|
| `ADDRESS` | `location.street` rỗng **và** `location.address` rỗng hoặc bằng `ADDRESS_PLACEHOLDER` |
| `TYPE` | không có `attributes.propertyType`, **hoặc** `reviewReason` bắt đầu bằng "Chưa rõ loại căn" và `needsReview = true` |
| `PRICE` | `price` không > 0 **và** không có `priceUsd` > 0 |

* **Then** `missingFields(apartment): ('ADDRESS' \| 'TYPE' \| 'PRICE')[]` theo đúng thứ tự trên.

### AC2 — API
* **Then** mọi căn trả qua `maskApartment` có `missingFields` (tính **trước** khi xóa `reviewReason` cho CTV); mảng rỗng → không gửi trường (giảm dữ liệu).
* **And** bộ lọc `missingInfo=true` (danh sách + ghim bản đồ): điều kiện MongoDB `$or` tương đương AC1.
* **And** `GET /apartments/search/missing-count` (đăng nhập) trả `{ total, address, type, price }` theo **quyền xem trạng thái của người gọi** (dùng `buildStatusFilter` như danh sách — CTV không đếm căn Đã thuê).

### AC3 — Nhãn trên thẻ căn
* **Then** thẻ có `missingFields` hiện nhãn **"Thiếu: giá, địa chỉ"** (biểu tượng cảnh báo + chữ, nền vàng nhạt chữ đậm, tương phản ≥ 4.5:1), ở cả chế độ thẻ và danh sách.

### AC4 — Dải nhắc đầu Bảng hàng
* **Given** `missing-count.total > 0`
* **Then** đầu Bảng hàng có dải **"12 căn còn thiếu thông tin · Xem"**; bấm → bật bộ lọc `missingInfo` (chip "Thiếu thông tin" xóa được, đếm vào số bộ lọc đang bật).
* **And** `total = 0` → ẩn dải; đang bật bộ lọc `missingInfo` → dải đổi thành "Đang xem căn thiếu thông tin · Bỏ lọc".
* **And** số đếm tải lại khi có `APARTMENTS_CHANGED` hoặc sự kiện real-time căn mới.

### AC5 — Chi tiết căn
* **Then** chi tiết căn có khung **"Còn thiếu: Giá thuê, Địa chỉ"**: Quản lý thấy nút **Bổ sung ngay** (mở form sửa — Story 21.5); CTV thấy nút **Đề xuất bổ sung** (Story 21.7 — trước khi có 21.7 thì ẩn nút).

---

## 4. Phạm vi Kỹ thuật (Technical Scope)

### Backend
* **Tạo `backend/src/modules/apartments/missing-info.ts`**: `missingFields(apt)`, `MISSING_INFO_FILTER` (điều kiện MongoDB), nhãn tiếng Việt dùng chung. Comment tiếng Việt cho từng luật.
* **`apartment.service.ts`** `maskApartment`: gắn `missingFields`.
* **`search.service.ts`** (`ISearchOptions.missingInfo`), **`search.controller.ts`** (parse `missingInfo` + `static missingCount`), **`filter.builder.ts`**, **`search.routes.ts`** (`GET /missing-count`, auth).
* Kiểm tra các API trả căn **không** qua `maskApartment` (ghim bản đồ, gợi ý chat…) — chỉ thêm `missingFields` nơi giao diện cần (danh sách, chi tiết).

### Frontend
* **`frontend/src/api/apartmentApi.ts`**: `missingFields?` trong `Apartment`; `getMissingCount()`.
* **`ApartmentCard.tsx`**: nhãn AC3 (tách `MissingInfoBadge.tsx` nhỏ nếu cần dùng lại ở chi tiết).
* **`ApartmentsPage.tsx`**: dải nhắc AC4 (tách `MissingInfoBanner.tsx`).
* **`useApartmentSearch.ts`** (`missingInfo` trong bộ lọc + `toParams` + `countActiveFilters`), **`filterChips.ts`**.
* **`ApartmentDetailModal.tsx`**: khung AC5.

---

## 5. Kiểm thử & Định nghĩa Hoàn thành (DoD)
* [ ] `backend/tests/core-rules.test.ts`: `missingFields` ≥ 8 ca (đủ / thiếu từng mã / placeholder / chỉ có giá USD / cờ "Chưa rõ loại căn") + `FilterBuilder` với `missingInfo`.
* [ ] `npm test`, `npm run build` backend + frontend đạt.
* [ ] Thử thật: căn thiếu giá hiện nhãn; dải nhắc đếm đúng cho CTV và Quản lý; bấm Xem → chỉ còn căn thiếu.
* [ ] File ≤ 300 dòng (`ApartmentsPage.tsx` đang 270 dòng → tách banner), không `console.log`.
