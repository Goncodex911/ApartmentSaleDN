# STORY 28.1: Nâng Cấp Giao Diện Trang Khách Hàng & Form Thêm / Sửa Khách

**Bối cảnh:** Người dùng đánh giá trang Khách hàng và form Thêm khách (sau Epic 27) chưa đạt yêu cầu. Rà soát bằng `/apple-design` + `/ui-ux-pro-max`.
**Độ khó:** Trung bình — **Claude làm**. Thuần frontend, **không đổi API / backend**, **không cài gói mới** (chỉ dùng component shadcn đã có trong `components/shadcn/`).
**Ưu tiên:** P1.

---

## 1. Mô tả Story
* **Là một:** CTV dùng điện thoại để chăm sóc khách và dẫn khách xem phòng.
* **Tôi muốn:** Trang Khách hàng dễ nhìn, thao tác 1 chạm (đổi giai đoạn, gọi, sửa) và form thêm khách rõ ràng, có nhãn, báo lỗi ngay.
* **Để:** Làm việc nhanh ngoài thực địa, không bỏ sót khách, không nhập sai.

## 2. Tiền điều kiện
* Epic 27 đã merge: `LeadsPage` (tab Kanban | Lịch hẹn, ô tìm, dải "Hôm nay"), `LeadCard`, `LeadDetailModal` (Sửa thông tin, lịch hẹn), `LeadFormModal` (thêm + sửa), `AppointmentCard/List/Fields`, `LeadMatchesSection`.
* Component sẵn có: shadcn `tabs`, `dropdown-menu`, `radio-group`, `collapsible`, `label`, `separator`, `switch`, `tooltip`; `ui/Button`, `ui/Badge`, `ui/Input`, `ui/EmptyState`, `layout/BottomSheet`.

### Kết quả rà soát (lỗi cần sửa)
| Nhóm | Hiện trạng |
|---|---|
| Truy cập | Form chỉ có placeholder ("Tên khách *"), không `<label>`; thẻ khách là `div` bấm được (không dùng bàn phím, không viền focus) |
| Vùng chạm | Nút giai đoạn trong chi tiết khách ~28px; nút "Thử lại", "Hủy liên kết" < 44px |
| Cỡ chữ | Nhiều chỗ 10px (giờ ghi chú, huy hiệu AI) và 12px |
| Điện thoại | Kanban cuộn ngang 1 cột / màn; kéo-thả HTML5 không chạy trên cảm ứng → đổi giai đoạn phải mở từng khách |
| Bố cục | Đầu trang chồng 4 tầng (tiêu đề, dải hôm nay, tab, ô tìm) |
| Phản hồi | SĐT sai chỉ báo sau khi bấm Lưu |

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Đầu trang gọn, dính, nền mờ
* **Given** CTV mở `/leads`
* **Then** đầu trang dính (`sticky`), nền mờ `backdrop-blur` + nền trắng ≥ 80% (đủ tương phản), gồm: tiêu đề + số khách + nút **Thêm khách**; ô tìm có icon kính lúp (16px chữ, không tự phóng to trên iPhone); nút gạt `Kanban | Lịch hẹn` (shadcn Tabs).
* **And** dải "Hôm nay: N lịch hẹn" thu thành 1 nút nhỏ cạnh tab Lịch hẹn (huy hiệu số) thay vì 1 tầng riêng.
* **And** `prefers-reduced-transparency` → nền đặc, bỏ blur.

### AC2 — Điện thoại: tab giai đoạn + danh sách dọc
* **Given** màn < 768px
* **Then** hàng tab giai đoạn cuộn ngang `Mới 3 · Tư vấn 5 · Hẹn xem 2 · Đã cọc 1 · Hủy 0` (shadcn Tabs, vùng chạm 44px, nhớ trên URL `?stage=`), bên dưới danh sách khách của giai đoạn đó.
* **And** màn ≥ 768px giữ Kanban nhiều cột + kéo-thả như cũ.
* **And** trạng thái: skeleton khi tải, lỗi + nút Thử lại, trống theo từng giai đoạn ("Chưa có khách ở giai đoạn này"), không khớp tìm kiếm ("Không tìm thấy khách khớp 'xyz'").

