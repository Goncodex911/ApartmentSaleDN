# STORY 24.1: Nền Tảng Chuyển Động — Token Thời Lượng / Đường Cong (Motion Tokens)

**Bối cảnh:** `docs/stories/EPIC_24_MODERN_UI_MOTION_UPGRADE.md` (Story 24.1). Phương án A — **không thêm thư viện**.
Đã kiểm tra trên nhánh `feat/epic-24-ui-motion`:
* Mỗi nơi tự đặt thời lượng: `duration-100/150/200`, `cubic-bezier(0.2, 0.8, 0.2, 1)` (tản ghim), `200ms ease-out` (thanh trượt Đăng nhập)…
* Đã có `utils/spring.ts` (`animateSpring`, `rubberband`, `prefersReducedMotion`) dùng cho `useSheetDrag` (JS).
* `tailwind.config.js` có `tailwindcss-animate` (Epic 22); `index.css` có keyframes riêng (skeleton, locate, spider).

**Độ khó:** Dễ — **giao Antigravity**, Claude rà diff + build.

---

## 1. Mô tả Story
* **Là một:** Đội phát triển.
* **Tôi muốn:** Một bộ "token chuyển động" chung (thời lượng, đường cong lò xo) và vài tiện ích Tailwind dùng lại.
* **Để:** Mọi hiệu ứng ở các story sau cùng nhịp, cảm giác lò xo như iOS, và tự giảm khi người dùng bật "giảm chuyển động".

## 2. Tiền điều kiện
* Không có.

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Token CSS
* **Then** `index.css` (`:root`) có: `--dur-fast: 120ms` (phản hồi nhấn), `--dur-base: 220ms` (đổi trạng thái), `--dur-slow: 360ms` (chuyển trang / mở hộp);
  `--ease-out: cubic-bezier(0.22, 1, 0.36, 1)`; `--ease-spring`: đường cong `linear(...)` mô phỏng lò xo **không nảy** (damping 1.0, response ~0.35s); `--ease-spring-bouncy`: lò xo **nảy nhẹ** (damping ~0.8) — chỉ dùng cho thao tác có quán tính.
* **And** comment tiếng Việt giải thích khi nào dùng loại nào (theo `apple-design`: mặc định không nảy; nảy chỉ khi cử chỉ có đà).

### AC2 — Tiện ích Tailwind
* **Then** `tailwind.config.js` thêm `transitionDuration` (`fast`, `base`, `slow`), `transitionTimingFunction` (`spring`, `spring-bouncy`, `out`) đọc từ token, và keyframes / animation: `fade-in`, `rise-in` (mờ + nhích lên 8px), `scale-in` (0.96 → 1), `fade-out`.
* **And** dùng được như `transition-transform duration-base ease-spring`, `animate-rise-in`.

### AC3 — Giảm chuyển động tập trung
* **Then** 1 khối `@media (prefers-reduced-motion: reduce)` chung: các lớp `animate-rise-in` / `animate-scale-in` chỉ còn mờ dần ≤ 150ms, không dịch chuyển; không phá các xử lý giảm chuyển động riêng đã có.

### AC4 — Áp dụng mẫu (không đổi giao diện rõ rệt)
* **Then** thay thời lượng / đường cong viết tay ở 3 chỗ tiêu biểu bằng token: `components/ui/Button.tsx` (nhấn: `duration-fast`), thanh trượt tab trang Đăng nhập (`duration-base ease-spring`), `RoomCountPicker` (`duration-fast`). Các chỗ khác đổi dần ở story sau.

## 4. Phạm vi Kỹ thuật
* **Sửa** `frontend/src/index.css`, `frontend/tailwind.config.js`, `components/ui/Button.tsx`, `pages/LoginPage.tsx`, `components/apartment/RoomCountPicker.tsx`.
* Tạo `linear()` bằng cách lấy mẫu `utils/spring.ts` (hoặc công cụ tạo linear() lò xo) — ghi rõ tham số trong comment để chỉnh sau.
* Không cài package.

## 5. Kiểm thử & DoD
* [ ] `npm run build` (frontend) đạt.
* [ ] Thử tay: tab trang Đăng nhập trượt mượt; bật "Giảm chuyển động" (iOS / Android / Windows) → không trượt, chỉ mờ.
* [ ] Claude rà diff của Antigravity; không `console.log`.
