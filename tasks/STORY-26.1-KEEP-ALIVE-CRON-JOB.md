# STORY 26.1: Giữ Máy Chủ Thức Bằng cron-job.org (Keep-Alive Pinger)

**Bối cảnh:** `docs/stories/EPIC_26_SYSTEM_STABILITY.md` (mục 1).
**Độ khó:** Dễ — **Project Owner tự cấu hình** theo hướng dẫn; Claude viết tài liệu + chỉnh workflow.

---

## 1. Mô tả Story
* **Là một:** Quản lý / CTV mở app bất kỳ lúc nào trong ngày.
* **Tôi muốn:** App mở ra là có dữ liệu ngay, bot Telegram luôn nhận tin.
* **Để:** Không phải chờ 20–60 giây hoặc gặp lỗi "không tải được" vì máy chủ Render đang ngủ.

## 2. Tiền điều kiện
* Backend chạy tại `https://roommaster-api-0keh.onrender.com`, có `GET /api/v1/health` (không cần đăng nhập, không đụng DB).
* Render gói miễn phí: ngủ sau 15 phút không có request; 750 giờ chạy / tháng / workspace (1 service chạy cả tháng ≈ 744 giờ — **đủ nếu workspace chỉ có 1 service**).

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Gọi định kỳ đúng giờ
* **Given** tài khoản cron-job.org miễn phí
* **When** tạo job gọi `https://roommaster-api-0keh.onrender.com/api/v1/health` **mỗi 5 phút**, cả ngày, timeout 30 giây
* **Then** tab History của job cho thấy lượt gọi đều đặn, HTTP 200.

### AC2 — Máy chủ không còn ngủ
* **Given** đã chạy job 24 giờ
* **Then** Render → Logs **không** còn cặp "[Server] Đang dừng máy chủ..." / "Kết nối thành công" do không có request (chỉ còn khi deploy).

### AC3 — Báo khi máy chủ chết
* **When** job lỗi liên tiếp (cron-job.org: "Notify on failure")
* **Then** Project Owner nhận email.

### AC4 — Workflow GitHub cũ
* **Then** `keep-render-awake.yml` giữ lại làm **dự phòng** nhưng sửa chú thích: ghi rõ GitHub hay chạy trễ hàng giờ, nguồn chính là cron-job.org; đổi lịch 30 phút để không tốn lượt vô ích.

## 4. Phạm vi Kỹ thuật
* **Sửa** `docs/DEPLOY_RENDER_NETLIFY.md`: thêm mục "Giữ máy chủ thức" — từng bước tạo job cron-job.org (đăng ký, Create cronjob, URL, Every 5 minutes, bật Notify on failure, Save) + cách kiểm tra AC2.
* **Sửa** `.github/workflows/keep-render-awake.yml` (chú thích + cron `*/30`).
* Không thêm biến môi trường, không lưu thông tin tài khoản cron-job.org trong repo.

## 5. Kiểm thử & DoD
* [ ] Project Owner tạo job, chụp History có HTTP 200.
* [ ] Sau 24 giờ kiểm tra log Render theo AC2.
