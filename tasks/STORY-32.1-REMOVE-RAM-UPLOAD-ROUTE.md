# STORY 32.1 — Gỡ route tải file qua RAM (`/apartments/upload-media`)

> Thuộc Epic 29 (`docs/stories/EPIC_29_SYSTEM_AUDIT_2026_12.md`, mục H1).

## Mô tả Story
**As a** Chủ dự án vận hành máy chủ Render gói miễn phí (512 MB RAM),
**I want** gỡ route tải file cũ giữ toàn bộ file trong RAM,
**So that** một request tải file lớn không làm tiến trình bị kill (mất bot Telegram, bộ đón tin, SSE).

## Tiền điều kiện
- Story 10.2 đã chuyển mọi nơi tải ảnh/video sang `POST /apartments/upload-signature` (trình duyệt tải thẳng lên Cloudinary, `frontend/src/api/mediaUpload.ts`).
- `apartmentApi.uploadMedia` (frontend) không còn nơi nào gọi (đã kiểm tra 07/12/2026).

## Tiêu chí chấp nhận (Gherkin)

**AC1 — Route cũ không còn**
- Given máy chủ chạy bản mới
- When gọi `POST /api/v1/apartments/upload-media` (có hoặc không có token)
- Then nhận 404, máy chủ không đọc nội dung file.

**AC2 — Tải ảnh vẫn chạy bình thường**
- Given Quản lý tạo/sửa căn, hoặc CTV đăng tin chờ duyệt kèm ảnh/video
- When chọn ảnh và lưu
- Then ảnh lên Cloudinary qua `/upload-signature` như trước.
- And CTV vẫn bị giới hạn 6 lượt / giờ (`ctvUploadLimit` giữ nguyên cho `/upload-signature`).

**AC3 — Không còn phụ thuộc thừa**
- Given đã gỡ route
- Then `multer` và `@types/multer` bị gỡ khỏi `backend/package.json`, nếu không còn chỗ nào dùng.
- And build backend sạch, không còn import `multer`.

## Phạm vi kỹ thuật
**Backend**
- `src/modules/apartments/apartment.routes.ts`: xóa khối route `/upload-media` và import `uploadMiddleware`; giữ `ctvUploadLimit` cho `/upload-signature`.
- `src/modules/apartments/apartment.controller.ts`: xóa `uploadMedia`.
- `src/modules/apartments/apartment.service.ts`: xóa `uploadMedia`. Nếu `uploadBufferToCloudinary` (`config/cloudinary.ts`) không còn ai dùng thì xóa luôn (grep trước khi xóa).
- `src/middlewares/upload.ts`: xóa file.
- `src/middlewares/error.ts`: xóa nhánh `MulterError` và `MULTER_MESSAGES`.
- `package.json`: gỡ `multer` và `@types/multer` (`npm uninstall`).

**Frontend**
- `src/api/apartmentApi.ts`: xóa `uploadMedia`.

**Tài liệu**
- Grep `upload-media` trong `docs/`, `EXTERNAL_CONFIG.md`, `README.md`; sửa các chỗ còn nhắc.

## Kiểm thử & DoD
- `tsc` backend và build frontend sạch; test cũ vẫn qua (`error-handler.test.ts` bỏ case Multer nếu có).
- Thử thật: Quản lý thêm căn có ảnh, CTV đăng tin có ảnh → ảnh hiện đúng.
- Diff âm (chỉ xóa code).
