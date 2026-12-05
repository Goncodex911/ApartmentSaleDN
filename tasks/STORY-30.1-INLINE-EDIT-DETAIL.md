# STORY 30.1 — Nhấp 2 lần để sửa nhanh Tiêu đề / SĐT chủ ngay trong trang chi tiết căn

## Mô tả Story
**As a** Quản lý / CTV đang xem chi tiết căn trên điện thoại,
**I want** nhấp 2 lần vào Tiêu đề hoặc SĐT chủ để sửa ngay tại chỗ,
**So that** không phải bấm "Sửa" → mở cả form dài chỉ để đổi 1 dòng.

## Hiện trạng
- Chỉ Quản lý / Admin có nút "Sửa" (mở `ApartmentModal` đầy đủ). CTV không có quyền sửa căn và chỉ thấy SĐT chủ **đã che**.
- CTV đã có luồng "Đề xuất bổ sung" (Story 21.7) nhưng chỉ cho trường căn đang **thiếu** (vị trí, loại căn, giá…), chưa có Tiêu đề / SĐT.

## Quyết định (đã duyệt)
Quản lý sửa thẳng; CTV nhấp 2 lần cũng mở ô sửa, nhưng bấm Lưu = **gửi đề xuất** cho Quản lý duyệt.

## Tiêu chí chấp nhận (AC)

**AC1 — Quản lý sửa tại chỗ**
- Given Quản lý / Admin mở chi tiết căn
- When nhấp 2 lần (hoặc chạm 2 lần trên điện thoại, cách nhau ≤ 300ms) vào Tiêu đề hoặc dòng SĐT chủ
- Then dòng đó thành ô nhập (đã chọn sẵn chữ, bàn phím mở; SĐT dùng `inputMode="tel"`), có nút ✓ Lưu và ✕ Hủy (≥ 44px).
- And Enter = Lưu, Esc = Hủy; Lưu xong hiện toast "Đã lưu" + cập nhật ngay trên trang / danh sách.
- And lỗi (VD SĐT sai định dạng) → hiện ngay dưới ô, giữ nguyên chữ đang gõ.

**AC2 — CTV gửi đề xuất sửa**
- Given CTV mở chi tiết căn
- When nhấp 2 lần vào Tiêu đề hoặc SĐT chủ
- Then mở ô sửa (ô SĐT **để trống**, không lộ số đã che), nút "Gửi đề xuất".
- And gửi xong: toast "Đã gửi đề xuất cho Quản lý"; Quản lý nhận thông báo; đề xuất hiện trong Kiểm duyệt báo lỗi, so sánh Cũ → Mới, bấm Áp dụng là cập nhật căn + cộng điểm uy tín cho CTV như Story 21.7.
- And CTV đang có 1 đề xuất / báo lỗi chờ xử lý cho căn này → báo "Bạn đang có đề xuất chờ xử lý" (giữ quy tắc 21.7).

**AC3 — Dễ nhận biết**
- Tiêu đề / SĐT có biểu tượng bút chì nhỏ bên cạnh; lần đầu mở chi tiết hiện gợi ý 1 lần "Nhấp 2 lần để sửa nhanh" (nhớ trên máy, không hiện lại).
- Nhấp 1 lần không làm gì (không chặn việc chọn / sao chép chữ trên máy tính).

## Phạm vi kỹ thuật
**Backend**
- `listing-report.validation.ts` + `listing-report.model.ts`: `suggestion` thêm `title`, `ownerPhone`; lý do mới `EDIT_SUGGESTION` (không bắt buộc căn đang thiếu thông tin).
- `missing-info-suggestion.ts`: hàm `suggestEdit()` (CTV gửi) — tách file `edit-suggestion.ts` nếu vượt 250 dòng; `applySuggestion` áp dụng thêm `title` / `ownerContact.phone` qua `updateApartmentSchema`.
- Quản lý sửa nhanh: dùng lại `PATCH /apartments/:id` sẵn có (payload chỉ `title` hoặc `ownerContact`) — không thêm API.

**Frontend**
- `components/apartment/InlineEditable.tsx` (mới): nhận chạm 2 lần (pointerup, ≤ 300ms, lệch ≤ 10px) → ô nhập + Lưu / Hủy.
- `ApartmentDetailModal.tsx`: bọc Tiêu đề + SĐT chủ; Quản lý gọi `apartmentApi.update`, CTV gọi `reportApi.report(... reason: 'EDIT_SUGGESTION')`.
- `ModerationCard.tsx`: hiện dòng so sánh Tiêu đề / SĐT.

## DoD
- Build + test chạy qua; test backend cho `suggestEdit` (CTV không gửi được trường khác ngoài title / ownerPhone; trùng đề xuất → 409).
- Thử trên điện thoại: chạm 2 lần không phóng to trang, bàn phím mở đúng loại.
