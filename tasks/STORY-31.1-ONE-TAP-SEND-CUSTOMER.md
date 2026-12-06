# STORY 31.1 — Nút "Gửi khách" 1 chạm trên thẻ căn (nội dung tin + toàn bộ ảnh)

> Thuộc Epic 28 (`docs/stories/EPIC_28_CRM_AI_FALLBACK_QUICK_ACTIONS.md`).

## Mô tả Story
**As a** CTV / Quản lý đang xem danh sách căn trên điện thoại,
**I want** 1 nút gửi cả nội dung tin và toàn bộ ảnh của căn vào cuộc trò chuyện với khách,
**So that** không phải lần lượt bấm Copy tin → Tải ảnh → mở Zalo → chọn từng ảnh trong thư viện.

## Tiền điều kiện
- Đã có: "Copy tin" (`CopyShareButton`, soạn tin theo ngôn ngữ Gửi khách bằng `buildShareText`, không kèm link — Story 10.4) và "Lưu ảnh" (`DownloadPhotosButton`, tải ảnh Cloudinary rồi `navigator.share({ files })`, 2 bước chuẩn bị → lưu).
- **Giới hạn trình duyệt:**
  - Bộ nhớ tạm chỉ chứa được 1 ảnh → không thể "copy nhiều ảnh rồi dán 1 lần".
  - Cách gửi nhiều ảnh trên điện thoại là khay Chia sẻ của máy.
  - Nhiều app (WhatsApp, Zalo trên iPhone) bỏ phần chữ khi gửi kèm ảnh → chữ phải được copy sẵn để dán.
- **Đã duyệt:** gửi 2 bước. Bấm lần 1 chuẩn bị ảnh + copy tin; bấm lần 2 mở khay Chia sẻ. Safari chỉ cho mở khay ngay trong lúc bấm, nên không gộp được thành 1 bước.

## Tiêu chí chấp nhận (Gherkin)

**AC1 — Nút trên thẻ căn**
- Given CTV / Quản lý xem danh sách căn ở dạng thẻ
- Then mỗi thẻ có nút "Gửi khách" (icon gửi, vùng bấm ≥ 44px, `aria-label="Gửi tin và ảnh cho khách"`) cùng hàng với nút Chia sẻ / Copy / Link.
- And căn Đã thuê → nút mờ, không bấm được (giống nút Tạo link).

**AC2 — Bước 1: chuẩn bị**
- Given máy hỗ trợ chia sẻ file (điện thoại)
- When bấm "Gửi khách"
- Then nội dung tin (ngôn ngữ Gửi khách đang chọn) được copy ngay vào bộ nhớ tạm.
- And app tải các ảnh gửi được: bỏ ảnh có SĐT nguồn cũ và video, tối đa 10 ảnh, cỡ tải như "Lưu ảnh".
- And nút hiện vòng xoay "3/7 ảnh…", không bấm thêm được trong lúc tải.

**AC3 — Bước 2: gửi**
- Given ảnh đã chuẩn bị xong (≥ 1 ảnh)
- Then nút đổi thành "Gửi ngay (7 ảnh)" (màu nhấn) và giữ trạng thái này 60 giây.
- When bấm "Gửi ngay"
- Then khay Chia sẻ của máy mở với toàn bộ ảnh (kèm chữ — app nào nhận thì giữ).
- And hiện toast "Đã copy nội dung — gửi ảnh xong, dán vào ô chat".
- And đóng khay (hủy) → không báo lỗi, nút về trạng thái ban đầu.

**AC4 — Máy không hỗ trợ (máy tính / trình duyệt cũ)**
- Given máy không chia sẻ được file
- When bấm "Gửi khách"
- Then copy nội dung tin và tải ảnh về máy (ZIP, như "Lưu ảnh" trên máy tính).
- And toast "Đã copy tin và tải 7 ảnh — kéo ảnh vào Zalo rồi dán tin".

**AC5 — Lỗi một phần / toàn phần**
- Given có ảnh tải lỗi
- Then bỏ qua ảnh đó, nút ghi đúng số ảnh tải được ("Gửi ngay (6 ảnh)").
- And không tải được ảnh nào → toast lỗi "Không tải được ảnh, đã copy nội dung tin"; nút về ban đầu.
- And căn không có ảnh → chỉ copy tin + toast "Căn chưa có ảnh — đã copy nội dung tin".

**AC6 — Không ảnh hưởng thao tác thẻ**
- Bấm nút không mở chi tiết căn (chặn lan sự kiện như các nút khác trên thẻ).

## Phạm vi kỹ thuật
Chỉ frontend, không đổi API.
- `utils/photoFiles.ts` (mới): tách hàm tải ảnh thành `File[]` (song song 4, bỏ ảnh lỗi, báo tiến độ) + `canShareFiles()` từ `DownloadPhotosButton.tsx` để 2 nút dùng chung. `DownloadPhotosButton` chuyển sang gọi hàm này, giữ nguyên hành vi.
- `components/apartment/SendToCustomerButton.tsx` (mới, ~90 dòng): trạng thái `idle | preparing | ready`, copy tin bằng `buildShareText` + `copyText`, gửi bằng `navigator.share({ files, text })`; máy tính → ZIP (`createZip`) như cũ.
- `components/apartment/ApartmentCard.tsx`: thêm nút vào hàng nút của thẻ (layout card và list).
- `tests/photoFiles.test.ts`: lọc ảnh gửi được (bỏ ảnh ẩn / video, tối đa 10), bỏ qua ảnh lỗi.

## Kiểm thử & DoD
- `npm run build` + `npm test` chạy qua.
- Thử thật:
  - iPhone (Safari + app đã cài lên màn hình chính) và Android (Chrome).
  - Gửi vào Zalo + WhatsApp; ghi lại app nào giữ chữ khi gửi kèm ảnh.
  - Dán chữ sau khi gửi đúng nội dung.
- Máy tính: copy tin + tải ZIP đúng.
- File mới < 250 dòng, comment tiếng Việt chỗ xử lý 2 bước / giới hạn Safari.
