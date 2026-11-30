# STORY 25.5: API Thống Kê Giá Theo Bộ Lọc — Biểu Đồ Phân Bố, Giá Trung Bình (Price Stats API)

**Bối cảnh:** `docs/stories/EPIC_25_STREET_SEARCH_AND_PRICE_SLIDER.md` (Phần B).
**Độ khó:** Trung bình — **Claude làm**.

---

## 1. Mô tả Story
* **Là một:** CTV / Quản lý đang mở Bộ lọc.
* **Tôi muốn:** Thấy giá các căn đang phân bố thế nào (biểu đồ cột) và giá trung bình, theo đúng các lọc khác đang chọn (khu vực, loại căn, tiện ích…).
* **Để:** Chọn khoảng giá hợp lý cho khách, không chọn khoảng không có căn nào.

## 2. Tiền điều kiện
* `FilterBuilder` / `parseSearchOptions` hiện có (đã nhận `minPrice`, `maxPrice`).

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Dữ liệu trả về
* **When** gọi `GET /api/v1/apartments/search/price-stats` kèm các tham số lọc như `/search`
* **Then** trả `{ count, average, min, max, bucketSize, buckets: number[] }`:
  * Bỏ qua **chính lọc giá** (`priceRange`, `minPrice`, `maxPrice`) để biểu đồ luôn hiện toàn bộ phân bố; áp dụng mọi lọc khác + từ khóa `q` + tên đường (25.1).
  * Thang giá cố định **0 → 30 triệu**, **30 cột** (mỗi cột 1 triệu); căn ≥ 30 triệu dồn vào **cột cuối** (giống ảnh mẫu: cột cuối cao).
  * `average` làm tròn tới 100.000đ; chỉ tính căn có `price > 0`.

### AC2 — Phân quyền & an toàn
* **Then** áp dụng `buildStatusFilter` theo vai trò (CTV không tính căn Đã thuê); không trả căn nào, chỉ số liệu tổng hợp; cần đăng nhập.

### AC3 — Hiệu năng
* **Then** 1 aggregate duy nhất (`$match` → `$facet` gồm `$bucket` + `$group` avg/min/max/count); cache 60 giây theo chuỗi tham số + vai trò; dưới 150ms với kho vài nghìn căn.
* **And** URL thêm vào `SILENT_URLS` (Story 24.2) — mở bộ lọc không bật thanh tiến trình.

## 4. Phạm vi Kỹ thuật
* **Tạo** `backend/src/modules/search/price-stats.service.ts` (~70 dòng): `getPriceStats(options)` dùng `SearchService.buildContext` (bỏ trường giá) + aggregate.
* **Sửa** `search.routes.ts` (route trước `'/'`), `search.controller.ts` (`priceStats`).
* **Tạo** test cho hàm chia cột (giá biên 1tr, 29.999.999, 30tr, 80tr → cột cuối).
* **Frontend:** `apartmentApi.getPriceStats(filters)` + kiểu `PriceStats`; `client.ts` thêm vào `SILENT_URLS`.

## 5. Kiểm thử & DoD
* [ ] `npm test` + `npm run build` (backend, frontend) đạt.
* [ ] Gọi thử với / không lọc khu vực: tổng `buckets` = `count`; CTV và Quản lý ra số khác nhau khi có căn Đã thuê.
* [ ] File ≤ 300 dòng, comment tiếng Việt.
