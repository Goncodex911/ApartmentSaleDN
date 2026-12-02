# STORY 27.2: Màn Hình "Lịch Hẹn Của Tôi" & Đặt Vào Lịch Điện Thoại (.ics)

**Bối cảnh:** `docs/stories/EPIC_27_LEAD_APPOINTMENT_ALARMS.md` (Story 27.2).
**Độ khó:** Dễ – Trung bình — **Claude làm**; phần `calendarIcs.ts` + test có thể giao **Antigravity**. Ưu tiên **P0**.

---

## 1. Mô tả Story
* **Là một:** CTV đi dẫn khách.
* **Tôi muốn:** Xem lịch hẹn theo thứ tự thời gian (quá giờ / hôm nay / sắp tới) và bấm 1 nút đưa lịch vào Lịch điện thoại có sẵn báo thức.
* **Để:** Không quên giờ dẫn khách, kể cả khi mất mạng hoặc máy chủ có sự cố.

## 2. Tiền điều kiện
* Story 27.1 xong (`viewingApartmentId`, `viewingNote`, `reminderOffsets`, `appointmentStatus`, API `appointment-action`).
* `LeadsPage.tsx` hiện chỉ có Kanban 5 cột; `LeadCard.tsx` in giờ hẹn 1 màu.

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Chuyển `Kanban | Lịch hẹn`
* **Then** `LeadsPage` có bộ chuyển 2 tab (shadcn Tabs đã có — Story 22.3), nhớ tab trên URL (`?view=appointments`).
* **And** khi có lịch trong ngày: dải tóm tắt đầu trang "Hôm nay: 2 lịch hẹn · Sắp tới: 15:30 Chị Lan".
* **And** tab Lịch hẹn liệt kê khách `VIEWING` có `viewingAt`, 3 nhóm: **Quá giờ chưa xong** (đỏ, quá giờ và chưa `DONE`), **Hôm nay** (đếm ngược "Còn 25 phút", cập nhật mỗi 30 giây), **Ngày mai & sắp tới**; `DONE` không hiện; trống → Empty State "Chưa có lịch hẹn".

### AC2 — Thẻ lịch hẹn cho thực địa (vùng chạm ≥ 44px)
* **Then** hiện: giờ hẹn + đếm ngược, tên khách, SĐT (`tel:`), Zalo (`https://zalo.me/<sđt>`), căn hẹn xem (tiêu đề + tên đường, **SĐT chủ đã che với CTV** — dùng dữ liệu căn qua API có masking), ghi chú hẹn.
* **And** nút: **Chỉ đường** (căn có `mapUrl` / tọa độ — dùng hàm chỉ đường sẵn có Story 20.5), **Đổi giờ** (ô nhập của 27.1), **Đã xong** (`appointment-action: done`), **Thêm vào Lịch**.

### AC3 — File `.ics` chuẩn RFC 5545 kèm báo thức
* **Then** hàm thuần `utils/calendarIcs.ts` → chuỗi `.ics`: `BEGIN:VCALENDAR … VEVENT` với `UID` cố định theo lead (`lead-<id>@apartmentdn` → thêm lại lần 2 thì Lịch cập nhật, không nhân đôi), `DTSTAMP`, `DTSTART` / `DTEND` (mặc định +30 phút, UTC `Z`), `SUMMARY` "Xem phòng: <Khách> - <Căn / đường>", `DESCRIPTION` (SĐT khách, ghi chú, link `…/leads?openLeadId=<id>`), `LOCATION` (tên đường / địa chỉ căn, không SĐT chủ), mỗi mốc `reminderOffsets` 1 khối `BEGIN:VALARM / ACTION:DISPLAY / TRIGGER:-PT30M`.
* **And** escape đúng `\` `;` `,` xuống dòng; gập dòng > 75 octet; xuống dòng `CRLF`.
* **And** bấm nút → tải `lich-hen-<ten>.ics` (`Blob` + `text/calendar`); iPhone mở Lịch hỏi "Thêm sự kiện", Android mở Google Calendar.

### AC4 — Làm nổi lịch sắp tới trên `LeadCard`
* **Then** thẻ `VIEWING` còn ≤ 60 phút: huy hiệu hổ phách "Còn 25 phút"; quá giờ và chưa `DONE`: nhãn đỏ "Quá giờ hẹn".

## 4. Phạm vi Kỹ thuật
* **Tạo** `frontend/src/utils/calendarIcs.ts` (~70 dòng), `frontend/src/utils/appointments.ts` (chia nhóm, đếm ngược — hàm thuần), `components/leads/AppointmentList.tsx`, `components/leads/AppointmentCard.tsx`.
* **Sửa** `pages/LeadsPage.tsx` (tab, dải tóm tắt), `components/leads/LeadCard.tsx` (AC4).
* **Backend:** nếu danh sách khách chưa trả kèm thông tin căn hẹn xem → `LeadService.list` `populate('viewingApartmentId', 'title location.street location.address location.mapUrl location.coordinates price')` (không lấy `ownerContact`).
* **Tạo** `frontend/tests/calendarIcs.test.ts`, `frontend/tests/appointments.test.ts`.

## 5. Kiểm thử & DoD
* [ ] Test `.ics`: có đủ VALARM theo mốc, escape ký tự đặc biệt / tiếng Việt, CRLF, gập dòng; chia nhóm quá giờ / hôm nay / sắp tới đúng theo giờ Việt Nam.
* [ ] Thử thật: file `.ics` thêm được vào Apple Calendar (iPhone) và Google Calendar (Android), báo thức đúng mốc.
* [ ] `npm test` + `npm run build` đạt; ngân sách bundle chính không tăng quá 2KB (tab Lịch hẹn tải lười nếu cần).
