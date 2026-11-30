# STORY 25.6: Khối "Giá Mỗi Tháng" — Biểu Đồ + Thanh Trượt 2 Đầu + Ô Tối Thiểu / Tối Đa (Price Range Slider UI)

**Bối cảnh:** `docs/stories/EPIC_25_STREET_SEARCH_AND_PRICE_SLIDER.md` (Phần B) — giao diện theo ảnh mẫu Project Owner gửi 30/11/2026.
**Độ khó:** Trung bình – Khó — **Claude làm** (dùng `/apple-design` + `/ui-ux-pro-max`).

---

## 1. Mô tả Story
* **Là một:** CTV dùng điện thoại.
* **Tôi muốn:** Kéo 2 đầu thanh trượt (hoặc gõ số) để chọn khoảng giá bất kỳ, nhìn biểu đồ biết khoảng nào nhiều căn.
* **Để:** Lọc đúng ngân sách khách thay vì 5 khoảng cố định.

## 2. Tiền điều kiện
* Story 25.4 (Slider 2 đầu), 25.5 (API thống kê giá).

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Bố cục như ảnh mẫu (thay 5 chip giá trong `FilterSheet`)
* **Then** từ trên xuống:
  1. Tiêu đề **"Giá mỗi tháng (VNĐ)"**.
  2. Dòng "Giá trung bình là **13.000.000 đ** / tháng dựa trên **N** căn" (số đậm màu nhấn; đang tải → skeleton 1 dòng).
  3. **Biểu đồ cột** 30 cột bo tròn đầu, cao ~64px: cột trong khoảng đang chọn màu `brand-accent`, ngoài khoảng `slate-300`; cột 0 căn vẫn hiện vạch thấp 2px.
  4. **Thanh trượt 2 đầu** khớp ngang với biểu đồ (2 mép thẳng hàng cột đầu / cuối).
  5. 2 ô **Tối thiểu** / **Tối đa**, chữ 16px, đơn vị **đ** gạch chân bên phải, số định dạng `10.000.000`.
* **And** biểu đồ có `aria-hidden`; thông tin cho trình đọc màn hình nằm ở dòng trung bình + giá trị thanh trượt (`aria-valuetext` "10 triệu đồng").

### AC2 — Kéo thanh trượt
* **Then** bước nhảy 500.000đ; đầu phải ở tận cùng = **"30 triệu+"** (không giới hạn trên, không gửi `maxPrice`); đầu trái ở 0 = không gửi `minPrice`.
* **And** kéo bám tay 1:1, 2 nút không vượt qua nhau (cách tối thiểu 1 bước); ô số cập nhật ngay khi kéo; màu cột đổi ngay theo khoảng đang kéo.
* **And** rung nhẹ (`tapFeedback`) mỗi khi qua mốc tròn 5 triệu; giảm chuyển động → không hiệu ứng co giãn nút.

### AC3 — Gõ số
* **When** gõ vào ô Tối thiểu / Tối đa
* **Then** chỉ nhận chữ số, tự thêm dấu chấm ngăn cách khi gõ; Enter / rời ô → kiểm tra: nhỏ hơn 0 → 0; tối thiểu > tối đa → đổi chỗ; vượt 30 triệu ở ô Tối đa → "30 triệu+"; thanh trượt nhảy theo bằng hiệu ứng lò xo.
* **And** hiểu cách gõ tắt: "8" hoặc "8tr" → 8.000.000 (số < 1.000 hiểu là triệu).

### AC4 — Áp dụng & đồng bộ
* **Then** bộ lọc lưu `minPrice` / `maxPrice` trong `ApartmentFilterValues` và trên URL (Epic 23 — dùng chung Bảng hàng ↔ Bản đồ); nút "Xem kết quả (N căn)" của `FilterSheet` hiện **số căn trong khoảng giá** tính từ `buckets` trước khi bấm.
* **And** chip lọc ở Bảng hàng hiện "8 – 15 triệu", "Từ 8 triệu", "Đến 15 triệu"; × bỏ lọc giá.
* **And** link cũ có `priceRange=8m_12m` vẫn mở đúng → đổi sang min/max tương ứng; "Xóa lọc" đưa về 0 → 30 triệu+.
* **And** bộ lọc khác đổi trong lúc mở sheet → biểu đồ tải lại (debounce 300ms, hủy request cũ).

### AC5 — Trạng thái
* **Then** lỗi tải thống kê → ẩn biểu đồ + dòng trung bình, thanh trượt & ô số vẫn dùng được; 0 căn → dòng "Chưa có căn phù hợp các lọc khác".

## 4. Phạm vi Kỹ thuật
* **Tạo** `frontend/src/components/apartment/PriceRangeFilter.tsx` (~150 dòng) + `frontend/src/utils/priceInput.ts` (định dạng / hiểu cách gõ tắt, có test).
* **Tạo** `frontend/src/hooks/usePriceStats.ts` (gọi API 25.5, debounce, hủy request).
* **Sửa** `FilterSheet.tsx` (thay `Section "Khoảng giá"`), `hooks/useApartmentSearch.ts` (`minPrice` / `maxPrice`, chuyển đổi `priceRange` cũ, `countActiveFilters`), `filterChips.ts`; bỏ `PRICE_RANGES` nếu không còn nơi dùng.
* Dùng `shadcn/slider.tsx` (đã sửa ở 25.4); không cài package; tham khảo cách tính cột của `comp-265.tsx` rồi xóa file ví dụ (25.4 AC4).
* **Tạo** `frontend/tests/priceInput.test.ts`.

## 5. Kiểm thử & DoD
* [ ] `npm run build` + `npm test` đạt; JS chính không tăng quá 5 KB gzip (ngân sách Epic 24).
* [ ] Thử tay điện thoại: kéo 2 đầu, gõ số, gõ tắt "8tr", đổi khu vực thấy biểu đồ đổi, mở link cũ `priceRange=`, chuyển Bảng hàng ↔ Bản đồ giữ khoảng giá.
* [ ] Tương phản ≥ 4.5:1, vùng chạm ≥ 44px, ô nhập 16px; file ≤ 300 dòng.