### AC3 — Thẻ khách
* **Then** thẻ là `<button>` thật (Tab + Enter mở được, viền focus rõ), gồm: avatar chữ cái đầu (màu theo giai đoạn), tên 16px đậm, SĐT, thời gian hoạt động gần nhất ("2 giờ trước"), tóm tắt nhu cầu 14px, huy hiệu lịch hẹn / AI (≥ 12px, có icon, không chỉ dựa vào màu).
* **And** nút `⋯` (shadcn DropdownMenu, 44px) → **Chuyển giai đoạn** 1 chạm; giai đoạn cần nhập thêm (Hẹn xem / Đã cọc / Hủy) mở chi tiết khách như kéo-thả hiện nay; kèm **Gọi**, **Sửa thông tin**.
* **And** phản hồi khi chạm ngay lúc nhấn (`active:scale-[0.98]`, 100ms), không đổi bố cục khi hover.

### AC4 — Chi tiết khách
* **Then** phần đầu: avatar + tên + nhãn giai đoạn + nút Sửa (icon, có `aria-label`); hàng nút **Gọi** / **Zalo** (44px).
* **And** giai đoạn chọn bằng shadcn RadioGroup dạng ô (5 ô, mỗi ô ≥ 44px, chữ 14px), các khối ngăn bằng Separator, tiêu đề khối 13–14px.
* **And** ghi chú dạng dòng thời gian (giờ ≥ 12px), ghi chú hệ thống phân biệt bằng icon + màu.
* **And** "Xóa khách" là nút danger ghost ở cuối, vẫn hỏi xác nhận.

### AC5 — Form Thêm / Sửa khách
* **Then** mọi ô có `<Label>` (shadcn) gắn `htmlFor`; nhóm **Liên hệ** (Tên *, SĐT) và **Nhu cầu** (Khu vực, Ngân sách, Số phòng ngủ); "Thêm tiêu chí" dùng shadcn Collapsible (giữ nguyên các trường).
* **And** đơn vị tiền `Triệu đ | USD` dùng shadcn RadioGroup dạng nút gạt.
* **And** SĐT sai định dạng → báo lỗi ngay dưới ô khi rời ô (`aria-invalid`, `aria-describedby`); tên trống → nút Lưu khóa.
* **And** nút Lưu ghim đáy (đã có), có trạng thái đang lưu.

### AC6 — Chuyển động & truy cập
* **Then** chuyển tab / giai đoạn: mờ dần 150–200ms; nhấn: thu nhỏ 0.98 trong 100ms; không dùng thư viện animation mới.
* **And** `prefers-reduced-motion` → bỏ thu nhỏ / trượt, chỉ đổi tức thì hoặc mờ dần.
* **And** tương phản chữ ≥ 4.5:1 (chữ phụ tối thiểu `slate-600`), không emoji làm icon, mọi phần tử bấm được có `cursor-pointer`.

### AC7 — Đổi trạng thái căn 1 chạm hoặc kéo chọn (bổ sung theo yêu cầu)
* **Hiện trạng:** `StatusBadge` trong chi tiết căn (Quản lý / Admin) là nút → mở popover → chọn mục = 2 lần chạm, popover nhỏ, dấu ✓ là ký tự.
* **Then** thay bằng **thanh trượt chọn trạng thái** 4 ô luôn hiện: `Trống | Sắp trống | Đã cọc | Đã thuê` (màu lấy từ `STATUS_STYLE`, mỗi ô ≥ 44px), có "con trượt" nền màu nằm dưới ô đang chọn:
  * **Chạm 1 lần** vào ô nào → đổi ngay sang trạng thái đó (không mở menu).
  * **Kéo** con trượt bằng ngón tay / chuột → bám tay 1:1 (Pointer Events + `setPointerCapture`), thả tay → trượt vào ô gần nhất theo **quán tính** (tính điểm dừng dự kiến từ vận tốc khi thả), rồi đổi trạng thái.
  * Con trượt di chuyển bằng chuyển động lò xo không nảy (CSS `transition` ~250ms `cubic-bezier` dạng spring, bắt đầu từ vị trí hiện tại nên ngắt giữa chừng được); `prefers-reduced-motion` → nhảy thẳng, không trượt.
