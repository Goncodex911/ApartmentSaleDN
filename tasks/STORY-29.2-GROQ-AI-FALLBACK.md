# STORY 29.2 — AI dự phòng bằng Groq + báo đúng lỗi "chặn vùng"

**Epic:** 29 — Ổn định AI & hạ tầng
**Gộp:** Phần 1 của Story 29.1 (mã lỗi `AI_REGION`). Phần 2 của 29.1 (chuyển Render sang Oregon) **hoãn** — chỉ làm nếu Groq cũng bị chặn.
**Bối cảnh:** Từ 02/12/2026 12:05 (giờ VN) Google trả `400 FAILED_PRECONDITION — User location is not supported` cho mọi lượt gọi Gemini từ Render Singapore
(kiểm tra lại 05/12: vẫn lỗi). Nhập tin AI, tin Telegram tự động, gộp tin trùng đang hỏng.

## Mô tả Story
**As a** Quản lý / CTV,
**I want** khi Gemini lỗi bất kỳ (chặn vùng, hết lượt, quá tải, quá giờ, JSON hỏng) thì hệ thống tự dùng Groq để phân tích tin,
**So that** nhập tin AI và tin Telegram không bị gián đoạn vì sự cố của 1 nhà cung cấp.

## Tiền điều kiện (bạn làm — xem hướng dẫn trong chat)
- Có `GROQ_API_KEY` (console.groq.com → API Keys), đã dán vào `backend/.env` (máy bạn) và Render → Environment.
- Không gửi key qua chat; AI không đọc / in giá trị key.

## Tiêu chí chấp nhận

**AC0 — Kiểm tra Groq có bị chặn từ máy chủ Singapore không (làm TRƯỚC, deploy riêng)**
- Thêm Groq vào trang Admin → Sức khỏe hệ thống: kiểm tra bằng `GET https://api.groq.com/openai/v1/models` (không tốn lượt AI).
- Given đã deploy + có `GROQ_API_KEY` trên Render, When Admin bấm "Kiểm tra lại", Then dòng Groq hiện **OK** hoặc **lỗi kèm nội dung** (403 / "access denied" = bị chặn vùng).
- **Điểm dừng:** Groq bị chặn → dừng story, quay lại phương án chuyển Render sang Oregon (29.1 Phần 2). Groq OK → làm tiếp AC1–AC5.

**AC1 — Mã lỗi `AI_REGION`** (từ 29.1)
- Gemini trả 400 + `User location is not supported` → `AiError('AI_REGION')`, 503, thông điệp *"Google đang chặn AI theo vùng máy chủ — báo Admin."*
- Sức khỏe hệ thống: lỗi này xếp nhóm "cần xử lý cấu hình" (không phải lỗi kết nối), báo Admin (cơ chế sẵn có).

**AC2 — Dự phòng Groq**
- Given Gemini ném `AiError` **bất kỳ mã nào**, và có `GROQ_API_KEY`, và còn thời gian trước hạn chót (dán tin: 20 giây — Story 26.2),
  When phân tích tin, Then gọi Groq với **cùng prompt + cùng bước làm sạch kết quả** (`sanitizeResult`), trả kết quả như bình thường.
- Không thử Gemini lại / không chuyển model dự phòng Gemini khi lỗi là `AI_REGION` (vô ích) → sang thẳng Groq, tiết kiệm thời gian chờ.
- Groq dùng chế độ JSON (`response_format: { type: "json_object" }`), model mặc định đặt qua `GROQ_MODEL` (chọn sau khi xem hạn mức thật trong console; gợi ý `openai/gpt-oss-120b` hoặc `llama-3.3-70b-versatile`).
- Cả 2 cùng lỗi → trả lỗi của **Gemini** (nguyên nhân gốc) kèm nút **Nhập tay** như hiện tại.
- Kết quả từ Groq **luôn gắn cờ "Cần kiểm tra"** kèm lý do *"Phân tích bằng AI dự phòng (Groq)"* để Quản lý xem lại (model mở có thể đọc tiếng lóng BĐS kém hơn).

