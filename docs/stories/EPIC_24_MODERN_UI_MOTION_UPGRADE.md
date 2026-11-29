# EPIC-24: Nâng Cấp Toàn Diện UI/UX — Chuyển Động, Thanh Chờ & Hiệu Ứng Hiện Đại (Modern UI & Motion Upgrade)

## Mục tiêu
Yêu cầu Project Owner 30/11/2026: nâng cấp toàn diện giao diện — **kết hợp hiệu ứng động**, **thanh chờ**, các hiệu ứng giao diện hiện đại.
App phải **cảm giác "sống" như app gốc** (iOS / Android) nhưng vẫn **nhẹ trên 4G**, mượt trên điện thoại tầm trung, và tôn trọng người dùng bật "giảm chuyển động".

**Nguyên tắc dẫn đường** (từ skill `apple-design` — WWDC *Designing Fluid Interfaces*, và `ui-ux-pro-max`):
1. **Phản hồi tức thì** — mọi chạm có phản hồi ngay khi nhấn, không chờ nhả tay.
2. **Chuyển động có ý nghĩa** — chỉ dùng để chỉ hướng / mối quan hệ (thẻ → chi tiết, danh sách ↔ bản đồ), không trang trí vô cớ.
3. **Ngắt được giữa chừng** — người dùng không bao giờ phải chờ hiệu ứng chạy xong.
4. **Chỉ animate `transform` / `opacity`** — giữ 60fps, không làm chậm INP.
5. **Giảm chuyển động / giảm trong suốt** → đổi sang mờ dần ngắn, nền đặc.

---

## Hiện trạng (khảo sát 30/11/2026, nhánh `feat/epic-23-map-page`)
| Đã có | Còn thiếu |
|---|---|
| Khung chờ vệt sáng `Skeleton` (21 file), vòng quay `Loader2` trong nút (19 file) | **Thanh chờ** khi chuyển trang / chờ API (trang lazy chỉ hiện khối xám) |
| `BottomSheet` vuốt đóng, `MediaLightbox` zoom 2 ngón, kéo để làm mới (Story 12.x) | **Chuyển trang mượt** — đổi trang là "nháy" tức thì |
| Nút co 2% khi chạm, tản ghim bản đồ, nhịp GPS, tôn trọng `prefers-reduced-motion` | Danh sách / ảnh **hiện đột ngột**, ảnh tải gây nhảy bố cục |
| shadcn/ui (Radix) + `sonner` + `tailwindcss-animate` (Epic 22) | **Chưa có "token chuyển động"** chung (thời lượng / đường cong) — mỗi chỗ tự đặt |
| React Router 7 — **đã hỗ trợ sẵn View Transitions** (`viewTransition`) | Chưa có chế độ tối (chỉ 1 chỗ dùng `dark:`) |

---

## Xu hướng UI hiện đại phù hợp app này (và không phù hợp)

| Xu hướng | Áp dụng? | Lý do |
|---|:---:|---|
| **View Transitions API** — chuyển trang, phần tử "bay" từ thẻ sang chi tiết | ✅ | Có sẵn trong trình duyệt + React Router 7, 0 KB thư viện; trình duyệt cũ tự chuyển ngay như hiện tại |
| **Thanh chờ trên cùng** (kiểu YouTube / GitHub) | ✅ | Báo "đang tải" mà không che nội dung; viết tay ~40 dòng, không cần `nprogress` |
| **Spring bằng CSS `linear()`** — đường cong lò xo thuần CSS | ✅ | Cảm giác vật lý như iOS, không cần thư viện JS |
| **Stagger** — thẻ hiện lần lượt khi tải | ✅ (nhẹ) | Giúp mắt đọc danh sách; giới hạn 6 thẻ đầu, ≤ 40ms/thẻ |
| **Ảnh blur-up** (ảnh mờ nhỏ → ảnh nét) | ✅ | Cloudinary tạo ảnh mờ siêu nhỏ, hết giật bố cục |
| **Vật liệu kính mờ** (backdrop blur — "Liquid Glass" Apple 2025) | ✅ (tiết chế) | Thanh trên / menu đáy / bottom sheet; tắt khi "giảm trong suốt" |
| **Micro-interaction** (chip, công tắc, copy ✓, số đếm chạy) | ✅ | Xác nhận thao tác rõ ràng, tăng độ tin cậy |
| **Scroll-driven animation** (thanh trên co lại khi cuộn) | ⚠️ tùy chọn | Chrome hỗ trợ tốt, Safari mới; dùng như "nâng cao dần", không bắt buộc |
| **Chế độ tối** | ⚠️ giai đoạn sau | Cần đổi màu cứng `slate-*` ở rất nhiều file — khối lượng lớn |
| Lottie / video nền / 3D / parallax toàn trang | ❌ | Nặng (100KB+), tốn pin & 4G, gây chóng mặt — trái nguyên tắc |

---

