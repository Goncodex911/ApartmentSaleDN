# STORY 24.7: Bề Mặt & Chiều Sâu — Kính Mờ, Mép Cuộn, Bóng Theo Cấp, Typography (Surfaces & Depth)

**Bối cảnh:** `docs/stories/EPIC_24_MODERN_UI_MOTION_UPGRADE.md` (Story 24.7).
Đã kiểm tra:
* `Navbar` (`sticky top-0 bg-white/95 backdrop-blur border-b`) và `BottomNav` (`fixed bottom-0 bg-white/95 backdrop-blur border-t`) **đã có kính mờ nhẹ** — nền 95% gần như đặc, viền 1px cứng.
* Bóng đổ dùng lẻ tẻ: `shadow-sm` / `shadow-md` / `shadow-lg` / `shadow-2xl`; bo góc `rounded-xl` / `rounded-2xl` lẫn lộn.
* Tiêu đề trang `text-xl font-bold` (Bảng hàng, Bản đồ…), chưa chỉnh khoảng chữ.

**Độ khó:** Dễ (CSS / class) — **giao Antigravity**, Claude rà diff + build.

---

## 1. Mô tả Story
* **Là một:** Người dùng app.
* **Tôi muốn:** Giao diện có chiều sâu tinh tế (kính mờ, bóng theo lớp), chữ tiêu đề sắc nét.
* **Để:** App hiện đại, dễ phân biệt lớp nội dung và thanh điều hướng.

## 2. Tiền điều kiện
* Story 24.1.

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Kính mờ tinh chỉnh
* **Then** `Navbar` / `BottomNav`: nền `bg-white/75` + `backdrop-blur-xl` + `backdrop-saturate-150`, nội dung cuộn **bên dưới** thấy mờ; viền 1px thay bằng viền sáng mảnh (trắng 60%) hoặc dải mờ ở mép.
* **And** `prefers-reduced-transparency: reduce` → nền đặc trắng, bỏ blur; tương phản chữ / icon trên kính ≥ 4.5:1.
* **And** không lồng kính trên kính (popover / sheet trên thanh dùng nền đặc).

### AC2 — Mép cuộn (scroll edge)
* **Then** thanh trên chỉ hiện bóng / dải mờ mép dưới **khi trang đã cuộn** (`scrollY > 0`), đầu trang thì phẳng (dùng `IntersectionObserver` với 1 phần tử mốc, không lắng nghe `scroll` liên tục).

### AC3 — Bóng & bo góc theo cấp
* **Then** `tailwind.config.js` định nghĩa 3 cấp bóng: `shadow-card` (thẻ), `shadow-float` (chip nổi trên bản đồ, nút nổi), `shadow-dialog` (hộp thoại / sheet); áp dụng cho `Card`, chip / nút nổi trên bản đồ (`MapPanel`), `BottomSheet`, `ConfirmProvider`.
* **And** bo góc: thẻ / hộp `rounded-2xl`, nút / ô nhập `rounded-xl` (giữ nhất quán).

### AC4 — Typography
* **Then** tiêu đề trang (`h1` các trang chính) `tracking-tight` (≈ −0.02em), `leading-tight`; chữ thân giữ nguyên; số liệu (giá, số căn) `tabular-nums`.

## 4. Phạm vi Kỹ thuật
* **Sửa** `components/layout/Navbar.tsx`, `BottomNav.tsx`, `tailwind.config.js` (`boxShadow`), `index.css` (khối `prefers-reduced-transparency`), `components/ui/Card.tsx`, `components/map/MapPanel.tsx` + `PoiChips.tsx` (bóng nổi), `components/layout/BottomSheet.tsx`, `ConfirmProvider.tsx`, `h1` ở `ApartmentsPage` (`ListingsHeader`), `MapPage`, `LeadsPage`, `SubmissionsPage`.
* Không cài package, không đổi logic.

## 5. Kiểm thử & DoD
* [ ] `npm run build` đạt; Lighthouse 24.10 không xấu đi (blur chỉ ở 2 thanh cố định).
* [ ] Thử thật: cuộn Bảng hàng → thấy ảnh mờ dưới thanh trên / menu đáy; iOS bật "Giảm độ trong suốt" → nền đặc.
* [ ] Claude rà diff của Antigravity; không `console.log`.
