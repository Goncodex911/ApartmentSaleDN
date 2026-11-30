# EPIC-25: Tìm Đúng Theo Tên Đường & Lọc Giá Bằng Thanh Trượt (Street-Exact Search & Price Range Slider)

## Mục tiêu
Yêu cầu Project Owner 30/11/2026, gồm 2 phần:
* **Phần A — Tìm theo tên đường:** người dùng phản ánh "gõ tên đường, có đường ra, có đường không". Chọn **phương án A**: ưu tiên khớp đúng tên đường có trong kho, rồi mới phân tích từ khóa như cũ.
* **Phần B — Lọc giá bằng thanh trượt:** thay các chip khoảng giá bằng khối giống ảnh mẫu: tiêu đề "Giá mỗi tháng (VNĐ)", dòng "Giá trung bình là … đ / tháng dựa trên N căn", **biểu đồ cột phân bố giá** (cột trong khoảng đang chọn đậm màu), **thanh trượt 2 đầu**, 2 ô **Tối thiểu / Tối đa** có đơn vị đ.

---

## Phần A — Hiện trạng (khảo sát 30/11/2026)
Ô tìm Bảng hàng (`GET /apartments/search?q=`) **không tìm theo cả tên đường**. `QueryAnalyzer` tách câu thành từng từ, đoán quận / khu vực / điểm mốc / giá rồi bóc đi, phần còn lại thì **mỗi từ phải có** trong tiêu đề / mô tả / địa chỉ. Kết quả chạy thử bộ phân tích thật với địa chỉ mẫu:

| Gõ | Hệ thống hiểu | Hậu quả |
|---|---|---|
| `An Thượng 26`, `An Hải 5` | Bỏ số (tưởng là giá) | Ra cả An Thượng 2, An Hải 12…; căn đúng bị lẫn / trôi trang |
| `Mỹ An 10` | Lọc cả **khu** Mỹ An | Ra cả căn An Thượng, Lê Quang Đạo |
| `Ngũ Hành Sơn` (tên đường) | Lọc cả **quận** | Gần như toàn quận |
| `Mỹ Khê 3` | Hiểu là **điểm mốc** Biển Mỹ Khê, tìm bán kính 2 km, bỏ chữ | Mọi căn quanh biển |
| `2 Tháng 9`, `30 Tháng 4` | "tháng" là từ đệm, số là giá → **câu rỗng** | Ra **toàn bộ kho** |
| `Hải Phòng`, `Chương Dương`, `Phan Tứ`, `Âu Cơ`, `Đống Đa` | "phòng", "dương" (≈ "đường"), "tứ", "cơ", "đa" bị bỏ như từ đệm | Ra cả căn đường khác |

* Đường tên "thường" (Lê Quang Đạo, Nguyễn Văn Thoại…) tìm đúng.
* Trường `location.street` (ô Tên đường) **không** nằm trong danh sách trường so khớp; chỉ dùng `location.address`.
* Ô tìm **trên Bản đồ** (Photon) đã kiểm tra 36 tên đường, có dấu / không dấu: **đều đúng** → không thuộc phạm vi sửa.
* Chưa đo được trên dữ liệu thật (DB máy dev chỉ có 1 căn) → Story 25.2 thêm script **chỉ đọc** để chạy trên DB thật.

## Phần B — Hiện trạng
* `FilterSheet` lọc giá bằng 5 chip cố định (`priceRange`: dưới 5tr, 5–8tr, 8–12tr, 12–20tr, trên 20tr).
* Backend **đã nhận** `minPrice` / `maxPrice` (`FilterBuilder`) nhưng giao diện chưa dùng.
* Project Owner đã cài (chưa commit): `@radix-ui/react-slider`, `components/shadcn/slider.tsx` / `input.tsx` / `label.tsx`, ví dụ `components/comp-265.tsx` + `hooks/use-slider-with-input.ts` (origin UI — thanh trượt có biểu đồ).
* **Rủi ro cài đặt:** lệnh cài đã **ghi đè** `shadcn/button.tsx` và `shadcn/tooltip.tsx` bằng bản viết cho Tailwind v4 (lớp `shadow-xs`, `ring-[3px]`… không có ở Tailwind v3 của dự án) và thêm gói `radix-ui` (gói gộp, trùng các gói `@radix-ui/*` đã có). `comp-265.tsx` dùng cú pháp Tailwind v4 (`*:not-first:mt-4`) → không chạy đúng ở v3. `shadcn/slider.tsx` chỉ vẽ **1 nút kéo** → thanh 2 đầu cần sửa. → Story 25.4 xử lý.

---

## Danh sách Story
| Story | Nội dung | Độ khó | Người làm |
|---|---|---|---|
| 25.1 | Backend: ưu tiên khớp đúng tên đường trong kho | Trung bình | Claude |
| 25.2 | Backend: vá bộ phân tích (giữ số sau tên đường, thêm trường Tên đường) + script rà soát chỉ đọc | Trung bình | Claude |
| 25.3 | Ô tìm Bảng hàng gợi ý tên đường có trong kho | Dễ – Trung bình | Claude (API) + Antigravity (giao diện) |
| 25.4 | Dọn phần cài shadcn: trả `button` / `tooltip` về bản v3, bỏ gói thừa, thanh trượt 2 đầu chuẩn dự án | Dễ | Antigravity, Claude rà |
| 25.5 | Backend: API thống kê giá (biểu đồ, trung bình, số căn) theo bộ lọc hiện tại | Trung bình | Claude |
| 25.6 | Giao diện "Giá mỗi tháng": biểu đồ + thanh trượt 2 đầu + ô Tối thiểu / Tối đa | Trung bình – Khó | Claude |

**Thứ tự đề xuất:** 25.1 → 25.2 → 25.3 (phần A, giải quyết phản ánh trước) → 25.4 → 25.5 → 25.6.

---

## Nguyên tắc chung
* Không cài thêm package ngoài những gói Project Owner đã cài; gói thừa thì gỡ (25.4).
* File ≤ 300 dòng; comment tiếng Việt; không `console.log`.
* Tìm kiếm vẫn chống regex injection (dùng `buildDiacriticRegex` có escape), giữ phân quyền trạng thái căn (CTV không thấy căn Đã thuê).
* Bộ lọc giá dùng chung Bảng hàng ↔ Bản đồ qua URL (Epic 23); link cũ có `priceRange=` vẫn mở đúng.
* Giao diện: mobile-first, vùng chạm ≥ 44px, chữ ô nhập ≥ 16px, tương phản ≥ 4.5:1, dùng token chuyển động Epic 24, tôn trọng `prefers-reduced-motion`.

## Ngoài phạm vi
* Tìm trên Bản đồ (Photon) — đã đúng.
* Tự sửa dữ liệu tên đường viết tắt / sai chính tả trong kho (25.2 chỉ **liệt kê** để Quản lý sửa).
* Lọc giá theo USD.
