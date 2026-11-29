# STORY 24.5: Micro-interaction — Chip, Công Tắc, Copy ✓, Đang Lưu → Đã Lưu (Micro-interactions)

**Bối cảnh:** `docs/stories/EPIC_24_MODERN_UI_MOTION_UPGRADE.md` (Story 24.5).
Đã kiểm tra:
* Chip lọc (`FilterSheet` `Chip`, `ToggleChip` trong `formFields.tsx`), công tắc `Switch` (shadcn, Epic 22), tab `Tabs`.
* `CopyShareButton` đổi icon sang `Check` + nền xanh khi copy xong (đổi tức thì); `ShareLinkButton` copy link.
* Form căn (`ApartmentModal`) lưu xong đóng ngay (không có trạng thái "Đã lưu").
* `utils/haptics.ts` có `tapFeedback()` (rung nhẹ); ghim chọn trên bản đồ đổi màu tức thì.

**Độ khó:** Dễ (CSS + chỉnh nhỏ nhiều file) — **giao Antigravity**, Claude rà diff + build.

---

## 1. Mô tả Story
* **Là một:** CTV / Quản lý.
* **Tôi muốn:** Mỗi thao tác có phản hồi nhỏ, rõ ràng (bật / tắt, copy, lưu).
* **Để:** Biết chắc thao tác đã thành công mà không phải đọc lại.

## 2. Tiền điều kiện
* Story 24.1 (token, `ease-spring`, `ease-spring-bouncy`).

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Chip / công tắc / tab
* **Then** đổi trạng thái chip lọc, `ToggleChip`, `Switch`, tab: màu nền + viền chuyển trong `--dur-base` `ease-spring`; nút chip **co 0.96 khi nhấn** (`--dur-fast`), nhả ra trở lại.

### AC2 — Copy / tạo link
* **Then** `CopyShareButton`: icon Copy → ✓ **chuyển hình** (scale + mờ chéo `--dur-base`, ✓ dùng `ease-spring-bouncy` nảy nhẹ 1 lần); sau 2 giây trở lại. `ShareLinkButton` (Copy link) tương tự.

### AC3 — Lưu form
* **Then** `ApartmentModal` lưu thành công → nút đổi "Đang lưu…" → **"Đã lưu ✓"** (nền xanh, ~500ms) rồi mới đóng form; lỗi → giữ form + báo lỗi như hiện tại.

### AC4 — Bản đồ & rung
* **Then** ghim căn vừa chọn trên bản đồ **nảy nhẹ** 1 lần (scale 1 → 1.12 → 1, `ease-spring-bouncy`).
* **And** rung nhẹ (`tapFeedback`) chạy **cùng khung hình** với hiệu ứng ở: copy thành công, lưu thành công, thêm căn vào lộ trình (không rung ở thao tác thường).

### AC5 — Giảm chuyển động
* **Then** bỏ co / nảy / chuyển hình; chỉ đổi màu / icon tức thì.

## 4. Phạm vi Kỹ thuật
* **Sửa** `components/apartment/FilterSheet.tsx`, `formFields.tsx` (`ToggleChip`), `CopyShareButton.tsx`, `ShareLinkButton.tsx`, `ApartmentModal.tsx` (trạng thái "Đã lưu", giữ ≤ 300 dòng), `components/map/ApartmentMap.tsx` (`pillIcon` khi chọn) + `index.css` (keyframes `pop`).
* Không cài package; không sửa file trong `components/shadcn/` (truyền `className`).

## 5. Kiểm thử & DoD
* [ ] `npm run build` đạt.
* [ ] Thử tay: bật / tắt chip, copy tin (thấy ✓ nảy), lưu căn (thấy "Đã lưu ✓" rồi đóng), chọn ghim bản đồ; bật "Giảm chuyển động".
* [ ] Claude rà diff của Antigravity; file ≤ 300 dòng, không `console.log`.