**AC3 — Áp dụng mọi nơi phân tích tin**
- Dán tin (`ingestion.controller`), tin Telegram / tin chạy nền (`dedup.service`), gộp tin trùng (`merge-actions.service`) — tất cả đi qua `GeminiService.parseRealEstatePost` → chỉ sửa 1 chỗ.
- Ngân sách lượt AI chạy nền (Story 26.3) tính chung cho cả 2 nhà cung cấp.
- Ngoài phạm vi: tìm kiếm ngôn ngữ tự nhiên (đã có dự phòng bằng quy tắc), chat AI, đọc ảnh — story sau nếu cần.

**AC4 — Theo dõi**
- Mỗi lượt Groq ghi vào sức khỏe hệ thống (`record('groq', ...)`), trang Hạn mức hiện số lượt Groq 24 giờ.
- Log máy chủ ghi 1 dòng khi chuyển sang Groq (mã lỗi Gemini), không ghi nội dung tin / key.

**AC5 — Cấu hình**
- `.env.example`: `GROQ_API_KEY`, `GROQ_MODEL` kèm chú thích tiếng Việt (dùng làm gì, lấy ở đâu, để trống = tắt dự phòng).
- `render.yaml`: thêm `GROQ_API_KEY` (`sync: false`).

## Phạm vi kỹ thuật
| File | Việc |
|---|---|
| `backend/src/modules/ingestion/groq.service.ts` (mới) | Gọi `https://api.groq.com/openai/v1/chat/completions` bằng `fetch` (không thêm package), timeout theo hạn chót còn lại |
| `backend/src/modules/ingestion/gemini.service.ts` | Bọc `parseRealEstatePost`: Gemini → lỗi → Groq; tách phần gọi Gemini để dùng chung prompt / `sanitizeResult` |
| `backend/src/modules/ingestion/gemini-errors.ts` | `AI_REGION` |
| `backend/src/modules/health/service-health.ts`, `health-probes.ts`, `health.controller.ts`, `quota-meters.ts` | Thêm dịch vụ `groq` + nhận diện chặn vùng |
| `frontend` trang Sức khỏe / Hạn mức (Story 16.8) | Hiện dòng Groq (nhãn, biến môi trường) |
| `frontend/src/components/apartment/QuickPasteModal.tsx` | `AI_REGION` cũng hiện nút Nhập tay |
| `backend/tests/*` | `aiErrorFromResponse` chặn vùng; chuyển sang Groq khi Gemini lỗi; cả 2 lỗi → lỗi Gemini; kết quả Groq gắn cờ |
| `.env.example`, `render.yaml` | Biến mới |

Không thêm package npm. Không đổi API công khai / DB.

## Rủi ro
- **Groq cũng chặn vùng** (Groq chặn Trung Quốc / Hong Kong; nếu IP Render bị xếp nhầm như với Google) → AC0 phát hiện sớm trước khi làm phần lớn.
- **Chất lượng tiếng Việt** kém hơn Gemini → giảm thiểu bằng cờ "Cần kiểm tra" (AC2).
- **Hạn mức miễn phí** thay đổi → theo dõi qua trang Hạn mức; vượt → 429, trả lỗi Nhập tay như hiện tại.
- **Dữ liệu:** tin đăng (có SĐT chủ nhà) được gửi thêm cho Groq khi dự phòng chạy.

## Kiểm thử & DoD
- [ ] AC0 xác nhận trên production trước khi làm tiếp.
- [ ] Backend `tsc` + test; frontend `tsc` + build.
- [ ] Thử trên máy với key thật: dán tin mẫu (căn 1PN Sơn Trà 460 USD) khi tắt Gemini → Groq phân tích ra đúng giá / SĐT / khu vực.
- [ ] Production: dán tin → thành công, căn có cờ "Cần kiểm tra — AI dự phòng".
- [ ] Người dùng duyệt commit.
