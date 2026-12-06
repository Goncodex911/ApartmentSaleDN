# STORY 31.3 — Sửa giá nhanh ngay tại chi tiết căn (nhấp 2 lần)

> Thuộc Epic 28 (`docs/stories/EPIC_28_CRM_AI_FALLBACK_QUICK_ACTIONS.md`).

## Mô tả Story
**As a** Quản lý / CTV đang xem chi tiết căn,
**I want** nhấp 2 lần vào dòng giá để sửa ngay tại chỗ,
**So that** cập nhật giá chủ vừa báo mà không phải bấm "Sửa" và mở cả form dài.

## Tiền điều kiện
- Story 30.1 đã có:
  - `InlineEditable` (nhấp 2 lần / Enter để mở ô sửa).
  - `DetailQuickEdit.tsx` (Quản lý lưu thẳng, CTV gửi đề xuất).
  - `PUT /apartments/:id?quick=1`, giữ cờ "Cần kiểm tra".
  - Lý do báo cáo `EDIT_SUGGESTION`.
- Story 29.4 đã có `PriceField` (gõ tắt theo triệu, ±500k, cảnh báo sai số 0) và `UsdHint` (gợi ý / đối chiếu USD).
- Kiểm duyệt (`ModerationCard`) đã có dòng so sánh Giá / Giá USD (Story 21.7).

## Tiêu chí chấp nhận (Gherkin)

**AC1 — Mở ô sửa giá**
- Given đang xem chi tiết căn (Quản lý hoặc CTV)
- When nhấp / chạm 2 lần vào dòng giá "17.000.000đ/tháng ≈ $660" (hoặc Tab tới rồi Enter)
- Then dòng giá đổi thành:
  - ô **Giá thuê** dùng `PriceField`, đặt sẵn giá hiện tại;
  - ô **Giá USD** đặt sẵn giá USD hiện tại, kèm `UsdHint`;
  - nút ✓ Lưu (Quản lý) / Gửi đề xuất (CTV) và ✕ Hủy (≥ 44px); Esc = Hủy.
- And dòng giá có nền xám nhạt khi rê chuột / Tab tới (gợi ý sửa được), giống Tiêu đề / SĐT.

**AC2 — Quản lý lưu thẳng**
- Given Quản lý sửa giá 17 → 16 triệu
- When bấm ✓
- Then giá cập nhật ngay trên trang và danh sách; toast "Đã lưu".
- And giảm giá → CTV đang mở app được báo (real-time sẵn có).
- And báo lỗi "Chủ tăng giá" đang mở tự đóng, người báo +5 điểm (logic sẵn có).
- And **không** xóa cờ "Cần kiểm tra" của tin AI (`?quick=1`).
- And xóa trống ô USD → bỏ giá USD của căn; ô Giá thuê trống → không cho lưu.

**AC3 — CTV gửi đề xuất giá**
- Given CTV sửa giá
- When bấm Gửi đề xuất
- Then tạo đề xuất `EDIT_SUGGESTION` với `price` (và `priceUsd` nếu có đổi); toast "Đã gửi đề xuất cho Quản lý".
- And Quản lý thấy trong Kiểm duyệt dòng "Giá: 17.000.000đ → 16.000.000đ", bấm Áp dụng là cập nhật + CTV +5 điểm.
- And CTV đang có đề xuất / báo lỗi mở cho căn này → báo "Bạn đang có đề xuất chờ xử lý" (quy tắc sẵn có).

**AC4 — Không đổi gì thì không gửi**
- Given giá và giá USD giữ nguyên
- When bấm ✓ / Gửi đề xuất
- Then chỉ đóng ô sửa, không gọi API.

## Phạm vi kỹ thuật
**Backend**
- `modules/reports/missing-info-suggestion.ts`: `EDIT_KEYS` thêm `price`, `priceUsd` (schema đề xuất đã có 2 trường này; `applySuggestion` đã áp dụng được).
- `tests/edit-suggestion.test.ts`: CTV đề xuất được giá; trường ngoài danh sách vẫn 400.

**Frontend**
- `components/apartment/InlineEditable.tsx`: thêm chế độ "ô nhập tùy chỉnh" (`renderEditor` + `isDirty`) để dùng PriceField + ô USD thay cho ô chữ; giữ nguyên hành vi Tiêu đề / SĐT.
- `components/apartment/DetailQuickEdit.tsx`: thêm `EditablePrice` (Quản lý → `apartmentApi.quickUpdate(id, { price, priceUsd })`; CTV → `reportApi.report(... EDIT_SUGGESTION, { price, priceUsd })`).
- `api/apartmentApi.ts`: kiểu tham số `quickUpdate` thêm `price`, `priceUsd` (`null` = xóa USD).
- `components/apartment/ApartmentDetailModal.tsx`: thay khối hiển thị giá bằng `EditablePrice` (phí hàng tháng giữ nguyên bên dưới).

## Kiểm thử & DoD
- Build + test frontend / backend chạy qua.
- Thử thật:
  - Quản lý sửa giá → danh sách đổi theo.
  - CTV gửi đề xuất → Quản lý áp dụng trong Kiểm duyệt.
  - Cờ "Cần kiểm tra" vẫn còn sau khi sửa nhanh.
- File < 300 dòng (`ApartmentDetailModal` hiện 274 dòng — đưa logic vào `DetailQuickEdit`).
