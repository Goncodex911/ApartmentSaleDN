# EPIC-26: Ổn Định Hệ Thống — Hết "Không Tải Được Dữ Liệu" & "Lỗi Máy Chủ Nội Bộ" (System Stability)

## Mục tiêu
Người dùng phản ánh (02/12/2026): hệ thống hay lỗi, có lúc không tải được dữ liệu; Nhập tin bằng AI báo "Lỗi máy chủ nội bộ. Vui lòng thử lại sau."
Project Owner chọn **phương án B** cho hạ tầng: giữ Render gói miễn phí, thay cơ chế giữ máy chủ thức. Kèm 5 việc sửa code.

---

## Hiện trạng (khảo sát 02–03/12/2026)

### 1. Máy chủ ngủ — nguyên nhân chính
* Log Render: máy chủ chạy lúc 23:50, **tự dừng 00:05** (đủ 15 phút không có request), chỉ bật lại 00:17 khi có người gọi. Không có dòng hết RAM.
* Gọi `/api/v1/health` lúc máy chủ ngủ: **18,8 giây** (lần sau 0,58 giây).
* Workflow GitHub `keep-render-awake.yml` (cron 10 phút) chỉ chạy **19 / ~1.000 lần** trong 7 ngày (GitHub tự giãn lịch) → gần như vô tác dụng.
* Netlify chuyển tiếp `/api/*` sang Render chỉ chờ ~26 giây → đánh thức lâu hơn thì **lỗi không tải được**. Lúc máy chủ ngủ, bot Telegram cũng không nhận tin.

### 2. "Lỗi máy chủ nội bộ" khi Nhập tin bằng AI
* `GeminiService.parseRealEstatePost` ném `Error` thường khi Gemini lỗi → `errorHandler` trả 500 chung → người dùng không biết là do AI.
* Cào tin Telegram gửi **mọi tin ≥ 10 ký tự** cho Gemini → dùng chung và dễ hết hạn mức miễn phí; đến lượt Quản lý dán tin thì cả model chính lẫn dự phòng báo 429.
* Chuỗi thử lại có thể tới ~86 giây (3 lần × 15s + chờ, rồi model dự phòng) — vượt giới hạn 26 giây của Netlify.

### 3. Danh sách căn nặng
* `/apartments/search` trả nguyên document, kể cả `subListings[].rawContent` (nội dung tin gốc), `subListings[].images`, `imageHashes` (Quản lý). Giao diện **không dùng** các trường này ở danh sách.
* `limit` không có giới hạn trên; tìm theo bán kính (đường dự phòng) tải tới 1.000 căn đầy đủ.

### 4. Rủi ro sập
* Không có `process.on('unhandledRejection' | 'uncaughtException')` → 1 lỗi lọt (VD thư viện Telegram) làm sập cả máy chủ.
* `mongoose.connect` để mặc định, chưa đặt thời gian chờ chọn máy chủ / socket.

---

## Danh sách Story (thứ tự đề xuất)

| # | Story | Phạm vi | Độ khó / Người làm |
|---|---|---|---|
| 1 | [26.1](../../tasks/STORY-26.1-KEEP-ALIVE-CRON-JOB.md) Giữ máy chủ thức bằng cron-job.org | Hướng dẫn + workflow | Dễ — Project Owner tự cấu hình theo hướng dẫn, Claude viết tài liệu |
| 2 | [26.2](../../tasks/STORY-26.2-GEMINI-CLEAR-ERRORS-DEADLINE.md) Lỗi AI báo rõ + giới hạn thời gian | Backend | Trung bình — Claude |
| 3 | [26.3](../../tasks/STORY-26.3-TELEGRAM-PREFILTER-AI-BUDGET.md) Lọc tin Telegram trước AI + dành hạn mức cho dán tin | Backend | Trung bình — Claude |
| 4 | [26.4](../../tasks/STORY-26.4-LEAN-LIST-PAYLOAD.md) Danh sách căn gọn nhẹ + giới hạn số căn mỗi trang | Backend | Dễ — Claude (có thể giao agy) |
| 5 | [26.5](../../tasks/STORY-26.5-PROCESS-GUARDS-MONGO-TIMEOUTS.md) Lưới an toàn tiến trình + thời gian chờ MongoDB | Backend | Dễ — Claude (có thể giao agy) |
| 6 | [26.6](../../tasks/STORY-26.6-FRONTEND-WAKE-RETRY.md) Giao diện tự thử lại khi máy chủ đang khởi động | Frontend | Trung bình — Claude |

## Ngoài phạm vi
* Nâng gói Render trả phí (phương án A) — để sau nếu B chưa đủ.
* Tìm kiếm bằng câu tự nhiên / chat AI dùng Gemini đã có đường dự phòng không AI → không sửa ở Epic này.
* Bổ sung / sửa chức năng Khách hàng (Leads) — chờ danh sách yêu cầu cụ thể từ người dùng.

## Định nghĩa hoàn thành Epic
* [ ] Sau 24 giờ cấu hình 26.1: log Render **không còn** dòng "Đang dừng máy chủ..." do không có request.
* [ ] Dán tin khi Gemini quá tải / hết hạn mức → thông báo rõ nguyên nhân trong ≤ 25 giây, không còn "Lỗi máy chủ nội bộ".
* [ ] `npm test` + `npm run build` (backend, frontend) đạt; file ≤ 300 dòng; comment tiếng Việt.
