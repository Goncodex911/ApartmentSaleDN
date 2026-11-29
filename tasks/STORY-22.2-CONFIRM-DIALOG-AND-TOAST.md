# STORY 22.2: Hộp Xác Nhận & Thông Báo — AlertDialog + sonner (Confirm Dialog & Toast)

**Bối cảnh:** `docs/stories/EPIC_22_SHADCN_UI_STANDARDIZATION.md` (Story 22.2).
Đã kiểm tra — **8 chỗ `window.confirm`**:
`components/admin/ModerationCard.tsx:112` (giá quá thấp), `admin/telegram/TelegramConnectCard.tsx:25` (hủy kết nối), `admin/TelegramSourcesSection.tsx:77` (xóa nhóm), `apartment/MergeResultCard.tsx:59, 69` (tách / gộp), `leads/LeadDetailModal.tsx:66` (xóa khách), `pages/ApartmentsPage.tsx:114` (xóa căn), `pages/SubmissionsPage.tsx:105` (rút tin).
**7 chỗ `alert()`**: `apartment/ApartmentModal.tsx:119`, `apartment/LeaseSection.tsx:39`, `apartment/ListingHealthSection.tsx:41`, `apartment/StatusBadge.tsx:75`, `pages/ApartmentsPage.tsx:48, 82, 120`.
* Có sẵn `components/shadcn/alert-dialog.tsx`, `components/shadcn/sonner.tsx` (`Toaster`, dùng `useTheme` của `next-themes` — chạy được không cần Provider).

**Độ khó:** Trung bình (hộp thoại bất đồng bộ, 12 file) — **Claude làm**.

---

## 1. Mô tả Story
* **Là một:** CTV / Quản lý dùng điện thoại.
* **Tôi muốn:** Hộp xác nhận và thông báo đẹp, chữ to, đúng màu app thay cho hộp mặc định của trình duyệt.
* **Để:** Đọc rõ, bấm đúng, không xóa nhầm.

## 2. Tiền điều kiện
* Story 22.1 đã xong (dùng `Button` mới trong hộp thoại).

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — `useConfirm()`
* **Given** gọi `const ok = await confirm({ title, description?, confirmText?, tone? })`
* **Then** mở 1 `AlertDialog` dùng chung (render 1 lần ở `AppShell`), trả `true` khi bấm xác nhận, `false` khi Hủy / Esc / bấm nền.
* **And** `tone: 'danger'` → nút xác nhận đỏ; focus mặc định vào **Hủy**; nút cao ≥ 44px; trên điện thoại 2 nút xếp dọc, nút chính ở dưới (dễ với ngón cái).

### AC2 — Thay 8 chỗ `window.confirm`
* **Then** mỗi chỗ chuyển sang `await confirm(...)` với tiêu đề ngắn + mô tả là câu hỏi cũ; hành động xóa / rút / hủy kết nối dùng `tone: 'danger'`.
* **And** các nút đang viết `onClick={() => window.confirm(...) && action()}` chuyển thành hàm `async` tương đương.

### AC3 — Toast thay `alert()`
* **Then** `<Toaster position="top-center" richColors closeButton />` ở `AppShell` (không che menu đáy điện thoại); 7 chỗ `alert()` → `toast.error(...)` (lỗi), `toast.warning(...)` (Story 20.5: link Maps không đọc được; giới hạn 4 căn / lộ trình).

### AC4 — Sạch
* **Then** `grep` không còn `window.confirm(` / `alert(` trong `frontend/src` (trừ thư mục `shadcn`).

## 4. Phạm vi Kỹ thuật
* **Tạo** `frontend/src/hooks/useConfirm.tsx` (context + provider nhỏ + hook) — hoặc component `ConfirmProvider` trong `components/layout/`.
* **Sửa** `components/layout/AppShell.tsx` (bọc Provider, gắn `Toaster`) và 12 file ở phần Bối cảnh.
* Không cài package.

## 5. Kiểm thử & DoD
* [ ] `npm run build` đạt; `grep` AC4 sạch.
* [ ] Thử tay: xóa căn → hộp đỏ, Hủy không xóa; lỗi lưu hợp đồng → toast đỏ; thêm căn thứ 5 vào lộ trình → toast cảnh báo.
* [ ] File ≤ 300 dòng, không `console.log`.
