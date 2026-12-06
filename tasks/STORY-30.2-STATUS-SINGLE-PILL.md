# STORY 30.2 — Trạng thái căn gọn 1 nút: chạm 2 lần đổi trạng thái kế, nhấn giữ để chọn

## Mô tả Story
**As a** Quản lý đang xem chi tiết căn,
**I want** trạng thái chỉ hiện 1 nút gọn; chạm 2 lần sang trạng thái kế tiếp, nhấn giữ để chọn trong danh sách,
**So that** trang chi tiết gọn hơn và khó bấm nhầm hơn thanh trượt 4 ô hiện tại (Story 28.1).

## Quyết định (đã duyệt)
- Nhấn giữ **0,6 giây** (chuẩn điện thoại) thay vì 5 giây — 5 giây quá lâu, người dùng tưởng app đơ và buông tay.

## Tiêu chí chấp nhận (AC)

**AC1 — 1 nút trạng thái**
- Given Quản lý mở chi tiết căn
- Then chỉ hiện 1 nút màu theo trạng thái (VD xanh "Trống"), cao ≥ 44px; "Sắp trống" kèm ngày ("Trống từ 20/12").
- And CTV (không có quyền đổi) thấy nhãn tương tự nhưng không bấm được.

**AC2 — Chạm 2 lần = trạng thái kế tiếp**
- When chạm 2 lần (≤ 300ms) vào nút
- Then đổi theo vòng Trống → Sắp trống → Đã cọc → Đã thuê → Trống.
- And Sắp trống vẫn hỏi ngày; Đã thuê vẫn mở form hợp đồng — bấm Hủy thì giữ trạng thái cũ (như 28.1).
- And đổi xong có toast "Hoàn tác" 5 giây (giữ từ 28.1).
- And chạm 1 lần: hiện gợi ý nhỏ "Chạm 2 lần để đổi · Giữ để chọn" (không đổi gì).

**AC3 — Nhấn giữ 0,6 giây = chọn trong danh sách**
- When giữ ngón tay trên nút
- Then viền nút chạy vòng tiến trình 0,6 giây; đủ thời gian → rung nhẹ (nếu máy hỗ trợ) + mở menu 4 trạng thái, trạng thái hiện tại có dấu ✓.
- And kéo tay ra khỏi nút / buông sớm → hủy, không mở.
- And trên máy tính: chuột phải cũng mở menu.

**AC4 — Trợ năng**
- Bàn phím: Enter / Space mở menu (không cần chạm 2 lần); `aria-label` đọc "Trạng thái: Trống. Nhấn để chọn trạng thái khác".
- `prefers-reduced-motion`: bỏ vòng tiến trình chạy, chỉ đổi màu viền.

## Phạm vi kỹ thuật
Chỉ frontend, không đổi API.
- `components/apartment/StatusBadge.tsx`: thay thanh trượt 4 ô bằng 1 nút + DropdownMenu (shadcn đã cài). Giữ nguyên logic lưu / ngày Sắp trống / form hợp đồng / Hoàn tác.
- `hooks/usePressGestures.ts` (mới, ~50 dòng): nhận chạm 2 lần + nhấn giữ từ Pointer Events; dùng chung với Story 30.1.
- Xóa `utils/statusSlider.ts` + test nếu không còn nơi nào dùng (báo trước khi xóa).

## DoD
- Build + test chạy qua; test cho `usePressGestures` (chạm 2 lần, giữ đủ / chưa đủ 0,6 giây, kéo ra hủy).
- Thử trên điện thoại: chạm 2 lần không phóng to trang, giữ không bật menu "Sao chép" của trình duyệt.

> **Đã hoàn tác ở Story 31.2** (06/12/2026): người dùng muốn giữ thanh trượt 4 ô của Story 28.1.