* **And** giữ quy tắc nghiệp vụ cũ: **Sắp trống** → hiện ngay ô chọn ngày dự kiến bên dưới (bắt buộc) + nút Xác nhận; **Đã thuê** → mở bảng nhập hợp đồng (Story 11.5, Bỏ qua được). Hủy giữa chừng → con trượt quay về trạng thái cũ.
* **And** chống bấm nhầm: sau khi đổi, toast "Đã đổi sang Đã cọc" kèm nút **Hoàn tác** (5 giây) → trả về trạng thái + ngày trống cũ.
* **And** đang lưu: thanh mờ nhẹ + khóa thao tác; lỗi → toast lỗi, con trượt quay về trạng thái cũ.
* **And** truy cập: `role="radiogroup"`, mỗi ô `role="radio"` + `aria-checked`; phím ← → đổi ô; CTV (không có quyền) chỉ thấy nhãn trạng thái tĩnh như hiện nay.
* **Không chọn** kiểu "chạm để xoay vòng sang trạng thái kế tiếp": 4 trạng thái → muốn lùi 1 bước phải chạm 3 lần, dễ đổi nhầm và gửi nhiều lần cập nhật / thông báo realtime.

## 4. Phạm vi Kỹ thuật
* **AC7:** viết lại `components/apartment/StatusBadge.tsx` (giữ nguyên props để `ApartmentDetailModal` không phải sửa); tách hàm thuần `nearestSegment(position, velocity, segmentWidth, count)` vào `utils/statusSlider.ts` + test; không đổi API `PATCH /apartments/:id/status`.
* **Sửa:** `pages/LeadsPage.tsx` (tách `components/leads/LeadsHeader.tsx`, `LeadStageList.tsx` cho chế độ điện thoại; Kanban giữ ở `LeadKanban.tsx` nếu `LeadsPage` > 250 dòng), `components/leads/LeadCard.tsx`, `LeadDetailModal.tsx` (tách `LeadStagePicker.tsx`, `LeadNotes.tsx` nếu > 250 dòng), `LeadFormModal.tsx`, `leadStages.ts` (màu avatar, hàm "x giờ trước").
* **Có thể chỉnh nhẹ:** `AppointmentCard.tsx`, `AppointmentFields.tsx`, `LeadMatchesSection.tsx`, `DepositApartmentPicker.tsx` (cỡ chữ, vùng chạm cho đồng bộ).
* **Không đổi:** API, backend, logic lịch hẹn / báo thức Epic 27.
* **Test:** `frontend/tests/leadStages.test.ts` — hàm "x giờ trước", chữ cái avatar, lọc theo giai đoạn + từ khóa (hàm thuần).

## 5. Kiểm thử & DoD
* [ ] Điện thoại 375px: không cuộn ngang trang, đổi giai đoạn qua tab, đổi giai đoạn khách qua menu `⋯` không cần mở chi tiết.
* [ ] Máy tính ≥ 768px: Kanban + kéo-thả vẫn chạy.
* [ ] Bàn phím: Tab tới thẻ khách, Enter mở chi tiết; form đọc được nhãn bằng trình đọc màn hình.
* [ ] SĐT sai báo lỗi khi rời ô; vùng chạm ≥ 44px; chữ ≥ 12px ở mọi chỗ.
* [ ] `prefers-reduced-motion` / `prefers-reduced-transparency` được tôn trọng.
* [ ] Chi tiết căn (Quản lý): chạm 1 lần đổi trạng thái; kéo con trượt rồi thả → vào đúng ô; Sắp trống hỏi ngày, Đã thuê mở hợp đồng; Hoàn tác trả về trạng thái cũ.
* [ ] `npm test` + `npm run build` đạt; bundle chính không tăng quá 2KB; file ≤ 300 dòng; comment tiếng Việt.
