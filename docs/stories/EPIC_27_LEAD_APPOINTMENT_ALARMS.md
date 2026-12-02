# EPIC-27: Nâng Cấp CRM Khách Hàng & Báo Thức Nhắc Lịch Hẹn Đa Kênh (Lead CRM Fixes & Appointment Alarms)

## Mục tiêu
Khảo sát phản ánh và nhu cầu mới của Project Owner (03/12/2026):
1. Rà soát toàn diện chức năng **Khách hàng (CRM / Leads)** hiện có để vá các thiếu sót thực tế khi sử dụng (sửa thông tin khách, đổi giờ hẹn, gắn căn hộ hẹn xem, mở đúng khách từ thông báo, xem lịch hẹn sắp tới).
2. Bổ sung hệ thống **thông báo kiểu báo thức về điện thoại nhắc lịch hẹn với khách** — đảm bảo CTV/Quản lý không bỏ sót giờ dẫn khách đi xem phòng ngay cả khi không mở app.

**Tiêu chí thành công của Epic:**
* CTV sửa được thông tin khách (tên, SĐT, nhu cầu), đổi giờ hẹn và gắn căn hộ sẽ xem ngay trong chi tiết khách.
* Có màn hình/tab **Lịch hẹn** gom rõ các lịch quá giờ, hôm nay, sắp tới kèm đếm ngược và nút thêm vào Lịch điện thoại (`.ics`).
* Trước giờ hẹn (VD: 30 phút, 10 phút, đúng giờ) hoặc khi hết hạn **Báo lại (Snooze)**, điện thoại nhận được thông báo nổi bật kèm rung/chuông qua **Web Push PWA** và/hoặc **Telegram Bot** (nhắc lặp leo thang tới khi bấm xác nhận); nếu đang mở app thì hiện **Hộp Báo thức** có âm thanh + rung + thao tác 1 chạm.
* Chi phí vận hành bổ sung: **0 VND** (không dùng SMS/Zalo OA trả phí).

---

## Phần 1 — Rà soát hiện trạng chức năng Khách hàng & Thông báo (03/12/2026)

### 1.1. Lỗ hổng & hạn chế của CRM Khách hàng (`Leads`)

| Hạng mục | Hiện trạng trong code | Vấn đề người dùng gặp phải |
|---|---|---|
| **Sửa thông tin khách** | Backend đã có `PATCH /api/v1/leads/:id` (`lead.service.ts`), nhưng `frontend/src/api/leadApi.ts` **chưa có hàm `update`**, `LeadDetailModal.tsx` không có nút Sửa | Tạo nhầm tên, sai SĐT hoặc khách đổi ngân sách/khu vực → **không sửa được**, phải xóa khách tạo lại |
| **Đổi giờ hẹn xem phòng** | `LeadDetailModal.tsx:56` chặn `if (stage === lead.stage) return;` — chỉ nhập `viewingAt` khi chuyển từ cột khác sang `VIEWING` | Khách dời lịch từ 16:00 sang 18:00 → bấm lại chip `Hẹn xem phòng` **không mở ô chọn giờ**, phải chuyển tạm sang `Đang tư vấn` rồi chuyển lại |
| **Dữ liệu lịch hẹn** | `lead.model.ts` chỉ có đúng 1 trường `viewingAt?: Date`, chưa có index cho `viewingAt` | Không biết hẹn dẫn khách xem **căn nào**, ở đâu, nhắc trước bao lâu, đã nhắc chưa, khách đã xác nhận hay dời lịch |
| **Theo dõi lịch hẹn trên Kanban** | `LeadsPage.tsx` chỉ có 5 cột Kanban; `LeadCard.tsx` chỉ in giờ hẹn một màu hổ phách | Khi có nhiều khách, CTV **không có chỗ xem riêng lịch hôm nay / sắp tới**, không biết lịch nào còn 15 phút nữa hay đã quá giờ; không có ô tìm kiếm khách |
| **Mở khách từ thông báo** | `NotificationBell.tsx:100-102` khi bấm thông báo khách chỉ `navigate('/leads')` | Bấm thông báo khách mới / nhắc lịch chỉ vào trang Kanban chung, **không tự mở** chi tiết khách đó dù DB có sẵn `leadId` |

