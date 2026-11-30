# STORY 25.1: Ưu Tiên Khớp Đúng Tên Đường Có Trong Kho (Street-Exact Match)

**Bối cảnh:** `docs/stories/EPIC_25_STREET_SEARCH_AND_PRICE_SLIDER.md` (Phần A, phương án A).
**Độ khó:** Trung bình — **Claude làm**.

---

## 1. Mô tả Story
* **Là một:** CTV / Quản lý.
* **Tôi muốn:** Gõ tên đường vào ô tìm Bảng hàng (VD "An Thượng 26", "Mỹ An 10", "2 Tháng 9") là ra đúng các căn ở đường đó.
* **Để:** Tìm căn nhanh theo đường khách hỏi, không bị lẫn đường khác hoặc ra cả kho.

## 2. Tiền điều kiện
* Căn có `location.street` (Story 8.3); căn cũ chỉ có `location.address` (= số nhà + tên đường).

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Khớp đúng tên đường, giữ nguyên số
* **Given** kho có căn ở "An Thượng 2" và "An Thượng 26"
* **When** gõ `An Thượng 2` (hoặc `an thuong 2`, `Đường An Thượng 2`, `đ. an thượng 2`)
* **Then** chỉ ra căn đường An Thượng 2, **không** ra An Thượng 26 / 20 / 21…
* **And** gõ `An Thượng 26` → chỉ ra An Thượng 26.

### AC2 — Không bị hiểu nhầm thành quận / khu vực / điểm mốc
* **Given** "Mỹ An 10", "Ngũ Hành Sơn", "Mỹ Khê 3", "Hải Phòng", "2 Tháng 9" là tên đường có trong kho
* **When** gõ đúng các tên đó
* **Then** ra căn ở đúng đường đó; **không** lọc cả khu Mỹ An / cả quận Ngũ Hành Sơn, **không** chuyển sang tìm bán kính quanh Biển Mỹ Khê, **không** ra toàn kho.

### AC3 — Tên đường + từ khóa khác
* **When** gõ `2pn An Thượng 26` hoặc `An Thượng 26 view biển`
* **Then** lọc đúng đường An Thượng 26 **và** phần còn lại ("2pn", "view biển") phân tích như cũ (tiếng lóng, phòng ngủ…).

### AC4 — Không khớp tên đường nào → như cũ
* **When** gõ câu không chứa tên đường có trong kho (VD "studio gần biển dưới 6tr", "Hải Châu")
* **Then** kết quả giống hệt hiện tại (gõ "Hải Châu" vẫn lọc quận Hải Châu).
* **And** ưu tiên **tên đường dài nhất** khớp được ("Nguyễn Văn Thoại" thắng "Nguyễn Văn").

### AC5 — Căn cũ chưa có ô Tên đường
* **Then** căn chỉ có `location.address` = "K52/12 An Thượng 26" vẫn ra khi gõ "An Thượng 26" (so theo nguyên cụm ở cuối địa chỉ, có ranh giới từ: "An Thượng 2" không khớp "An Thượng 26").

### AC6 — Hiệu năng & an toàn
* **Then** danh sách tên đường lấy bằng `distinct('location.street')` (chỉ căn chưa xóa), **cache trong bộ nhớ 5 phút**; lưu / sửa / xóa căn → xóa cache.
* **And** regex dựng bằng `buildDiacriticRegex` (có escape) — không regex injection; không thêm truy vấn DB mỗi lần gõ ngoài 1 lần nạp cache.
* **And** `meta.street` trong kết quả trả về tên đường đã nhận diện (để 25.3 / giao diện hiện chip "Đường An Thượng 26").

## 4. Phạm vi Kỹ thuật
* **Tạo** `backend/src/modules/search/street-match.ts` (~80 dòng):
  * `getKnownStreets()` — distinct + cache 5 phút + `invalidateKnownStreets()`.
  * `matchStreet(query, streets)` → `{ street, rest } | null`: chuẩn hóa không dấu, bỏ tiền tố "đường / đ. / street / st", tìm cụm tên đường **dài nhất** khớp nguyên từ (dùng `findPhrase` của `text-tokens.ts`, số là 1 từ riêng → "an thuong 2" không khớp "an thuong 26").
  * `streetCondition(street)` → `$or` [`location.street` khớp cả chuỗi (`^…$`, không dấu, không phân biệt hoa thường), `location.address` kết thúc bằng tên đường có ranh giới từ].
* **Sửa** `search.service.ts` — `buildContext`: gọi `matchStreet` **trước** `QueryAnalyzer.analyze`; có khớp → thêm `streetCondition` vào filter, chỉ phân tích phần `rest`, **bỏ qua** nhận diện điểm mốc cho phần tên đường. `buildContext` thành `async` (sửa nơi gọi: `search`, `map-pins.service.ts`, `naturalOptions` nếu dùng).
* **Sửa** `apartment.service.ts` (tạo / sửa / xóa / khôi phục căn) → `invalidateKnownStreets()`.
* **Tạo** `backend/src/modules/search/street-match.test.ts` — bảng ca thử: An Thượng 2 vs 26, Mỹ An 10, Ngũ Hành Sơn, Mỹ Khê 3, 2 Tháng 9, Hải Phòng, Chương Dương, "2pn An Thượng 26", "Hải Châu" (không phải tên đường → null), tên dài nhất thắng.
* Không đổi API / schema, không cần index mới (lọc trên tập đã thu hẹp; `location.street` dùng regex neo `^`).

## 5. Kiểm thử & DoD
* [ ] `npm test` (backend) đạt, gồm test mới; `npm run build` đạt.
* [ ] Thử tay trên dữ liệu thật: các ca trong AC1–AC4.
* [ ] File ≤ 300 dòng, comment tiếng Việt, không `console.log`.
