# STORY 23.2: Tìm Chính Xác Tới Tên Đường, Bay Sát Địa Chỉ Đã Chọn (Street-Precise Search)

**Bối cảnh:** `docs/stories/EPIC_23_DEDICATED_MAP_PAGE.md` (Story 23.2). Quyết định Project Owner: chọn địa chỉ → **bay sát + hiện căn quanh đó**; lọc bán kính thành tùy chọn.
Đã kiểm tra:
* `geo-search.service.ts` `suggestPlaces(q)`: Photon `limit=8`, `bbox` Đà Nẵng, **chưa** lọc loại kết quả, **chưa** ưu tiên vị trí; trả `GeoPlace { label, detail, coordinates, street, ward, zone }` (gộp trùng theo nhãn + phường, tối đa 6).
* **Thử Photon 30/11/2026:** thêm `layer=street` + `lat=16.054&lon=108.222` → sạch hơn (bỏ "Tổ dân phố An Mỹ 2"), đúng thứ tự cho "Mỹ An 2", "An Thượng 3", có kiệt "K195 Nguyễn Văn Thoại"; kết quả đường có `properties.extent` `[minLon, maxLat, maxLon, minLat]`.
* `ApartmentMap.tsx`: có `fitBounds` khi có vòng điểm mốc; `MapPanel` có cơ chế `bbox` ("Tìm ở khu vực này").
* Ô tìm trong form thêm căn (21.1) dùng cùng API — vẫn cần tòa nhà / POI.

**Độ khó:** Trung bình — **Claude làm**. **Làm sau Story 23.1.**

---

## 1. Mô tả Story
* **Là một:** CTV / Quản lý đang tìm căn cho khách trên trang bản đồ.
* **Tôi muốn:** Gõ tên đường, thấy gợi ý đúng tên đường đang gõ, chọn xong bản đồ đưa tới sát con đường đó.
* **Để:** Xem ngay căn nằm trên / gần con đường khách hỏi.

## 2. Tiền điều kiện
* Story 23.1 đã xong (trang `/map`).

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Gợi ý ưu tiên tên đường
* **Given** ô tìm của trang bản đồ
* **When** gõ ≥ 2 ký tự (VD "mỹ an 2", "nguyễn văn th")
* **Then** gợi ý (chờ 300ms, hủy request cũ) **ưu tiên đường & kiệt**: tham số mới `?kind=street` → backend gọi Photon `layer=street` (+ `layer=house` cho số nhà nếu có) và ưu tiên tâm Đà Nẵng (`lat`, `lon`); tối đa 8 dòng, dòng chính = tên đường (bỏ chữ "Đường" thừa), dòng phụ = phường · quận; phần chữ khớp với chữ đang gõ được **in đậm**.
* **And** gõ không dấu ("my an 2") vẫn ra "Mỹ An 2"; trùng tên nhiều đoạn cùng phường → 1 dòng.
* **And** ô tìm trong form thêm căn (21.1) **không đổi** (vẫn gồm tòa nhà / POI).

### AC2 — Chọn → bay sát địa chỉ
* **When** chọn 1 gợi ý
* **Then** gợi ý là **đường có `extent`** → bản đồ `fitBounds` vừa đúng đoạn đường (đệm 32px, tối đa mức phóng 18); gợi ý là **điểm** (kiệt, số nhà, tòa nhà) → bay tới mức phóng 17.
* **And** cắm **ghim đánh dấu địa điểm** (khác màu ghim căn) + nhãn tên; bỏ ghim khi xóa ô tìm.
* **And** tự hiện **căn trong khung nhìn** sau khi bay (cơ chế `bbox` sẵn có, không cần bấm "Tìm ở khu vực này"); chuyển động tôn trọng `prefers-reduced-motion`.

### AC3 — Lọc bán kính là tùy chọn
* **Then** sau khi chọn địa điểm, có nút **"Lọc trong bán kính"** mở hàng 1 · 2 · 3 · 5 km (Story 22.6); chọn → lọc bán kính như cũ (chip "Gần … · N km"), bỏ → về hiện căn trong khung nhìn.

### AC4 — Trạng thái
* **Then** không có gợi ý → "Không thấy tên đường này — thử viết khác hoặc kéo bản đồ"; lỗi dịch vụ → thông báo ngắn, bản đồ vẫn dùng được; dán link Google Maps / Plus Code vẫn hoạt động (bay tới điểm, mức 18).

## 4. Phạm vi Kỹ thuật
### Backend
* `geo-search.service.ts`: `suggestPlaces(q, kind?: 'street')` → thêm `layer`, `lat`, `lon` khi `kind=street`; `toGeoPlace` trả thêm `extent?: [number, number, number, number]` (chuẩn hóa `[minLng, minLat, maxLng, maxLat]`); khóa cache gồm `kind`.
* `search.controller.ts` `geoSuggest`: nhận `kind` (chỉ chấp nhận `street`), `q` tối thiểu 2 ký tự khi `kind=street`.
* Test hàm thuần `toGeoPlace` với `extent`.
### Frontend
* `api/apartmentApi.ts`: `suggestGeo(q, signal, kind?)`; `GeoPlace.extent?`.
* `AddressSearchField.tsx`: prop `kind?`, `minChars?`, tô đậm phần khớp (so không dấu).
* `MapPage` / `MapPanel` / `ApartmentMap.tsx`: nhận `focus: { extent? | coordinates, label }` → `fitBounds` / `flyTo` + ghim đánh dấu; sau khi bay đặt `bbox` theo khung mới; nút "Lọc trong bán kính" (dùng lại 22.6).
* Không đổi model DB, không biến môi trường mới.

## 5. Kiểm thử & DoD
* [ ] Backend `npm test` (thêm ca `extent`) + build; frontend build.
* [ ] Thử thật: gõ "my an 2" → gợi ý "Mỹ An 2 · Ngũ Hành Sơn" đứng đầu; chọn → bản đồ canh đúng con đường, ghim đánh dấu, hiện căn quanh đó; gõ "nguyễn văn thoại" → chọn kiệt K195 → bay sát điểm; bấm "Lọc trong bán kính" → 2 km như 22.6.
* [ ] File ≤ 300 dòng, không `console.log`.
