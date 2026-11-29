# EPIC-22: Chuẩn Hóa Giao Diện Bằng shadcn/ui (shadcn/ui UI Standardization)

## Mục tiêu
Project Owner đã cài shadcn/ui (commit `9e559c9`: style new-york, 16 component trong `frontend/src/components/shadcn/`, token màu theo brand `#4f46e5`, alias `@/`). Epic này **dùng shadcn để tối ưu giao diện** theo hướng làm dần, không đập đi xây lại:
1. Bộ thành phần dùng chung hiện có (`components/ui/*`, Story 12.1) chạy bên trong bằng shadcn — **giữ nguyên API** để 36+ file không phải sửa.
2. Thay các mẫu giao diện tự chế kém trên điện thoại: hộp `window.confirm` / `alert()` của trình duyệt, công tắc, tab, menu chia sẻ, bảng tự viết.

**Tiêu chí thành công:**
* Không còn `window.confirm` / `alert()` trong `frontend/src`.
* Mọi hộp xác nhận, thông báo, công tắc, tab, menu dùng chung 1 bộ shadcn — nhất quán, đọc được bằng trình đọc màn hình (Radix).
* Không giảm trải nghiệm điện thoại: vùng bấm ≥ 44px, chữ ô nhập ≥ 16px, tôn trọng `prefers-reduced-motion`.

---

## Hiện trạng (đối chiếu code 29/11/2026, nhánh `feat/epic-22-shadcn-ui` @ 9e559c9)

| Mẫu giao diện | Số chỗ | Vị trí |
| :--- | :---: | :--- |
| `window.confirm` | 8 | `ModerationCard`, `TelegramConnectCard`, `TelegramSourcesSection`, `MergeResultCard` (2), `LeadDetailModal`, `ApartmentsPage`, `SubmissionsPage` |
| `alert()` | 7 | `ApartmentModal`, `LeaseSection`, `ListingHealthSection`, `StatusBadge`, `ApartmentsPage` (3) |
| Công tắc tự viết `role="switch"` | 3 | `AdminSettingsPage`, `TelegramSourcesSection` |
| Tab tự viết `role="tablist"` | 6 file | `AdminListControls`, `ScrapeSetupCard`, `TelegramConnectCard`, `AdminUserDetailPage`, `LoginPage`, `SubmissionsPage` |
| Menu chia sẻ tự viết | 1 | `MultiChannelSharePopover.tsx` (222 dòng, từng bị cắt khuất — Story 19.8) |
| Bảng `<table>` | 2 | `CompareSheet`, `AdminAuditLogsPage` |
| Bộ thành phần dùng chung | 6 file | `components/ui/` — `Button` (36 file dùng), `Badge` (9), `Input`/`Select` (3), `Skeleton` (19), `EmptyState` (17), `Card` |

**Giữ nguyên, không thay bằng shadcn (có lý do):**
* **`BottomSheet`** (18 file): có vuốt-để-đóng theo nguyên tắc apple-design (Story 12.3); `Dialog` của shadcn không có cử chỉ này.
* **`<select>` gốc trên điện thoại**: mở bảng chọn của hệ điều hành (to, dễ chạm); `Select` Radix kém hơn trên điện thoại → chỉ dùng shadcn `Select` nếu thật cần trên máy tính (không trong Epic này).
* **Chế độ tối**: token `.dark` đã có nhưng app đang dùng màu cứng (`slate-*`) khắp nơi → ngoài phạm vi.

---

## Danh mục User Stories

| Story | Tên | Ưu tiên | Độ khó | Người làm | Ước lượng |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **22.1** | Bộ thành phần dùng chung chạy bằng shadcn, giữ nguyên API | P0 | Trung bình | Claude | 1 ngày |
| **22.2** | Hộp xác nhận & thông báo: `AlertDialog` + `sonner` thay `confirm` / `alert` | P0 | Trung bình | Claude | 1 ngày |
| **22.3** | Công tắc & tab: `Switch`, `Tabs` | P1 | Dễ | Antigravity | 0,5 ngày |
| **22.4** | Menu chia sẻ & gợi ý: `Popover` / `DropdownMenu` / `Tooltip` | P1 | Trung bình | Claude | 1 ngày |
| **22.5** | Bảng & thu gọn: `Table`, `Collapsible` | P2 | Dễ | Antigravity | 0,5 ngày |
| **22.6** | Tìm địa điểm ngay trên bản đồ Bảng hàng & lọc căn theo bán kính (bổ sung 30/11/2026) | P1 | Trung bình | Claude | 1 ngày |

**Tổng ước lượng:** ~4 ngày. **Thứ tự:** 22.1 → 22.2 → 22.3 → 22.4 → 22.5.
**Quy tắc chung cho mọi story:** import từ `@/components/shadcn/*`, gộp class bằng `cn()` (`@/lib/utils`); giữ màu `brand-*` hiện có; mọi nút ≥ 44px trên điện thoại; không cài thêm package (đã đủ Radix + sonner).

---

## Chi tiết từng Story

