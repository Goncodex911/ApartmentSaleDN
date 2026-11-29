# STORY 22.6: Tìm Địa Điểm Ngay Trên Bản Đồ Bảng Hàng & Lọc Căn Theo Bán Kính (Map Place Search with Radius)

**Bối cảnh:** Yêu cầu Project Owner 30/11/2026: thêm ô tìm ngay trên **bản đồ chính của Bảng hàng** (chế độ Bản đồ của `ApartmentsPage`). Project Owner chọn: **chọn địa điểm → lọc căn trong bán kính**.
Đã kiểm tra trên nhánh `feat/epic-22-shadcn-ui` @ 5b4f576:
* `MapPanel.tsx` (197 dòng): `PoiChips` ở `top-2`, chip "Tìm ở khu vực này" / "Đang xem căn trong khung" ở `top-14`, nút định vị (`LocateButton`) ở góc phải `top-[86px]`.
* **Backend đã hỗ trợ lọc bán kính quanh toạ độ bất kỳ:** `SearchService.buildContext` nhận `lat`, `lng`, `radiusKm` → `resolvedLandmark = { name: 'Vị trí đã chọn', coordinates }`; `findMapPins` lọc `$centerSphere` và trả `landmark` → `ApartmentMap` tự vẽ vòng tròn và `fitBounds` vừa vòng (Story 15.4). Danh sách (`/apartments/search`) cũng lọc bán kính theo cùng tham số.
* Bộ lọc hiện có "Gần địa điểm" chỉ chọn **điểm mốc định sẵn** (`filters.landmark`, `landmarkName`, `radiusKm` trong `useApartmentSearch.ts`; `toParams` gửi `landmark` + `radiusKm`).
* Ô tìm sẵn có: `AddressSearchField` (gợi ý khi gõ — Photon, Story 21.1), `PlaceSearchBox` (link Google Maps / Plus Code / Nominatim — Story 20.4); API `GET /apartments/search/geo/suggest`, `GET /apartments/search/geo`.

**Độ khó:** Trung bình (bộ lọc dùng chung danh sách + bản đồ, bố cục lớp phủ bản đồ) — **Claude làm**.

---

## 1. Mô tả Story
* **Là một:** CTV / Quản lý đang tìm căn cho khách trên bản đồ.
* **Tôi muốn:** Gõ một địa chỉ / tên tòa / dán link Google Maps ngay trên bản đồ và thấy các căn trong bán kính quanh đó.
* **Để:** Trả lời nhanh khách "có căn nào gần chỗ tôi đang ở / gần chỗ làm không" mà không phải tự dò bản đồ.

## 2. Tiền điều kiện
* Story 20.4, 21.1 đã có trên nhánh (API gợi ý & giải mã link).
* Không cần biến môi trường, không đổi backend (dùng `lat`, `lng`, `radiusKm` sẵn có).

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Ô tìm trên bản đồ
* **Given** Bảng hàng đang ở chế độ Bản đồ
* **Then** góc trên bản đồ có ô **"Tìm địa điểm: đường, tòa nhà, link Google Maps"** (chữ ≥ 16px, cao 44px, chừa chỗ nút định vị bên phải); hàng chip Tiện ích và chip trạng thái khung nhìn dời xuống dưới ô tìm, không chồng nhau.
* **And** gõ ≥ 3 ký tự → gợi ý khi gõ (dùng lại cơ chế 21.1: chờ 350ms, hủy request cũ, ↑ ↓ Enter, Esc); dán link Google Maps / Plus Code + Enter → giải mã (20.4).

### AC2 — Chọn địa điểm → lọc theo bán kính
* **When** chọn 1 gợi ý / link giải mã được
* **Then** bộ lọc chuyển sang **"Gần <tên địa điểm>"** với bán kính mặc định **2 km**: gửi `lat`, `lng`, `radiusKm` cho cả bản đồ và danh sách; bản đồ vẽ vòng tròn + tâm và tự thu phóng vừa vòng (cơ chế 15.4 sẵn có); thoát chế độ "khung nhìn" nếu đang bật.
* **And** chọn địa điểm sẽ **thay** điểm mốc "Gần địa điểm" định sẵn nếu đang chọn (2 lọc vị trí không chồng nhau), và ngược lại.

### AC3 — Đổi bán kính & bỏ lọc
* **Then** khi đang lọc theo địa điểm, trên bản đồ có hàng chọn bán kính **1 · 2 · 3 · 5 km** (nút ≥ 44px, trạng thái đang chọn rõ); đổi → tải lại ghim.
* **And** hàng chip bộ lọc đầu trang có chip **"Gần Hồ Nghinh · 2 km ×"**; bấm × (hoặc nút X trong ô tìm) → bỏ lọc, bản đồ về như cũ.
* **And** số đếm căn của chế độ Bản đồ / Danh sách đúng theo bộ lọc mới.

### AC4 — Trạng thái
* **Then** không có gợi ý → "Không thấy — thử tên đường khác"; lỗi dịch vụ → thông báo ngắn, bản đồ vẫn dùng được; không còn căn nào trong bán kính → trạng thái trống hiện sẵn của bản đồ kèm gợi ý "Thử tăng bán kính".

## 4. Phạm vi Kỹ thuật
* **`frontend/src/hooks/useApartmentSearch.ts`**: thêm vào bộ lọc `place: { name: string; lat: number; lng: number } | null` (dùng chung `radiusKm` hiện có); `toParams`: có `place` → `lat`, `lng`, `radiusKm` (bỏ `landmark`); `countActiveFilters` tính `place`.
* **`frontend/src/components/apartment/filterChips.ts`**: chip "Gần <tên> · N km".
* **`frontend/src/components/apartment/FilterSheet.tsx`**: chọn điểm mốc định sẵn → xóa `place` (AC2).
* **`frontend/src/components/map/MapPanel.tsx`**: ô tìm (tách component `MapPlaceSearch.tsx` nếu cần, dùng lại logic gợi ý của `AddressSearchField` — tách hook `usePlaceSuggest` để không chép code) + hàng chọn bán kính; dời `PoiChips` / chip trạng thái xuống. Nhận `onPlaceChange` từ `ApartmentsPage`.
* **`frontend/src/pages/ApartmentsPage.tsx`**: nối `onPlaceChange` / đổi bán kính vào `applyFilters`.
* **`frontend/src/components/map/PoiChips.tsx`**: chỉ đổi vị trí (`top-*`).
* Không đổi backend; không cài package.

## 5. Kiểm thử & DoD
* [ ] `npm run build` (frontend) đạt; backend test vẫn đạt (không đổi backend).
* [ ] Thử thật: gõ "Hồ Nghinh" trên bản đồ → chọn → vòng 2 km, chỉ còn căn trong vòng; đổi 5 km → thêm căn; chuyển sang Danh sách vẫn lọc đúng; bấm × chip → về như cũ; dán link `maps.app.goo.gl` → lọc quanh điểm của link.
* [ ] Không chồng lớp với nút định vị, chip Tiện ích, thẻ xem nhanh trên điện thoại 390px.
* [ ] File ≤ 300 dòng, không `console.log`, không import thừa.