### 1.2. Hiện trạng hạ tầng Thông báo, PWA & Hẹn giờ

| Thành phần | Hiện trạng | Khoảng trống so với nhu cầu "Báo thức về điện thoại" |
|---|---|---|
| **Thông báo trong app** (`NotificationBell.tsx`) | Poll `GET /notifications` mỗi **30 giây khi tab đang mở** | Không có âm thanh, không rung, không đẩy popup khi đóng app / khóa màn hình |
| **Telegram Bot** (`TelegramService`, `TelegramLinkSection.tsx`) | Đã có sẵn liên kết 1 chạm qua `/start <mã>` và gửi tin qua `sendToChat` | `pollUpdates` chỉ nhận `message` (chưa xử lý `callback_query`), `sendMessage` chưa hỗ trợ `inline_keyboard` để CTV bấm **"Đã nhận"** hay **"Nhắc lại 10p"** ngay trong Telegram |
| **PWA Service Worker** (`frontend/vite.config.ts`) | Đang dùng `VitePWA` chế độ `generateSW` mặc định | Chưa có custom Service Worker (`injectManifest`) để nhận sự kiện `push` và `notificationclick` khi app đã đóng |
| **Real-time SSE** (`realtime.bus.ts`) | Phát broadcast sự kiện căn hộ & thông báo chung tới mọi client đang mở | Chưa có kênh phát riêng theo `userId` (nhắc lịch hẹn là dữ liệu khách riêng của từng CTV — **không được** phát sang người khác) |
| **Bộ đếm giờ Backend** (`daily-jobs.ts`, Epic 26) | `daily-jobs.ts` chỉ chạy 1 lần/ngày khi có user gọi `/auth/me` | Không quét được lịch hẹn theo phút. Tuy nhiên **Epic 26 (Story 26.1)** giữ Render thức 24/7 bằng cron ngoài → đủ điều kiện chạy vòng quét mỗi phút |

---

## Phần 2 — Phân tích kỹ thuật & Cảnh báo giới hạn nền tảng ("Báo thức trên điện thoại")

### 2.1. Giới hạn thực tế của Web / PWA trên điện thoại (cần nắm rõ trước khi chốt)
Một ứng dụng Web / PWA **không thể** hoạt động y hệt ứng dụng Đồng hồ (Clock) gốc của hệ điều hành khi máy đã khóa:
1. **Trên iPhone (iOS):**
   * iOS **không cho phép** trang web/PWA tự phát chuông báo thức lặp liên tục hay vượt qua chế độ Im lặng / Không làm phiền.
   * **Web Push Notification** trên iPhone chỉ chạy từ **iOS 16.4+** VÀ bắt buộc CTV phải **Thêm app vào Màn hình chính** từ Safari (mở qua shortcut PWA `standalone`) rồi bấm đồng ý quyền thông báo. Khi khóa máy, iOS kêu 1 tiếng chuông thông báo hệ thống + hiện banner.
2. **Trên Android (Chrome / PWA):**
   * Web Push hoạt động ngay cả khi đã đóng trình duyệt; hỗ trợ **rung nhiều nhịp kiểu báo thức** (`vibrate`), giữ thông báo trên màn hình khóa (`requireInteraction: true`), và có sẵn nút hành động (`Nhắc lại 10p`, `Đã xác nhận`). Tuy nhiên khi app bị đóng hoàn toàn vẫn dùng âm thanh thông báo mặc định của hệ thống.
3. **Khi app đang mở (Foreground):**
   * Có thể bật màn hình báo thức nổi bật, rung (`navigator.vibrate`) và phát chuông lặp qua **Web Audio API** (nếu người dùng đã tương tác với trang trước đó).

### 2.2. Các phương án giải quyết (để Project Owner lựa chọn)

