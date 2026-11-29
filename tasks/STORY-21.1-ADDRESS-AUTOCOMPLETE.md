# STORY 21.1: Ô Tìm Địa Chỉ Có Gợi Ý Khi Gõ Ngay Trong Form (Address Autocomplete)

**Bối cảnh:** `docs/stories/EPIC_21_IN_APP_ADDRESS_AI_EDIT_MISSING_INFO.md` (mục A, Story 21.1). **Project Owner chọn Phương án A — Photon (29/11/2026).**
Đã kiểm tra trên `main` 8fda217 (đã có Epic 20):
* `geo-search.service.ts` (Story 20.4): `searchPlaces(q)` — link Google Maps / Plus Code / Nominatim (chỉ tìm khi bấm, 1 req/s chung, cache bộ nhớ 300 mục). Kiểu `GeoPlace { label, detail?, coordinates, source }`.
* Route `GET /apartments/search/geo` (auth + rate limit 20/phút/tài khoản) trong `search.routes.ts`.
* `PlaceSearchBox.tsx` chỉ nằm trong `LocationPicker` (màn bản đồ toàn màn hình), tìm khi bấm Enter.
* `LocationSection.tsx`: 2 tab "Nhập địa chỉ / Dán link Maps"; `onConfirm` của `LocationPicker` đã điền `street`, `zone`, `ward`, `mapUrl`, `pinned`.
* Photon (`https://photon.komoot.io/api`): cho phép gợi ý khi gõ, tham số `q`, `lang`, `limit`, `bbox=minLon,minLat,maxLon,maxLat`; trả GeoJSON `features[].properties { name, street, housenumber, district, city, osm_key, osm_value }`, `geometry.coordinates [lon, lat]`. Không cần key. **Lưu ý (xác nhận lại khi code):** `lang` của Photon công cộng theo hiểu biết hiện tại chỉ hỗ trợ `default | en | de | fr` → dùng `default` (tên tiếng Việt gốc của OSM).

**Độ khó:** Khó — **Claude làm**.

---

## 1. Mô tả Story (User Story)
* **Là một:** CTV / Quản lý thêm hoặc sửa căn trên điện thoại.
* **Tôi muốn:** Gõ địa chỉ ngay trong form và chọn từ gợi ý.
* **Để:** Không phải mở Google Maps tìm rồi copy link.

---

## 2. Tiền điều kiện (Pre-conditions)
* Epic 20 đã merge (8fda217). Không cần biến môi trường mới.

---

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Gợi ý khi gõ
* **Given** mục Vị trí của form thêm / sửa căn
* **When** gõ ≥ 3 ký tự vào ô **"Tìm địa chỉ"** (chữ ≥ 16px) và ngừng gõ 350 ms
* **Then** hiện tối đa 6 gợi ý trong Đà Nẵng: dòng chính = tên / số nhà + đường, dòng phụ = phường · quận.
* **And** gõ tiếp → hủy request cũ (`AbortController`); kết quả về muộn của chuỗi cũ không được hiển thị.

### AC2 — Chọn gợi ý
* **When** chọn 1 gợi ý
* **Then** điền **Tên đường** (`properties.street`, hoặc `name` khi gợi ý chính là con đường), **Phường**, **Khu vực** (suy từ quận / phường bằng bảng khu vực sẵn có — `deriveZone` hoặc tương đương phía frontend) — **chỉ điền ô đang trống**, không ghi đè ô người dùng đã gõ.
* **And** hiện **bản đồ thu nhỏ** (cao ~160px, không kéo được) có ghim tại điểm gợi ý + 2 nút: **"Đúng vị trí"** và **"Chỉnh trên bản đồ"** (mở `LocationPicker` với điểm đó).

### AC3 — Khi nào là vị trí chính xác
* **When** bấm **"Đúng vị trí"** (hoặc chỉnh rồi xác nhận trong `LocationPicker`)
* **Then** form đặt `pinned` = toạ độ → lưu `geoPrecision = EXACT` (luồng 15.7 sẵn có).
* **Given** chọn gợi ý nhưng không xác nhận → không gửi `pinned`; backend định vị theo tên đường như hiện nay (`STREET`).

