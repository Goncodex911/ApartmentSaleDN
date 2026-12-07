# SỔ TAY CẤU HÌNH DỊCH VỤ BÊN NGOÀI (EXTERNAL CONFIGURATION GUIDE)

Tài liệu này tổng hợp toàn bộ các dịch vụ bên ngoài, API Key và thông tin môi trường cần thiết cho từng **Epic** trong dự án.  
**Trước khi bắt đầu bất kỳ Epic nào, tôi sẽ chủ động đối chiếu tài liệu này để nhắc nhở và hướng dẫn bạn cấu hình từng bước trước khi viết code.**

---

## 📊 Bảng tổng hợp Cấu hình theo từng Epic

| Epic | Dịch vụ bên ngoài cần dùng | Biến môi trường tương ứng | Trạng thái |
| :--- | :--- | :--- | :---: |
| **[EPIC-01](file:///d:/CODE/AppartmentSaleProject/docs/stories/EPIC_01_AUTH_AND_PERMISSIONS.md)** | MongoDB Atlas, JWT Secret | `MONGODB_URI`, `JWT_SECRET` | ✅ **Đã hoàn thành** |
| **[EPIC-02](file:///d:/CODE/AppartmentSaleProject/docs/stories/EPIC_02_APARTMENT_INVENTORY.md)** | Lưu trữ Ảnh/Video (Cloudinary) | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | ✅ **Đã hoàn thành cấu hình** |
| **[EPIC-03](file:///d:/CODE/AppartmentSaleProject/docs/stories/EPIC_03_DATA_INGESTION_AND_DEDUP.md)** | Google Gemini AI (Parse tin), Telegram Bot | `GEMINI_API_KEY`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_SOURCE_CHAT_IDS` | ⏸️ Chưa đến hạn |
| **[EPIC-04](file:///d:/CODE/AppartmentSaleProject/docs/stories/EPIC_04_SMART_SEARCH_AND_FILTER.md)** | MongoDB Atlas Search Index (Lucene) | Cấu hình trực tiếp trên Web Atlas | ⏸️ Chưa đến hạn |
| **[EPIC-05](file:///d:/CODE/AppartmentSaleProject/docs/stories/EPIC_05_ONE_CLICK_SHARE.md)** | Domain Frontend (Link xem phòng công khai) | `CLIENT_URL` | ⏸️ Chưa đến hạn |
| **[EPIC-06](file:///d:/CODE/AppartmentSaleProject/docs/stories/EPIC_06_CUSTOMER_CRM_AND_AUTO_CHAT.md)** | AI Auto-Chat Assistant, Zalo OA / Webhook | `GEMINI_API_KEY`, `ZALO_OA_ACCESS_TOKEN` (Tùy chọn) | ⏸️ Chưa đến hạn |
| **[EPIC-09](file:///d:/CODE/AppartmentSaleProject/docs/stories/EPIC_09_PWA_MOBILE_APP.md)** | Logo/icon app, Netlify (header cache), điện thoại thật để thử | Không có biến môi trường mới | ✅ **Đã đủ — chỉ còn thử trên điện thoại thật (mục 6.3)** |
| **[EPIC-11](file:///d:/CODE/AppartmentSaleProject/docs/stories/EPIC_11_SMART_BROKER_TOOLS_AND_REALTIME.md)** | Bản đồ OSM, SSE Real-time, Google Maps Waypoints, Cron | Không có biến môi trường bắt buộc (0 VND) | ⏸️ **Sẵn sàng (0 VND - xem mục 7)** |
| **[EPIC-12](file:///d:/CODE/AppartmentSaleProject/docs/stories/EPIC_12_UI_UX_DESIGN_SYSTEM_AND_STANDARDIZATION.md)** | Nâng cấp UI/UX, Design System, Gestures | Không có biến môi trường mới (0 VND) | ✅ **Sẵn sàng (Thuần Frontend)** |
| **[EPIC-13](file:///d:/CODE/AppartmentSaleProject/docs/stories/EPIC_13_ADMIN_CONTROL_CENTER_AND_GOVERNANCE.md)** | Trung Tâm Quản Trị Admin, Audit Log, User Management | Tái sử dụng MongoDB & Telegram có sẵn (0 VND) | ✅ **Sẵn sàng (Tận dụng DB)** |
| **[EPIC-14](file:///d:/CODE/AppartmentSaleProject/docs/stories/EPIC_14_SYSTEM_AUDIT_FIXES_AND_HARDENING.md)** | Sửa Lỗi Logic Sau Rà Soát Toàn Hệ Thống & Gia Cố Bảo Mật | Không có biến môi trường mới (0 VND) | ✅ **Sẵn sàng (Nội bộ)** |
| **[EPIC-15](file:///d:/CODE/AppartmentSaleProject/docs/stories/EPIC_15_GEOSPATIAL_MAP_AND_SMART_DISCOVERY.md)** | Bản Đồ Địa Không Gian, GPS Thực Địa & Bán Kính Bảo Mật | `VITE_MAP_TILE_URL` (cần key CARTO miễn phí, ≤ 1 triệu tile/tháng), `NOMINATIM_USER_AGENT` (tùy chọn) | ⚠️ **Cần đăng ký key CARTO (miễn phí) — xem mục 8.1** |
| **[EPIC-16](file:///d:/CODE/AppartmentSaleProject/docs/stories/EPIC_16_ADMIN_CONSOLE_AND_ACTIVITY_MONITORING.md)** | Bảng Điều Khiển Quản Trị Riêng & Giám Sát Hoạt Động | Tái sử dụng MongoDB Atlas & JWT có sẵn (0 VND) | ✅ **Sẵn sàng (Thuần nội bộ)** |
| **[EPIC-17](file:///d:/CODE/AppartmentSaleProject/docs/stories/EPIC_17_MULTI_CHANNEL_AUTO_POSTING_AND_PRECISION_MAPS.md)** | Đăng Tin Đa Kênh (Zalo, WhatsApp) & Chuẩn Hóa Google Maps | Web Share API, WhatsApp Deep-links, HTTP Resolver (0 VND) | ✅ **Sẵn sàng (0 VND)** |
| **[COVER-EPIC](file:///d:/CODE/AppartmentSaleProject/docs/stories/coverEpic.md)** | Telegram MTProto Client (API ID & Hash) | `TELEGRAM_API_ID`, `TELEGRAM_API_HASH` | 📝 **Cần lấy API ID/Hash miễn phí từ Telegram (Xem mục 11)** |
| **[EPIC-18](file:///d:/CODE/AppartmentSaleProject/docs/stories/EPIC_18_RELIABLE_TELEGRAM_ACCOUNT_LINKING.md)** | Liên Kết Tài Khoản Telegram Ổn Định (OTP đúng kênh, QR máy tính, chuyển tiếp cho Bot) | Tái sử dụng `TELEGRAM_API_ID/HASH`, `TELEGRAM_BOT_TOKEN`, `JWT_SECRET` — **không thêm biến mới**; gói frontend `qrcode` (miễn phí) | ✅ **Đã triển khai — chờ kiểm thử thiết bị thật (Story 18.7, mục 11.7)** |
| **[EPIC-19](file:///d:/CODE/AppartmentSaleProject/docs/stories/EPIC_19_QA_AUDIT_FIXES.md)** | Khắc Phục Kết Quả QA Audit (link chia sẻ, Telegram, Map QA, khử trùng, bảo mật vận hành) | **Không thêm biến bắt buộc.** Kiểm tra `TRUST_PROXY`, `USD_VND_RATE`, header CSP, gói CARTO; deploy lại Netlify khi có credit; gói dev `vitest` | 📝 **Chờ triển khai (Xem mục 12)** |
| **[EPIC-27](file:///d:/CODE/AppartmentSaleProject/docs/stories/EPIC_27_LEAD_APPOINTMENT_ALARMS.md)** | Nhắc lịch hẹn: Web Push (gói `web-push`, 0 VND), Telegram Bot có sẵn | `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (không bắt buộc) | 📝 **Tạo khóa VAPID và điền trên Render (Xem mục 14)** |
| **[CE-03](file:///d:/CODE/AppartmentSaleProject/docs/stories/coverEpic.md)** | Khắc phục trùng nhầm đường đánh số (Mỹ An 22 ↔ Mỹ An) | **Không thêm biến.** Chạy 1 lần `npm run audit-street-dedup` sau deploy | 📝 **Xem mục 13** |

---

## 🛠️ Hướng dẫn chi tiết từng dịch vụ khi được nhắc

### 1. EPIC-01: Cơ sở dữ liệu & Xác thực (ĐÃ XONG)
* **MongoDB Atlas:** Đã cấu hình và kết nối thành công tới cluster `sale.jtnrk3b.mongodb.net`.
* **JWT Secret:** Đã cấu hình mã bí mật trong file `.env`.

---

### 2. EPIC-02: Lưu trữ Ảnh/Video Căn hộ (ĐANG CẦN CHO EPIC NÀY)
Mỗi căn hộ cần lưu trữ từ 5 - 15 ảnh góc phòng và video ngắn.

* **Lựa chọn A: Dùng Cloudinary (Khuyên dùng cho Web/App thực tế)**
  * **Mục đích:** Tải ảnh lên mây, tự động nén tối ưu dung lượng, có CDN tải cực nhanh trên điện thoại.
  * **Chi phí:** Gói miễn phí vĩnh viễn (25GB dung lượng + 25GB băng thông/tháng).
  * **Cách lấy key:**
    1. Truy cập: [https://cloudinary.com/users/register_free](https://cloudinary.com/users/register_free) tạo tài khoản miễn phí.
    2. Vào mục **Dashboard**, bạn sẽ thấy ngay 3 thông số:
       * `Cloud Name`
       * `API Key`
       * `API Secret`
    3. Điền vào `.env`:
       ```env
       CLOUDINARY_CLOUD_NAME=your_cloud_name
       CLOUDINARY_API_KEY=your_api_key
       CLOUDINARY_API_SECRET=your_api_secret
       ```
* **Lựa chọn B: Lưu trữ cục bộ (Local Storage - Cho môi trường Dev)**
  * **Mục đích:** Lưu trực tiếp file ảnh vào thư mục `backend/uploads/` trên ổ cứng máy tính.
  * **Yêu cầu:** Không cần đăng ký tài khoản hay API Key nào cả.

---

### 3. EPIC-03: Trí tuệ nhân tạo (AI) & Bot Thu thập Tin
* **Google Gemini API Key:**
  * **Mục đích:** Đọc hiểu văn bản tin nhắn tự do từ group Facebook/Zalo/Tele và trích xuất thành JSON (Giá, Quận, Số PN, SĐT chủ).
  * **Chi phí:** Miễn phí (Free Tier với Gemini 1.5 Flash/Gemini 2.0 Flash cực nhanh).
  * **Cách lấy:**
    1. Truy cập [Google AI Studio](https://aistudio.google.com/app/apikey) đăng nhập bằng Gmail.
    2. Bấm nút **"Create API key"** -> Copy chuỗi Key.
    3. Điền vào `.env`: `GEMINI_API_KEY=AIzaSy...`
* **Telegram Bot Token:**
  * **Mục đích:** Cho phép hệ thống tham gia các nhóm Telegram nguồn và tự động nhận tin nhắn bài đăng mới.
  * **Chi phí:** Miễn phí 100%.
  * **Cách lấy:**
    1. Mở app Telegram, tìm tài khoản `@BotFather`.
    2. Gõ lệnh `/newbot`, đặt tên cho bot.
    3. BotFather sẽ gửi lại chuỗi `HTTP API Token`.
    4. Điền vào `.env`: `TELEGRAM_BOT_TOKEN=123456789:ABCdef...`

---

### 4. EPIC-04: Atlas Search & Geocoding
* **Index Atlas Search:** Cấu hình trực tiếp trên Web MongoDB Atlas để kích hoạt tìm kiếm mờ (Fuzzy) và từ đồng nghĩa (`ccmn`, `1n1k`). Tôi sẽ cung cấp file JSON cấu hình và hướng dẫn bạn dán vào web chỉ mất 1 phút.

---

### 5. EPIC-05 & EPIC-06: Chia sẻ 1-Chạm & Chatbot Chăm sóc Khách
* Sử dụng lại `GEMINI_API_KEY` từ Epic 3 để điều khiển Bot tự động gợi ý phòng và giữ chân khách.
* `CLIENT_URL`: Đường dẫn web (mặc định môi trường dev: `http://localhost:5173`).


---

### 6. EPIC-09: Ứng dụng di động PWA (cài ra màn hình chính)
Epic này **không cần API key hay biến môi trường mới**, không đổi gì trên Render. Cần bạn chuẩn bị 4 việc:

#### 6.1. Logo cho icon app — ✅ ĐÃ NHẬN (logo "DN Căn Hộ", nền navy `#0f2a45`)
* Icon app chỉ dùng **biểu tượng tròn "DN"** (bỏ chữ "CĂN HỘ APARTMENT" — quá nhỏ khi thu về 192px — và dấu ✦ ở góc dưới phải).
* **Dùng để làm gì:** Icon hiện trên màn hình chính điện thoại, màn hình chờ khi mở app, icon tab trình duyệt.
* **Cần gửi:** 1 file logo **vuông**, PNG hoặc SVG, tối thiểu **1024×1024px**, càng đơn giản càng rõ khi thu nhỏ.
  * Nên để hình chính nằm gọn trong **80% giữa** ảnh (Android cắt icon thành hình tròn / bo góc).
  * Logo gốc lưu ở: `frontend/brand/logo-source.png` (ngoài thư mục `public` → không bị deploy). Icon đã xuất sẵn trong `frontend/public/icons/` các cỡ:
    `192×192`, `512×512`, `512×512 maskable` (Android), `180×180` (iPhone), favicon.
* **Chưa có logo?** Tôi tạo tạm icon chữ **"R"** trắng trên nền tím `#4f46e5` (màu chủ đạo của app), đổi sau chỉ cần thay file và build lại.

#### 6.2. Netlify (KHÔNG cần vào Dashboard nếu không đổi huy hiệu)
* Code sẽ thêm file `frontend/public/_headers` để `sw.js` và `manifest.webmanifest` **không bị lưu cache lâu** — nếu thiếu, điện thoại có thể kẹt ở bản cũ sau khi deploy. File nằm trong repo, Netlify tự đọc khi deploy.
* HTTPS: Netlify đã có sẵn (PWA bắt buộc HTTPS) — không cần làm gì.
* **Huy hiệu Netlify ở đáy màn hình — ✅ ĐÃ CHỐT: giữ huy hiệu (gói Free), menu đáy đặt phía trên.** Đo trên trang thật: `iframe#nl-badge-frame` 197×64px, góc dưới phải. Thông tin cũ: thanh menu đáy (Story 9.3) sẽ chiếm đúng vùng đáy màn hình. Theo quy tắc dự án, code **không ẩn huy hiệu bằng CSS** → bạn chọn 1 trong 2 (xem mục quyết định trong báo cáo phân tích):
  * (a) Giữ huy hiệu: thanh menu đặt **phía trên** huy hiệu (mất thêm ~56px màn hình).
  * (b) Tắt huy hiệu trong Netlify Dashboard nếu gói của bạn cho phép, rồi báo tôi.

#### 6.2b. Cloudflare Pages (nơi deploy frontend thay Netlify — miễn phí, không giới hạn băng thông)
Netlify gói Free tính theo credit, hết credit thì dừng deploy production. Cloudflare Pages miễn phí: không giới hạn băng thông, 500 lần build/tháng, cho phép dùng thương mại. Hai nơi chạy song song được (cùng 1 repo, cùng backend Render).

1. **Tạo project:** dash.cloudflare.com → **Workers & Pages → Create → Pages → Connect to Git** → chọn repo `ApartmentSaleDN`.
2. **Cấu hình build:**
   * Production branch: `main`
   * Framework preset: `None` (hoặc `Vite`)
   * Root directory: `frontend`
   * Build command: `npm run build`
   * Build output directory: `dist`
3. **Biến môi trường** (Settings → Variables and Secrets → Production và Preview):
   * `NODE_VERSION` = `22`
   * Chép **tất cả biến `VITE_...`** từ Netlify (Site configuration → Environment variables), ví dụ `VITE_MAP_TILE_URL`.
   * **`VITE_API_URL` = `https://roommaster-api-0keh.onrender.com/api/v1`** (bắt buộc — giao diện gọi THẲNG backend Render).
4. **Vì sao gọi thẳng, không proxy:** Render cũng đứng sau Cloudflare và **chặn request từ proxy Cloudflare Workers/Pages Function** (trả 429 + trang "Just a moment…"). Trình duyệt thật gọi thẳng thì không bị chặn.
   * Khác tên miền → cookie Refresh Token không dùng được (Safari chặn cookie bên thứ ba) → giao diện gửi header `X-Token-Transport: body`, backend trả Refresh Token trong JSON, giao diện lưu ở máy (localStorage) và gửi lại khi gia hạn phiên.
   * Netlify / chạy local **không** đặt `VITE_API_URL` → vẫn đi qua proxy cùng tên miền, Refresh Token vẫn trong cookie HttpOnly như cũ.
5. **Render → Environment:**
   * `CORS_ORIGINS` = `https://apartmentsaledn.pages.dev,https://apartmentsaledn.netlify.app` (các tên miền giao diện được gọi thẳng API, cách nhau dấu phẩy).
   * `CLIENT_URL` = tên miền chính đang dùng (link chia sẻ căn `/p/...` dùng tên miền này).
   * `NOMINATIM_USER_AGENT` (nếu có đặt) đổi phần tên miền cho khớp.
   * **CARTO:** thêm tên miền mới vào giới hạn website của key (dashboard.basemaps.carto.com → Your keys), nếu không bản đồ trắng.
6. **Huy hiệu:** Cloudflare không chèn huy hiệu → giao diện tự bỏ khoảng 64px chừa cho huy hiệu Netlify (chỉ chừa khi chạy trên `*.netlify.app`).
7. **Quay lại Netlify:** đổi `CLIENT_URL` trên Render về địa chỉ Netlify. Không cần sửa code.
8. **Giới hạn đã biết:** request gọi thẳng đi tới Render qua 1 tầng proxy (Netlify là 2 tầng) nên với `TRUST_PROXY=2`, IP ghi trong Nhật ký / bộ giới hạn đăng nhập có thể bị khách tự khai qua header. Giới hạn đăng nhập theo SĐT (10 lần / 15 phút) vẫn chặn đoán mật khẩu.

#### 6.3. Điện thoại thật để thử (sau khi deploy)
* **iPhone:** iOS 16.4 trở lên, mở bằng **Safari** (iOS chỉ cài được app từ Safari, Chrome trên iPhone không cài được).
* **Android:** Chrome (hoặc Cốc Cốc / Samsung Internet).
* Cách thử cài đặt: mở `https://apartmentsaledn.netlify.app` → làm theo thanh hướng dẫn cài đặt → mở app từ icon ngoài màn hình chính → bật **Chế độ máy bay** → app vẫn mở và xem được danh sách căn đã xem trước đó.

#### 6.4. Gói thư viện mới — ✅ ĐÃ ĐỒNG Ý (cách A)
* `vite-plugin-pwa` (chỉ dùng khi build — devDependency, miễn phí, mã nguồn mở): tự sinh Service Worker (Workbox), manifest và cơ chế cập nhật bản mới.
* Không cài thư viện nào chạy trong app (kéo để làm mới, chia sẻ, rung đều dùng API có sẵn của trình duyệt).

---

### 7. EPIC-11: Bộ Công cụ Môi giới Nâng cao & Kho phòng Thời gian thực

Epic 11 được thiết kế theo triết lý **Ponytail (Tối giản, 0 đồng, không phát sinh chi phí vận hành hàng tháng)**. Hệ thống tận dụng tối đa hạ tầng sẵn có và các giao thức mở, **KHÔNG BẮT BUỘC** phải mua API Key trả phí:

#### 7.1. Bản đồ Tương tác & Bong bóng giá (Leaflet & OpenStreetMap)
* **Mục đích:** Hiển thị vị trí căn hộ trên bản đồ Đà Nẵng, bong bóng giá (Price Pills) và gom cụm số lượng căn theo khu vực (Marker Clustering).
* **Chi phí:** **0 VND (Miễn phí 100%)**.
* **Giải pháp (✅ đã chốt Cách A — Story 11.2):** Thư viện `leaflet` (đã cài) + tile OpenStreetMap chuẩn `https://tile.openstreetmap.org/{z}/{x}/{y}.png` (kiểu cũ `{s}.tile...` không dùng nữa). Bản đồ chỉ có trong app (đã đăng nhập).
* **Bắt buộc theo [chính sách tile OSM](https://operations.osmfoundation.org/policies/tiles/):** luôn ghi nguồn "© OpenStreetMap" (đã làm), không dùng tải nặng, **không** cho service worker lưu tile để xem offline (đã đảm bảo).
* **Không cần Google Maps JavaScript API:** Tiết kiệm ít nhất $200/tháng chi phí Maps API của Google.
* **Tùy chọn nâng cao (Không bắt buộc):** Khi đông người dùng hoặc muốn giao diện bản đồ khác → MapTiler / Mapbox (gói miễn phí), cần thêm biến `VITE_MAP_TILE_KEY` trên Netlify (key phải giới hạn theo tên miền vì nằm ở frontend). Chỉ đổi 1 dòng URL tile trong `ApartmentMap.tsx`.

#### 7.2. Lập Lộ trình Dẫn khách (Google Maps Deep-link)
* **Mục đích:** Sau khi CTV tick chọn 3-4 căn, hệ thống tự động sắp xếp thứ tự đường đi ngắn nhất theo GPS và mở ứng dụng Google Maps trên điện thoại để dẫn đường xe máy.
* **Chi phí:** **0 VND (Miễn phí 100%)**.
* **Giải pháp:** Sử dụng chuẩn URL Scheme Universal Deep-link của Google Maps:
  `https://www.google.com/maps/dir/?api=1&origin=...&destination=...&waypoints=...`
* **Không tốn phí Google Directions API:** Toàn bộ việc render bản đồ và dẫn đường chuyển sang ứng dụng Google Maps có sẵn trên điện thoại của CTV.
* **Giới hạn (✅ đã chốt Cách A — Story 11.3):** link mở bằng trình duyệt điện thoại chỉ nhận 3 điểm dừng giữa đường (`waypoints`) và URL tối đa 2.048 ký tự → **tối đa 4 căn mỗi lộ trình** (vị trí CTV → 3 căn dừng → 1 căn đích). Đi xe máy: `travelmode=two-wheeler`. Không cần cấu hình.

#### 7.3. Cập nhật Kho phòng Thời gian thực (Server-Sent Events - SSE)
* **Mục đích:** Khi có căn vừa cọc hoặc đổi giá, màn hình điện thoại của CTV tự đổi màu ngay lập tức mà không cần F5.
* **Chi phí:** **0 VND (Miễn phí 100%)**.
* **Giải pháp:** Sử dụng Server-Sent Events (SSE) thuần trên Node.js/Express, không dùng Socket.io hay dịch vụ ngoài đắt đỏ như Pusher ($49+/tháng).
* **Lưu ý triển khai trên Netlify / Render (✅ đã chốt Cách A — Story 11.4):**
  * Proxy `/api/*` của Netlify cắt request sau khoảng 26–30 giây **dù có heartbeat** (không đổi được) → máy chủ **tự đóng luồng sau 25 giây**, app nối lại ngay và gửi `Last-Event-ID` để nhận bù sự kiện bị lỡ. Vẫn gửi `: ping` mỗi 15 giây.
  * App ẩn / mất mạng thì ngắt luồng (tiết kiệm pin, 4G); máy chủ khởi động lại thì app tự tải lại danh sách.
  * Đăng nhập bằng header `Authorization` (dùng `fetch` thay `EventSource`), đi qua proxy như mọi API khác → **không cần cấu hình CORS hay biến mới**.
  * Cần thử trên Netlify thật (Deploy Preview) xem proxy có gom (buffer) luồng không; nếu có → chuyển sang app tự hỏi server mỗi 30 giây.

#### 7.4. Quản lý Vòng đời Hợp đồng & Nhắc Tái ký (Lease Renewal Tracker)
* **Mục đích:** Tự động đếm ngược ngày hết hạn thuê và gửi cảnh báo trước 30 ngày & 15 ngày cho Quản lý và CTV.
* **Chi phí:** **0 VND (Miễn phí 100%)**.
* **Giải pháp (✅ đã chốt Cách A — Story 11.5):** **Không dùng `node-cron`** — Render gói free ngủ sau 15 phút không có truy cập nên lịch 08:00 sẽ không chạy. Thay vào đó máy chủ **quét khi có người mở app lần đầu trong ngày** (giờ Việt Nam, khoá trong collection `job_runs` để chỉ chạy 1 lần), tạo thông báo trong app. Quét theo "còn ≤ 30 / ≤ 15 ngày" nên hôm nào không ai mở app thì hôm sau nhắc bù. Việc dọn ảnh tin CTV (Story 8.6) cũng chạy theo cơ chế này.
* **Telegram:** người đã liên kết Telegram (Epic 6) tự nhận kèm lời nhắc lúc quét — không cần cấu hình thêm.
* **Tùy chọn (Cách B, chưa làm):** muốn nhắc **đúng 08:00** kể cả khi không ai mở app → dùng dịch vụ hẹn giờ ngoài miễn phí (cron-job.org / GitHub Actions) gọi 1 API riêng, cần thêm biến `CRON_SECRET` trên Render.

#### 7.5. Biến môi trường của Epic 11
* **Bắt buộc:** không có.
* **Tùy chọn:** `USD_VND_RATE` trên Render (đã có trong `.env.example`, mặc định 25.000) — tỷ giá cho bảng so sánh căn, ước tính chi phí trên trang khách (Story 11.6) và ghép khách theo ngân sách USD (Story 11.1). `VITE_MAP_TILE_KEY` / `CRON_SECRET` chỉ cần khi chọn các Cách B ở trên.

---

### 8. EPIC-15: Hệ Thống Bản Đồ Địa Không Gian & Khảo Sát Bất Động Sản (Geospatial & Discovery)

Epic 15 tiếp tục trung thành với triết lý **Ponytail (Tối giản, 0 đồng, không mua API Google Maps đắt đỏ)**. Mọi nâng cấp đều sử dụng chuẩn web mở và dịch vụ CDN công cộng miễn phí:

#### 8.1. Bản đồ nền CartoDB Voyager / Positron (Nâng cấp từ OSM)
* **Mục đích:** Thay thế giao diện OpenStreetMap mặc định bằng phong cách bản đồ phẳng (Flat / Minimalist) sang trọng như Airbnb, màu sắc dịu nhẹ giúp các bong bóng giá phòng (`AVAILABLE` xanh, `UPCOMING` cam) nổi bật rõ ràng dưới ánh sáng ngoài trời.
* **⚠️ Cập nhật điều khoản CARTO (kiểm tra 21/11/2026, điều khoản cập nhật 29/09/2026):**
  * **Cần API key** (miễn phí, đăng ký không chờ duyệt). Không có key → tile bị đóng dấu "API key required".
  * App kinh doanh: **miễn phí tối đa 1 triệu lượt tải tile / tháng** (tính chung mọi key của tài khoản). Vượt → gói Basemaps Commercial **$500 / tháng** (10 triệu tile).
  * Key nằm ở frontend → **bắt buộc khóa theo website** trong trang quản lý key để người khác không dùng ké hạn mức.
  * Không được cache tile phía server; không cache trên máy người dùng quá 30 ngày (app không cache tile — Story 11.2).
* **Giải pháp:** CDN tile của CARTO:
  * URL Voyager: `https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=<KEY_CỦA_BẠN>`.
  * Ghi nguồn bắt buộc, hiện rõ trên bản đồ: `© OpenStreetMap contributors, © CARTO` (code tự thêm khi URL là CARTO).
* **Cách cấu hình (Story 15.1):**
  1. Vào https://carto.com/basemaps/ → **Get API key**, đăng ký bằng email của bạn.
  2. Khóa key theo website: `https://apartmentsaledn.netlify.app` và `http://localhost:5173`.
  3. **Netlify** → Site settings → Environment variables → `VITE_MAP_TILE_URL` = URL Voyager ở trên (thay `<KEY_CỦA_BẠN>`) → **deploy lại** (biến `VITE_` được gắn vào lúc build).
  4. **Chạy local:** tạo file `frontend/.env.local` chứa cùng dòng `VITE_MAP_TILE_URL=...` (Vite **không** đọc file `.env` ở gốc repo; `frontend/.env.local` đã nằm trong `.gitignore`).
* **Chưa cấu hình:** app tự dùng tile OpenStreetMap chuẩn như hiện tại (không lỗi, chỉ kém đẹp hơn).
* **Theo dõi hạn mức:** ~50–150 tile mỗi lần mở & kéo bản đồ → đội ~20 CTV dùng hằng ngày ≈ 0,3–0,9 triệu tile / tháng. Xem số liệu trong trang CARTO; sắp vượt → xóa biến để về tile OSM.

#### 8.2. Định vị GPS Thực địa cho CTV (HTML5 Geolocation API)
* **Mục đích:** Khi CTV đang đứng ngoài đường khảo sát, bấm 1 nút `[📍]` là bản đồ tự lướt (`flyTo`) về tọa độ thực tế của môi giới và định vị chấm xanh xung nhịp (Pulsing Blue Dot).
* **Chi phí:** **0 VND (Miễn phí 100%)**.
* **Điều kiện bắt buộc:**
  * Trình duyệt yêu cầu kết nối **HTTPS** mới cho phép gọi GPS (`navigator.geolocation`). Netlify đã bật sẵn HTTPS mặc định.
  * Thiết bị di động của CTV (iPhone/Android) phải bật "Dịch vụ định vị" (Location Services) và bấm **Cho phép (Allow)** khi trình duyệt hỏi quyền.
  * Nếu người dùng từ chối cấp quyền, hệ thống hiển thị thông báo Toast hướng dẫn bật định vị mà không làm gián đoạn trải nghiệm.

#### 8.3. Bộ Định vị Tên đường Tự động Khi Nhập Tin (OSM Nominatim / Photon Geocoding)
* **Mục đích:** Khi Quản lý hoặc CTV nhập căn hộ bằng text địa chỉ (ví dụ: `150 Hoàng Kế Viêm, Ngũ Hành Sơn`) mà không dán link Google Maps, backend tự động phân giải tên đường ra tọa độ GPS để không bị dồn về tâm quận.
* **Chi phí:** **0 VND (Miễn phí 100%)**.
* **Giải pháp:**
  * **Đã chốt dùng OSM Nominatim** (`nominatim.openstreetmap.org`) — có chính sách sử dụng rõ ràng. **Không dùng Photon công khai** (`photon.komoot.io`): người duy trì nói bản công khai chỉ để demo / thử nghiệm, không cam kết hoạt động (chỉ dùng nếu sau này tự cài Photon).
  * **Tuân thủ chính sách sử dụng Nominatim** (https://operations.osmfoundation.org/policies/nominatim/):
    1. Giới hạn tần suất: Tối đa 1 request/giây (hàng đợi nội bộ trong máy chủ).
    2. Bắt buộc có định danh User-Agent riêng (ví dụ: `RoomMaster-Danang/1.0`). Nên kèm cách liên hệ (website app); **có ghi email hay không là do bạn quyết** — code không tự gắn email.
    3. **Bộ nhớ đệm (Geocache):** Lưu kết quả tọa độ tên đường vào MongoDB collection `geocaches` để lần sau các căn cùng tên đường lấy ngay trong 1ms mà không gọi lại API bên ngoài.
    4. Không tải hàng loạt: script định vị lại căn cũ (Story 15.6) cũng đi qua hàng đợi 1 request/giây.
  * Chỉ gửi **tên đường + quận + Đà Nẵng** ra ngoài — không gửi số nhà, tên / SĐT chủ.
* **Cấu hình:** không bắt buộc. Muốn đổi định danh → thêm `NOMINATIM_USER_AGENT` trong **Render → Environment** (backend), VD `RoomMaster-Danang/1.0 (+https://apartmentsaledn.netlify.app)`.

#### 8.4. Bản đồ Vị trí Chính xác cho Trang Khách Thuê (`/p/:slug`)
* **✅ Quyết định Project Owner (21/11/2026):** hiển thị **đúng vị trí + địa chỉ đầy đủ**, không làm lệch (Story 15.5). Vị trí chính xác lấy từ link Google Maps hoặc ghim kéo tay trong form (Story 15.7).
* **Chi phí:** **0 VND** — bản đồ dùng tile như mục 8.1; nút `[Chỉ đường]` dùng link chuẩn của Google `https://www.google.com/maps/search/?api=1&query=<lat>,<lng>` (không cần key, không tính phí).
* **Không cần cấu hình.**

#### 8.5. Biến môi trường của Epic 15
* **Bắt buộc:** **Không có** — thiếu biến thì app vẫn chạy (dùng tile OSM, User-Agent mặc định).
* **Khuyên làm để có bản đồ CARTO đẹp (Story 15.1):**
  * `VITE_MAP_TILE_URL` (**frontend** — Netlify + `frontend/.env.local`): URL tile CARTO **kèm `?key=`** (xem mục 8.1). Không khai báo → tile OpenStreetMap chuẩn.
* **Tùy chọn:**
  * `NOMINATIM_USER_AGENT` (**backend** — Render + `.env` gốc): định danh app khi gọi định vị tên đường (mặc định: `RoomMaster-Danang/1.0`).

---

### 9. EPIC-16: Bảng Điều Khiển Quản Trị & Giám Sát Hoạt Động (Admin Console)
Epic 16 hoạt động hoàn toàn **nội bộ**, tái sử dụng hạ tầng sẵn có:
* **Hạ tầng sử dụng:** MongoDB Atlas (lưu Activity Log, Sessions, Alerts, Announcements), JWT Auth, WebSocket/SSE.
* **Chi phí:** **0 VND**.
* **Biến môi trường bắt buộc:** **Không có** (tái sử dụng `MONGODB_URI`, `JWT_SECRET`).
* **Tính năng theo dõi hạn mức bên ngoài (Story 16.8):** Hệ thống tự động kiểm tra trạng thái các key đã cấu hình (Cloudinary credits, Gemini AI, Atlas Storage 512MB, CARTO tiles, Telegram bot) để cảnh báo Admin khi key hỏng hoặc gần chạm trần gói miễn phí.

---

### 10. EPIC-17: Tự Động Hóa Đăng Tin Đa Kênh (Zalo, WhatsApp) & Chuẩn Hóa Bản Đồ Google

Epic 17 giải quyết triệt để bài toán **phân phối tin đa kênh cho CTV** và **chuẩn hóa vị trí bản đồ 100%**, tuân thủ triệt để triết lý **Ponytail (0 VND chi phí hàng tháng, không mua Google Maps API, không dùng bot lậu tránh bị khóa tài khoản Zalo)**:

#### 10.1. Tự Động Đăng Bài Lên Zalo (An Toàn Tuyệt Đối, 0 VND)
* **Thực tế kỹ thuật Zalo:** Zalo không cấp Open API miễn phí cho tài khoản cá nhân đăng bài lên Nhật ký (Timeline) hay nhóm chat. Mọi công cụ bot cào/gửi tự động không chính thức đều có nguy cơ bị Zalo quét khóa tài khoản vĩnh viễn.
* **Giải pháp 1-Chạm Bán Tự Động (Story 17.1 & 17.2):**
  * **Cơ chế:** Khi CTV bấm `[💬 Đăng Zalo]`, hệ thống tự động:
    1. Soạn bài viết tối ưu SEO Zalo (Tiêu đề, Giá, Tiện ích, Link phòng kèm mã định danh CTV).
    2. Tự động áp dụng thuật toán **Spin Text (Spintax Engine)** hoán đổi từ đồng nghĩa để bài viết không bị trùng lặp khi đăng nhiều nhóm.
    3. Tự động copy bài vào Clipboard và tải 4 ảnh phòng nét nhất (1600px từ Cloudinary).
    4. Kích hoạt Universal Deep-link Scheme `zalo://` (mobile) hoặc mở `https://chat.zalo.me/` (desktop).
  * **Yêu cầu & Cấu hình:**
    * **Chi phí:** **0 VND (Miễn phí 100%)**.
    * **API Key:** **KHÔNG CẦN**. Không cần đăng ký Zalo Developers hay Zalo OA tốn phí.
    * **Điều kiện trình duyệt:** Cần kết nối **HTTPS** để chạy Clipboard API (`navigator.clipboard.writeText`) — Netlify đã có sẵn.

#### 10.2. Tự Động Đăng Bài & Chào Khách Qua WhatsApp (0 VND)
* **Phục vụ thị trường khách ngoại quốc / Expat tại Đà Nẵng (Story 17.1 & 17.3):**
  * **Cơ chế:** Khi bấm `[📱 Đăng WhatsApp]`, hệ thống tự động:
    1. Dịch thông tin căn hộ sang Tiếng Anh chuẩn văn phong Expat.
    2. Tự động quy đổi giá thuê VND sang USD.
    3. Tự động tính cự ly đi bộ ra bãi biển Mỹ Khê (`~350m to My Khe Beach - 4 mins walk`) bằng công thức toán học Haversine (không tốn phí Distance Matrix API).
    4. Định dạng chuẩn WhatsApp Markdown (`*bold*`, `_italic_`).
    5. Mở thẳng deep-link `https://wa.me/?text={encoded_content}` để CTV gửi ngay vào các nhóm chat Expat.
  * **Yêu cầu & Cấu hình:**
    * **Chi phí:** **0 VND**.
    * **API Key:** **KHÔNG CẦN**. Sử dụng giao thức WhatsApp Click-to-Chat URI Scheme chuẩn của Meta.

#### 10.3. Giải Mã Tọa Độ Mọi Link Google Maps (Omnichannel URL Resolver - Story 17.5)
* **Vấn đề:** Môi giới thường dán link Google Maps rút gọn từ điện thoại di động (`https://maps.app.goo.gl/...`), link Plus Code (`7P28+3F Đà Nẵng`), hoặc link tìm kiếm. Trước đây các link này dễ bị lỗi khi chuyển hướng nhiều tầng hoặc gặp trang đồng ý cookie của Google.
* **Giải pháp backend:**
  * Bộ giải mã `resolveMapCoordinates` theo dõi sâu tối đa 5 bước redirect HTTP Header `location`.
  * Bóc tách chuẩn xác tọa độ cắm ghim `!3d..!4d..` hoặc `@lat,lng` mà **KHÔNG CẦN MUA GOOGLE MAPS GEOCODING / PLACES API** (tiết kiệm $200–$500/tháng).
  * Giải mã Plus Code (Open Location Code) bằng thuật toán mã nguồn mở chạy offline trên máy chủ.
  * Bảo vệ an ninh tuyệt đối: Chống tấn công SSRF bằng whitelist tên miền Google Maps (`maps.app.goo.gl`, `goo.gl/maps`, `maps.google.com`).
* **Yêu cầu & Cấu hình:**
  * **Chi phí:** **0 VND**.
  * **API Key:** **KHÔNG CẦN**.
  * **Cấu hình mạng:** Máy chủ Render (Backend) cần có kết nối Internet bình thường để gọi HTTP HEAD/GET lấy header redirect (Render đã có sẵn).

#### 10.4. Ghim Vị Trí Trên Form & Rà Soát Chất Lượng Bản Đồ (Story 17.4 & 17.6)
* **Interactive Pin-on-Map Picker (`ApartmentModal.tsx`) & Map QA (`/admin/map-qa`):**
  * Tích hợp bản đồ Leaflet có marker kéo thả trực quan.
  * Hỗ trợ nút `[🎯 Vị trí hiện tại]` sử dụng GPS thiết bị (`navigator.geolocation`).
  * Tùy chọn xem ảnh Vệ tinh (Satellite Imagery) qua CDN Esri World Imagery công cộng miễn phí (`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}`) — không cần key.
* **Yêu cầu & Cấu hình:**
  * **Chi phí:** **0 VND**.
  * **Điều kiện bắt buộc:** Điện thoại của môi giới phải bật "Dịch vụ định vị" (Location Services) và bấm **Cho phép** khi trình duyệt hỏi quyền truy cập GPS.

---

#### 10.5. Bảng Tổng Hợp Cấu Hình Cho Epic 17

| Thông số / Biến | Nơi cấu hình | Bắt buộc? | Mục đích sử dụng | Giá trị mặc định nếu bỏ trống |
| :--- | :--- | :---: | :--- | :--- |
| **`USD_VND_RATE`** | Backend (Render / `.env`) | Không | Tỷ giá quy đổi tiền thuê sang USD trên bài đăng WhatsApp (Story 17.3) | `25000` (1 USD = 25.000 VNĐ) |
| **`VITE_MAP_TILE_URL`** | Frontend (Netlify / `.env.local`) | Không | URL bản đồ nền CARTO (đẹp mắt) hoặc để trống dùng OpenStreetMap | Tile OpenStreetMap chuẩn |
| **`NOMINATIM_USER_AGENT`** | Backend (Render / `.env`) | Không | Định danh app khi gọi reverse geocoding điền tên đường ngược | `RoomMaster-Danang/1.0` |
| **HTTPS (SSL)** | Netlify & Render | **Có** | Bắt buộc cho Clipboard API & HTML5 Geolocation API | Đã có sẵn trên Netlify & Render |
| **Google Maps API Key** | — | **KHÔNG CẦN** | Hệ thống tự giải mã link HTTP & dùng Leaflet | **0 VND — Không tốn chi phí** |
| **Zalo OA / WhatsApp Cloud API Key** | — | **KHÔNG CẦN** | Dùng Deep-link 1-chạm cá nhân, không bị khóa tài khoản | **0 VND — Không tốn chi phí** |

---

### 11. COVER EPIC: Cấu Hình Telegram MTProto Client (Userbot Scraper Tự Động & Lắng Nghe Thời Gian Thực)

#### 11.1. Tại sao cần `TELEGRAM_API_ID` & `TELEGRAM_API_HASH` thay vì Bot Telegram thông thường?

* **Hạn chế của Bot Telegram thông thường (`@BotFather` ở Epic 3):**
  * Theo cơ chế bảo mật **Privacy Mode** của Telegram, một Bot thông thường **hoàn toàn KHÔNG THỂ đọc được lịch sử tin nhắn cũ** trong nhóm trước thời điểm bot được thêm vào.
  * Bot cũng **không thể tự tham gia nhóm kín** nếu không có admin nhóm trực tiếp mời/add bot vào.
  * Vì vậy, nếu muốn cào 30–50 bài đăng cũ của một tài khoản cụ thể (ví dụ: *"Trần Minh Hiếu"*) trong các nhóm BĐS Đà Nẵng, Bot thông thường hoàn toàn bất khả thi.

* **Sức mạnh của Telegram MTProto Client (Userbot):**
  * Sử dụng giao thức chính thống **MTProto** của Telegram (thông qua thư viện mã nguồn mở `telegram` / GramJS trên Node.js).
  * Chạy dưới danh nghĩa một **phiên làm việc của người dùng thật** (User Session).
  * Cho phép:
    1. Đọc lại toàn bộ lịch sử tin nhắn cũ trong bất kỳ nhóm nào mà tài khoản đó đang tham gia (kể cả nhóm kín kiểm duyệt gắt gao).
    2. Lọc chính xác các bài đăng của tài khoản mục tiêu (`Trần Minh Hiếu`).
    3. Tải trực tiếp **toàn bộ album ảnh gốc** với độ phân giải cao nhất từ Telegram CDN.
    4. Tự động lắng nghe thời gian thực: khi tài khoản mục tiêu đăng bài mới, hệ thống nạp ngay vào kho hàng trong 3 giây.

* **Kiến Trúc Tự Phục Vụ Thông Minh (Self-Service Architecture) — Người dùng tự kết nối:**
  * **Tầng 1 (Hệ Thống — Lập trình viên làm 1 lần duy nhất):** Đăng ký một bộ App Credentials (`TELEGRAM_API_ID` và `TELEGRAM_API_HASH`) trên `my.telegram.org` (miễn phí 100%, 0 VND trọn đời) để định danh ứng dụng của bạn với máy chủ Telegram.
  * **Tầng 2 (Người dùng cuối — Môi giới / Quản lý tự thao tác trên Web):**
    * Môi giới truy cập vào trang Web (`/admin/telegram-scraper`), bấm **"Kết nối Telegram cá nhân"**, nhập Số điện thoại và mã OTP nhận từ app Telegram.
    * **Môi giới KHÔNG CẦN đăng ký tài khoản lập trình viên hay lấy bất kỳ API Key nào!**
    * Hệ thống lưu chuỗi phiên an toàn (`sessionString` được mã hóa AES-256) gắn liền với tài khoản của họ trong cơ sở dữ liệu.
    * Nhờ vậy, môi giới vốn đã ở sẵn trong các nhóm BĐS kín có thể dùng ngay quyền thành viên của mình để cào tin, mà lập trình viên không cần phải có mặt trong những nhóm đó!

---

#### 11.2. Hướng dẫn chi tiết từng bước lấy `TELEGRAM_API_ID` và `TELEGRAM_API_HASH` (Dành cho Lập trình viên / Quản trị viên)

Việc đăng ký này hoàn toàn **miễn phí 100%**, chỉ thực hiện **duy nhất 1 lần**:

##### 📍 Bước 1: Truy cập cổng quản lý Telegram Developer
* Mở trình duyệt web truy cập: [https://my.telegram.org](https://my.telegram.org)

##### 📍 Bước 2: Đăng nhập bằng số điện thoại Telegram của bạn
* Tại ô **Your Phone Number**, nhập số điện thoại Telegram của bạn theo định dạng quốc tế (bắt đầu bằng dấu `+` và mã quốc gia `84`, bỏ số 0 ở đầu).
  * *Ví dụ:* Số của bạn là `0912 345 678` $\rightarrow$ Nhập: `+84912345678`.
* Bấm nút **Next**.

##### 📍 Bước 3: Nhập mã xác nhận (Confirmation Code)
* **LƯU Ý QUAN TRỌNG:** Telegram **KHÔNG gửi tin nhắn SMS**, mà gửi mã trực tiếp vào ứng dụng Telegram trên điện thoại/máy tính của bạn từ tài khoản thông báo chính thức có tích xanh mang tên **"Telegram"**.
* Mở ứng dụng Telegram, tìm tin nhắn mới nhất từ **Telegram**.
* Sao chép chuỗi mã xác nhận (chuỗi gồm chữ hoa, chữ thường và chữ số, ví dụ: `kLm89A1b2C`).
* Quay lại trang web [https://my.telegram.org](https://my.telegram.org), dán mã vào ô **Confirmation code**.
* Bấm nút **Sign In**.

##### 📍 Bước 4: Vào mục API development tools
* Sau khi đăng nhập thành công, bạn sẽ thấy trang chủ tài khoản với 3 lựa chọn:
  1. **API development tools** *(Công cụ phát triển API)*
  2. *Delete account*
  3. *Log out*
* Nhấp chuột vào dòng chữ **"API development tools"**.

##### 📍 Bước 5: Điền biểu mẫu tạo ứng dụng (Create new application)
* Bạn điền thông tin vào các trường như sau:
  * **App title:** Tên ứng dụng của bạn (ví dụ: `Danang Apartment Scraper` hoặc `RoomMaster Telegram`).
  * **Short name:** Tên viết tắt viết liền không dấu, từ 5–32 ký tự (ví dụ: `dn_scraper` hoặc `roommaster_app`).
  * **URL:** Điền địa chỉ web ứng dụng hoặc để `http://localhost:5173`.
  * **Platform:** Chọn `Web` hoặc `Other`.
  * **Description:** Điền mô tả ngắn hoặc để trống (ví dụ: `Scraper bot for Danang apartment listings`).
* Nhấp nút **"Create application"**.

##### 📍 Bước 6: Sao chép `api_id` và `api_hash`
* Sau khi bấm tạo, trang web sẽ hiển thị ngay thông tin ứng dụng của bạn:
  * **`App api_id:`** Một dãy số nguyên (ví dụ: `28475921`).
  * **`App api_hash:`** Một chuỗi mã hóa ký tự hexa (ví dụ: `d8f2a1b3c4e5f67890abcdef12345678`).
* ⚠️ **Bảo mật:** Sao chép 2 giá trị này và lưu trữ cẩn thận. Tuyệt đối không đẩy file `.env` chứa `api_hash` lên kho mã nguồn công khai (GitHub public).

---

#### 11.3. Cấu hình vào dự án

##### A. Môi trường phát triển cục bộ (Local Development)
* Mở file `.env` ở thư mục gốc của dự án (`d:\CODE\AppartmentSaleProject\.env`), điền 2 giá trị vừa lấy:
  ```env
  # ==========================================
  # CẤU HÌNH TELEGRAM USERBOT (COVER EPIC CE-01)
  # ==========================================
  TELEGRAM_API_ID=28475921
  TELEGRAM_API_HASH=d8f2a1b3c4e5f67890abcdef12345678
  ```

##### B. Môi trường Máy chủ chạy thật (Production — Render.com)
1. Đăng nhập [Render Dashboard](https://dashboard.render.com).
2. Chọn dịch vụ Web Service của Backend (`apartment-sale-api`).
3. Nhấp vào mục **Environment** ở menu bên trái.
4. Bấm **Add Environment Variable** và thêm 2 cặp biến:
   * Key: `TELEGRAM_API_ID` — Value: `28475921`
   * Key: `TELEGRAM_API_HASH` — Value: `d8f2a1b3c4e5f67890abcdef12345678`
5. Bấm **Save changes** để Render tự động nạp cấu hình mới.

---

#### 11.4. Quy trình Môi giới / Quản lý tự kết nối Telegram trên Web (Self-Service User Experience)

Khi tính năng hoàn tất, quy trình người dùng sử dụng cực kỳ đơn giản và an toàn:

1. **Truy cập trang công cụ:** Môi giới vào trang Quản trị $\rightarrow$ **Cào tin Telegram** (`/admin/telegram-scraper`).
2. **Bắt đầu kết nối:** Màn hình hiển thị thẻ *"Kết nối tài khoản Telegram cá nhân"*. Môi giới bấm `[🔗 Kết nối tài khoản]`.
3. **Nhập số điện thoại:** Nhập số điện thoại cá nhân (ví dụ: `0905123456` hoặc `+84905123456`). Bấm `[Gửi mã xác nhận]`.
4. **Nhận OTP:** Ứng dụng Telegram trên điện thoại của môi giới sẽ nhận được thông báo mã OTP 5 chữ số từ Telegram.
5. **Xác nhận OTP:** Môi giới nhập mã 5 chữ số trên giao diện web. (Nếu tài khoản có cài mật khẩu 2 lớp 2FA, web sẽ hiện thêm ô nhập mật khẩu 2FA).
6. **Hoàn tất:**
   * Màn hình lập tức báo xanh: `✅ Đã kết nối: Trần Minh Hiếu (+84 905***456)`.
   * Danh sách các nhóm Telegram mà người này đang tham gia sẽ tự động hiển thị trong ô chọn nhóm.
   * Người dùng nhập tên tài khoản mục tiêu (*"Trần Minh Hiếu"*), chọn số lượng bài cần lấy $\rightarrow$ Bấm `[🚀 Bắt đầu quét & Nạp căn hộ]`.
7. **Quyền riêng tư & Ngắt kết nối:** Người dùng có thể bấm nút `[❌ Hủy kết nối Telegram]` bất kỳ lúc nào để xóa phiên làm việc khỏi hệ thống.

---

#### 11.5. Hạn mức & Cơ chế An toàn tuyệt đối (Anti-Flood & Rate Limiting)

* **Chi phí:** **0 VND vĩnh viễn** — Telegram MTProto API không thu bất kỳ khoản phí nào của lập trình viên hay người dùng.
* **Bảo vệ tài khoản không bị Telegram khóa / giới hạn (Anti-Ban / Anti-Flood):**
  1. **Giãn cách tự động (Rate Limiter):** Hệ thống lập trình sẵn khoảng chờ (delay) từ **1.5 đến 2.0 giây** giữa mỗi lần tải bài viết và tải ảnh.
  2. **Bắt lỗi `FloodWaitError` thông minh:** Nếu gửi yêu cầu quá nhanh và Telegram trả về mã yêu cầu chờ (ví dụ: chờ 10 giây), hệ thống tự động tạm dừng đúng 10 giây và tiếp tục một cách êm ái, không gây ra lỗi sập hoặc bị đánh cờ spam.
  3. **Mã hóa phiên đăng nhập:** Chuỗi `sessionString` được mã hóa chuẩn **AES-256-GCM** bằng khóa riêng `SESSION_ENCRYPTION_KEY` (Story 32.2; chưa đặt thì dùng khóa từ `JWT_SECRET`) trước khi lưu vào MongoDB, chống rò rỉ phiên kể cả khi bị lộ database.

---

#### 11.6. Bảng Tổng Hợp Cấu Hình Cho Cover Epic

| Thông số / Biến | Nơi cấu hình | Bắt buộc? | Mục đích sử dụng | Nguồn lấy |
| :--- | :--- | :---: | :--- | :--- |
| **`TELEGRAM_API_ID`** | Backend (Render / `.env`) | **Có** | ID ứng dụng MTProto Client kết nối máy chủ Telegram | Đăng ký miễn phí tại [my.telegram.org](https://my.telegram.org) |
| **`TELEGRAM_API_HASH`** | Backend (Render / `.env`) | **Có** | Mã bí mật ứng dụng MTProto Client | Đăng ký miễn phí tại [my.telegram.org](https://my.telegram.org) |
| **`SESSION_ENCRYPTION_KEY`** | Backend (Render / `.env`) | Nên có | Khóa mã hóa `sessionString` (≥ 32 ký tự, Story 32.2). Để trống = dùng khóa từ `JWT_SECRET` như cũ | Tự tạo: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`; Render Blueprint tự sinh |
| **Số điện thoại & OTP** | Giao diện Web (`/admin/telegram-scraper`) | Khi dùng | Người dùng tự nhập trên trình duyệt để kết nối | Ứng dụng Telegram cá nhân của người dùng |
| **Chi phí hàng tháng** | — | — | Toàn bộ giao thức MTProto Client | **0 VND — Miễn phí 100% trọn đời** |

---

#### 11.7. EPIC-18: Xử lý sự cố khi kết nối Telegram cá nhân (cập nhật 26/11/2026)
Trang kết nối: Quản lý `/telegram-scraper`, Admin `/admin/telegram-scraper`. Không cần biến môi trường mới.

**1. Mã OTP được gửi ở đâu?** Telegram tự chọn kênh, không phải lúc nào cũng vào app:
| Kênh Telegram chọn | Nơi tìm mã |
|---|---|
| Ứng dụng Telegram | Chat **Telegram** (dấu tích xanh) trên thiết bị đang đăng nhập |
| Email đăng nhập (tài khoản đã bật *Login Email*) | Hộp thư email đã đăng ký — xem cả **Spam / Quảng cáo** |
| SMS / cuộc gọi / Fragment | Tin nhắn điện thoại / cuộc gọi đọc mã / trang fragment.com |
| Bắt buộc thiết lập email | Telegram → Cài đặt → Quyền riêng tư & Bảo mật → **Email đăng nhập**, thiết lập rồi gửi lại mã |

Từ Story 18.1, trang ghi đúng kênh và có nút gửi lại qua SMS / cuộc gọi khi Telegram cho phép.

**2. Không nhận được mã ở đâu cả:**
* Xem **Render → roommaster-api → Logs**, tìm dòng `[Telegram login] sentCode type=...` (Story 18.0) để biết Telegram đã gửi qua kênh nào.
* **Đừng bấm gửi mã liên tục** — quá vài lần Telegram khóa gửi mã (`FLOOD_WAIT`) từ vài phút đến vài giờ.
* Đối chiếu `TELEGRAM_API_ID` trên Render với ứng dụng tại my.telegram.org (chỉ so vài số cuối, không chép hash ra ngoài). Render và `backend/.env` phải dùng cùng ứng dụng.
* Dùng cách khác: **quét QR trên máy tính** (Story 18.4) hoặc **chuyển tiếp bài cho Bot** (Story 18.6).

**3. Đã kết nối nhưng bị ngắt (`SESSION_REVOKED`):**
* Không bấm "Chấm dứt các phiên khác" trong Telegram (sẽ đăng xuất thiết bị "ApartmentDN Web").
* Phiên mới có thể bị Telegram giới hạn trong 24 giờ đầu — nếu bị ngắt, kết nối lại 1 lần rồi chờ.
* Đổi `SESSION_ENCRYPTION_KEY` làm mọi phiên Telegram đã lưu mất hiệu lực. Đổi `JWT_SECRET` thì **không** ảnh hưởng, miễn là đã đặt `SESSION_ENCRYPTION_KEY` và phiên đã được dùng ít nhất 1 lần sau khi đặt (Story 32.2 tự mã hóa lại phiên cũ).

**4. Đường dự phòng không cần đăng nhập (Story 18.6):** Quản lý / Admin liên kết Bot trong app (`/start <mã>`), sau đó **chuyển tiếp bài hoặc album** từ nhóm BĐS vào chat riêng với Bot → bài được AI bóc tách và nạp vào Bảng hàng với người chuyển tiếp là người phụ trách. Cần `TELEGRAM_BOT_TOKEN` (đã có ở Epic 03) và chỉ 1 máy chủ nhận tin của bot.

**5. Gói thư viện mới (Story 18.4, đã được duyệt):** `qrcode` (frontend, MIT, ~30KB) để vẽ QR đăng nhập ngay trên trình duyệt — **không gửi token đăng nhập ra dịch vụ ngoài**.

---

### 12. EPIC-19: Khắc Phục Kết Quả QA Audit — Việc Cần Cấu Hình

Epic 19 chủ yếu sửa code, **không thêm biến môi trường bắt buộc**. Các việc cấu hình / vận hành đi kèm, theo Story:

| Story | Việc cần làm | Nơi làm | Ai làm | Khi nào |
|---|---|---|---|---|
| **19.2** | Deploy lại frontend Netlify từ `main` **hoặc** deploy bản chỉ chuyển hướng sang `apartmentsaledn.pages.dev`. Trước khi làm được: nhắc Quản lý / CTV **chỉ dùng link `pages.dev`** để kết nối Telegram. | Netlify → Deploys | Chủ dự án | Khi Netlify có credit (đầu chu kỳ tháng mới) |
| **19.1** | Đặt `USD_VND_RATE` (tỷ giá hiện hành) — sau Story 19.1, bài WhatsApp dùng đúng biến này thay vì số ghi cứng. Bỏ trống = 25.000. | Render → Environment | Chủ dự án | Trước khi merge 19.1 (tùy chọn) |
| **19.4** | Sau khi deploy: chạy lại `npm run geocode-streets` (backend) để tạo tọa độ cho các đường có số hiệu (An Thượng 1…40, Mỹ An 1…, 2/9, 30/4). Khóa cache cũ dạng "an thuong" không còn dùng. | Render → Shell (hoặc máy local trỏ DB thật) | Lập trình viên | Ngay sau deploy 19.4 |
| **19.9** | **IP khách:** xác nhận header IP thật do hạ tầng Render đặt (`CF-Connecting-IP` / `True-Client-IP`) trước khi đổi cách đọc IP; giữ `TRUST_PROXY` hiện tại cho tới khi Story 19.9 merge. Sau merge: kiểm tra Nhật ký hoạt động ghi đúng IP mạng của bạn (tra ở whatismyip). | Render → Environment + Nhật ký hoạt động | Chủ dự án + Lập trình viên | Khi làm 19.9 |
| **19.9** | **Content-Security-Policy:** thêm vào `frontend/public/_headers` (trong code, không cấu hình tay). Nếu sau này đổi backend / thêm dịch vụ ảnh, bản đồ → phải bổ sung tên miền vào `connect-src` / `img-src`, nếu không trang sẽ không tải được dữ liệu. | Code (`_headers`) | Lập trình viên | Khi làm 19.9 |
| **19.12** | Cài gói dev `vitest` (miễn phí, MIT) cho backend + frontend; chạy `npm test` trước mỗi lần merge. | `package.json` | Lập trình viên | Khi làm 19.12 |
| **19.12** | **Giấy phép bản đồ:** key CARTO đang ở gói *Free – Non-commercial*. Chọn 1: (a) chuyển key sang gói thương mại tại dashboard.basemaps.carto.com, hoặc (b) đổi `VITE_MAP_TILE_URL` sang nguồn bản đồ cho phép dùng thương mại miễn phí (Story 19.12 đề xuất nguồn cụ thể). Đổi biến → deploy lại frontend. | CARTO / Cloudflare Pages → Variables | Chủ dự án | Trước khi mở rộng người dùng |
| **19.12** | Sau khi Netlify chạy bản mới (hoặc tắt hẳn Netlify): báo lập trình viên xóa phần tương thích ngược cho giao diện cũ trong API cào tin. | — | Chủ dự án báo | Sau mục 19.2 ở trên |

**Không cần làm gì thêm** cho các Story 19.3, 19.5, 19.6, 19.7, 19.8, 19.10, 19.11 (chỉ sửa code, deploy như bình thường).

**Lưu ý repo công khai:** báo cáo QA chi tiết (`docs/QA_AUDIT_REPORT.md`) mô tả điểm yếu kèm vị trí trong code. Repo đang để **Public** → nên ưu tiên Story 19.1, 19.2, 19.9 (nhóm bảo mật / rò rỉ dữ liệu) trước khi đẩy báo cáo lên GitHub.




---

### 13. CE-03: Trùng Nhầm Đường Đánh Số (Mỹ An 22 ↔ Mỹ An) — Việc Cần Làm Sau Deploy

CE-03 chỉ sửa code, **không thêm biến môi trường**. Sau khi deploy, chạy 1 lần script rà các căn đã bị luật cũ **tự gộp nhầm** (VD tin ở `Mỹ An 22` thành nguồn phụ của căn `Mỹ An`):

1. Mở terminal VS Code (PowerShell) tại thư mục `backend`.
2. Đặt chuỗi kết nối DB thật **chỉ cho phiên terminal này** (không lưu vào file, không dán vào chat):
   `$env:MONGODB_URI = "<chuỗi kết nối lấy ở MongoDB Atlas → Connect → Drivers>"`
3. Chạy thử (chỉ đọc): `npm run audit-street-dedup` → in tóm tắt và tạo file `audit-street-dedup-<ngày>.csv` (đã nằm trong `.gitignore`, không có SĐT).
4. Mở CSV kiểm tra. Nếu đúng là gộp nhầm: `npm run audit-street-dedup -- --apply` → gắn cờ **"Cần kiểm tra"** cho các căn đó (không đổi ngày cập nhật, không xóa, không tự tách nguồn). Quản lý vào từng căn → mục Nguồn → xóa nguồn sai và tạo lại căn đúng.
5. Đóng terminal (biến `$env:MONGODB_URI` mất theo).

Phát hiện bằng cách tìm trong nội dung tin gốc tên đường **cùng tên, khác số** với căn chính → có thể có vài dòng báo nhầm (VD tin nhắc "gần Mỹ An 3"); vì vậy luôn chạy thử và xem CSV trước khi `--apply`.

Đường ngày lễ (30/4, 2/9…) đổi khóa tọa độ sang dạng `30 thang 4`: cache tọa độ cũ của các đường này tự hết hiệu lực, không cần làm gì (lần tìm sau sẽ tra lại).

---

### 14. EPIC-27: Thông Báo Đẩy Nhắc Lịch Hẹn (Web Push — VAPID)

**Dùng để làm gì?** Đến mốc nhắc, điện thoại CTV hiện thông báo + rung **kể cả khi đã đóng app**. Máy chủ ký mỗi thông báo bằng cặp khóa VAPID của riêng bạn; Google / Apple / Mozilla chuyển tới máy. Miễn phí, không cần tài khoản Firebase / OneSignal.

**Không cấu hình thì sao?** Thông báo đẩy tự tắt (trang Hồ sơ ghi "Máy chủ chưa bật Web Push"); nhắc qua **Telegram** và **hộp báo thức trong app** vẫn chạy.

**Các bước (làm 1 lần):**
1. Mở terminal VS Code tại thư mục `backend`, chạy: `npx web-push generate-vapid-keys`
2. Màn hình in ra `Public Key` và `Private Key`. **Không dán vào chat, không commit vào git.**
3. Vào [Render Dashboard](https://dashboard.render.com) → service backend → **Environment** → **Add Environment Variable**, thêm:
   - `VAPID_PUBLIC_KEY` = Public Key
   - `VAPID_PRIVATE_KEY` = Private Key
   - `VAPID_SUBJECT` = `mailto:<email của bạn>` (để nhà cung cấp push liên hệ khi có sự cố)
4. **Save Changes** → Render tự deploy lại. Chạy local thì điền 3 biến vào `.env` ở gốc repo.
5. Kiểm tra: đăng nhập app trên điện thoại → **Hồ sơ** → **Thông báo trên máy này** → **Bật thông báo nhắc lịch** → **Gửi chuông thử**.

**Lưu ý:**
- **Không đổi khóa** sau khi đã chạy thật: đổi khóa thì mọi máy phải bấm bật thông báo lại.
- Frontend **không cần** biến nào: app tự lấy Public Key từ máy chủ (`/notifications/push-key`).
- iPhone: cần **iOS 16.4+** và **Thêm vào Màn hình chính**, mở app từ biểu tượng rồi mới bật được. Safari thường không nhận thông báo đẩy → dùng Telegram hoặc nút **Vào Lịch** (file `.ics`).