| Phương án | Cơ chế | Ưu điểm | Nhược điểm / Rủi ro |
|---|---|---|---|
| **A. Chỉ làm Web Push PWA** | Nâng `VitePWA` lên `injectManifest` + `web-push` (VAPID) | Gọn 1 kênh, đẩy thẳng ra màn hình khóa Android & iOS PWA | CTV dùng iPhone chưa cài PWA ra màn hình chính **không nhận được**; iOS chỉ kêu 1 tiếng ngắn dễ bị trôi |
| **B. Chỉ làm Telegram + Lịch `.ics`** | Nhắc lặp qua Telegram Bot + nút tải `.ics` vào Apple/Google Calendar | Tin cậy 100% cả khi không cài PWA hay mất mạng (Lịch `.ics`), không cần VAPID | Nếu CTV chưa liên kết Telegram và quên bấm thêm Lịch thì chỉ còn thông báo trong app |
| **C. Kiến trúc Đa lớp 4 tầng (Đề xuất — 0 VND)** | Kết hợp **Web Push PWA** + **Telegram nhắc lặp leo thang** + **Xuất Lịch `.ics` 1 chạm** + **Báo thức Trong App** | Phủ 100% tình huống thực địa trên cả iOS và Android; mất mạng hay Render ngủ vẫn có chuông từ Lịch `.ics`; đang mở app có chuông & snooze ngay | Khối lượng làm vừa phải (chia 5 Story rõ ràng, có thể giao từng phần) |

**Đề xuất chọn Phương án C (Đa lớp 4 tầng):**
* **Tầng 1 — Web Push khóa màn hình (PWA `VAPID`):** Gửi Push Notification khi tới giờ nhắc, rung nhiều nhịp, giữ banner (`requireInteraction`), bấm vào mở thẳng chi tiết khách.
* **Tầng 2 — Nhắc lặp "leo thang" qua Telegram Bot:** Tận dụng hạ tầng Telegram đã có; gửi kèm 2 nút bấm trực tiếp trên tin nhắn Telegram (`✅ Đã biết / Đã gặp`, `⏰ Nhắc lại 10p`). Nếu CTV chưa xác nhận, tự nhắc lặp ở các mốc tiếp theo (trước 30p → trước 10p → đúng giờ).
* **Tầng 3 — Nút "Đặt báo thức Lịch điện thoại" (`.ics` chuẩn RFC 5545 kèm `VALARM`):** 1 chạm mở ngay Apple Calendar / Google Calendar với báo thức đặt sẵn — hoạt động 100% offline kể cả khi máy chủ ngủ hoặc mất 4G.
* **Tầng 4 — Hộp Báo thức Trong App:** Nếu đang mở app, bật popup nổi bật + tiếng chuông Web Audio + rung + nút **Gọi khách**, **Chỉ đường**, **Snooze 10p**, **Đã xong**.

---

## Phần 3 — Danh sách User Stories (Đề xuất cho EPIC-27)

| Story | Tên | Phạm vi | Ưu tiên | Độ khó | Người làm |
|---|---|---|---|---|---|
| **27.1** | Vá CRM Khách hàng & Nâng cấp Dữ liệu Lịch hẹn | Backend + Frontend | **P0** | Trung bình | Claude |
| **27.2** | Màn hình "Lịch hẹn của tôi" & Đặt Lịch điện thoại (`.ics`) | Frontend | **P0** | Dễ – Trung bình | Claude + Antigravity |
| **27.3** | Hạ tầng Web Push PWA (VAPID, Device Subscriptions, Custom SW) | Backend + Frontend | **P1** | Trung bình – Khó | Claude |
| **27.4** | Bộ quét Hẹn giờ & Bắn Báo thức Đa kênh (Push + Telegram Inline) | Backend | **P0** | Trung bình – Khó | Claude |
| **27.5** | Hộp Báo thức Trong App, Âm thanh / Snooze & Cài đặt Cá nhân | Backend + Frontend | **P1** | Trung bình | Claude + Antigravity |

**Thứ tự triển khai đề xuất:** `27.1` → `27.2` → `27.3` → `27.4` → `27.5`.
*(Story `27.1` + `27.2` giải quyết ngay điểm nghẽn CRM và có ngay đặt báo thức qua Lịch `.ics`; `27.3`–`27.5` hoàn thiện báo thức đẩy tự động).*