## Lựa chọn công nghệ (cần Project Owner duyệt)
| | **A. Thuần trình duyệt (đề xuất)** | B. Thêm thư viện Motion (motion.dev) |
|---|---|---|
| Kích thước | **0 KB** thêm | ~+20–35 KB gzip |
| Làm được | Chuyển trang, phần tử bay, thanh chờ, spring CSS, stagger, kính mờ | Thêm: animation theo layout phức tạp, cử chỉ kéo thả mọi nơi |
| Rủi ro | Trình duyệt cũ không có hiệu ứng (vẫn dùng bình thường) | Thêm phụ thuộc, bundle nặng hơn cho CTV dùng 4G |

**✅ Quyết định 30/11/2026 (Project Owner): chọn A — thuần trình duyệt, không thêm thư viện chuyển động.** Các cử chỉ phức tạp đã viết tay sẵn (`BottomSheet`, `MediaLightbox`).
**✅ Chế độ tối (24.9) để sau** — không làm trong Epic này, giữ mô tả bên dưới làm tài liệu cho Epic sau.

---

## Danh mục User Stories (đề xuất)

| Story | Tên | GĐ | Ưu tiên | Độ khó | Ước lượng |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **24.1** | Nền tảng chuyển động: token thời lượng / đường cong (spring `linear()`), tiện ích Tailwind, quy tắc giảm chuyển động | 1 | P0 | Dễ | 0,5 ngày |
| **24.2** | **Thanh chờ toàn app** (chuyển trang + chờ API > 300ms) | 1 | P0 | Trung bình | 0,5 ngày |
| **24.3** | **Chuyển trang mượt** (View Transitions): Bảng hàng ↔ Bản đồ ↔ các trang; thẻ căn "bay" thành chi tiết | 1 | P0 | Trung bình | 1,5 ngày |
| **24.4** | Danh sách sống động: thẻ hiện lần lượt, khung chờ → nội dung mờ dần, ảnh blur-up, số đếm chạy | 2 | P1 | Trung bình | 1 ngày |
| **24.5** | Micro-interaction: chip / công tắc lò xo, copy ✓ chuyển hình, nút "đang lưu → đã lưu", rung nhẹ đồng bộ hình | 2 | P1 | Dễ | 1 ngày |
| **24.6** | Hộp chi tiết căn & form căn mở / đóng bằng lò xo, vuốt xuống để đóng (dùng lại `useSheetDrag` + `utils/spring.ts` đã có quán tính, đàn hồi) | 2 | P1 | Trung bình | 1 ngày |
| **24.7** | Bề mặt & chiều sâu: tinh chỉnh kính mờ (thanh trên / menu đáy đã có `bg-white/95 backdrop-blur`), mép cuộn mờ, bóng theo cấp, typography | 3 | P2 | Dễ | 0,5 ngày |
| **24.8** | Trạng thái trống / lỗi / thành công có minh họa SVG động nhẹ; kéo-để-làm-mới kiểu iOS | 3 | P2 | Dễ | 0,5 ngày |
| ~~**24.9**~~ | ~~Chế độ tối theo hệ thống + công tắc~~ — **để sau (ngoài Epic 24)** | — | — | Khó | 2–3 ngày |
| **24.10** | Ngân sách hiệu năng: đo Web Vitals (LCP / INP / CLS) trước–sau, kiểm thử máy tầm trung | 1→3 | P0 | Dễ | 0,5 ngày |

**Tổng:** GĐ1 ~3 ngày · GĐ2 ~3,5 ngày · GĐ3 ~1,5 ngày → **~7 ngày** (không gồm chế độ tối). **Thứ tự:** 24.1 → 24.10 (đo mốc) → 24.2 → 24.3 → 24.4 → 24.5 → 24.6 → 24.7 → 24.8.

---

## Chi tiết từng Story (tóm tắt — viết story BMad đầy đủ khi được duyệt)

### 24.1 — Nền tảng chuyển động
* Token CSS: `--dur-fast 120ms` (nhấn), `--dur-base 220ms` (chuyển trạng thái), `--dur-slow 360ms` (chuyển trang); `--ease-out`, `--ease-spring` (dùng `linear()` mô phỏng lò xo damping 1.0, không nảy) và `--ease-spring-bouncy` (damping ~0.8, chỉ cho cử chỉ có quán tính).
* Tiện ích Tailwind: `animate-fade-in`, `animate-rise-in`, `animate-scale-in`, `transition-spring`.
* 1 khối `@media (prefers-reduced-motion: reduce)` chung: thay trượt / lò xo bằng mờ dần ≤ 150ms.

### 24.2 — Thanh chờ toàn app
* Thanh 3px màu brand ở mép trên (dưới vùng tai thỏ), chạy "tiến dần" kiểu NProgress, xong thì lấp đầy + mờ đi.
* Bật khi: đang tải trang lazy (Suspense) **hoặc** có request API chạy quá 300ms (đếm qua interceptor của `apiClient`); request nhanh không nháy thanh.
* Không thư viện; `role="progressbar"` + `aria-busy`; giảm chuyển động → thanh đứng, chỉ mờ vào / ra.