### Story 22.1 — Bộ thành phần dùng chung chạy bằng shadcn, giữ nguyên API
* **AC1:** `components/ui/Button.tsx` dựng trên `shadcn/button` (Slot `asChild` được), **giữ nguyên props** `variant` (`primary | secondary | outline | ghost | danger`), `size` (`sm | md | lg`), `loading`, `icon`; giữ chiều cao 44px trên điện thoại, co 2% khi chạm, tắt khi giảm chuyển động.
* **AC2:** `Badge`, `Skeleton`, `Card` dùng biến thể / class của shadcn bên trong, giữ API; `Input`/`fieldClass` dùng token `border-input`, `ring-ring` (chữ 16px giữ nguyên).
* **AC3:** Không file nào ngoài `components/ui/` phải sửa; `npm run build` đạt; giao diện các trang chính (Bảng hàng, form thêm căn, Kiểm duyệt, Cấu hình) không vỡ bố cục.
* **Phạm vi:** `frontend/src/components/ui/*.tsx`, có thể chỉnh `components/shadcn/button.tsx` (biến thể brand).

### Story 22.2 — Hộp xác nhận & thông báo: `AlertDialog` + `sonner`
* **AC1:** Hook `useConfirm()` trả `confirm({ title, description, confirmText, tone: 'default' | 'danger' }) => Promise<boolean>`, render 1 `AlertDialog` dùng chung (đặt ở `AppShell`). Nút ≥ 44px, nút nguy hiểm màu đỏ, Esc / bấm nền = Hủy, focus vào nút Hủy khi mở (tránh xóa nhầm).
* **AC2:** Thay đủ **8** chỗ `window.confirm` bằng `await confirm(...)`, giữ nguyên nội dung câu hỏi.
* **AC3:** Gắn `<Toaster />` (`shadcn/sonner`) ở `AppShell`, vị trí trên-giữa trên điện thoại (không che menu đáy). Thay đủ **7** chỗ `alert()` bằng `toast.error` / `toast.warning` / `toast.success` phù hợp.
* **AC4:** Không còn `window.confirm(` / `alert(` trong `frontend/src` (trừ thư mục `shadcn`).
* **Phạm vi:** `hooks/useConfirm.tsx` (mới), `components/layout/AppShell.tsx`, 12 file liệt kê ở bảng hiện trạng.

### Story 22.3 — Công tắc & tab: `Switch`, `Tabs`
* **AC1:** 3 công tắc tự viết (`AdminSettingsPage`, `TelegramSourcesSection`) dùng `shadcn/switch`, giữ nhãn đọc được, vùng bấm cả dòng ≥ 44px, trạng thái `disabled` khi đang lưu.
* **AC2:** 6 file tab tự viết dùng `shadcn/tabs` (Radix: phím ← → chuyển tab, `aria-selected` tự có), giữ nguyên nội dung từng tab và state đang dùng.
* **AC3:** Không đổi logic / API; build đạt.
* **Phạm vi:** 8 file liệt kê ở bảng hiện trạng.

### Story 22.4 — Menu chia sẻ & gợi ý: `Popover` / `DropdownMenu` / `Tooltip`
* **AC1:** `MultiChannelSharePopover` dùng `shadcn/popover` (hoặc `dropdown-menu`): menu tự đặt vị trí trong khung nhìn, không bị cắt khi thẻ ở mép màn hình / trong danh sách cuộn; bấm ngoài / Esc đóng; giữ đủ chức năng chia sẻ hiện có. Mục tiêu file ≤ 150 dòng.
* **AC2:** Nút chỉ có icon trên máy tính (VD Copy tin, Tạo link, Sửa / Xóa trong chi tiết) có `Tooltip` mô tả; trên điện thoại không hiện tooltip (chạm là bấm).
* **AC3:** Build đạt; thử tay trên điện thoại: mở menu chia sẻ ở thẻ sát mép phải không bị cắt.
* **Phạm vi:** `MultiChannelSharePopover.tsx`, `CopyShareButton.tsx`, `ShareLinkButton.tsx`, `ApartmentDetailModal.tsx` (nút icon).

### Story 22.5 — Bảng & thu gọn: `Table`, `Collapsible`
* **AC1:** `AdminAuditLogsPage` và `CompareSheet` dùng `shadcn/table` (giữ cột, cuộn ngang trên điện thoại, hàng đầu cố định nếu đang có).
* **AC2:** Dòng "Có sẵn link Google Maps?" (`LocationSection.tsx`) dùng `shadcn/collapsible` (mở sẵn khi đã có link — giữ hành vi Story 21.2).
* **AC3:** Build đạt, không đổi dữ liệu.
* **Phạm vi:** `AdminAuditLogsPage.tsx`, `CompareSheet.tsx`, `LocationSection.tsx`.

---

## Rủi ro & Ghi chú
* `* { @apply border-border }` trong `index.css` đổi màu viền mặc định toàn app sang token shadcn (gần `slate-200`) — kiểm tra nhanh các viền hiện có ở 22.1.
* `AlertDialog` là hộp thoại bất đồng bộ: chỗ gọi phải `await` — kiểm tra kỹ các nút `onClick={() => window.confirm(...) && action()}` khi chuyển.
* Radix render qua portal: các thẻ đang có `filter` / `transform` (VD thẻ "vừa cọc") không còn làm lệch vị trí menu — đây là lợi ích, không phải rủi ro.

## Định nghĩa Hoàn thành Toàn Epic (DoD)
* Mọi AC đạt; `npm run build` frontend không lỗi; không cài thêm package.
* Không còn `window.confirm` / `alert(` trong `frontend/src`.
* Thử thật trên điện thoại: xóa căn → hộp xác nhận shadcn; lỗi lưu → thông báo nổi; menu chia sẻ không bị cắt; công tắc / tab dùng được bằng bàn phím.
* Story Antigravity làm đã được Claude rà diff trước khi báo cáo; mọi commit do Project Owner duyệt.
