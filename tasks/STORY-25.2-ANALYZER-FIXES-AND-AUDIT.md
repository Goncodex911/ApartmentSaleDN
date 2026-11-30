# STORY 25.2: Vá Bộ Phân Tích Từ Khóa + Script Rà Soát Tìm Theo Đường (Analyzer Fixes & Street Search Audit)

**Bối cảnh:** `docs/stories/EPIC_25_STREET_SEARCH_AND_PRICE_SLIDER.md` (Phần A). Lưới an toàn cho trường hợp tên đường gõ **chưa có trong kho** hoặc gõ thiếu (25.1 không khớp).
**Độ khó:** Trung bình — **Claude làm**.

---

## 1. Mô tả Story
* **Là một:** CTV / Quản lý.
* **Tôi muốn:** Câu tìm có số đường, có từ trùng từ đệm ("Tháng", "Dương", "Phòng") vẫn được hiểu đúng; Quản lý biết đường nào trong kho đang tìm không ra.
* **Để:** Bớt kết quả lẫn và sửa dữ liệu tên đường viết tắt / sai.

## 2. Tiền điều kiện
* Story 25.1.

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Giữ số đứng sau chữ
* **When** gõ "An Hải 5" (đường chưa có căn nào trong kho)
* **Then** "5" được giữ làm từ khóa bắt buộc (khớp nguyên từ → không khớp "An Hải 12"); số kèm đơn vị giá ("5tr", "700usd") hoặc đứng sau "dưới / trên / tầm" vẫn hiểu là giá như cũ.

### AC2 — Từ đệm không nuốt tên đường
* **When** gõ "2 Tháng 9", "Hải Phòng", "Chương Dương", "Phan Tứ", "Âu Cơ"
* **Then** từ đệm ("tháng", "phòng", "dương", "tứ", "cơ"…) chỉ bị bỏ khi **đứng một mình** hoặc đầu câu kiểu "phòng 2pn", không bị bỏ khi đứng **giữa / sau tên riêng** (từ trước đó không phải từ đệm); "dương" không còn bị hiểu là "đường".
* **And** câu sau khi bóc mà **rỗng** nhưng người dùng có gõ chữ → không trả cả kho: tìm theo nguyên câu gõ (khớp nguyên cụm trong địa chỉ / tiêu đề).

### AC3 — Thêm trường Tên đường
* **Then** `location.street` thêm vào `KEYWORD_FIELDS` (QueryAnalyzer) và `path` của Atlas Search.

### AC4 — Script rà soát chỉ đọc
* **When** Quản lý chạy `npm run audit-street-search` (backend)
* **Then** với từng tên đường trong kho: tìm như người dùng gõ, so với danh sách căn thật của đường đó; xuất CSV `audit-street-search-<ngày>.csv` (tên đường, số căn, số căn tìm ra, engine, lý do: quận / mốc / từ bị bỏ) + in tổng kết.
* **And** script **không ghi DB**; liệt kê thêm căn có địa chỉ nghi viết tắt ("Ng.", "Đ.", "K" dính số…) để Quản lý sửa tay.
* **And** file CSV được thêm vào `.gitignore` (dữ liệu thật, không commit).

## 4. Phạm vi Kỹ thuật
* **Sửa** `backend/src/modules/search/text-tokens.ts` — `meaningfulWords`: giữ số khi từ trước là chữ không thuộc từ đệm và không có đơn vị giá; bỏ từ đệm theo ngữ cảnh (AC2).
* **Sửa** `query-analyzer.ts` (`KEYWORD_FIELDS` + nhánh câu rỗng), `search.service.ts` (`tryAtlasSearch` path).
* **Tạo** `backend/src/scripts/audit-street-search.ts` (theo mẫu `audit-street-dedup.ts`), thêm script vào `package.json`, mẫu tên file vào `.gitignore`.
* **Sửa / thêm test** `text-tokens` / `query-analyzer` cho các ca AC1–AC2; chạy lại toàn bộ test tìm kiếm cũ (không được đổi kết quả các ca tiếng lóng, quận, giá).

## 5. Kiểm thử & DoD
* [ ] `npm test` + `npm run build` (backend) đạt; test cũ của bộ tìm kiếm không đổi kết quả.
* [ ] Project Owner chạy `npm run audit-street-search` trên DB thật, gửi tổng kết để quyết định có sửa dữ liệu không.
* [ ] File ≤ 300 dòng, không `console.log` trong code chạy server (script được in ra màn hình).
