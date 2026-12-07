# STORY 32.5 — Chống ghi đè khi 2 người cùng sửa 1 căn

> Thuộc Epic 29 (`docs/stories/EPIC_29_SYSTEM_AUDIT_2026_12.md`, mục M5).

## Mô tả Story
**As a** Quản lý,
**I want** được báo khi căn mình đang sửa vừa bị người khác sửa,
**So that** không vô tình ghi đè giá, trạng thái hay SĐT chủ mà người khác vừa cập nhật.

## Tiền điều kiện
- `ApartmentService.update` (`modules/apartments/apartment.service.ts:116`) đọc căn → gán từng trường → `save()`, không kiểm tra phiên bản.
- 2 nơi gọi:
  - `ApartmentModal.tsx:96` (form sửa đầy đủ, `PUT /apartments/:id`);
  - `DetailQuickEdit.tsx:25` (sửa nhanh, `PUT /apartments/:id?quick=1`).
- Dữ liệu căn ở frontend có `updatedAt`.

## Tiêu chí chấp nhận (Gherkin)

**AC1 — Căn chưa bị ai sửa: lưu bình thường**
- Given Quản lý mở form lúc căn có `updatedAt = T`
- When lưu và căn trong DB vẫn có `updatedAt = T`
- Then lưu thành công như hiện tại.

**AC2 — Căn vừa bị sửa: chặn lại**
- Given Quản lý A mở form lúc `updatedAt = T`, sau đó Quản lý B lưu (DB thành `T2`)
- When A bấm Lưu
- Then máy chủ trả 409, `code: 'APARTMENT_CHANGED'`, không ghi gì.
- And A thấy thông báo "Căn vừa được người khác cập nhật. Tải lại để xem bản mới?" kèm nút **Tải lại**.
- And form của A giữ nguyên nội dung đang nhập (không mất chữ).

**AC3 — Sửa nhanh cũng được bảo vệ**
- Given sửa nhanh giá / tiêu đề / SĐT ở chi tiết căn
- Then áp dụng AC2; toast lỗi rồi tải lại chi tiết căn.

**AC4 — Tương thích ngược**
- Given request không gửi `expectedUpdatedAt` (bản app cũ còn trong cache PWA, các luồng nội bộ như duyệt đề xuất)
- Then lưu như cũ, không kiểm tra.

## Phạm vi kỹ thuật
**Backend**
- `src/modules/apartments/apartment.validation.ts`: schema cập nhật nhận `expectedUpdatedAt` (chuỗi ISO, tùy chọn).
- `src/modules/apartments/apartment.controller.ts` (`update`): tách `expectedUpdatedAt` khỏi body, truyền vào service.
- `src/modules/apartments/apartment.service.ts` (`update`): sau `findOr404`, nếu có `expectedUpdatedAt` khác `apartment.updatedAt` (so theo mili giây) → `throw { status: 409, code: 'APARTMENT_CHANGED', message }`.
- `src/middlewares/error.ts`: bảo đảm `code` dạng chuỗi được trả về client (kiểm tra, có thể đã có).

**Frontend**
- `src/api/apartmentApi.ts`: `updateApartment`, `quickUpdate` nhận thêm `expectedUpdatedAt`.
- `src/components/apartment/ApartmentModal.tsx`: gửi `initialData.updatedAt`; bắt 409 → hiện thông báo + nút Tải lại (lấy căn mới qua `getById`, đổ lại vào form sau khi người dùng xác nhận).
- `src/components/apartment/DetailQuickEdit.tsx`: gửi `apartment.updatedAt`; bắt 409 → toast + tải lại chi tiết.

## Kiểm thử & DoD
- Test backend:
  - `expectedUpdatedAt` khớp → lưu;
  - lệch → 409, DB không đổi;
  - không gửi → lưu.
- Build + test 2 phía qua.
- Thử thật: 2 tab cùng sửa 1 căn → tab lưu sau nhận thông báo.
- `apartment.service.ts` hiện 354 dòng: không thêm quá 10 dòng; nếu vượt thì tách phần chụp trạng thái `before` ra helper.
