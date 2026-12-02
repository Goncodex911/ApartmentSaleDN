# STORY 26.2: Lỗi AI Báo Rõ Nguyên Nhân + Giới Hạn Thời Gian Chờ (Gemini Clear Errors & Deadline)

**Bối cảnh:** `docs/stories/EPIC_26_SYSTEM_STABILITY.md` (mục 2).
**Độ khó:** Trung bình — **Claude làm**.

---

## 1. Mô tả Story
* **Là một:** Quản lý dùng "Nhập tin bằng AI".
* **Tôi muốn:** Khi AI lỗi thì biết **vì sao** (quá tải, hết lượt hôm nay, quá lâu, AI trả kết quả hỏng) và có câu trả lời trong ≤ 25 giây.
* **Để:** Biết nên thử lại ngay, chờ một lúc hay nhập tay — thay vì "Lỗi máy chủ nội bộ".

## 2. Tiền điều kiện
* `GeminiService.parseRealEstatePost` dùng `fetchWithRetry` (15s / lần, thử lại 2s, 6s) + model dự phòng.
* `errorHandler` đã trả đúng `status` + `message` cho lỗi có trường `status` số.

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Lỗi AI có mã và thông điệp tiếng Việt
* **When** Gemini lỗi
* **Then** ném lỗi `{ status, code, message }` (không còn 500 chung):

| Tình huống | status | code | Thông điệp |
|---|---|---|---|
| 429 cả 2 model, thân lỗi có "quota" / "per day" | 429 | `AI_QUOTA` | AI đã hết lượt miễn phí hôm nay — nhập tay hoặc thử lại sau |
| 429 / 503 tạm thời | 503 | `AI_BUSY` | AI đang quá tải, thử lại sau khoảng 1 phút |
| Hết thời gian chờ | 504 | `AI_TIMEOUT` | AI phản hồi quá lâu, thử lại hoặc rút ngắn nội dung tin |
| AI trả JSON hỏng / rỗng | 502 | `AI_BAD_OUTPUT` | AI trả kết quả không đọc được, thử lại |
| Thiếu key / key sai (401, 403, API_KEY_INVALID) | 503 | `AI_CONFIG` | AI chưa được cấu hình đúng — báo Admin |

* **And** vẫn `record('gemini', …)` như cũ (trang Sức khỏe hệ thống), không lộ API key trong thông điệp.

### AC2 — Hạn chót cho thao tác người dùng chờ
* **Given** cổng có người chờ (`/quick-paste`, `/parse`, `/process-listing`, `/extension-import`)
* **Then** tổng thời gian gọi AI (kể cả thử lại + model dự phòng) **≤ 25 giây**; hết hạn → `AI_TIMEOUT`.
* **And** cổng chạy nền (Telegram, webhook) giữ chuỗi thử lại dài như cũ.

### AC3 — Giao diện
* **Then** `QuickPasteModal` hiện thông điệp từ máy chủ (đã có `err.response.data.message`); với `AI_QUOTA` / `AI_CONFIG` thêm nút "Nhập tay" mở form thêm căn.
* **And** lỗi 502 / 504 không có JSON (Netlify cắt) → "Máy chủ phản hồi quá lâu, thử lại" thay vì "Có lỗi xảy ra khi phân tích tin".

## 4. Phạm vi Kỹ thuật
* **Tạo** `backend/src/modules/ingestion/gemini-errors.ts` (~50 dòng): `aiError(code)`, `toAiError(status, body)`.
* **Sửa** `gemini.service.ts`: `parseRealEstatePost(rawText, { deadlineMs? })` — hạn chót chung (AbortSignal tính theo thời gian còn lại), ném lỗi AC1; `JSON.parse` bọc try.
* **Sửa** `utils/fetch-retry.ts`: nhận `deadlineAt?` — không thử lại khi không đủ thời gian.
* **Sửa** `dedup.service.ts` / `dedup.types.ts`: truyền `aiDeadlineMs` từ `ingestion.controller.ts` (cổng có người chờ = 25.000).
* **Sửa** `frontend/src/components/apartment/QuickPasteModal.tsx` (AC3).
* **Tạo** `backend/tests/gemini-errors.test.ts`.

## 5. Kiểm thử & DoD
* [ ] Test: 429 + "quota" → `AI_QUOTA`; 503 → `AI_BUSY`; 403 → `AI_CONFIG`; JSON hỏng → `AI_BAD_OUTPUT`; hạn chót 25s không thử lại khi còn < 1 lần chờ.
* [ ] Thử thật: đặt `GEMINI_API_KEY` sai trên máy dev → dán tin thấy thông điệp `AI_CONFIG`.
* [ ] `npm test` + `npm run build` (backend, frontend) đạt; file ≤ 300 dòng.
