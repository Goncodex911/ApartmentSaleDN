# STORY 23.1: Trang Bản Đồ Riêng `/map`, Bộ Lọc Dùng Chung Qua URL (Dedicated Map Page)

**Bối cảnh:** `docs/stories/EPIC_23_DEDICATED_MAP_PAGE.md` (Story 23.1). Quyết định Project Owner: bộ lọc **dùng chung**, mang qua lại giữa Bảng hàng và Bản đồ.
Đã kiểm tra trên nhánh `feat/epic-22-shadcn-ui` @ d267e65:
* `ListingsHeader.tsx`: 3 nút chế độ xem `cards | list | map`, lưu `localStorage`.
* `ApartmentsPage.tsx` (283 dòng): `view === 'map'` → `MapPanel` (lazy) với `filters`, `query`, `applyFilters`, `tourAction`, `openById`; `useApartmentSearch(view !== 'map')` không tải danh sách khi đang xem bản đồ.
* `useApartmentSearch.ts`: `filters` khởi tạo `EMPTY_FILTERS` → mất khi đổi trang.
* `App.tsx`: các route sau đăng nhập nằm dưới `AppShell` (thanh trên, menu đáy, hộp dùng chung).

**Độ khó:** Trung bình (tách trang, đồng bộ bộ lọc với URL) — **Claude làm**.

---

## 1. Mô tả Story
* **Là một:** CTV / Quản lý.
* **Tôi muốn:** Bấm icon bản đồ là sang hẳn một trang bản đồ toàn màn hình, vẫn giữ bộ lọc đang dùng.
* **Để:** Có nhiều chỗ nhìn bản đồ hơn và không phải lọc lại khi chuyển qua lại.

## 2. Tiền điều kiện
* Story 22.6 đã có (ô tìm trên bản đồ, lọc bán kính).

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Vào trang bản đồ
* **Given** đang ở Bảng hàng
* **When** bấm icon bản đồ (giữ nguyên vị trí trên thanh chế độ xem)
* **Then** chuyển sang route **`/map`** (mang theo bộ lọc + từ khóa đang dùng trên URL); bản đồ chiếm toàn bộ chiều cao giữa thanh trên và menu đáy (điện thoại), không còn tiêu đề "Bảng hàng" / ô tìm căn chiếm chỗ.
* **And** thanh chế độ xem không còn lưu "map" làm mặc định: mở lại Bảng hàng luôn ở dạng thẻ / danh sách đã chọn trước đó (người từng lưu "map" → về "cards").

### AC2 — Nội dung trang bản đồ
* **Then** trang có: nút **quay lại Bảng hàng** (icon danh sách, giữ bộ lọc), ô tìm địa điểm (Story 23.2), nút **Lọc** (mở `FilterSheet` dùng chung, có số bộ lọc đang bật) + hàng chip bộ lọc xóa được, chip Tiện ích (Bãi biển, Chợ…), nút định vị, "Tìm ở khu vực này" / "Tự động tìm khi di chuyển", chú thích viền nét đứt, thẻ xem nhanh khi chạm ghim (mở chi tiết căn), chọn căn lập lộ trình như hiện tại.
* **And** số căn đang hiện trên bản đồ hiển thị gọn ở đầu trang.
* **And** chạm 1 căn → mở chi tiết căn ngay trên trang bản đồ (không phải quay lại Bảng hàng).

### AC3 — Bộ lọc dùng chung qua URL
* **Then** bộ lọc (khoảng giá, diện tích, khu vực, loại căn, phòng ngủ, tiện ích, trạng thái, điểm mốc / địa điểm + bán kính, thiếu thông tin…) và từ khóa được ghi lên query string (VD `/map?zones=An%20Hải&priceRange=5m_8m`); mở `/apartments?…` hoặc `/map?…` khôi phục đúng bộ lọc.
* **And** chuyển Bảng hàng ↔ Bản đồ giữ nguyên bộ lọc; nút Back của trình duyệt quay về trang trước với bộ lọc của nó.
* **And** chỉ ghi tham số khác mặc định (URL gọn); giá trị lạ trên URL bị bỏ qua (không lỗi).

### AC4 — Không vỡ chức năng cũ
* **Then** thông báo / link mở căn (`/apartments` + `openApartmentId`, `?id=`), thông báo "Còn N căn thiếu thông tin" (`state.missingInfo`), lập lộ trình, dải nhắc thiếu thông tin vẫn hoạt động.
* **And** `ApartmentsPage.tsx` gọn lại (bỏ nhánh bản đồ), mọi file ≤ 300 dòng.

## 4. Phạm vi Kỹ thuật
* **Tạo** `frontend/src/pages/MapPage.tsx` (route `/map` trong `App.tsx`, dưới `AppShell`, lazy).
* **Tạo** `frontend/src/utils/filterUrl.ts`: `filtersToSearch(filters, query)` / `filtersFromSearch(search)` (hàm thuần, có test nếu frontend có vitest — `npm test` của frontend).
* **Sửa** `hooks/useApartmentSearch.ts`: khởi tạo `filters` / `query` từ URL, đồng bộ lại URL khi `applyFilters` / `search` (dùng `useSearchParams`, `replace` để không làm đầy lịch sử).
* **Sửa** `components/apartment/ListingsHeader.tsx`: nút bản đồ → `navigate('/map' + search)`; bỏ lưu "map".
* **Sửa** `pages/ApartmentsPage.tsx`: bỏ nhánh `view === 'map'`, `mapTotal`; giữ tour.
* **Sửa** `components/map/MapPanel.tsx`: nhận chiều cao toàn trang (class / prop), không còn phụ thuộc layout Bảng hàng.
* Tái dùng: `FilterSheet`, `filterChips`, `ApartmentDetailModal` (mở chi tiết trên trang bản đồ), `useTourSelection`.
* Không đổi backend.

## 5. Kiểm thử & DoD
* [ ] `npm run build` (frontend) đạt; test hàm thuần `filterUrl` (khứ hồi filters → URL → filters).
* [ ] Thử thật trên điện thoại: lọc "An Hải, 5–8 triệu" ở Bảng hàng → bấm icon bản đồ → bản đồ đúng bộ lọc; đổi lọc trên bản đồ → quay lại danh sách vẫn giữ; tải lại trang `/map?...` giữ bộ lọc; chạm ghim → chi tiết căn mở ngay trên trang bản đồ.
* [ ] File ≤ 300 dòng, không `console.log`.
