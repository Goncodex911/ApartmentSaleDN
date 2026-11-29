# EPIC-23: Trang Bản Đồ Riêng & Tìm Chính Xác Tới Tên Đường (Dedicated Map Page & Street-Precise Search)

## Mục tiêu
Phản hồi Project Owner 30/11/2026 (kèm ảnh màn hình chế độ Bản đồ trong Bảng hàng):
1. Bản đồ thành **trang riêng** `/map`: icon bản đồ giữ nguyên vị trí trên thanh chế độ xem, bấm → chuyển sang trang bản đồ toàn màn hình với ô tìm và các chức năng bản đồ.
2. Ô tìm của trang bản đồ **chính xác tới tên đường**: gợi ý theo chữ đang gõ, chọn đúng địa chỉ → bản đồ **đưa tới sát địa chỉ đó nhất**.

**Quyết định Project Owner (30/11/2026):**
* Chọn địa chỉ → **bay sát + hiện căn quanh đó** (căn trong khung nhìn); lọc bán kính 1/2/3/5 km (Story 22.6) thành **tùy chọn**.
* Bộ lọc **dùng chung** giữa Bảng hàng và Bản đồ, mang qua lại (lưu trên URL).

---

## Hiện trạng (nhánh `feat/epic-22-shadcn-ui` @ d267e65)
* Bản đồ là 1 chế độ xem trong `ApartmentsPage.tsx` (283 dòng): `view === 'map'` render `MapPanel` (236 dòng), lưu lựa chọn ở `localStorage` (`ListingsHeader.tsx`: `readListingView` / `saveListingView`).
* Bộ lọc là state trong hook `useApartmentSearch` (khởi tạo `EMPTY_FILTERS` mỗi lần mount) → **chưa lưu trên URL**, chuyển trang sẽ mất.
* Chọn căn lập lộ trình (`useTourSelection`) dùng chung danh sách & bản đồ qua `tourAction` của `ApartmentsPage`.
* Ô tìm trên bản đồ (22.6) dùng `AddressSearchField` → `GET /apartments/search/geo/suggest` (Photon, chưa lọc loại kết quả) → chọn = lọc bán kính 2 km, bản đồ canh vừa vòng tròn (không sát đường).
* **Đã thử Photon 30/11/2026:** thêm `layer=street` + ưu tiên vị trí `lat=16.054&lon=108.222` → kết quả sạch (bỏ "Tổ dân phố"), đúng đường đánh số (Mỹ An 2, An Thượng 3), có cả kiệt (K195 Nguyễn Văn Thoại); kết quả đường có `properties.extent` = khung bao đoạn đường `[minLon, maxLat, maxLon, minLat]` → canh bản đồ vừa đúng con đường.

---

## Danh mục User Stories

| Story | Tên | Ưu tiên | Độ khó | Người làm | Ước lượng |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **23.1** | Trang bản đồ riêng `/map`, bộ lọc dùng chung qua URL | P0 | Trung bình | Claude | 1,5 ngày |
| **23.2** | Tìm chính xác tới tên đường, bay sát địa chỉ đã chọn | P0 | Trung bình | Claude | 1 ngày |

**Thứ tự:** 23.1 → 23.2. **Không cần biến môi trường mới, không đổi model DB.**

---

## Rủi ro & Ghi chú
* Dữ liệu OSM có đường, kiệt, tòa nhà lớn; **số nhà** ở Đà Nẵng rất thiếu → "sát nhất" = đoạn đường / kiệt / tòa nhà. Muốn tới đúng số nhà cần Google Places (đã cân nhắc ở Epic 21, có thể đổi nguồn trong 1 hàm `suggestPlaces`).
* Bộ lọc lên URL: link Bảng hàng / Bản đồ chia sẻ được kèm bộ lọc — chỉ chứa tham số lọc, không chứa dữ liệu nhạy cảm.

## Định nghĩa Hoàn thành Toàn Epic (DoD)
* Mọi AC đạt; build frontend + test backend đạt; thử thật trên điện thoại (390px): mở bản đồ từ icon, lọc giữ nguyên qua lại, tìm "Mỹ An 2" → bản đồ canh đúng con đường.
