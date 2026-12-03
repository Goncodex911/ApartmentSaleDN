# STORY 28.2 — Trang riêng Thêm / Sửa khách (thay bảng trượt)

**Epic:** 28 — Nâng cấp giao diện trang Khách
**Phụ thuộc:** Story 28.1 (đã merge — PR #51)
**Nguyên tắc thiết kế:** `/apple-design` + `/ui-ux-pro-max`

## Mô tả Story
**As a** CTV / Quản lý đang tư vấn khách qua điện thoại,
**I want** mở form Thêm khách (và Sửa khách) thành một trang riêng, gọn như form iOS,
**So that** nhập nhanh bằng một tay, không bị bảng trượt che nửa màn hình, bàn phím không đè nút Lưu, và bấm Back của máy là quay lại danh sách.

## Vấn đề ở bản hiện tại (ảnh chụp 03/12/2026)
- Bảng trượt chiếm 85% màn hình nhưng vẫn lộ trang mờ phía sau → cảm giác chật, dễ vuốt nhầm làm đóng form mất dữ liệu.
- Nút "Lưu khách" màu tím nhạt khi chưa nhập tên, không nói lý do bị khóa.
- Các nhóm (Liên hệ / Nhu cầu) chỉ phân biệt bằng chữ in hoa nhỏ, không có khối nền → khó quét bằng mắt.
- Chip khu vực rộng hẹp lệch nhau, xuống dòng lởm chởm.
- Không có cảnh báo khi rời form đã nhập dở.

## Tiền điều kiện
- Route `/leads` đang dùng `LeadFormModal` (bảng trượt) cho cả thêm và sửa.
- API sẵn có: `leadApi.create`, `leadApi.update`, `leadApi.getById` — **không cần đổi backend**.

## Tiêu chí chấp nhận

**AC1 — Route & điều hướng**
- Given đang ở `/leads`, When bấm "Thêm khách" (đầu trang hoặc trạng thái trống), Then chuyển sang `/leads/new`.
- Given đang xem chi tiết / bấm ⋯ "Sửa thông tin" trên thẻ khách, When chọn sửa, Then chuyển sang `/leads/:id/edit` (tải khách qua `getById`; có skeleton khi tải, thông báo lỗi + nút Thử lại nếu không tải được / không tìm thấy).
- Given lưu thành công, Then quay về `/leads` (thay lịch sử — Back không mở lại form), toast "Đã thêm khách …" / "Đã lưu …", danh sách có khách mới ngay (không cần tải lại trang). Thêm mới → tự mở tab giai đoạn "Mới".
- Bấm Back của máy / nút "‹ Khách hàng" trên thanh đầu = Hủy.

**AC2 — Thanh đầu kiểu iOS (apple-design §12 vật liệu)**
- Thanh dính trên cùng nền kính mờ (`glass-bar`): trái "‹ Khách hàng" (vùng bấm ≥ 44px), giữa tiêu đề nhỏ, phải nút **Lưu** (chữ đậm màu thương hiệu).
- Tiêu đề lớn "Khách mới" / "Sửa khách" ở đầu nội dung; cuộn xuống thì tiêu đề nhỏ trên thanh hiện dần (fade 150ms), có đường viền mảnh chỉ khi nội dung đã cuộn dưới thanh.
- Trên điện thoại ẩn menu đáy của AppShell trong trang này; thêm thanh **Lưu khách** dính đáy (nút to, chừa `safe-area-inset-bottom`, nằm trên bàn phím nhờ `100dvh`).

**AC3 — Bố cục nhóm kiểu "inset grouped" (ui-ux-pro-max: hierarchy, spacing)**
- Nền trang xám nhạt `slate-50/100`; mỗi nhóm là khối trắng bo 16px, có tiêu đề nhóm ở trên khối: **Liên hệ**, **Khu vực**, **Ngân sách & phòng**, **Thêm tiêu chí** (thu gọn được), **Ghi chú** (chỉ khi thêm mới).
- Nhóm Liên hệ: Tên và SĐT là các dòng trong cùng khối, ngăn bằng đường mảnh; icon người / điện thoại bên trái (lucide, không emoji).
- Khu vực: chip dạng lưới 2–3 cột đều nhau (không lởm chởm), chip đang chọn có dấu ✓ (icon `Check`) — không chỉ dựa vào màu.
- Ngân sách: ô số + nút chia đôi `Triệu đ | USD`; thêm hàng gợi ý nhanh 1 chạm `5tr · 7tr · 10tr · 15tr` (USD: `300 · 500 · 800 · 1000`).
- Số phòng ngủ: nút chia đều 4 ô `Studio | 1PN | 2PN | 3PN+` (chạm lại ô đang chọn = bỏ chọn).

**AC4 — Nút Lưu & kiểm tra dữ liệu**
- Nút Lưu luôn bấm được; nếu thiếu tên → cuộn tới & focus ô Tên, báo lỗi "Nhập tên khách" ngay dưới ô (không dùng nút mờ không giải thích).
- SĐT giữ kiểm tra khi rời ô (Story 28.1). Lỗi API hiện trong khối đỏ trên cùng (`role="alert"`).
- Đang lưu: nút hiện spinner, khóa bấm lần 2.
- Bàn phím: Tên → Enter chuyển sang SĐT (`enterKeyHint="next"`); SĐT `inputMode="tel"`; ngân sách `inputMode="decimal"`.

**AC5 — Không mất dữ liệu (apple-design §16 Agency)**
- Đã nhập dở mà bấm "‹ Khách hàng" / Back → hỏi "Bỏ khách đang nhập?" (dùng `useConfirm` sẵn có, nút "Bỏ" màu đỏ, "Tiếp tục nhập"). Chưa nhập gì → thoát luôn không hỏi.

**AC6 — Chuyển động & truy cập**
- Vào trang: nội dung trượt nhẹ từ phải + mờ dần 200ms (thoát ngược lại về phải — nhất quán không gian); `prefers-reduced-motion` → chỉ mờ dần.
- Nhấn chip / nút: phản hồi ngay khi chạm (`active:scale-[0.97]` 100ms).
- Chữ ô nhập 16px trên điện thoại, vùng bấm ≥ 44px, tương phản ≥ 4.5:1, focus ring rõ, mọi ô có `<label>`.

## Phạm vi kỹ thuật
| File | Việc |
|---|---|
| `frontend/src/pages/LeadFormPage.tsx` (mới) | Trang thêm/sửa: thanh đầu, tiêu đề lớn, tải khách khi sửa, Lưu → `navigate('/leads', { replace: true, state })` |
| `frontend/src/components/leads/LeadFormFields.tsx` (mới, tách từ `LeadFormModal`) | Các nhóm inset + state form + kiểm tra; trả `requirements` / payload |
| `frontend/src/components/leads/LeadFormModal.tsx` | **Xóa** sau khi thay bằng trang (báo trước — xin phép khi làm) |
| `frontend/src/App.tsx` | Thêm route `/leads/new`, `/leads/:id/edit` (lazy) |
| `frontend/src/pages/LeadsPage.tsx` | Bỏ state form; "Thêm khách" / "Sửa" → `navigate`; nhận khách vừa lưu từ `location.state` để `upsert` ngay |
| `frontend/src/components/layout/AppShell.tsx` | Ẩn BottomNav trên route form (điện thoại) |
| `frontend/tests/leadForm.test.ts` (mới) | Hàm thuần: đổi ngân sách triệu ↔ đồng, kiểm tra "đã nhập dở" |

Không đổi API, không thêm package. Bundle chính không tăng quá 1KB (trang form tải lười).

## Kiểm thử & DoD
- [ ] `tsc`, `vitest`, `npm run build` qua; file ≤ 250 dòng; không `console.log`.
- [ ] Thử trên điện thoại (375px): thêm khách, sửa khách, Back khi nhập dở, lỗi tên trống, bàn phím không che nút Lưu.
- [ ] Màn ≥ 768px: form giữa trang rộng tối đa ~640px.
- [ ] Bật giảm chuyển động: không còn trượt, chỉ mờ dần.
- [ ] Người dùng duyệt commit.
