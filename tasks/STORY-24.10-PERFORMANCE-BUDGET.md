# STORY 24.10: Ngân Sách Hiệu Năng — Đo Web Vitals Trước / Sau (Performance Budget)

**Bối cảnh:** `docs/stories/EPIC_24_MODERN_UI_MOTION_UPGRADE.md` (Story 24.10). Làm **ngay sau 24.1** để có số liệu mốc, đo lại cuối mỗi giai đoạn.
Đã kiểm tra: bundle chính `dist/assets/index-*.js` hiện **~629 KB** (chưa nén) sau Epic 23; trang ít dùng đã tải lười (Story 19.11); chưa có số đo Web Vitals lưu lại.

**Độ khó:** Dễ — **Claude làm** (cần đọc / so sánh số liệu).

---

## 1. Mô tả Story
* **Là một:** Project Owner.
* **Tôi muốn:** Biết các hiệu ứng mới không làm app chậm đi trên điện thoại.
* **Để:** CTV dùng 4G vẫn mở app nhanh và thao tác mượt.

## 2. Tiền điều kiện
* Story 24.1 đã xong.

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Đo mốc
* **Then** đo bản build production (chạy `vite preview` cục bộ) bằng Lighthouse chế độ **Mobile** (giả lập 4G chậm + CPU 4x) cho 3 trang: Đăng nhập, Bảng hàng (đã đăng nhập), Bản đồ. Ghi LCP, CLS, TBT (đại diện INP), điểm Performance, và kích thước JS chính (nén gzip).
* **And** lưu kết quả vào `docs/perf/BASELINE_EPIC24.md` (bảng số liệu + ngày đo + cách đo để lặp lại).

### AC2 — Ngân sách
* **Then** tài liệu ghi ngân sách cho Epic 24: **LCP ≤ 2.5s, CLS ≤ 0.1, TBT không tăng quá 10% so với mốc, JS chính không tăng quá 5 KB gzip**; không animate `width / height / top / left` (chỉ `transform` / `opacity`).

### AC3 — Kiểm tra cuối giai đoạn
* **Then** cuối GĐ1, GĐ2, GĐ3 đo lại cùng cách, thêm cột vào bảng; vượt ngân sách → ghi nguyên nhân + đề xuất sửa trước khi làm giai đoạn tiếp.

### AC4 — Kiểm tra tay
* **Then** danh sách kiểm tra thủ công trên 1 Android tầm trung + 1 iPhone: cuộn Bảng hàng 30 thẻ không giật, mở / đóng chi tiết căn, chuyển Bảng hàng ↔ Bản đồ, bật "Giảm chuyển động".

## 4. Phạm vi Kỹ thuật
* **Tạo** `docs/perf/BASELINE_EPIC24.md`.
* Dùng Lighthouse (Chrome DevTools hoặc `npx lighthouse`), `vite build` báo kích thước gzip; **không** thêm thư viện đo vào app (không gửi dữ liệu ra ngoài).
* Không đổi code ứng dụng.

## 5. Kiểm thử & DoD
* [ ] Bảng số liệu mốc có đủ 3 trang × 5 chỉ số, ghi rõ cách đo.
* [ ] Ngân sách được Project Owner xác nhận.
