# STORY 32.6 — Giảm dung lượng JS tải lần đầu

> **ĐÃ ĐÓNG (07/12/2026, chủ dự án chọn phương án A):** đo lại thì các modal trong phạm vi đã lazy-load sẵn; chunk chính 660 kB nhưng chỉ **214 kB gzip**,
> phần lớn là thư viện cần ngay khi mở app (react-dom, react-router, axios, radix). Mục tiêu 450 kB không đạt được nếu không thay thư viện lõi → không làm.

> Thuộc Epic 29 (`docs/stories/EPIC_29_SYSTEM_AUDIT_2026_12.md`, mục M4). Tiếp nối PERF-01 trong `docs/QA_AUDIT_REPORT.md`.

## Mô tả Story
**As a** CTV mở app bằng 4G trên điện thoại,
**I want** trang danh sách căn hiện nhanh ở lần mở đầu,
**So that** không phải chờ tải cả các màn hình chưa dùng tới (form thêm căn, Zalo Studio, chọn vị trí…).

## Tiền điều kiện
- `App.tsx` đã lazy theo route. Chunk `index-*.js` vẫn **660 kB** (đo `vite build` ngày 07/12/2026); Leaflet đã ở chunk riêng (150 kB).
- Các thành phần nặng chỉ mở khi người dùng thao tác, nhưng đang import tĩnh:
  - `ApartmentModal` (form thêm/sửa căn);
  - `ZaloPostStudioModal`, `WhatsAppPreviewModal`, `MatchShareModal`;
  - `LocationPicker`, `MiniMapPreview`.
  - Nơi import: `ApartmentsPage.tsx`, `MultiChannelSharePopover.tsx`, `LeadMatchesSection.tsx`, `ApartmentModal.tsx`…

## Tiêu chí chấp nhận (Gherkin)

**AC1 — Chunk chính nhỏ hơn**
- Given chạy `npm run build` ở `frontend/`
- Then file `dist/assets/index-*.js` ≤ **450 kB** (chưa nén).
- And kết quả đo trước/sau ghi vào phần báo cáo của story.

**AC2 — Mở modal vẫn mượt**
- Given bấm "Thêm căn" / "Soạn tin Zalo" / "Chọn vị trí" lần đầu
- Then trong lúc tải chunk hiện skeleton/spinner sẵn có (không màn hình trắng), mở trong < 1 giây trên Wi-Fi.
- And lần mở sau không tải lại (trình duyệt đã cache).

**AC3 — Offline / PWA không gãy**
- Given app đã cài (PWA) và mất mạng
- When mở lại app
- Then danh sách căn đã cache vẫn hiện như trước. Modal chưa từng tải thì báo lỗi nhẹ "Cần kết nối mạng", không crash.

## Phạm vi kỹ thuật
**Frontend**
- Dùng `React.lazy` + `Suspense` (sẵn có trong React, không thêm package) cho các thành phần ở mục Tiền điều kiện, tại nơi chúng được mở.
- Bọc `Suspense` với fallback là `Skeleton` sẵn có.
- Bắt lỗi tải chunk khi offline: dùng ErrorBoundary hiện có nếu có, nếu chưa có thì làm boundary nhỏ trong cùng file.
- Không đổi giao diện, không đổi logic.

## Kiểm thử & DoD
- Build frontend sạch, test frontend qua, AC1 đạt.
- Thử thật trên điện thoại:
  - mở danh sách;
  - thêm căn;
  - soạn tin Zalo;
  - chọn vị trí;
  - tắt mạng rồi mở lại app.