### AC4 — Dán link / Plus Code
* **When** dán link Google Maps hoặc Plus Code vào ô
* **Then** không gọi gợi ý; gọi `GET /search/geo` (20.4) → hiện bản đồ thu nhỏ đúng điểm như AC2, điền `mapUrl` khi là link Google Maps.

### AC5 — API gợi ý
* **Given** `GET /api/v1/apartments/search/geo/suggest?q=` (đăng nhập, mọi vai trò)
* **Then** `q` 3–120 ký tự (sai → 400); gọi Photon `limit=6`, `bbox` Đà Nẵng, `lang=default`, timeout 3s, `User-Agent` dùng lại `NOMINATIM_USER_AGENT`; lọc lại bằng `inDanang`; trả `GeoPlace[]` có thêm `street?`, `ward?`, `district?`.
* **And** cache bộ nhớ theo chuỗi chuẩn hóa (dùng chung cơ chế cache của `geo-search.service.ts`, giới hạn số mục); rate limit **60 lần / phút / tài khoản**.
* **And** toàn bộ phần gọi Photon nằm trong **1 hàm** `suggestPlaces(q)` (đổi nguồn chỉ sửa hàm này). Không gửi SĐT / thông tin chủ; không log chuỗi tìm kèm tên người dùng.
* **And** Photon lỗi / quá giờ → 503 "Dịch vụ gợi ý địa chỉ đang bận"; ghi `record('photon', …)` vào Sức khỏe hệ thống.

### AC6 — Trạng thái & khả năng truy cập
* **Then** đang tìm: spinner trong ô; không có kết quả: "Không thấy — thử tên đường khác, hoặc đặt ghim trên bản đồ"; lỗi: thông báo ngắn, các ô địa chỉ vẫn nhập tay được.
* **And** ô dùng `role="combobox"` + `aria-expanded` + `aria-activedescendant`; danh sách `role="listbox"`, mỗi dòng `role="option"` cao ≥ 44px; ↑ ↓ chọn, Enter xác nhận (**chặn gửi form căn**), Esc đóng.

---

## 4. Phạm vi Kỹ thuật (Technical Scope)

### Backend
* **`backend/src/modules/search/geo-search.service.ts`**: thêm `suggestPlaces(q)` (Photon) + mở rộng `GeoPlace` (`street`, `ward`, `district`); tách hàm cache dùng chung cho `searchPlaces` và `suggestPlaces`. Comment tiếng Việt: vì sao Photon (Nominatim cấm gợi ý theo phím), `lang=default`.
* **`search.controller.ts`**: `static geoSuggest`; **`search.routes.ts`**: `GET /geo/suggest` + `suggestLimiter` (60/phút/tài khoản).
* `service-health`: thêm dịch vụ `photon` nếu danh sách dịch vụ cố định.

### Frontend
* **Tạo `frontend/src/components/apartment/AddressSearchField.tsx`**: ô combobox + danh sách gợi ý + bản đồ thu nhỏ (Leaflet lazy, dùng `TILE_URL` sẵn có) + 2 nút AC2. Props: `onPick(place)`, `onConfirmExact(coords)`, `onOpenPicker(coords)`.
* **`frontend/src/api/apartmentApi.ts`**: `suggestGeo(q, signal)`; mở rộng `GeoPlace`.
* **`LocationSection.tsx`**: gắn `AddressSearchField` lên đầu mục Vị trí (bố cục đầy đủ ở Story 21.2), nối vào `set({ street, ward, zone, pinned, mapUrl })` theo luật "chỉ điền ô trống".
* Suy khu vực từ quận / phường: tái dùng bảng có sẵn ở `frontend/src/utils/danang.ts` (nếu chưa có hàm → thêm hàm thuần nhỏ cạnh bảng đó).

---

## 5. Kiểm thử & Định nghĩa Hoàn thành (DoD)
* [ ] Test hàm thuần chuyển kết quả Photon → `GeoPlace` (đường, số nhà + đường, POI, ngoài Đà Nẵng bị loại) ≥ 5 ca.
* [ ] `npm test`, `npm run build` backend + frontend đạt.
* [ ] Thử thật trên điện thoại: gõ "Hồ Nghinh" → gợi ý; chọn → điền đường / phường / khu vực; "Đúng vị trí" → lưu `EXACT`; gõ nhanh không nhảy kết quả cũ.
* [ ] File ≤ 300 dòng, không `console.log`.
