# STORY 22.4: Menu Chia Sẻ & Gợi Ý — Popover / DropdownMenu / Tooltip (Share Popover & Tooltip)

**Bối cảnh:** `docs/stories/EPIC_22_SHADCN_UI_STANDARDIZATION.md` (Story 22.4).
Đã kiểm tra:
* `components/apartment/MultiChannelSharePopover.tsx` **222 dòng** — menu tự viết (tự tính vị trí, tự đóng khi bấm ngoài); từng bị cắt khuất khi thẻ ở mép (Story 19.8); thẻ "vừa cọc" có `filter` làm lệch `position: fixed`.
* Nút chỉ có icon: `CopyShareButton.tsx`, `ShareLinkButton.tsx` (chế độ `compact` trên thẻ), các nút trong `ApartmentDetailModal.tsx`.
* Có sẵn `components/shadcn/popover.tsx`, `dropdown-menu.tsx`, `tooltip.tsx` (Radix, render qua portal).

**Độ khó:** Trung bình (menu nhiều chức năng, thẻ có `onClick` mở chi tiết) — **Claude làm**.

---

## 1. Mô tả Story
* **Là một:** CTV chia sẻ căn cho khách.
* **Tôi muốn:** Menu chia sẻ luôn hiện đủ trong màn hình và nút icon có chú thích.
* **Để:** Chia sẻ nhanh, không bấm nhầm, không phải đoán icon.

## 2. Tiền điều kiện
* Story 22.1 đã xong.

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Menu chia sẻ
* **Given** thẻ căn ở mép phải màn hình / trong danh sách đang cuộn / thẻ "vừa cọc"
* **When** mở menu chia sẻ
* **Then** menu (Popover hoặc DropdownMenu của shadcn) tự đặt vị trí trong khung nhìn, không bị cắt; bấm ngoài / Esc đóng; focus quay lại nút mở.
* **And** bấm trong menu **không** mở chi tiết căn (chặn lan sự kiện lên thẻ).
* **And** giữ đủ mọi kênh / hành động chia sẻ hiện có; mỗi mục ≥ 44px; file ≤ 150 dòng.

### AC2 — Tooltip
* **Then** nút chỉ có icon có `Tooltip` mô tả (VD "Copy tin gửi khách", "Tạo link chia sẻ") hiện khi rê chuột / focus bàn phím trên máy tính; trên màn cảm ứng không chặn thao tác chạm (đặt `TooltipProvider` 1 lần ở `AppShell`, độ trễ ~300ms).
* **And** nút vẫn giữ `aria-label`.

### AC3 — Không đổi chức năng
* **Then** build đạt; không đổi dữ liệu / API.

## 4. Phạm vi Kỹ thuật
* **Sửa** `MultiChannelSharePopover.tsx` (viết lại trên Popover / DropdownMenu), `CopyShareButton.tsx`, `ShareLinkButton.tsx`, `ApartmentDetailModal.tsx` (bọc Tooltip cho nút icon), `components/layout/AppShell.tsx` (`TooltipProvider`).
* Không cài package.

## 5. Kiểm thử & DoD
* [ ] `npm run build` đạt.
* [ ] Thử thật trên điện thoại: mở menu chia sẻ ở thẻ cột phải / thẻ cuối danh sách / thẻ "vừa cọc" → không bị cắt, chạm mục chia sẻ không mở chi tiết căn.
* [ ] Máy tính: rê chuột nút icon thấy tooltip; Tab tới nút thấy tooltip.
* [ ] File ≤ 300 dòng (menu ≤ 150), không `console.log`.