**File story chi tiết (phân rã 03/12/2026):**
[27.1](../../tasks/STORY-27.1-LEAD-CRM-FIXES-APPOINTMENT-DATA.md) ·
[27.2](../../tasks/STORY-27.2-APPOINTMENT-LIST-CALENDAR-ICS.md) ·
[27.3](../../tasks/STORY-27.3-WEB-PUSH-PWA-INFRA.md) ·
[27.4](../../tasks/STORY-27.4-APPOINTMENT-REMINDER-SCANNER.md) ·
[27.5](../../tasks/STORY-27.5-IN-APP-ALARM-PREFERENCES.md)

**Điều chỉnh khi phân rã:**
* API `appointment-action` (acknowledge / snooze / done) chuyển từ 27.5 lên **27.1** — 27.2 (nút "Đã xong") và 27.4 (nút bấm Telegram) cần dùng trước.
* 27.3: public key VAPID lấy từ API `push-key` của backend → **bỏ** biến `VITE_VAPID_PUBLIC_KEY` (bớt 1 chỗ cấu hình).
* 27.4: khởi động lại trễ chỉ gửi **1 tin cho mốc gần nhất** (đánh dấu luôn các mốc cũ hơn) thay vì bắn dồn nhiều tin.

---

## Phần 4 — Chi tiết từng Story

### Story 27.1 — Vá CRM Khách hàng & Nâng cấp Dữ liệu Lịch hẹn
**Là** CTV / Quản lý, **tôi muốn** sửa được thông tin khách, đặt/đổi lại giờ hẹn xem phòng, gắn căn hộ dự kiến xem và chọn thời gian nhắc trước, **để** dữ liệu khách và lịch hẹn luôn chính xác.

* **AC1 — Sửa thông tin khách:** Mở rộng `frontend/src/api/leadApi.ts` (`update`) gọi `PATCH /api/v1/leads/:id` đã có; trong `LeadDetailModal`, thêm chế độ **Sửa thông tin** (Tên, SĐT, Khu vực, Ngân sách, Số phòng, Tiện ích, Ngày dự kiến dọn vào) tái dùng component chọn tiêu chí của `LeadFormModal`.
* **AC2 — Nâng cấp cấu trúc Lịch hẹn trên `Lead` (`lead.model.ts`):**
  * Ngoài `viewingAt?: Date`, bổ sung khối cấu hình lịch hẹn gọn trên `Lead`:
    * `viewingApartmentId?: ObjectId` (căn hộ dự kiến dẫn xem — tùy chọn, có thể chọn từ "Căn phù hợp" hoặc tìm nhanh căn).
    * `viewingNote?: string` (ghi chú điểm hẹn, tối đa 300 ký tự).
    * `reminderOffsets?: number[]` (mảng số phút nhắc trước, mặc định `[30, 10]`, cho phép chọn `0 | 5 | 10 | 15 | 30 | 60 | 120 | 1440`).
    * `remindedOffsets?: number[]` (các mốc đã gửi nhắc — chống gửi trùng khi quét nhiều lần).
    * `appointmentStatus?: 'UPCOMING' | 'ACKNOWLEDGED' | 'SNOOZED' | 'DONE'` (tự đặt `'UPCOMING'` khi đặt/đổi `viewingAt`, xóa `remindedOffsets` & `snoozeUntil`).
    * `snoozeUntil?: Date` (hẹn báo lại khi CTV bấm Snooze).
  * Thêm index MongoDB: `{ appointmentStatus: 1, viewingAt: 1 }` và `{ appointmentStatus: 1, snoozeUntil: 1 }`.
* **AC3 — Đặt lại / Đổi giờ hẹn ngay khi đang ở `VIEWING`:** Bỏ chặn `stage === lead.stage` riêng với `VIEWING` trong `LeadDetailModal`: cho phép bấm **"Đổi lịch / Sửa giờ hẹn"** để cập nhật `viewingAt`, `viewingApartmentId`, `viewingNote`, `reminderOffsets`, tự ghi lại 1 system note lịch sử đổi giờ.
* **AC4 — Mở thẳng khách từ thông báo & Tìm kiếm trên Kanban:**
  * `NotificationBell` khi bấm thông báo có `leadId` (ngoài `APARTMENT_MATCH`) → `navigate('/leads', { state: { openLeadId: item.leadId } })`, `LeadsPage` đọc `openLeadId` (hoặc `?openLeadId=`) và tự mở `LeadDetailModal`.
  * Đầu trang `LeadsPage`, thêm ô tìm kiếm nhanh theo **Tên / SĐT** khách.