### 24.3 — Chuyển trang mượt
* `navigate(..., { viewTransition: true })` / `<Link viewTransition>` cho các trang chính; kiểu: trang cùng cấp (menu đáy) **mờ chéo**, đi sâu (Bảng hàng → Bản đồ / chi tiết) **trượt ngang ngắn** — đi đường nào về đường đó.
* **Phần tử dùng chung:** ảnh thẻ căn `view-transition-name` → ảnh đầu trang chi tiết (thẻ "phóng to" thành chi tiết).
* Trình duyệt không hỗ trợ → chuyển ngay như hiện tại (không lỗi).

### 24.4 — Danh sách sống động
* 6 thẻ đầu hiện lần lượt (mờ + nhích lên 8px, cách nhau 40ms); tải trang sau không lặp hiệu ứng.
* Khung chờ → nội dung mờ chéo (không nháy trắng); ảnh **blur-up** từ ảnh Cloudinary 24px; giữ khung tỉ lệ cố định (CLS ≈ 0).
* Số "87 căn hộ", số căn trên bản đồ chạy đếm khi đổi bộ lọc.

### 24.5 — Micro-interaction
* Chip lọc / công tắc / tab: chuyển trạng thái bằng spring 220ms; ghim đã chọn trên bản đồ "nảy" nhẹ.
* Copy tin / tạo link: biểu tượng chuyển hình → dấu ✓; nút lưu: "Đang lưu… → Đã lưu ✓" trước khi đóng form.
* Rung nhẹ (`navigator.vibrate`, đã có `tapFeedback`) **cùng khung hình** với hiệu ứng, chỉ ở thao tác quan trọng.

### 24.6 — Bottom sheet & hộp thoại thế hệ mới
* Thả tay giữ **vận tốc** ngón tay, dự đoán điểm dừng (công thức chiếu quán tính của Apple) → chọn mức dừng gần nhất; kéo quá mép → **đàn hồi** (rubber-band).
* Nền phía sau tối + mờ nhẹ; hộp thoại / popover mở **từ đúng nút bấm** (transform-origin).
* Ngắt được giữa chừng: đang đóng mà chạm lại → bám theo ngón tay ngay.

### 24.7 — Bề mặt & chiều sâu
* Thanh trên, menu đáy, bottom sheet: **kính mờ** (`backdrop-blur` + nền 70–80%), nội dung cuộn bên dưới; mép giao nhau dùng dải mờ thay đường kẻ 1px.
* Hệ bóng 3 cấp (thẻ / nổi / hộp thoại), bo góc thống nhất; chữ tiêu đề lớn chỉnh khoảng chữ âm nhẹ.
* `prefers-reduced-transparency` → nền đặc; tương phản chữ ≥ 4.5:1 trên kính.

### 24.8 — Trạng thái trống / lỗi / thành công
* Minh họa SVG nhẹ (≤ 3KB), chuyển động chậm 1 lần (không lặp vô hạn); "Không tìm thấy căn", "Mất mạng", "Đã gửi tin".
* Kéo-để-làm-mới: vòng tròn tiến theo độ kéo, qua ngưỡng có rung nhẹ.

### 24.9 — Chế độ tối (ĐỂ SAU — ngoài phạm vi Epic 24)
* Theo hệ thống + công tắc trong Tài khoản; token shadcn `.dark` đã có — cần thay màu cứng `slate-*` bằng token ở các component dùng chung trước.

### 24.10 — Ngân sách hiệu năng
* Đo trước / sau mỗi giai đoạn (Lighthouse mobile + Web Vitals): **LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1**, bundle chính không tăng quá 5KB gzip.
* Kiểm thử trên 1 máy Android tầm trung + iPhone; không animate `width / height / top / left`.

---

## Rủi ro & Ghi chú
* **Quá đà chuyển động** gây chậm thao tác của CTV → mọi hiệu ứng ≤ 360ms, ngắt được, có tùy chọn hệ thống giảm chuyển động.
* **Kính mờ** tốn GPU trên máy yếu → chỉ dùng cho 3 bề mặt cố định, không lồng kính trên kính.
* **View Transitions** chưa có ở trình duyệt cũ → coi là nâng cao dần, không bao giờ chặn chức năng.

## Định nghĩa Hoàn thành Toàn Epic (DoD)
* Mọi story đạt AC; build + test đạt; Web Vitals đạt ngân sách 24.10.
* Thử thật trên điện thoại: chuyển trang mượt, thanh chờ xuất hiện đúng lúc, bật "giảm chuyển động" vẫn dùng tốt.
* Không thêm thư viện chuyển động (phương án A đã chọn); không làm chế độ tối.
