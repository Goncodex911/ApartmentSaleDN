# STORY 26.3: Lọc Tin Telegram Trước Khi Gửi AI + Dành Hạn Mức Cho Dán Tin (Telegram Pre-filter & AI Budget)

**Bối cảnh:** `docs/stories/EPIC_26_SYSTEM_STABILITY.md` (mục 2).
**Độ khó:** Trung bình — **Claude làm**.

---

## 1. Mô tả Story
* **Là một:** Quản lý vừa cào tin Telegram vừa dán tin tay.
* **Tôi muốn:** Tin rác (chào hỏi, hỏi giá, quảng cáo) không tốn lượt AI, và cào tin không ăn hết lượt AI của ngày.
* **Để:** Lúc cần dán tin tay thì AI vẫn còn lượt.

## 2. Tiền điều kiện
* Story 26.2 xong (có mã lỗi `AI_QUOTA` / `AI_BUSY`).
* Tin Telegram vào pipeline từ: `telegram-harvest.service.ts` (`ingestPost`, cào lịch sử + nghe thời gian thực) và `telegram.service.ts` (bot).

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Lọc sơ không cần AI
* **Given** tin Telegram ≥ 10 ký tự
* **When** tin **không** có dấu hiệu tin cho thuê: không có giá (VD `8tr`, `8 triệu`, `8.000.000`, `$400`, `400 usd`, `8m`) **và** không có từ khóa (cho thuê, căn hộ, studio, phòng ngủ, PN, for rent, bedroom, BR, apartment, nhà nguyên căn…)
* **Then** bỏ qua, **không gọi Gemini**, ghi thống kê `NOT_RENTAL` (Dashboard vẫn đếm đúng).
* **And** dán tay / extension / webhook **không** bị lọc sơ (người dùng chủ động gửi).

### AC2 — Ngân sách AI cho tin chạy nền
* **Given** biến `GEMINI_BACKGROUND_DAILY_LIMIT` (số lượt / ngày theo giờ Việt Nam; để trống = không giới hạn)
* **When** tin chạy nền vượt ngân sách
* **Then** tạm dừng gọi AI cho tin nền tới 0h hôm sau; tin cào lịch sử **không** bị đánh dấu đã cào (lần cào sau lấy lại); trang Sức khỏe hệ thống hiện "Cào tin tạm dừng: hết ngân sách AI hôm nay".

### AC3 — Nghỉ khi AI báo quá tải
* **When** tin nền nhận `AI_QUOTA` / `AI_BUSY`
* **Then** tin nền nghỉ gọi AI **15 phút** (dán tay không bị ảnh hưởng), tin đó không đánh dấu đã cào.

## 4. Phạm vi Kỹ thuật
* **Tạo** `backend/src/modules/ingestion/rental-signal.ts` (~40 dòng): `looksLikeRental(text)` (regex giá + từ khóa, không dấu, không phân biệt hoa thường).
* **Tạo** `backend/src/modules/ingestion/ai-budget.ts` (~50 dòng): đếm lượt nền theo ngày VN + cờ nghỉ 15 phút (bộ nhớ; Render khởi động lại thì đếm lại — chấp nhận).
* **Sửa** `telegram-harvest.service.ts` (`ingestPost`), `telegram.service.ts`: gọi `looksLikeRental` + kiểm tra ngân sách trước `DedupService.processListing`.
* **Sửa** `health` (trạng thái ngân sách), `.env.example` thêm `GEMINI_BACKGROUND_DAILY_LIMIT` kèm chú thích (dùng để làm gì, đặt bao nhiêu: ≈ 70% hạn mức ngày của model trong Google AI Studio → Usage).
* **Tạo** `backend/tests/rental-signal.test.ts`, `backend/tests/ai-budget.test.ts`.

## 5. Kiểm thử & DoD
* [ ] Test: 10 tin thật cho thuê (Việt / Anh) → true; "chào cả nhà", "còn phòng không ạ", "ib em" → false.
* [ ] Test ngân sách: vượt giới hạn → chặn; sang ngày mới → mở; nghỉ 15 phút sau `AI_BUSY`.
* [ ] `npm test` + `npm run build` đạt; file ≤ 300 dòng; comment tiếng Việt.