### Story 27.2 — Màn hình "Lịch hẹn của tôi" & Xuất Lịch điện thoại (`.ics`)
**Là** CTV, **tôi muốn** xem danh sách lịch hẹn sắp tới theo thứ tự thời gian và bấm 1 nút để đưa thẳng vào báo thức Lịch trên iPhone/Android, **để** không bao giờ quên giờ dẫn khách dù mất mạng.

* **AC1 — Tab / Bộ chuyển `Kanban | Lịch hẹn` trên `LeadsPage`:**
  * Có thanh tóm tắt đầu trang khi có lịch trong ngày (VD: *"Hôm nay: 2 lịch hẹn · Sắp tới: 15:30 Chị Lan"*).
  * Tab **Lịch hẹn** liệt kê các khách ở giai đoạn `VIEWING` có `viewingAt`, chia 3 nhóm: **Quá giờ chưa chốt** (nhấn đỏ), **Hôm nay** (hiển thị đếm ngược *"Còn 25 phút"*), **Ngày mai & Sắp tới**; mục đã đánh dấu `DONE` ẩn xuống cuối hoặc lọc bỏ.
* **AC2 — Thẻ lịch hẹn đầy đủ thao tác thực địa (≥ 44px):**
  * Hiển thị: giờ hẹn, đếm ngược, tên khách, SĐT (bấm gọi ngay `tel:`), link Zalo, tên/địa chỉ căn hẹn xem (nếu có gắn `viewingApartmentId` — tuân thủ masking SĐT chủ nhà theo quyền CTV!), và ghi chú hẹn.
  * Nút nhanh: **Chỉ đường Google Maps** (nếu căn gắn kèm có tọa độ / `mapUrl`), **Đổi giờ**, **Đã xong**, **Đặt vào Lịch (`.ics`)**.
* **AC3 — Xuất file `.ics` chuẩn RFC 5545 kèm `VALARM`:**
  * Hàm thuần tại frontend (`utils/calendarIcs.ts`, có unit test): tạo file `.ics` chứa `SUMMARY` (`Xem phòng: [Tên khách] - [Tên căn/đường]`), `DTSTART`/`DTEND` (mặc định +30 phút), `DESCRIPTION` (SĐT khách, ghi chú, link mở lại app), `LOCATION` (địa chỉ căn không lộ SĐT chủ), và các block `BEGIN:VALARM` ứng với `reminderOffsets` (VD `-PT30M`, `-PT10M`).
  * Bấm nút tải / mở bằng trình duyệt để iOS Apple Calendar / Android Google Calendar hỏi **"Thêm sự kiện"** ngay lập tức.
* **AC4 — Làm nổi bật lịch sắp tới trên `LeadCard`:** Thẻ đang `VIEWING` nếu còn ≤ 60 phút hiện huy hiệu đỏ/hổ phách nhạt kèm thời gian còn lại; quá giờ chưa hoàn thành hiện nhãn **"Quá giờ hẹn"**.

### Story 27.3 — Hạ tầng Web Push PWA (VAPID & Custom Service Worker)
**Là** CTV dùng điện thoại cài app PWA, **tôi muốn** điện thoại nhận được thông báo đẩy ngay cả khi đang tắt màn hình, **để** biết sắp tới giờ hẹn mà không cần mở trình duyệt kiểm tra.

