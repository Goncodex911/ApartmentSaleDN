# STORY 34.1 — Xếp căn Trống lên trước, căn Đã thuê xuống cuối danh sách

> Story lẻ từ phản hồi người dùng (11/12/2026), chủ dự án chọn phương án A. Mã 33.x đã giữ cho Epic 30 (`docs/stories/EPIC_30_SEND_TO_ZALO_WHATSAPP_GROUPS.md`).

## Mô tả Story
**As a** Quản lý / CTV đang xem bảng hàng,
**I want** các căn còn Trống hiện ở những trang đầu, căn Đã thuê nằm cuối danh sách,
**So that** tìm được căn có thể gửi khách ngay, không phải lướt qua các căn đã cho thuê.

## Tiền điều kiện
- Danh sách căn, lọc, tìm từ khóa và tìm câu tự nhiên đều đi qua `SearchService.search` (`backend/src/modules/search/search.service.ts`). Hiện có 4 nhánh sắp xếp:
  1. Mặc định / từ khóa (dòng ~125): `find().sort({ updatedAt: -1 })`.
  2. Tìm quanh điểm mốc `$geoNear` (`searchByGeoRadius`): theo khoảng cách.
  3. Dự phòng Haversine trong `searchByGeoRadius`: sắp mảng theo `distanceKm`.
  4. Atlas Search (`tryAtlasSearch`): theo độ liên quan.
- Nguyên nhân lỗi: đổi trạng thái sang "Đã thuê" làm `updatedAt` mới → căn vừa cho thuê **nhảy lên đầu trang 1**.
- CTV chỉ thấy Trống / Sắp trống / Đã cọc (`STATUSES_VISIBLE_TO_CTV`); Quản lý / Admin thấy cả Đã thuê.

## Tiêu chí chấp nhận (Gherkin)

**AC1 — Thứ tự theo trạng thái**
- Given Quản lý mở bảng hàng, không lọc trạng thái
- Then căn xếp theo nhóm **Trống → Sắp trống → Đã cọc → Đã thuê**.
- And trong cùng nhóm vẫn giữ thứ tự như hiện nay: mới cập nhật trước.
- And căn vừa đổi sang "Đã thuê" không còn nằm ở trang 1 (khi kho còn đủ căn Trống để lấp trang).

**AC2 — Phân trang đúng**
- Given kho có 30 căn Trống và 20 căn Đã thuê, mỗi trang 12 căn
- Then trang 1–2 toàn căn Trống, trang 3 có 6 căn Trống rồi tới căn Đã thuê; không căn nào lặp hoặc mất giữa các trang.
- And tổng số căn (`pagination.total`) không đổi so với hiện tại.

**AC3 — Tìm quanh điểm mốc**
- Given tìm "gần Biển Mỹ Khê 1km"
- Then căn Trống đứng trước; trong cùng nhóm, căn gần hơn đứng trước. Áp dụng cho cả nhánh `$geoNear` và nhánh dự phòng Haversine.

**AC4 — Tìm từ khóa bằng Atlas Search (nếu cluster bật)**
- Then căn Trống đứng trước; trong cùng nhóm, căn khớp từ khóa hơn đứng trước.

**AC5 — Đã lọc một trạng thái**
- Given lọc "Đã thuê" (hoặc bất kỳ 1 trạng thái)
- Then danh sách như hiện tại (cùng nhóm → thứ tự cũ).

**AC6 — CTV**
- Given CTV xem bảng hàng
- Then căn Trống / Sắp trống đứng trước căn Đã cọc; CTV vẫn không thấy căn Đã thuê.

**AC7 — Không đổi gì khác**
- Kết quả vẫn che SĐT chủ cho CTV (`maskApartment`); vẫn có `distanceKm` / `nearestLandmark` khi tìm quanh điểm mốc.
- Căn vừa đổi trạng thái theo thời gian thực vẫn nằm tại chỗ (có nhãn) tới khi tải lại; không làm danh sách nhảy khi đang xem.

## Phạm vi kỹ thuật
**Backend** (frontend không đổi)
- `backend/src/modules/apartments/apartment.model.ts`: hằng `STATUS_ORDER = ['AVAILABLE', 'UPCOMING', 'DEPOSITED', 'RENTED']` cạnh `STATUSES_VISIBLE_TO_CTV`.
- `backend/src/modules/search/search.service.ts`:
  - 1 hằng bước pipeline `STATUS_RANK = { $addFields: { statusRank: { $indexOfArray: [STATUS_ORDER, '$status'] } } }`; bỏ `statusRank` trong kết quả bằng `$project`.
  - Nhánh mặc định: `find().sort()` → `aggregate([$match, STATUS_RANK, $sort { statusRank: 1, updatedAt: -1, _id: 1 }, $skip, $limit, $project])`. `_id` làm khóa phụ để phân trang ổn định (AC2). Đếm tổng giữ `countDocuments`.
  - `$geoNear`: thêm `STATUS_RANK` + `$sort { statusRank: 1, distanceMeters: 1, _id: 1 }` trước `$facet`.
  - Dự phòng Haversine: hàm sắp xếp JS so `STATUS_ORDER.indexOf(status)` trước, rồi `distanceKm`.
  - Atlas Search: `$addFields { searchScore: { $meta: 'searchScore' } }` + `STATUS_RANK` + `$sort { statusRank: 1, searchScore: -1, _id: 1 }` trước `$facet`.
- Kết quả `aggregate` là object thường (không phải document Mongoose): kiểm tra `maskApartment` và đoạn gắn `distanceKm` vẫn chạy như nhánh `$geoNear` hiện tại.
- Ghi chú `shortcut:` tại chỗ sắp xếp: sắp theo trường tính toán nên không dùng được index — ổn với kho vài nghìn căn; vượt ~50.000 căn thì lưu `statusRank` vào document và đánh index.

## Kiểm thử & DoD
- Test `backend/tests/status-sort.test.ts`:
  - hàm sắp xếp dự phòng Haversine: căn Trống xa hơn vẫn đứng trước căn Đã thuê gần hơn;
  - `STATUS_ORDER` đủ 4 trạng thái của model (thêm trạng thái mới mà quên cập nhật → test đỏ).
- Typecheck, build, test, lint backend qua.
- Thử thật (local, có DB):
  - Quản lý: đổi 1 căn sang Đã thuê → tải lại → căn đó xuống cuối.
  - Tìm quanh điểm mốc vẫn có khoảng cách.
  - CTV: căn Đã cọc nằm sau căn Trống.
- `search.service.ts` (296 dòng) không vượt 300 dòng; nếu vượt thì đưa các bước pipeline dùng chung ra file `search-sort.ts`.
