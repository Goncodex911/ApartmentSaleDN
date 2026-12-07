# STORY 32.7 — Cài ESLint cho frontend & backend

> Thuộc Epic 29 (`docs/stories/EPIC_29_SYSTEM_AUDIT_2026_12.md`, mục L1). `WORKING_RULES.md` mục 4 yêu cầu chạy lint trước khi báo hoàn thành, nhưng dự án chưa có lint.

## Mô tả Story
**As a** người phát triển dự án,
**I want** có lệnh `npm run lint` ở cả 2 phía,
**So that** bắt được import/biến thừa, sai quy tắc React Hooks (thiếu deps, gọi hook có điều kiện) trước khi commit.

## Tiền điều kiện
- Typecheck 2 phía đang sạch.
- Chưa có file cấu hình ESLint, chưa có script `lint`.

## Tiêu chí chấp nhận (Gherkin)

**AC1 — Có lệnh lint**
- Given ở `frontend/` hoặc `backend/`
- When chạy `npm run lint`
- Then ESLint chạy trên `src/` (và `tests/`), thoát mã 0 khi không có lỗi.

**AC2 — Quy tắc tối thiểu, không gây nhiễu**
- Bật: `@eslint/js` recommended, `typescript-eslint` recommended; frontend thêm `eslint-plugin-react-hooks` (`rules-of-hooks` = error, `exhaustive-deps` = warn).
- `@typescript-eslint/no-explicit-any` = **off** (157 chỗ `any` sửa dần theo Epic 29 – L3, không chặn lint).
- `no-console` = warn ở frontend, off ở backend (log khởi động hợp lệ).

**AC3 — Sạch lỗi**
- Given chạy lint lần đầu
- Then mọi **error** đã sửa (thường là import/biến thừa); số warning còn lại ghi vào báo cáo story.
- And không đổi hành vi chương trình (chỉ xóa code thừa / sửa deps hook có kiểm tra).

## Phạm vi kỹ thuật
- `frontend/package.json`, `backend/package.json`:
  - thêm devDependencies `eslint`, `@eslint/js`, `typescript-eslint`; frontend thêm `eslint-plugin-react-hooks`;
  - script `"lint": "eslint src tests"`.
- Mới `frontend/eslint.config.js`, `backend/eslint.config.js` (flat config, ≤ 25 dòng mỗi file).
- Sửa lỗi lint trong `src/`, `tests/`.
- `.claude/skills/bmad-dev` (nếu có hướng dẫn chạy lint): ghi đúng lệnh mới.

## Kiểm thử & DoD
- `npm run lint`, `tsc`/build và test 2 phía đều qua.
- Thay đổi `exhaustive-deps` (nếu có): thử lại đúng màn hình bị ảnh hưởng.
- Báo trước cho chủ dự án danh sách devDependencies mới (chỉ dùng khi phát triển, không vào bản build).