* **AC1 — Khóa VAPID & Subscription Backend:**
  * Cài gói `web-push` (miễn phí, không phụ thuộc dịch vụ bên thứ 3 như Firebase/OneSignal). Dùng biến môi trường `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (lưu tại `.env` / Render; nếu chưa cấu hình thì hệ thống tự tắt Web Push êm ái, các kênh Telegram / In-app / `.ics` vẫn hoạt động bình thường).
  * Lưu danh sách subscription theo thiết bị trên `User` (hoặc collection `push_subscriptions` có index `userId` & `endpoint` unique, giới hạn tối đa 10 thiết bị / user, tự xóa bản ghi khi nhà cung cấp Push trả về `404` / `410 Gone`).
  * Endpoints (`authMiddleware`): `GET /api/v1/notifications/push-key`, `POST /api/v1/notifications/push-subscribe`, `DELETE /api/v1/notifications/push-subscribe`, `POST /api/v1/notifications/push-test` (gửi ngay 1 thông báo thử về máy hiện tại để CTV kiểm tra chuông/rung).
* **AC2 — Chuyển `VitePWA` sang `injectManifest` (`frontend/src/sw.ts`):**
  * Giữ nguyên 100% logic Workbox đã có trong `vite.config.ts` (`precacheAndRoute`, cache ảnh Cloudinary 50 entries / 30 ngày, `NetworkFirst` API `/apartments`, `cleanupOutdatedCaches`, cơ chế `SKIP_WAITING` khi user bấm cập nhật bản mới).
  * Lắng nghe `push`: giải mã payload JSON, gọi `self.registration.showNotification(...)` với `renotify: true`, `requireInteraction: true`, `tag: 'lead-appt-' + leadId`, `vibrate: [500, 200, 500, 200, 500]`, icon app `/icons/icon-192.png`, và 2 nút hành động (`Nhắc lại 10p`, `Đã nhận`).
  * Lắng nghe `notificationclick`: nếu bấm nút action (`snooze` / `ack`), gọi API tương ứng (hoặc mở app thực thi); nếu bấm vào thân thông báo, focus tab đang mở hoặc `clients.openWindow('/leads?openLeadId=...')`.
* **AC3 — Giao diện bật/kiểm tra thông báo thân thiện iOS & Android:**
  * Trong `ProfileModal` (ngay cạnh mục Telegram) và dải gợi ý trên `LeadsPage` (chỉ hiện khi user có lịch hẹn `UPCOMING` mà máy hiện tại chưa đăng ký Push):
    * Nút **"Bật thông báo nhắc lịch trên máy này"** + nút **"Gửi chuông thử"** + trạng thái rõ ràng (`Đã bật`, `Đã từ chối — hướng dẫn mở Cài đặt`, `iOS chưa cài ra Màn hình chính`).
    * Trên iPhone đang mở trong Safari thường (`!standalone`): hiện đúng hướng dẫn 2 bước *"Trên iPhone, cần Thêm vào Màn hình chính trước mới bật được thông báo đẩy — hoặc dùng Telegram / Lịch điện thoại bên dưới"*.

### Story 27.4 — Bộ quét Hẹn giờ & Bắn Báo thức Đa kênh (Push + Telegram Inline)
**Là** hệ thống, **tôi muốn** tự động quét lịch hẹn đến hạn mỗi phút và bắn thông báo qua mọi kênh đã bật của CTV, **để** đảm bảo đúng giờ là điện thoại reo/rung.

* **AC1 — Bộ quét lịch hẹn (`appointment-reminder.service.ts`):**
  * Chạy vòng quét định kỳ mỗi **60 giây** trong `server.ts` (kèm khóa chống chạy chồng trong 1 tiến trình; đồng thời kích hoạt kiểm tra an toàn khi có request `GET /api/v1/health` cách lần quét trước ≥ 55 giây, tận dụng cron-job.org từ Epic 26).
  * Tìm các `Lead` có `stage: 'VIEWING'` và `appointmentStatus` thuộc `['UPCOMING', 'SNOOZED']`:
    * Nếu `appointmentStatus === 'SNOOZED'` và `snoozeUntil <= now`: bắn nhắc kiểu **"⏰ Báo lại lịch hẹn"** và đặt lại `appointmentStatus = 'UPCOMING'`, xóa `snoozeUntil` (chỉ snooze 1 lần mỗi lượt bấm).
    * Nếu `appointmentStatus === 'UPCOMING'`: kiểm tra từng mốc `offset` trong `reminderOffsets` (VD `30`, `10`, `0`) thỏa `viewingAt - offset*60s <= now` và chưa có trong `remindedOffsets` (bỏ qua các lịch đã quá giờ > 2 tiếng để tránh spam sau sự cố mất điện/restart quá lâu). Đánh dấu mốc vào `remindedOffsets` bằng cập nhật nguyên tử (`findOneAndUpdate`) trước/khi gửi để không bắn trùng.
* **AC2 — Kênh Telegram nhắc kèm nút bấm tương tác (`InlineKeyboard`):**
  * Mở rộng `TelegramService.sendMessage` hỗ trợ `reply_markup` tùy chọn (`inline_keyboard`) và `TelegramService.pollUpdates` xử lý thêm `update.callback_query`.
  * Nếu user có `telegramChatId`, gửi tin nhắn báo thức format rõ ràng:
    `⏰ NHẮC LỊCH HẸN (Còn 10 phút)`
    `👤 Khách: Chị Lan — 0905xxxxxx`
    `🏢 Căn: 1PN An Thượng (7.5tr)`
    `🕒 Lúc: 15:30 hôm nay`
    Kèm 2 nút inline: `[✅ Đã nhận / Đã gặp]` (`appt_ack:<leadId>`) và `[⏰ Nhắc lại 10p]` (`appt_snooze:<leadId>:10`).
  * Khi CTV bấm nút ngay trong Telegram: backend xác thực đúng `from.id === user.telegramChatId`, cập nhật trạng thái `Lead`, gọi `answerCallbackQuery` và sửa tin nhắn Telegram (`editMessageText`) báo đã xử lý → dừng gửi các mốc nhắc tiếp theo của lịch đó (nếu chọn Ack).
* **AC3 — Bắn kèm In-App Notification, SSE riêng theo User & Web Push:**
  * Tạo bản ghi `Notification` loại mới `APPOINTMENT_REMINDER` (kèm `leadId`, `apartmentId`).
  * Mở rộng `realtime.bus.ts` với hàm `publishUserEvent(userId, 'appointment.reminder', payload)`: trong `realtime.controller.ts`, stream SSE chỉ chuyển sự kiện có `userId` khớp với `req.user.id` — **tuyệt đối không rò rỉ thông tin khách hàng sang tài khoản khác**.
  * Gọi `WebPushService.sendToUser(userId, payload)` gửi tới các thiết bị đã bật Push.

### Story 27.5 — Hộp Báo thức Trong App, Âm thanh / Snooze & Cài đặt Cá nhân
**Là** CTV đang mở app trên điện thoại hoặc máy tính, **tôi muốn** thấy ngay màn hình báo thức kèm chuông/rung và các nút xử lý 1 chạm, **để** phản ứng tức thì với lịch hẹn.

* **AC1 — API thao tác lịch hẹn:** `PATCH /api/v1/leads/:id/appointment-action` (chủ sở hữu `ctvId` mới được gọi) nhận `{ action: 'acknowledge' | 'snooze' | 'done', snoozeMinutes?: number }`:
  * `acknowledge`: đặt `appointmentStatus = 'ACKNOWLEDGED'`.
  * `snooze`: đặt `appointmentStatus = 'SNOOZED'`, `snoozeUntil = now + (snoozeMinutes ?? 10) * 60_000`.
  * `done`: đặt `appointmentStatus = 'DONE'`, ghi system note *"Đã hoàn thành buổi hẹn xem phòng"*.
* **AC2 — Hộp Báo thức Trong App (`AppointmentAlarmModal` gắn trong `AppShell`):**
  * Lắng nghe sự kiện SSE `appointment.reminder` (và tự kiểm tra thêm các lịch đến hạn chưa `ACKNOWLEDGED`/`DONE` khi app vừa mở lại từ nền).
  * Hiện hộp thoại nổi bật (shadcn `AlertDialog`, vùng chạm ≥ 44px) hiển thị tên khách, giờ hẹn, thời gian còn lại/trễ, căn hộ xem + địa chỉ, với các nút hành động: **Gọi khách (`tel:`)**, **Chat Zalo**, **Chỉ đường**, **Báo lại 10 phút**, **Đã xác nhận**.
  * **Âm thanh & Rung:** Phát nhịp chuông báo nhẹ bằng **Web Audio API** (3 nhịp ngắn, tự dừng sau 15 giây nếu không bấm, có nút tắt tiếng ngay trên hộp; 0 KB file âm thanh; tôn trọng `prefers-reduced-motion` và tùy chọn âm thanh của user) + `navigator.vibrate([300, 150, 300])`.
* **AC3 — Cài đặt nhắc lịch cá nhân trên `User` (`reminderPreferences`):**
  * Trong `ProfileModal`, CTV bật/tắt được:
    * Nhận thông báo qua **Web Push** (nút bật/tắt thiết bị hiện tại).
    * Nhận nhắc leo thang qua **Telegram** (mặc định bật nếu đã liên kết Telegram).
    * Phát **âm thanh chuông** khi đang mở app (mặc định bật).
    * Chọn mốc nhắc mặc định (VD: `30p & 10p`, hoặc `60p & 15p`) và thời gian Snooze mặc định (`5 / 10 / 15 phút`).

---

## Rủi ro & Biện pháp giảm thiểu

1. **Giới hạn iOS với Web Push:** CTV dùng iPhone mở bằng trình duyệt Safari thường (chưa Thêm vào Màn hình chính) sẽ không nhận được Web Push.
   * *Giảm thiểu:* Luôn khuyến khích liên kết **Telegram** (kêu chuông ngay trên iPhone không cần cài PWA) và cung cấp nút **"Đặt vào Lịch điện thoại (.ics)"** để Lịch iOS tự kêu chuông gốc offline.
2. **Trình duyệt chặn tự phát âm thanh (Autoplay Policy):** Nếu CTV mở tab mới và chưa chạm vào màn hình, Web Audio API có thể bị chặn phát tiếng.
   * *Giảm thiểu:* Mở khóa `AudioContext` ở lần chạm đầu tiên trong phiên; nếu bị chặn thì không báo lỗi mà vẫn rung + hiện Hộp Báo thức rõ ràng.
3. **Render restart hoặc cron trễ nhịp:** Nếu máy chủ khởi động lại đúng phút hẹn.
   * *Giảm thiểu:* Bộ quét dùng điều kiện `<= now` (trong cửa sổ tối đa 2 tiếng) thay vì so sánh `=== đúng phút`, kết hợp đánh dấu `remindedOffsets` nguyên tử trong MongoDB nên server bật lại vẫn nhắc bù (trừ khi quá trễ > 2 tiếng) và không bao giờ gửi trùng 2 lần.
4. **Bảo mật dữ liệu khách & chủ nhà:**
   * *Giảm thiểu:* SSE `realtime.bus` lọc chặt theo `userId`; callback Telegram đối chiếu `from.id === user.telegramChatId`; nội dung Web Push không đưa thông tin nhạy cảm quá mức (không bao giờ gửi SĐT chủ nhà nếu là CTV — chỉ hiện tên đường/tiêu đề căn đã che SĐT).
5. **Biến môi trường mới (Tùy chọn cho Web Push — 0 VND):**
   * `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (Backend), `VITE_VAPID_PUBLIC_KEY` (Frontend) — tạo miễn phí bằng lệnh `npx web-push generate-vapid-keys`. Khi triển khai Story 27.3 sẽ cập nhật hướng dẫn chi tiết vào `EXTERNAL_CONFIG.md`.

---

## Định nghĩa Hoàn thành Toàn Epic (DoD)
* [ ] Sửa thông tin khách, đổi giờ hẹn, gắn căn hộ xem và mở đúng khách từ chuông thông báo hoạt động trơn tru.
* [ ] Tab **Lịch hẹn** + nút xuất `.ics` mở được đúng trên Apple Calendar (iPhone) và Google Calendar (Android) có sẵn báo thức `VALARM`.
* [ ] Cả **Web Push PWA** (khi đóng app/khóa máy), **Telegram Inline Keyboard** (bấm Snooze/Ack ngay trong Telegram), và **Hộp Báo thức In-App** (chuông Web Audio + rung) chạy ổn định, không gửi trùng và không lộ dữ liệu chéo giữa các CTV.
* [ ] `npm run build` và `npm test` (backend + frontend, gồm test cho bộ quét hẹn giờ, calendar `.ics`, và lọc SSE theo `userId`) đạt 100%; file ≤ 300 dòng; comment tiếng Việt; kiểm thử thực tế trên iPhone (PWA + Safari) và Android.
