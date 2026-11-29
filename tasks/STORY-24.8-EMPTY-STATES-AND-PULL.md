# STORY 24.8: Trạng Thái Trống / Lỗi / Thành Công Có Minh Họa Động & Kéo-Để-Làm-Mới Kiểu iOS (Empty States & Pull-to-refresh)

**Bối cảnh:** `docs/stories/EPIC_24_MODERN_UI_MOTION_UPGRADE.md` (Story 24.8).
Đã kiểm tra:
* `components/ui/EmptyState.tsx` (Story 12.5): icon lucide + tiêu đề + gợi ý + 1 nút — dùng ở **17 file**; icon tĩnh.
* `components/layout/PullIndicator.tsx` (20 dòng): mũi tên xoay 180° khi đủ ngưỡng, vòng `Loader2` khi đang tải; vị trí theo `pull / 2` px.
* `hooks/usePullToRefresh.ts` cung cấp `pull`, `ready`, `refreshing`.

**Độ khó:** Dễ — **giao Antigravity**, Claude rà diff + build.

---

## 1. Mô tả Story
* **Là một:** CTV / Quản lý.
* **Tôi muốn:** Màn trống / lỗi / thành công thân thiện, có chút chuyển động; kéo để làm mới có phản hồi theo tay.
* **Để:** Bớt cảm giác "app hỏng" khi không có dữ liệu, biết lúc nào thả tay để làm mới.

## 2. Tiền điều kiện
* Story 24.1.

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Minh họa động nhẹ
* **Then** `EmptyState` có 3 kiểu minh họa SVG nội tuyến (mỗi kiểu ≤ 3 KB, không ảnh / Lottie): `empty` (không tìm thấy — ngôi nhà + kính lúp), `offline` (mất mạng), `success` (đã gửi / đã xong).
* **And** minh họa vào màn bằng 1 chuyển động chậm **chạy 1 lần** (kính lúp lia nhẹ / tín hiệu nhấp nháy 2 lần / dấu ✓ được vẽ bằng `stroke-dashoffset`) — **không lặp vô hạn**.
* **And** API `EmptyState` giữ tương thích: prop mới `art?: 'empty' | 'offline' | 'success'`; không truyền → giữ icon như cũ (17 nơi dùng không vỡ). Áp dụng cho: Bảng hàng trống / không khớp lọc, lỗi mạng Bảng hàng & Bản đồ, Kiểm duyệt trống.

### AC2 — Kéo-để-làm-mới kiểu iOS
* **Then** `PullIndicator`: vòng tròn **tiến theo độ kéo** (vẽ cung SVG từ 0 → 100% theo `pull / ngưỡng`), qua ngưỡng → vòng đầy + **rung nhẹ 1 lần** (`tapFeedback`), thả → quay đều cho tới khi tải xong rồi thu lại bằng lò xo.
* **And** giảm chuyển động: không bám theo tay, chỉ hiện vòng quay khi đang tải (giữ hành vi hiện tại).

### AC3 — Truy cập
* **Then** SVG minh họa `aria-hidden`, nội dung chữ giữ nguyên; tương phản chữ ≥ 4.5:1.

## 4. Phạm vi Kỹ thuật
* **Sửa** `components/ui/EmptyState.tsx` (+ file minh họa `components/ui/emptyArt.tsx` nếu dài), `components/layout/PullIndicator.tsx`, `hooks/usePullToRefresh.ts` (rung khi qua ngưỡng nếu chưa có), nơi dùng: `pages/ApartmentsPage.tsx`, `components/map/MapPanel.tsx`, `pages/ModerationPage.tsx`; `index.css` (keyframes vẽ nét / lia).
* Không cài package.

## 5. Kiểm thử & DoD
* [ ] `npm run build` đạt; tổng SVG thêm ≤ 9 KB.
* [ ] Thử tay: lọc không ra căn → minh họa; tắt mạng → minh họa mất mạng; kéo để làm mới thấy vòng tiến theo tay, qua ngưỡng có rung; bật "Giảm chuyển động".
* [ ] Claude rà diff của Antigravity; không `console.log`.
