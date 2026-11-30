# STORY 25.4: Dọn Phần Cài Slider shadcn — Đưa Về Chuẩn Tailwind v3 Của Dự Án (Shadcn Install Cleanup)

**Bối cảnh:** `docs/stories/EPIC_25_STREET_SEARCH_AND_PRICE_SLIDER.md` (Phần B — mục "Rủi ro cài đặt").
**Độ khó:** Dễ — **Antigravity làm, Claude rà**.

---

## 1. Mô tả Story
* **Là một:** Developer.
* **Tôi muốn:** Các component vừa cài (Slider, Input, Label, ví dụ thanh trượt giá) dùng được với Tailwind v3 + Radix hiện có, không làm đổi giao diện các nút / tooltip đang chạy.
* **Để:** Story 25.6 dựng bộ lọc giá trên nền sạch, không mang lớp CSS của Tailwind v4 vào dự án.

## 2. Tiền điều kiện
* Project Owner đã chạy lệnh cài (chưa commit): `@radix-ui/react-slider`, `radix-ui`, `shadcn/slider.tsx`, `shadcn/input.tsx`, `shadcn/label.tsx`, `components/comp-265.tsx`, `hooks/use-slider-with-input.ts`; lệnh cài đã ghi đè `shadcn/button.tsx`, `shadcn/tooltip.tsx`.

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Không đổi giao diện đang có
* **Then** `shadcn/button.tsx` và `shadcn/tooltip.tsx` trở về bản Tailwind v3 đã commit ở Epic 22 (giữ nguyên giao diện nút, tooltip, hộp xác nhận); nếu bản mới có tính năng cần dùng thì chuyển lớp về tương đương v3 (`shadow-xs` → `shadow-sm`, `ring-[3px]` → `ring-2`…).

### AC2 — Không gói thừa
* **Then** gỡ gói gộp `radix-ui` nếu không còn file nào import nó (dự án dùng các gói `@radix-ui/react-*` riêng); giữ `@radix-ui/react-slider`.

### AC3 — Thanh trượt 2 đầu chuẩn dự án
* **Then** `shadcn/slider.tsx` vẽ **1 nút kéo cho mỗi giá trị** (`value.length` nút) → dùng được cho khoảng giá.
* **And** nút kéo: vùng chạm ≥ 44px (vòng nhìn thấy ~24px, viền màu `brand-accent`, nền trắng, bóng `shadow-float`), thanh dày ~4–6px, đoạn đã chọn màu `brand-accent`, phần còn lại `slate-300`; vòng tập trung bàn phím rõ; `aria-label` riêng cho từng nút ("Giá tối thiểu", "Giá tối đa").
* **And** chuyển màu / co giãn khi nhấn dùng token Epic 24 (`duration-fast`, `ease-spring`), tắt khi giảm chuyển động.

### AC4 — Ví dụ chỉ để tham khảo
* **Then** `components/comp-265.tsx` và `hooks/use-slider-with-input.ts` **không** được import vào app; sau khi 25.6 xong thì **xóa** 2 file này (Project Owner đồng ý xóa khi duyệt story này). `shadcn/input.tsx`, `shadcn/label.tsx` giữ lại nếu 25.6 dùng, sửa lớp v4 về v3.

## 4. Phạm vi Kỹ thuật
* **Sửa** `frontend/src/components/shadcn/{button,tooltip,slider,input,label}.tsx`, `frontend/package.json` (+ lock — chạy `npm uninstall radix-ui` do Claude thực hiện, Antigravity không chạy lệnh).
* **Xóa (sau 25.6)** `frontend/src/components/comp-265.tsx`, `frontend/src/hooks/use-slider-with-input.ts`.

## 5. Kiểm thử & DoD
* [ ] `npm run build` + `npm test` (frontend) đạt; `grep` không còn lớp Tailwind v4 (`shadow-xs`, `*:not-first`, `ring-[3px]`, `size-` nếu bản Tailwind dự án không hỗ trợ) trong thư mục `shadcn/`.
* [ ] Xem lại các nút, tooltip, hộp xác nhận ở Bảng hàng / Quản trị: không đổi so với trước khi cài.
* [ ] Claude rà diff của Antigravity.
