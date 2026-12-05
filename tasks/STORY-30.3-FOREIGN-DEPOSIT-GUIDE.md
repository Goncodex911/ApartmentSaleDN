# STORY 30.3 — Hướng dẫn đặt cọc song ngữ cho khách nước ngoài không có tiền Việt

## Mô tả Story
**As a** CTV / Quản lý đang chốt căn với khách nước ngoài,
**I want** 1 nút tạo sẵn tin nhắn tiếng Anh hướng dẫn khách cách có tiền VND để đặt cọc,
**So that** không mất khách chỉ vì khách không có tiền Việt, và không phải tự soạn / giải thích mỗi lần.

## Bối cảnh & lưu ý pháp lý
- Ở Việt Nam, thanh toán / niêm yết giá giữa các bên trong nước phải bằng VND; nhận cọc trực tiếp bằng USD tiền mặt có rủi ro bị phạt (Pháp lệnh Ngoại hối, Nghị định 88/2019). → Hệ thống **không** khuyến khích nhận USD, chỉ hướng dẫn khách đổi sang VND hợp lệ. (Đây là lưu ý chung, nên hỏi lại kế toán / luật sư nếu cần chắc chắn.)
- Cách khách nước ngoài có VND nhanh, hợp lệ:
  1. **Rút VND ở ATM** bằng thẻ Visa / Mastercard quốc tế (phí ~2–5%, có ngay).
  2. **Đổi tiền ở ngân hàng** (Vietcombank, BIDV…) bằng hộ chiếu.
  3. **Chuyển tiền quốc tế về tài khoản VND** của chủ nhà / công ty qua Wise, Remitly… (thường đến trong ngày, tỷ giá tốt hơn ATM).
- Chưa làm (ngoài phạm vi): cổng thanh toán thẻ quốc tế, ghi nhận khoản cọc trong hệ thống.

## Tiêu chí chấp nhận (AC)

**AC1 — Nút tạo hướng dẫn**
- Given đang xem chi tiết căn (CTV hoặc Quản lý)
- When bấm "Hướng dẫn đặt cọc (khách nước ngoài)" trong menu Chia sẻ
- Then mở sheet: số tiền cọc mặc định = 1 tháng tiền thuê (sửa được, dùng ô giá gõ tắt của Story 29.4), ô "Số tài khoản nhận" + "Ngân hàng" + "Chủ tài khoản" (tùy chọn).

**AC2 — Tin nhắn tiếng Anh sẵn để gửi**
- Then phần xem trước là tin tiếng Anh gồm: tên căn, số tiền cọc VND + quy đổi USD tham khảo (≈, theo tỷ giá hệ thống), 3 cách có VND (ATM / ngân hàng / Wise), thông tin tài khoản nhận nếu đã điền, câu nhắc "Please send the transfer receipt after payment".
- And nút "Copy" + nút gửi Zalo / WhatsApp (dùng lại cơ chế chia sẻ hiện có).

**AC3 — Nhớ thông tin tài khoản**
- Thông tin tài khoản nhận được nhớ trên máy (localStorage) cho lần sau; không gửi lên server, không ghi nhật ký.

## Phạm vi kỹ thuật
Chỉ frontend, không đổi API / DB.
- `utils/depositGuide.ts` (mới): hàm thuần dựng tin tiếng Anh từ (căn, số tiền, tỷ giá, tài khoản).
- `components/apartment/DepositGuideSheet.tsx` (mới): BottomSheet + `PriceField` + xem trước + Copy / chia sẻ.
- `MultiChannelSharePopover.tsx` (hoặc khu nút chia sẻ ở chi tiết căn): thêm mục mở sheet.
- `tests/depositGuide.test.ts`: tin có đủ số tiền, USD quy đổi, ẩn khối tài khoản khi chưa điền.

## DoD
- Build + test chạy qua; tin nhắn đọc tự nhiên bằng tiếng Anh, không có SĐT chủ nhà.
- Thử copy dán vào Zalo / WhatsApp trên điện thoại hiển thị đúng xuống dòng.
