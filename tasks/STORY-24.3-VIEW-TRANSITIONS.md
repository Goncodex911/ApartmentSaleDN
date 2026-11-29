# STORY 24.3: Chuyển Trang Mượt Bằng View Transitions (Page & Shared-Element Transitions)

**Bối cảnh:** `docs/stories/EPIC_24_MODERN_UI_MOTION_UPGRADE.md` (Story 24.3). Phương án A — dùng **View Transitions API** của trình duyệt, không thư viện.
Đã kiểm tra:
* `react-router-dom ^7.1.3` — hỗ trợ `navigate(to, { viewTransition: true })` và `<Link / NavLink viewTransition>`.
* Điều hướng chính: `BottomNav` (`NavLink`), `Navbar`, nút bản đồ ↔ Bảng hàng (`ListingsHeader` → `/map`, `MapPage` → `/apartments`), thông báo (`NotificationBell` → `navigate`).
* Chi tiết căn là **hộp** (`ApartmentDetailModal`) mở bằng state, không phải route; ảnh lớn: `<img className="w-full aspect-[4/3] …">` (dòng ~106); ảnh thẻ: `CardPhotoCarousel`.

**Độ khó:** Trung bình — **Claude làm**.

---

## 1. Mô tả Story
* **Là một:** CTV / Quản lý.
* **Tôi muốn:** Chuyển trang mượt, có hướng rõ ràng; chạm thẻ căn thì ảnh "phóng" thành trang chi tiết.
* **Để:** App có cảm giác như app gốc, biết mình đang đi sâu vào đâu.

## 2. Tiền điều kiện
* Story 24.1 (token `--dur-slow`, `--ease-spring`).

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Chuyển trang cùng cấp (menu đáy, thanh trên)
* **When** chuyển giữa Bảng hàng / Khách hàng / Duyệt tin / Tài khoản…
* **Then** nội dung **mờ chéo** ≤ `--dur-base`; thanh trên và menu đáy **đứng yên** (đặt `view-transition-name` riêng, không mờ theo).

### AC2 — Đi sâu / quay lại (Bảng hàng ↔ Bản đồ)
* **When** bấm icon bản đồ → `/map`
* **Then** trang mới **trượt vào từ phải** (dịch ≤ 24px + mờ), quay lại thì **trượt ra về phải** — đi đường nào về đường đó (dùng thuộc tính `data-nav-direction` trên `<html>` để CSS chọn chiều).

### AC3 — Thẻ căn "phóng" thành chi tiết (phần tử dùng chung)
* **When** chạm thẻ căn ở Bảng hàng
* **Then** ảnh đầu tiên của thẻ và ảnh lớn của hộp chi tiết dùng chung `view-transition-name` (đặt **chỉ cho thẻ được chạm**, theo mã căn) → ảnh phóng từ vị trí thẻ thành ảnh chi tiết; đóng hộp → thu về thẻ (nếu thẻ còn trên màn hình).
* **And** mở / đóng hộp gọi `document.startViewTransition` quanh việc đổi state (bọc `flushSync`); trình duyệt không hỗ trợ → mở / đóng như hiện tại.

### AC4 — Giảm chuyển động & an toàn
* **Then** `prefers-reduced-motion` → bỏ trượt / phóng, chỉ mờ chéo ≤ 150ms (hoặc chuyển ngay).
* **And** không chặn thao tác: chuyển trang đang chạy mà bấm tiếp → chuyển ngay sang đích mới (`skipTransition`).
* **And** trang mở từ link ngoài / tải lại → không có hiệu ứng (chỉ khi điều hướng trong app).

## 4. Phạm vi Kỹ thuật
* **Tạo** `frontend/src/utils/viewTransition.ts`: `withViewTransition(update, direction?)` (kiểm tra hỗ trợ + giảm chuyển động + đặt `data-nav-direction`).
* **Sửa** `index.css`: `::view-transition-old/new(root)` (mờ chéo), quy tắc trượt theo `data-nav-direction`, `view-transition-name` cho thanh trên / menu đáy (`app-header`, `app-nav`), nhóm ảnh căn (`apartment-photo`), khối `prefers-reduced-motion`.
* **Sửa** `BottomNav.tsx`, `Navbar.tsx` (`viewTransition`), `ListingsHeader` / `ApartmentsPage` / `MapPage` (điều hướng bản đồ có hướng), `ApartmentCard.tsx` + `CardPhotoCarousel.tsx` (đặt tên chuyển cảnh cho ảnh thẻ được chạm), `ApartmentDetailModal.tsx` (ảnh lớn), `ApartmentsPage.tsx` (`openApartment` / đóng bọc chuyển cảnh).
* Không cài package.

## 5. Kiểm thử & DoD
* [ ] `npm run build` + `npm test` (frontend) đạt.
* [ ] Thử thật: Chrome Android + Safari iOS mới (có hiệu ứng), Firefox / trình duyệt cũ (không lỗi, chuyển ngay); bật "Giảm chuyển động".
* [ ] Lighthouse theo 24.10: CLS không tăng.
* [ ] File ≤ 300 dòng, không `console.log`.
