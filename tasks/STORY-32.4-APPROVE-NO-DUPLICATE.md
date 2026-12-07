# STORY 32.4 — Duyệt tin CTV không tạo căn trùng khi lỗi giữa chừng

> Thuộc Epic 29 (`docs/stories/EPIC_29_SYSTEM_AUDIT_2026_12.md`, mục M1).

## Mô tả Story
**As a** Quản lý duyệt tin CTV,
**I want** khi duyệt gặp lỗi giữa chừng, hệ thống không để tin quay về "Chờ duyệt" nếu căn đã được tạo,
**So that** bấm duyệt lại không sinh 2 căn giống nhau trong kho.

## Tiền điều kiện
- `SubmissionService.approve` (`modules/submissions/submission.service.ts:101-130`):
  1. Chuyển tin sang `APPROVED` (chỉ khi còn `PENDING`).
  2. Tạo căn mới hoặc gộp vào căn có sẵn.
  3. `submission.save()` ghi `apartmentId`.
  4. Lỗi ở bước 2 hoặc 3 → `catch` trả tin về `PENDING`.
- Lỗ hổng: bước 2 thành công, bước 3 lỗi (Mongo chập chờn) → căn đã có trong kho nhưng tin lại "Chờ duyệt".

## Tiêu chí chấp nhận (Gherkin)

**AC1 — Lỗi trước khi có căn: như cũ**
- Given tạo căn / gộp căn thất bại
- Then tin trở về `PENDING`, xóa `reviewedBy` / `reviewedAt`, Quản lý thấy lỗi và duyệt lại được.

**AC2 — Đã có căn, lỗi khi lưu tin**
- Given căn đã được tạo (hoặc đã gộp xong) nhưng `submission.save()` lỗi
- Then tin **giữ** `APPROVED`; hệ thống thử ghi lại `apartmentId` và `merged` bằng `updateOne`.
- And Quản lý nhận lỗi "Đã tạo căn nhưng chưa lưu xong trạng thái tin — tải lại trang để kiểm tra".
- And không xuất hiện căn thứ 2 khi Quản lý tải lại.

**AC3 — Thông báo & nhật ký chỉ khi thành công**
- Thông báo CTV "Tin đã được duyệt" và nhật ký `APPROVE_SUBMISSION` chỉ gửi khi bước 3 thành công (như hiện tại).

## Phạm vi kỹ thuật
**Backend**
- `src/modules/submissions/submission.service.ts` (`approve`): khai báo `apartmentId` ngoài `try`; trong `catch`:
  - chưa có `apartmentId` → hoàn tác về `PENDING` như cũ;
  - đã có → `updateOne({ _id: id }, { $set: { apartmentId, merged } })` (bọc `.catch` để không che lỗi gốc), rồi ném lỗi AC2 (status 500, message tiếng Việt).

## Kiểm thử & DoD
- Test `tests/submission-approve.test.ts` dùng `vi.mock`:
  - `ApartmentService.create` ném lỗi → `updateOne` được gọi với `status: 'PENDING'`;
  - `create` thành công nhưng `save` ném lỗi → **không** trả về `PENDING`, có `updateOne` ghi `apartmentId`.
- Build + test backend qua.
- File `submission.service.ts` vẫn dưới 300 dòng.
