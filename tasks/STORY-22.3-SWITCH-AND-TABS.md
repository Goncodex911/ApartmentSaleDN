# STORY 22.3: Công Tắc & Tab — Switch, Tabs (Switch & Tabs)

**Bối cảnh:** `docs/stories/EPIC_22_SHADCN_UI_STANDARDIZATION.md` (Story 22.3).
Đã kiểm tra:
* Công tắc tự viết `role="switch"`: `pages/AdminSettingsPage.tsx` (Story 21.6), `components/admin/TelegramSourcesSection.tsx` (bật / tạm dừng nhóm).
* Tab tự viết `role="tablist"`: `components/admin/AdminListControls.tsx`, `admin/telegram/ScrapeSetupCard.tsx`, `admin/telegram/TelegramConnectCard.tsx`, `pages/AdminUserDetailPage.tsx`, `pages/LoginPage.tsx`, `pages/SubmissionsPage.tsx`.
* Có sẵn `components/shadcn/switch.tsx`, `components/shadcn/tabs.tsx`.

**Độ khó:** Dễ (thay thế cơ học, không đổi logic) — **giao Antigravity**, Claude rà diff + build.

---

## 1. Mô tả Story
* **Là một:** Quản lý / Admin.
* **Tôi muốn:** Công tắc và tab nhất quán, dùng được bằng bàn phím và trình đọc màn hình.
* **Để:** Thao tác cấu hình chính xác, giao diện đồng bộ.

## 2. Tiền điều kiện
* Story 22.1 đã xong.

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Switch
* **Then** mọi công tắc `role="switch"` tự viết đổi sang `Switch` của shadcn, có `<label>` / `aria-label` rõ; cả dòng bấm được, cao ≥ 44px; `disabled` khi đang lưu; giữ nguyên hàm gọi khi đổi.

### AC2 — Tabs
* **Then** 6 file tab đổi sang `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent` (hoặc chỉ `TabsList` + `TabsTrigger` nếu nội dung đang render theo state riêng), `value` / `onValueChange` nối vào state hiện có; mỗi tab cao ≥ 44px trên điện thoại.
* **And** giữ nguyên tên tab, thứ tự, tab mặc định và mọi logic khi đổi tab.

### AC3 — Không đổi gì khác
* **Then** không đổi API, dữ liệu; build đạt.

## 4. Phạm vi Kỹ thuật
* **Sửa** 8 file ở phần Bối cảnh; import `@/components/shadcn/switch`, `@/components/shadcn/tabs`.
* Không sửa file trong `components/shadcn/` (nếu cần chiều cao 44px thì truyền `className`).

## 5. Kiểm thử & DoD
* [ ] `npm run build` đạt.
* [ ] Thử tay: bật / tắt nhắc căn thiếu thông tin; chuyển tab ở trang Đăng nhập và Tin CTV bằng chuột và phím ← →.
* [ ] Không `console.log`, không import thừa; Claude rà diff của Antigravity trước khi báo cáo.
