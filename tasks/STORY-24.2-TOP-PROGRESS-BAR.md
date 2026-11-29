# STORY 24.2: Thanh Chờ Toàn App (Top Progress Bar)

**Bối cảnh:** `docs/stories/EPIC_24_MODERN_UI_MOTION_UPGRADE.md` (Story 24.2). Yêu cầu Project Owner: **thanh chờ**.
Đã kiểm tra:
* Trang tải lười dùng `lazyPage` + `Suspense` với `PageFallback` (khối xám) — `App.tsx`; `MapPanel`, `ApartmentModal`… cũng lazy.
* `api/client.ts`: `axios.create` + interceptor request (dòng ~28) / response (dòng ~45, ~68) → có chỗ đếm request đang chạy.
* `Navbar` sticky `top-0 z-30`, có `pt-[env(safe-area-inset-top)]`.

**Độ khó:** Trung bình (đếm request, tránh nháy) — **Claude làm**.

---

## 1. Mô tả Story
* **Là một:** CTV / Quản lý dùng điện thoại 4G.
* **Tôi muốn:** Thấy một thanh chạy mảnh ở mép trên khi app đang chuyển trang hoặc đang tải dữ liệu.
* **Để:** Biết app đang làm việc, không bấm lại nhiều lần.

## 2. Tiền điều kiện
* Story 24.1 (token chuyển động).

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Hình thức
* **Then** thanh cao 3px màu brand (`bg-primary`), nằm sát mép trên **ngay dưới vùng tai thỏ** (`top: env(safe-area-inset-top)`), trên mọi lớp (`z` cao hơn Navbar, thấp hơn hộp thoại), không che nội dung, không bắt chạm (`pointer-events: none`).
* **And** chạy kiểu "tiến dần" (nhanh lúc đầu, chậm dần tới ~90%), xong thì lấp đầy 100% rồi mờ đi (`--dur-base`); dùng `transform: scaleX()` (không animate `width`).

### AC2 — Khi nào hiện
* **Then** hiện khi: (a) đang tải một trang / khối lười (`Suspense` fallback đang hiện), **hoặc** (b) có ≥ 1 request API chạy **quá 300ms**.
* **And** request nhanh hơn 300ms → **không** hiện (không nháy); nhiều request chồng nhau → 1 thanh, xong hết mới hoàn tất.
* **And** bỏ qua request nền không chặn thao tác: luồng real-time SSE, `missing-count`, đếm tin chờ duyệt (đánh dấu bằng cấu hình request, VD `meta: { silent: true }` hoặc header nội bộ không gửi lên server).

### AC3 — Truy cập & giảm chuyển động
* **Then** `role="progressbar"`, `aria-label="Đang tải"`, `aria-busy` khi chạy; `prefers-reduced-motion` → thanh hiện đầy và chỉ mờ vào / ra, không chạy.

### AC4 — Không lỗi khi request lỗi / hủy
* **Then** request lỗi hoặc bị hủy (`AbortController`, VD ô gợi ý địa chỉ) vẫn giảm bộ đếm → thanh không bị kẹt.

## 4. Phạm vi Kỹ thuật
* **Tạo** `frontend/src/components/layout/TopProgressBar.tsx` + store nhỏ (biến đếm + `subscribe`, dùng `useSyncExternalStore`) — không thư viện, ~60 dòng.
* **Sửa** `api/client.ts`: interceptor request tăng đếm (sau 300ms mới "bật"), response / lỗi giảm đếm; bỏ qua request `silent`.
* **Sửa** `App.tsx` (`PageFallback` báo bắt đầu / kết thúc tải) và `components/layout/AppShell.tsx` (gắn `<TopProgressBar />`).
* **Sửa** các lệnh gọi nền (SSE, `getMissingCount`, đếm tin chờ duyệt) đánh dấu `silent`.

## 5. Kiểm thử & DoD
* [ ] Test hàm thuần store đếm (bật sau 300ms, nhiều request chồng, lỗi / hủy vẫn giảm) — `frontend/tests/`.
* [ ] `npm run build` + `npm test` (frontend) đạt.
* [ ] Thử thật 4G chậm (DevTools Slow 4G): mở Bảng hàng / Bản đồ / Khách hàng → thanh chạy rồi tắt; lọc nhanh → không nháy.
* [ ] File ≤ 300 dòng, không `console.log`.
