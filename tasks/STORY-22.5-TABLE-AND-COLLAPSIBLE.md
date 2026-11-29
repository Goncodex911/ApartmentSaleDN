# STORY 22.5: Bảng & Thu Gọn — Table, Collapsible (Table & Collapsible)

**Bối cảnh:** `docs/stories/EPIC_22_SHADCN_UI_STANDARDIZATION.md` (Story 22.5).
Đã kiểm tra:
* `<table>` tự viết: `pages/AdminAuditLogsPage.tsx` (Nhật ký hoạt động), `components/tour/CompareSheet.tsx` (so sánh căn).
* Dòng thu gọn "Có sẵn link Google Maps?" trong `components/apartment/LocationSection.tsx` (Story 21.2: state `showLink`, mở sẵn khi đã có `mapUrl`).
* Có sẵn `components/shadcn/table.tsx`, `collapsible.tsx`.

**Độ khó:** Dễ (thay thế cơ học) — **giao Antigravity**, Claude rà diff + build.

---

## 1. Mô tả Story
* **Là một:** Admin / CTV.
* **Tôi muốn:** Bảng và phần thu gọn cùng phong cách với phần còn lại của app.
* **Để:** Dễ đọc, nhất quán.

## 2. Tiền điều kiện
* Story 22.1 đã xong.

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Table
* **Then** 2 bảng dùng `Table`, `TableHeader`, `TableBody`, `TableRow`, `TableHead`, `TableCell` của shadcn; giữ nguyên cột, thứ tự, định dạng ô, cuộn ngang trên điện thoại (bọc `overflow-x-auto` nếu đang có), cột đầu / hàng đầu cố định nếu đang có.

### AC2 — Collapsible
* **Then** "Có sẵn link Google Maps?" dùng `Collapsible` / `CollapsibleTrigger` / `CollapsibleContent`, `open` nối với state `showLink` hiện có (mở sẵn khi có `mapUrl`, tự mở khi điền link từ ô tìm / bản đồ); nút mở cao ≥ 44px; `aria-expanded` do Radix lo.

### AC3 — Không đổi gì khác
* **Then** dữ liệu, API, logic không đổi; build đạt.

## 4. Phạm vi Kỹ thuật
* **Sửa** `pages/AdminAuditLogsPage.tsx`, `components/tour/CompareSheet.tsx`, `components/apartment/LocationSection.tsx`.
* Không sửa file trong `components/shadcn/`.

## 5. Kiểm thử & DoD
* [ ] `npm run build` đạt.
* [ ] Thử tay: Nhật ký hoạt động và So sánh căn hiển thị đủ cột, cuộn ngang trên 390px; mở / đóng dòng link Google Maps.
* [ ] Không `console.log`, không import thừa; Claude rà diff của Antigravity trước khi báo cáo.
