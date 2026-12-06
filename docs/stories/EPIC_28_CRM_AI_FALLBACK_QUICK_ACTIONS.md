# EPIC 28 — Khách hàng (CRM), AI dự phòng & thao tác nhanh cho CTV / Quản lý

Gom mọi story từ 28.1 trở đi vào 1 Epic. **Story đã làm giữ nguyên mã cũ** (khớp comment trong code + commit đã push); story mới đánh số nối tiếp.

## Danh sách story (theo thứ tự)
| Mã | Story | File | Trạng thái |
|---|---|---|---|
| 28.1 | Nâng cấp giao diện trang Khách hàng & form Thêm / Sửa khách | `tasks/STORY-28.1-LEADS-UI-REDESIGN.md` | Đã xong (PR #51) |
| 28.2 | Trang riêng Thêm / Sửa khách | `tasks/STORY-28.2-LEAD-FORM-PAGE.md` | Đã xong (PR #52) |
| 29.1 | Chuyển backend sang vùng Render được Gemini hỗ trợ | `tasks/STORY-29.1-RENDER-REGION-MIGRATION.md` | Hoãn (đã có Groq dự phòng) |
| 29.2 | AI dự phòng Groq + báo đúng lỗi "chặn vùng" | `tasks/STORY-29.2-GROQ-AI-FALLBACK.md` | Đã xong (PR #53, #54) |
| 29.3 | Sức khỏe hệ thống: "Đã biết" + sửa báo lỗi nhầm CARTO | `tasks/STORY-29.3-HEALTH-INCIDENT-ACK.md` | Đã xong (PR #55) |
| 29.4 | Nhập giá nhanh, chống gõ nhầm số 0 | `tasks/STORY-29.4-FAST-PRICE-INPUT.md` | Đã xong (PR #55) |
| 30.1 | Nhấp 2 lần sửa nhanh Tiêu đề / SĐT chủ | `tasks/STORY-30.1-INLINE-EDIT-DETAIL.md` | Đã xong (PR #56, #57) |
| 30.2 | Trạng thái 1 nút (chạm 2 lần / nhấn giữ) | `tasks/STORY-30.2-STATUS-SINGLE-PILL.md` | Đã xong → **hoàn tác ở 31.2** |
| 30.3 | Hướng dẫn đặt cọc VND cho khách nước ngoài | `tasks/STORY-30.3-FOREIGN-DEPOSIT-GUIDE.md` | Đã xong (PR #56) |
| 31.1 | Nút "Gửi khách" 1 chạm (tin + toàn bộ ảnh) | `tasks/STORY-31.1-ONE-TAP-SEND-CUSTOMER.md` | Đã code, chờ PR |
| 31.2 | Trả lại thanh trượt trạng thái 4 ô | `tasks/STORY-31.2-RESTORE-STATUS-SLIDER.md` | Đã code, chờ PR |
| 31.3 | Sửa giá nhanh ngay tại chi tiết căn | `tasks/STORY-31.3-QUICK-PRICE-EDIT.md` | Đã code, chờ PR |

---

## Bối cảnh story 31.x (phản hồi người dùng 06/12/2026)
1. **Thẻ căn ở trang chính:** muốn 1 nút copy cả **nội dung + toàn bộ ảnh** của căn, rồi dán một lần vào tin nhắn với khách.
2. **Chi tiết căn:**
   - 2.1. Trạng thái: **trả lại thanh trượt 4 ô** (Trống | Sắp trống | Đã cọc | Đã thuê) như Story 28.1, bỏ kiểu 1 nút của Story 30.2.
   - 2.2. Giá: sửa nhanh ngay tại trang, không phải bấm "Sửa".

## Giới hạn kỹ thuật cần biết (mục 1)
- **Trình duyệt không cho copy nhiều ảnh cùng lúc.** Clipboard API chỉ chứa được **1 ảnh** (kèm chữ). Không có cách nào trên web để "copy 7 ảnh rồi dán 1 lần" vào Zalo / WhatsApp.
- **Cách làm được trên điện thoại:** khay **Chia sẻ** của máy (Web Share, gửi kèm file). Bấm 1 nút → khay chia sẻ mở với toàn bộ ảnh → chọn Zalo / WhatsApp / Messenger → chọn khách → gửi.
  - App đang dùng `navigator.share({ files })` cho nút "Lưu ảnh" (`DownloadPhotosButton`), nên đã chạy được trên máy CTV.
- **Chữ khi gửi kèm ảnh:** nhiều app (WhatsApp, Zalo trên iPhone) **bỏ phần chữ** khi gửi kèm ảnh. Vì vậy nội dung tin được **copy sẵn vào bộ nhớ tạm** trước; gửi ảnh xong, khách / CTV chỉ cần **dán** vào ô chat.
- **Safari (iPhone):** chỉ mở khay chia sẻ khi thao tác xảy ra ngay lúc bấm. Tải ảnh mất vài giây sẽ làm mất "lượt bấm", nên dùng **2 bước**: bấm lần 1 chuẩn bị ảnh, nút đổi thành "Gửi ngay", bấm lần 2 mở khay. Giống cách nút "Lưu ảnh" đang làm.
- **Máy tính:** không có khay chia sẻ tới Zalo PC → copy tin + tải ảnh về máy (dùng lại chức năng sẵn có), rồi kéo ảnh vào Zalo.

---

## Story 31.1 — Nút "Gửi khách" 1 chạm trên thẻ căn (tin + toàn bộ ảnh)

**As a** CTV / Quản lý xem danh sách căn trên điện thoại,
**I want** 1 nút gửi cả tin và toàn bộ ảnh của căn cho khách,
**So that** không phải bấm Copy tin, rồi Tải ảnh, rồi chọn từng ảnh trong thư viện.

**Tiêu chí chấp nhận**
- **AC1 — Có nút trên thẻ:** thẻ căn (trang chính) có nút "Gửi khách" (icon gửi, vùng bấm ≥ 44px) cạnh các nút Chia sẻ / Copy / Link hiện có.
- **AC2 — Bước 1, chuẩn bị:**
  - Bấm nút → tải toàn bộ ảnh gửi được (bỏ ảnh có SĐT nguồn cũ, tối đa 10 ảnh, cỡ vừa để gửi nhanh), có vòng xoay "Đang chuẩn bị 3/7 ảnh…".
  - Đồng thời copy nội dung tin (theo ngôn ngữ Gửi khách đã chọn, kèm link xem căn) vào bộ nhớ tạm.
- **AC3 — Bước 2, gửi:**
  - Nút đổi thành "Gửi ngay (7 ảnh)"; bấm → khay chia sẻ của máy mở với toàn bộ ảnh (và chữ nếu app nhận).
  - Toast: "Đã copy nội dung — dán vào ô chat sau khi gửi ảnh".
- **AC4 — Máy không hỗ trợ (máy tính / trình duyệt cũ):**
  - Copy tin và tải ảnh về máy (như "Tải ảnh" hiện có).
  - Toast hướng dẫn: "Đã copy tin và tải 7 ảnh — kéo ảnh vào Zalo rồi dán tin".
- **AC5 — Lỗi:**
  - Ảnh tải lỗi → bỏ qua ảnh đó và báo "Gửi được 6/7 ảnh".
  - Đóng khay chia sẻ → không báo lỗi.
  - Căn Đã thuê → nút bị mờ (giống nút Tạo link).

**Phạm vi:** `components/apartment/SendToCustomerButton.tsx` (mới, dùng lại logic tải ảnh / `navigator.share` của `DownloadPhotosButton` + soạn tin của Copy tin), `ApartmentCard.tsx`. Có thể đặt thêm ở thanh nút chi tiết căn. Không đổi backend.

---

## Story 31.2 — Trả lại thanh trượt trạng thái 4 ô (hoàn tác Story 30.2)

**As a** Quản lý, **I want** thanh trạng thái 4 ô như trước, **So that** nhìn thấy và đổi trạng thái 1 chạm như đã quen.

**Tiêu chí chấp nhận**
- **AC1:** chi tiết căn hiện lại thanh 4 ô, đúng như Story 28.1:
  - Chạm 1 ô là đổi ngay; kéo nút trượt có lò xo.
  - Sắp trống hỏi ngày; Đã thuê mở form hợp đồng.
  - Có "Hoàn tác" 5 giây.
- **AC2:** CTV vẫn chỉ thấy nhãn trạng thái, không đổi được.

**Phạm vi:**
- Khôi phục `components/apartment/StatusBadge.tsx` về bản trước Story 30.2 (commit `515f012`); `utils/statusSlider.ts` vẫn còn nên dùng lại được ngay.
- `hooks/usePressGestures.ts` vẫn giữ (Story 30.1 sửa nhanh Tiêu đề / SĐT đang dùng).

---

## Story 31.3 — Sửa giá nhanh ngay tại chi tiết căn

**As a** Quản lý / CTV, **I want** nhấp 2 lần vào giá để sửa ngay, **So that** cập nhật giá chủ báo mà không mở cả form "Sửa".

**Tiêu chí chấp nhận**
- **AC1 — Mở ô sửa:**
  - Nhấp / chạm 2 lần vào dòng giá (17.000.000đ/tháng ≈ $660) → ô sửa giá dùng ô gõ tắt của Story 29.4: gõ "17" hoặc "17,5", thấy số đầy đủ, có ±500k, cảnh báo sai số 0.
  - Ô Giá USD bên cạnh có gợi ý "≈ $… — điền".
- **AC2 — Quản lý lưu thẳng:**
  - Lưu xong giá cập nhật ngay trên trang và danh sách.
  - Giảm giá thì CTV đang mở app được báo (như hiện có).
  - Báo lỗi "Chủ tăng giá" đang mở tự đóng, người báo được +5 điểm (logic sẵn có).
  - **Không** xóa cờ "Cần kiểm tra" của tin AI.
- **AC3 — CTV gửi đề xuất giá:** Quản lý duyệt trong Kiểm duyệt, thấy so sánh Giá cũ → mới. Dùng chung luồng Đề xuất sửa của Story 30.1.
- **AC4 — Có gợi ý:** dòng giá có nền xám nhạt khi rê chuột / Tab tới; Enter để sửa.

**Phạm vi:**
- **Backend:**
  - `reports/missing-info-suggestion.ts`: thêm `price`, `priceUsd` vào danh sách trường CTV được đề xuất sửa.
  - Quản lý dùng lại `PUT /apartments/:id?quick=1` (giữ cờ Cần kiểm tra).
- **Frontend:**
  - `DetailQuickEdit.tsx`: thêm `EditablePrice`.
  - `InlineEditable.tsx`: cho truyền ô nhập riêng (PriceField + ô USD) thay cho ô chữ mặc định.
  - `ApartmentDetailModal.tsx`: thay khối giá.
  - Kiểm duyệt đã có dòng so sánh Giá / Giá USD (Story 21.7), nên không phải sửa.

---

## Thứ tự đề xuất
31.2 (khôi phục, nhanh) → 31.3 (dùng lại Story 30.1) → 31.1 (mới nhất, cần thử trên cả iPhone lẫn Android).

## DoD chung
- Build + test frontend / backend chạy qua; thêm test cho đề xuất giá (backend) và phần soạn / lọc ảnh gửi (frontend).
- Thử trên điện thoại thật: iPhone (Safari + app đã cài) và Android (Chrome). Gửi thử vào Zalo + WhatsApp, ghi lại app nào giữ được chữ khi gửi kèm ảnh.
