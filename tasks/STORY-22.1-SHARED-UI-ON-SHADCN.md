# STORY 22.1: Bộ Thành Phần Dùng Chung Chạy Bằng shadcn, Giữ Nguyên API (Shared UI on shadcn)

**Bối cảnh:** `docs/stories/EPIC_22_SHADCN_UI_STANDARDIZATION.md` (Story 22.1). Nhánh `feat/epic-22-shadcn-ui` @ 9e559c9.
Đã kiểm tra:
* `components/ui/Button.tsx` (40 dòng, dùng ở 36 file): `variant` `primary | secondary | outline | ghost | danger`, `size` `sm | md | lg` (sm vẫn cao 44px trên điện thoại), `loading`, `icon`, co 2% khi chạm.
* `components/shadcn/button.tsx`: `cva` với biến thể `default | destructive | outline | secondary | ghost | link`, size `default (h-9) | sm (h-8) | lg (h-10) | icon` — **thấp hơn 44px** → không dùng thẳng size shadcn trên điện thoại.
* shadcn **không cài** component `badge` → `Badge.tsx` (31 dòng) chỉ chuyển sang `cn()`.
* `Input.tsx` (71 dòng) xuất `fieldClass`, `Select`; `Skeleton.tsx` (48 dòng); `Card.tsx` (6 dòng).

**Độ khó:** Trung bình (ảnh hưởng 36+ file qua 1 điểm) — **Claude làm**.

---

## 1. Mô tả Story
* **Là một:** Đội phát triển / người dùng app.
* **Tôi muốn:** Nút, ô nhập, khung chờ dùng chung nền tảng shadcn (Radix Slot, `cva`, token màu).
* **Để:** Giao diện nhất quán và các story sau ghép component shadcn mà không lệch phong cách — không phải sửa 36 file đang dùng.

## 2. Tiền điều kiện
* Commit cài shadcn `9e559c9` có trên nhánh.

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Button
* **Given** mọi chỗ đang gọi `<Button variant size loading icon>`
* **Then** `Button` dựng bằng `cva` + `Slot` (prop mới tùy chọn `asChild`), ánh xạ: `primary → bg-primary` (= brand), `secondary → brand-navy`, `outline`, `ghost`, `danger → destructive`; size giữ **h-11 trên điện thoại** (`sm` gọn còn h-9 từ màn `sm` trở lên như hiện nay).
* **And** giữ: vòng quay khi `loading` + khóa nút, `aria-busy`, co 2% khi chạm (`active:scale-[0.98]`, tắt khi `motion-reduce`), vòng focus `ring-ring`.
* **And** không đổi props hiện có → không file nào ngoài `components/ui/` phải sửa.

### AC2 — Badge, Input, Skeleton, Card
* **Then** gộp class bằng `cn()` (cho phép `className` truyền vào ghi đè đúng); `fieldClass` dùng `border-input`, `focus-visible:ring-ring`, chữ 16px trên điện thoại giữ nguyên; `Card` dùng `bg-card text-card-foreground`.
* **And** giữ nguyên API và màu `brand-*` / màu trạng thái.

### AC3 — Không vỡ giao diện
* **Then** `npm run build` đạt; kiểm tra tay Bảng hàng, form Thêm căn, Kiểm duyệt, Cấu hình hệ thống, trang Đăng nhập: chiều cao nút, màu nút chính, viền ô nhập không đổi rõ rệt.

## 4. Phạm vi Kỹ thuật
* **Sửa:** `frontend/src/components/ui/Button.tsx`, `Badge.tsx`, `Input.tsx`, `Skeleton.tsx`, `Card.tsx`.
* Có thể dùng lại `buttonVariants` từ `@/components/shadcn/button` hoặc khai báo `cva` riêng trong `ui/Button.tsx` (chọn cách ít code hơn, không sửa file shadcn nếu không cần).
* Không cài package.

## 5. Kiểm thử & DoD
* [ ] `npm run build` (frontend) đạt.
* [ ] Thử tay 5 trang ở AC3 trên điện thoại (390px) và máy tính.
* [ ] File ≤ 300 dòng, không `console.log`, không import thừa.
