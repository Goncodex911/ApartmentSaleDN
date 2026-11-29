# STORY 24.6: Hộp Chi Tiết Căn & Form Căn Mở / Đóng Bằng Lò Xo, Vuốt Xuống Để Đóng (Spring Modals)

**Bối cảnh:** `docs/stories/EPIC_24_MODERN_UI_MOTION_UPGRADE.md` (Story 24.6).
Đã kiểm tra:
* `BottomSheet` + `hooks/useSheetDrag.ts` (158 dòng) **đã có** lò xo (`animateSpring`), giữ vận tốc khi thả, chiếu quán tính (`PROJECTION_MS`), đàn hồi ở mép (`rubberband`), vuốt nhanh để đóng (`FLICK_VELOCITY`) — Story 12.3.
* `ApartmentDetailModal` (chi tiết căn) và `ApartmentModal` (form thêm / sửa) là hộp `fixed inset-0` toàn màn hình trên điện thoại — **hiện / tắt tức thì**, không vuốt đóng được.

**Độ khó:** Trung bình (tái dùng hook có sẵn, xử lý nội dung cuộn bên trong) — **Claude làm**.

---

## 1. Mô tả Story
* **Là một:** CTV / Quản lý dùng điện thoại.
* **Tôi muốn:** Chi tiết căn và form căn trượt lên mượt khi mở, vuốt xuống là đóng như app iOS.
* **Để:** Thao tác một tay nhanh hơn, cảm giác tự nhiên.

## 2. Tiền điều kiện
* Story 24.1, 24.3 (chuyển cảnh ảnh thẻ → chi tiết phải phối hợp được với trượt lên).

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Mở / đóng bằng lò xo (điện thoại)
* **When** mở chi tiết căn / form căn
* **Then** hộp trượt lên từ dưới bằng lò xo không nảy (cùng `animateSpring` của `useSheetDrag`), nền phía sau tối dần; đóng (nút X / Esc / sau khi lưu) → trượt xuống rồi mới gỡ khỏi DOM.
* **And** máy tính: giữ hộp giữa màn hình, chỉ `scale-in` + mờ (`--dur-base`).

### AC2 — Vuốt xuống để đóng
* **When** kéo thanh nắm / phần đầu hộp xuống (hoặc kéo nội dung khi nội dung đã cuộn lên đầu)
* **Then** hộp bám ngón tay 1:1; thả tay: vượt ngưỡng hoặc vuốt nhanh → đóng theo đúng vận tốc ngón tay; chưa đủ → bật về bằng lò xo; kéo lên quá mép → đàn hồi.
* **And** form căn đang có thay đổi chưa lưu → vuốt đóng hỏi xác nhận (`useConfirm`, Story 22.2) thay vì mất dữ liệu.

### AC3 — Ngắt được giữa chừng
* **Then** hộp đang trượt (mở / đóng) mà chạm vào → dừng tại chỗ, bám ngón tay ngay (không đợi hiệu ứng xong).

### AC4 — Phối hợp & giảm chuyển động
* **Then** khi có chuyển cảnh ảnh thẻ → chi tiết (24.3) thì ảnh phóng lên, phần còn lại của hộp mờ vào (không trượt chồng 2 hiệu ứng).
* **And** `prefers-reduced-motion` → mở / đóng bằng mờ ≤ 150ms, vẫn vuốt đóng được (không quán tính).

## 4. Phạm vi Kỹ thuật
* **Sửa** `hooks/useSheetDrag.ts` (tùy chọn chế độ toàn màn hình: 1 nấc 100%, vùng kéo = thanh nắm + nội dung khi `scrollTop === 0`) — giữ API cũ cho `BottomSheet`.
* **Sửa** `components/apartment/ApartmentDetailModal.tsx`, `ApartmentModal.tsx` (thêm thanh nắm, nối hook, đóng có hiệu ứng; `ApartmentModal` giữ ≤ 300 dòng — tách khung hộp thành `components/layout/SheetModal.tsx` dùng chung nếu cần).
* Không cài package.

## 5. Kiểm thử & DoD
* [ ] `npm run build` + `npm test` đạt.
* [ ] Thử thật trên iPhone + Android: mở chi tiết (trượt lên), vuốt đóng nhanh / chậm, kéo khi nội dung đang cuộn giữa chừng (phải cuộn, không đóng), form có thay đổi → hỏi xác nhận.
* [ ] File ≤ 300 dòng, không `console.log`.
