# STORY 32.2 — Khóa mã hóa phiên Telegram riêng, tách khỏi `JWT_SECRET`

> Thuộc Epic 29 (`docs/stories/EPIC_29_SYSTEM_AUDIT_2026_12.md`, mục H2).

## Mô tả Story
**As a** Chủ dự án,
**I want** phiên Telegram cá nhân được mã hóa bằng khóa riêng, không dẫn xuất từ `JWT_SECRET`,
**So that** đổi `JWT_SECRET` (khi nghi lộ) không làm hỏng mọi phiên Telegram, và lộ `JWT_SECRET` không đồng nghĩa lộ quyền vào tài khoản Telegram của Quản lý.

## Tiền điều kiện
- `src/utils/crypto.util.ts` hiện dẫn xuất khóa: `scryptSync(JWT_SECRET, 'salt_telegram_userbot_session', 32)`.
- Có 2 nơi dùng `encryptSession` / `decryptSession`:
  - `modules/ingestion/telegram-userbot.service.ts` (phiên đã liên kết);
  - `modules/ingestion/telegram-pending-login.model.ts` (phiên đang chờ mã OTP).

## Tiêu chí chấp nhận (Gherkin)

**AC1 — Mã hóa bằng khóa mới**
- Given đã đặt `SESSION_ENCRYPTION_KEY` (chuỗi ≥ 32 ký tự)
- When Quản lý liên kết Telegram hoặc phiên được lưu lại
- Then phiên được mã hóa bằng khóa dẫn xuất từ `SESSION_ENCRYPTION_KEY`.

**AC2 — Phiên cũ vẫn dùng được, tự chuyển sang khóa mới**
- Given phiên đã lưu trước đây (mã hóa bằng khóa từ `JWT_SECRET`)
- When máy chủ cần giải mã phiên đó (bật lại bộ đón tin, cào tin)
- Then giải mã bằng khóa mới thất bại → thử khóa cũ → thành công.
- And phiên được mã hóa lại bằng khóa mới và lưu đè, lần sau không cần khóa cũ.
- And Quản lý **không** phải đăng nhập Telegram lại.

**AC3 — Chưa cấu hình khóa mới**
- Given chưa đặt `SESSION_ENCRYPTION_KEY`
- Then hệ thống chạy như cũ (dùng khóa từ `JWT_SECRET`), log cảnh báo 1 lần khi khởi động: "Chưa đặt SESSION_ENCRYPTION_KEY — phiên Telegram đang dùng khóa từ JWT_SECRET".

**AC4 — Sau khi đổi `JWT_SECRET`**
- Given đã có `SESSION_ENCRYPTION_KEY` và mọi phiên đã chuyển sang khóa mới
- When đổi `JWT_SECRET`
- Then người dùng phải đăng nhập app lại (đúng mong đợi), nhưng phiên Telegram vẫn chạy.

## Phạm vi kỹ thuật
**Backend**
- `src/utils/crypto.util.ts`:
  - `currentKey` từ `SESSION_ENCRYPTION_KEY`, hoặc từ `JWT_SECRET` nếu chưa đặt; `legacyKey` từ `JWT_SECRET`, cùng salt cũ.
  - `decryptSession` trả `{ plain, legacy: boolean }`: thử `currentKey` rồi `legacyKey`.
  - Giữ AES-256-GCM, IV 12 byte như cũ.
- `src/config/env.ts`: đọc `SESSION_ENCRYPTION_KEY`; cảnh báo theo AC3.
- `telegram-userbot.service.ts`, `telegram-pending-login.model.ts`: khi `legacy === true` thì mã hóa lại và `updateOne` lưu đè.

**Cấu hình & tài liệu**
- `.env.example`: thêm `SESSION_ENCRYPTION_KEY=`, chú thích cách tạo (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`).
- `render.yaml`: thêm `SESSION_ENCRYPTION_KEY` với `generateValue: true` (an toàn nhờ AC2).
- `EXTERNAL_CONFIG.md` (dòng ~444, 454, 482): cập nhật mô tả khóa mã hóa phiên; hướng dẫn đổi `JWT_SECRET` an toàn.

## Kiểm thử & DoD
- Test mới `tests/session-crypto.test.ts`:
  - mã hóa rồi giải mã lại được (round-trip);
  - giải mã dữ liệu mã hóa bằng khóa cũ trả `legacy: true`;
  - sai cả 2 khóa → ném lỗi.
- Build sạch, test cũ qua.
- Thử thật: đặt `SESSION_ENCRYPTION_KEY` trên máy local → khởi động → bộ đón tin Telegram bật lại không cần đăng nhập.
- Nhắc chủ dự án: thêm biến trên Render **trước** khi merge.
