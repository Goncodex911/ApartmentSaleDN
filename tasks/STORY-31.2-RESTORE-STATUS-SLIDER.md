# STORY 31.2 — Trả lại thanh trượt trạng thái 4 ô (hoàn tác Story 30.2)

> Thuộc Epic 28 (`docs/stories/EPIC_28_CRM_AI_FALLBACK_QUICK_ACTIONS.md`).

## Mô tả Story
**As a** Quản lý đang xem chi tiết căn,
**I want** thanh trạng thái 4 ô "Trống | Sắp trống | Đã cọc | Đã thuê" như trước,
**So that** nhìn thấy cả 4 trạng thái và đổi bằng 1 chạm như đã quen (kiểu 1 nút của Story 30.2 khó dùng hơn).

## Tiền điều kiện
- Bản thanh trượt nằm ở commit `515f012` (trước Story 30.2): `frontend/src/components/apartment/StatusBadge.tsx`.
- `utils/statusSlider.ts` (`nearestSegment`) và `utils/spring.ts` vẫn còn trong code → khôi phục được ngay.
- `hooks/usePressGestures.ts` vẫn dùng cho Story 30.1 (nhấp 2 lần sửa Tiêu đề / SĐT) → giữ lại.

## Tiêu chí chấp nhận (Gherkin)

**AC1 — Hiện thanh 4 ô**
- Given Quản lý / Admin mở chi tiết căn
- Then thấy thanh trượt 4 ô, nút trượt nằm ở trạng thái hiện tại, màu theo trạng thái.

**AC2 — Đổi trạng thái (như Story 28.1)**
- When chạm 1 ô → đổi ngay; hoặc kéo nút trượt bám tay, thả ra chạy lò xo về ô gần nhất (có tính quán tính).
- Then Sắp trống hỏi ngày dự kiến; Đã thuê mở form hợp đồng — bấm Hủy thì nút trượt về chỗ cũ.
- And đổi xong có toast "Hoàn tác" 5 giây.
- And bàn phím: mũi tên trái / phải đổi ô.

**AC3 — CTV**
- Given CTV mở chi tiết căn
- Then chỉ thấy nhãn trạng thái (không đổi được) — như hiện tại.

**AC4 — Đồng bộ máy khác**
- Given máy khác đổi trạng thái (real-time Story 11.4)
- Then nút trượt tự chạy về trạng thái mới.

## Phạm vi kỹ thuật
Chỉ frontend, không đổi API.
- `components/apartment/StatusBadge.tsx`: khôi phục nội dung từ commit `515f012` (`git show 515f012:frontend/src/components/apartment/StatusBadge.tsx`, chỉ đọc lịch sử — không reset / checkout).
- Không sửa `ApartmentDetailModal.tsx` (props của StatusBadge không đổi).
- `tasks/STORY-30.2-STATUS-SINGLE-PILL.md`: thêm dòng ghi chú "Đã hoàn tác ở Story 31.2".

## Kiểm thử & DoD
- `npm run build` + `npm test` chạy qua (test `nearestSegment` trong `leadStages.test.ts` vẫn dùng).
- Thử trên điện thoại: chạm ô, kéo nút trượt, Hủy ở Sắp trống / Đã thuê trả về chỗ cũ, Hoàn tác.
