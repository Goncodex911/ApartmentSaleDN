# Báo Cáo Kiểm Thử & Rà Soát Hệ Thống (QA Audit Report)

- **Dự án:** `AppartmentSaleProject` (ApartmentDN)
- **Vai trò thực hiện:** QA Tester / Technical Auditor
- **Phạm vi kiểm tra:** Toàn bộ mã nguồn Backend (`backend/src`), Frontend (`frontend/src`), cấu hình build/PWA/deploy và các thay đổi đang phát triển (Epic 18 - Kết nối Telegram).
- **Trạng thái kiểm thử tự động & Build đã chạy:**
  - `backend`: `npx tsc --noEmit` & `npm run build` (`tsc`) → **Đạt (exit code 0)**.
  - `frontend`: `npx tsc --noEmit` & `npm run build` (`tsc && vite build`) → **Đạt (exit code 0)**, đóng gói `1901 modules` trong `4.78s`, precache PWA `22 entries (1453.46 KiB)`. Tuy nhiên có **cảnh báo bundle JS chính vượt 500 kB** (`dist/assets/index-CDfuCiqQ.js` = `694.43 kB`, `gzip: 207.80 kB`).
  - **Khoảng trống kiểm thử:** Cả `backend/package.json` và `frontend/package.json` đều chưa có script `test` hay `lint` tự động (chỉ có script `backend/src/scripts/test-google-maps.ts` chạy riêng cho phân giải Google Maps).

---

## Tóm Tắt Nhanh Theo Mức Độ

| Mức độ | Số lượng | Trọng tâm vấn đề |
|---|---:|---|
| **Critical (Nghiêm trọng / Chặn workflow)** | 5 | Link Zalo/WhatsApp chết 404; lộ số nhà & quảng cáo sai tiện ích; mất phiên Telegram OTP trên desktop; Telegram gộp trùng bị báo sai là không phải tin thuê; trang MapQA vỡ ảnh, crash khi tọa độ rỗng & lỗi 500 API. |
| **High (Lỗi logic / thuật toán cốt lõi)** | 6 | `streetKey` làm gãy khử trùng/geocode đường số & khu An Thượng; Plus Code lệch 111 km phía Nam Đà Nẵng; Studio `bedrooms: 0` bị ép thành `1` / mất bộ lọc; Map View không chạy tìm kiếm tự nhiên; popover bị cắt & click modal mở nhầm chi tiết căn; Manager nhận thông báo lỗi Telegram bị đá về trang không có quyền. |
| **Medium (Lỗi UX / đồng bộ trạng thái)** | 8 | Không xóa trắng được SĐT Zalo/Lời chào; Telegram cá nhân không tự cập nhật UI; Zalo 1-chạm báo sai số ảnh & dễ kẹt popup; MatchShareModal tự ghi chú CRM khi chỉ xem; bấm trùng nút Tải thêm; xóa video còn dùng ở tin CTV khác; phân vùng GPS sai khu vực; chi tiết căn không đồng bộ realtime từ Bản đồ. |
| **Performance & Tối ưu mã nguồn** | 4 | Bundle chính 694 kB do không code-split; Geo fallback chỉ lấy 100 dòng ngẫu nhiên; pHash quét toàn bộ và đếm trùng nhiều-1; Map View vẫn gọi trùng API tìm kiếm danh sách + Gemini. |

---

## Phần I. Lỗi Nghiêm Trọng (Critical — Hỏng Luồng Nghiệp Vụ Chính)

### [CRIT-01] Chia sẻ Zalo & WhatsApp (Epic 17) sinh link `/p/${apartment._id}` luôn chết 404
- **Tệp liên quan:**
  - `frontend/src/utils/zaloPostGenerator.ts` (dòng 33–36)
  - `frontend/src/utils/whatsappFormatter.ts` (dòng 47–50)
  - `frontend/src/pages/PublicListingPage.tsx` (dòng 82–97)
  - `backend/src/modules/share/share.controller.ts` (dòng 18–22)
  - `backend/src/modules/share/share-link.service.ts` (dòng 9, 40–42)
- **Mô tả lỗi:**
  - Cả `generateZaloPost` và `buildWhatsAppExpatPost` tự ghép URL công khai là:
    `${clientBase}/p/${apartment._id}` (kèm `?ctv=...` hoặc `?lang=en&ctv=...`).
  - Tuy nhiên `PublicListingPage` tách đoạn cuối URL (`slug.split('-').pop()`) và gọi `GET /api/v1/share/public/${code}`.
  - Backend tại `ShareController.getPublicListing` ép buộc `SHARE_CODE_PATTERN = /^[a-z0-9]{8}$/` và truy vấn `ShareLink.findOne({ code })`. ObjectId 24 ký tự của `apartment._id` bị từ chối ngay với **HTTP 404 (`"Link không còn hiệu lực"`)**. Trang `/p/:slug` cũng không đọc query `?ctv=...`.
- **Tác động lên người dùng:** 100% khách bấm vào link trong bài đăng Zalo 1-chạm, Zalo Studio, WhatsApp 1-chạm và WhatsApp Preview đều thấy trang báo link hết hạn/hỏng; đồng thời không tính được lượt xem hay gán lead chat AI về đúng CTV.
- **Cách tái hiện:** Mở Bảng hàng → bấm nút chia sẻ đa kênh trên bất kỳ căn nào → mở "Zalo Studio" hoặc "Xem trước bản WhatsApp" → mở đường link `/p/<24-hex-id>` trong bài viết.
- **Đề xuất sửa:** Gọi `shareApi.createLink(apartment._id)` (`POST /api/v1/share/links`) để lấy `link.url` hợp lệ (`/p/<slug>-<code>`) trước khi tạo nội dung bài đăng (hoặc hiển thị trạng thái đang tạo link trong modal).

---

### [CRIT-02] Zalo & WhatsApp Generator làm rò rỉ số nhà và tự bịa đặt tiện ích không có thật
- **Tệp liên quan:**
  - `frontend/src/utils/zaloPostGenerator.ts` (dòng 24, 58, 63–66, 86–89)
  - `frontend/src/utils/whatsappFormatter.ts` (dòng 5, 32, 36–37, 54, 66–72)
  - `frontend/src/utils/spintax.ts` (dòng 38–44, 64–76)
  - Đối chiếu chuẩn whitelist: `frontend/src/utils/shareText.ts` (dòng 60–68)
- **Mô tả lỗi:**
  1. **Rò rỉ địa chỉ gốc / số nhà:** Cả `generateZaloPost` (dòng 24) và `buildWhatsAppExpatPost` (dòng 32) fallback `apartment.location?.street || apartment.location?.address || ...`. Theo quy tắc Story 8.3/10.4 (`shareText.ts:60`), bài gửi khách **tuyệt đối không được chứa số nhà**. Khi căn thiếu `location.street`, hệ thống lấy thẳng `location.address` (chứa số nhà hoặc chuỗi `"Đang cập nhật địa chỉ"` → in thành `"Đường Đang cập nhật địa chỉ"` ở dòng 58 `zaloPostGenerator.ts`).
  2. **Quảng cáo sai sự thật (hardcode tiện ích):**
     - `buildWhatsAppExpatPost` (dòng 66–72) luôn chèn các dòng: *Fully furnished with modern AC, cozy bed & smart TV*, *Private kitchen with induction stove, fridge & microwave*, *Private in-unit washing machine*, *Elevator access, 24/7 security cameras & high-speed Wi-Fi* bất kể dữ liệu thực tế của căn.
     - `generateZaloPost` (`deal` và `professional`) luôn chèn 4 cụm `SPINTAX_TEMPLATES.furnitureVariants[0..3]` (*Full nội thất cao cấp*, *Bếp nấu riêng biệt*, *Máy giặt riêng, ban công*, *Tòa nhà thang máy, hầm để xe rộng rãi*) mà không kiểm tra `attributes.furnishing`, `attributes.elevator`, `attributes.washingMachine`, `attributes.balcony` hay `includedServices`.
  3. **Chưa đồng bộ tỷ giá & danh mục khu vực:** `whatsappFormatter.ts:5` ghi cứng `USD_RATE = 25000` (không lấy `usdRate` cấu hình hệ thống); `spintax.ts` chỉ hỗ trợ 5 vùng và dùng `'An Thượng'` thay vì chuẩn `'An Hải'`, bỏ sót `'An Hải'`, `'Khuê Mỹ'`, `'Hòa Xuân'`, `'Khác'` trong `danang.ts:6`.
- **Đề xuất sửa:** Chỉ đọc `location.street` và `zoneText(location)` (không fallback `location.address`); sinh danh sách tiện ích động từ `attributes` + `includedServices` (tái sử dụng `utils/amenities.ts`).

---

### [CRIT-03] Đăng nhập Telegram OTP trên máy tính tự xóa trạng thái chờ mã khi F5 (Epic 18 WIP)
- **Tệp liên quan:**
  - `frontend/src/components/admin/telegram/TelegramConnectCard.tsx` (dòng 20–22, 59–60, 90–94)
  - `frontend/src/components/admin/telegram/TelegramQrLogin.tsx` (dòng 64–71)
  - `backend/src/modules/ingestion/telegram-login.service.ts` (dòng 212–218)
- **Mô tả lỗi:**
  - `TelegramConnectCard` dùng `const [mode, setMode] = useState<'QR' | 'OTP'>(isTouch || session?.pendingLogin ? 'OTP' : 'QR')`.
  - Trên máy tính (`isTouch === false`), ở lần render đầu tiên `session` còn `null`, nên `mode` bị chốt thành `'QR'` trong `useState` (React bỏ qua giá trị khởi tạo mới khi `session` tải về sau đó).
  - Vì `mode` vẫn là `'QR'`, component `TelegramQrLogin` được mount và lập tức chạy `useEffect(() => { void start(); }, [])` → gọi `POST /start-qr` → backend gọi `TelegramLoginService.startQr`, thực thi `cleanup(userId, true)` và `savePendingLogin(userId, { kind: 'QR', ... })` — **ghi đè và xóa mất phiên `pendingLogin` kiểu OTP** trong MongoDB.
- **Tác động:** Người dùng trên desktop gửi mã OTP, tải lại trang hoặc bị ngắt giữa chừng sẽ mất sạch phiên chờ nhập mã OTP khi mở lại trang (không đạt mục tiêu lưu phiên OTP khi F5 ở Story 18.2 AC4).
- **Đề xuất sửa:** Không render tab QR/OTP khi `session === null`, hoặc đồng bộ `mode` bằng `useEffect` ngay khi `session?.pendingLogin` có dữ liệu trước khi khởi chạy `startQrAuth()`.

---

### [CRIT-04] Cào tin & chuyển tiếp Telegram gán nhầm tin trùng lặp thành "Không phải tin cho thuê" / rỗng tên căn
- **Tệp liên quan:**
  - `backend/src/modules/dedup/dedup.service.ts` (dòng 138–162)
  - `backend/src/modules/ingestion/telegram-harvest.service.ts` (dòng 195–200)
  - `backend/src/modules/ingestion/telegram-forward.service.ts` (dòng 54–61)
  - `backend/src/modules/ingestion/ingestion.controller.ts` (dòng 27–29)
- **Mô tả lỗi:**
  - Khi `DedupService.runPipeline` gộp trùng ở Tầng 1 (`DETERMINISTIC`, dòng 138–145) hoặc Tầng 2 (`IMAGE_PHASH`, dòng 153–161), hàm chỉ trả về `masterApartmentId` và **không đính kèm trường `apartment`** (`mergeIntoMaster` cũng trả `Promise<void>`).
  - Trong khi đó cả 3 caller đều đọc `result.apartment`:
    - `TelegramHarvestService`: kiểm tra `if (result.apartment)` → mọi tin trùng lặp đều rơi vào nhánh `else`, in log tiến trình sai sự thật: `"[x/y] Không phải tin cho thuê: bị bộ lọc loại"`, đồng thời không đẩy vào mảng `apartments` kết quả.
    - `telegram-forward.service.ts`: ghi `imported: result.apartment ? 1 : 0` (0 căn vào AuditLog) và nhắn lại người dùng: `"Đã nạp vào Bảng hàng (gộp trùng): "` với tên căn bị trống.
    - `IngestionController.ingestFrom`: ghi `AuditService.log` bị thiếu `targetTitle` cho các ca `merged: true`.
- **Đề xuất sửa:** Trả thêm `apartment: master` trong cả 2 nhánh `isDuplicate: true` của `DedupService.runPipeline` (hoặc trả tối thiểu `{ _id, title, ... }` đã mask theo role).

---

### [CRIT-05] Trang Rà soát bản đồ (`MapQAPage`) vỡ toàn bộ thumbnail, crash Leaflet khi tọa độ rỗng & lỗi API 500
- **Tệp liên quan:**
  - `backend/src/modules/apartments/apartment.service.ts` (dòng 289–341)
  - `backend/src/modules/apartments/apartment.controller.ts` (dòng 142–147)
  - `backend/src/modules/apartments/apartment.model.ts` (dòng 158)
  - `frontend/src/pages/admin/MapQAPage.tsx` (dòng 58–60, 121–152, 155–176, 308, 393)
  - `frontend/src/components/apartment/LocationPicker.tsx` (dòng 36, 43)
- **Chi tiết các lỗi trên luồng Map QA:**
  1. **Mất 100% ảnh đại diện trong danh sách chờ:** `getMapQAPending` (`apartment.service.ts:303`) gọi `.select('_id title price location attributes media status updatedAt')`. Schema `Apartment` dùng `images` (không có trường `media`), nên `item.images?.[0]` ở `MapQAPage.tsx:308` luôn `undefined`.
  2. **Crash Leaflet khi `coordinates` là mảng rỗng `[]`:** Schema `coordinates: { type: [Number] }` (`apartment.model.ts:158`) khởi tạo mảng rỗng `[]` khi chưa có tọa độ. Trong JS `[]` có giá trị truthy, nên `selected.location?.coordinates || DANANG_CENTER` (`MapQAPage.tsx:121`) giữ nguyên `[]`, khiến `L.marker([coords[1], coords[0]])` và `map.flyTo([undefined, undefined])` ném ngoại lệ `Invalid LatLng object`. Lỗi tương tự tồn tại ở `LocationPicker.tsx:43` (`initial ? [initial[1], initial[0]] : ...`). Ngoài ra `pendingFilter` (`apartment.service.ts:294`) kiểm tra `'location.coordinates': { $exists: false }` thay vì `'location.coordinates.1': { $exists: false }`.
  3. **Lỗi 500 Backend ở `calibrateLocation`:** `ApartmentController.calibrateLocation` không validate kiểu phần tử bằng Zod trước khi gọi `ApartmentService.calibrateLocation`. Nếu payload gửi chuỗi số `["108.2", "16.0"]`, `isValidDanangCoordinates` cho qua do ép kiểu so sánh JS, rồi `lng.toFixed(6)` ở dòng 331 ném `TypeError -> HTTP 500`.
  4. **Đổi bộ lọc Khu vực làm mất thanh Lưu:** `fetchPending` (`MapQAPage.tsx:58-60`) chỉ gán `selectedId` khi `!selectedId`. Khi chuyển sang `zone` khác, `selectedId` cũ không có trong danh sách mới → `selected` thành `null`, thanh action bar đáy bản đồ biến mất trong khi ghim bản đồ vẫn nằm ở căn cũ.
  5. **Thanh tiến độ sai khi lọc Zone & lỗi giao diện mobile:** `totalCount` / `exactCount` (`apartment.service.ts:305-306`) bỏ qua `params.zone` dù admin đang lọc theo zone; thẻ action bar đáy (`MapQAPage.tsx:393`) dùng đồng thời `left-4 right-4` và `w-full max-w-md` làm tràn khung trên màn hình nhỏ `< 480px`.

---

## Phần II. Lỗi Mức Độ Cao (High — Sai Thuật Toán, Lỗi Chức Năng Lớn)

### [HIGH-01] `streetKey` cắt bỏ mọi chữ số làm gãy khử trùng & geocoding các đường Đà Nẵng
- **Tệp liên quan:**
  - `backend/src/modules/dedup/street-key.ts` (dòng 12–13)
  - `backend/src/modules/search/street-geocoder.ts` (dòng 52–56)
  - `backend/src/modules/dedup/dedup.service.ts` (dòng 39)
  - `backend/src/modules/dedup/similar-apartment.ts` (dòng 30, 47, 65)
  - `backend/src/scripts/geocode-streets.ts` (dòng 16–18)
  - `backend/src/utils/street.ts` (dòng 2: `ADDRESS_PLACEHOLDER`)
- **Mô tả lỗi:**
  - `streetKey` lọc `.filter((w) => w && !/\d/.test(w) && !STREET_STOPWORDS.has(w))`.
  - **Nhóm 1 — Mất số hiệu cụm đường bàn cờ:** Tại khu phố Tây / Ngũ Hành Sơn / Sơn Trà có hàng chục con đường khác nhau chỉ khác số hiệu (`"An Thượng 1"` đến `"An Thượng 40"`, `"Mỹ An 1"`, `"Khuê Mỹ Đông 1"`, ...). Tất cả bị gộp thành cùng 1 key `"an thuong"` → `sameStreet("An Thượng 1", "An Thượng 38")` trả `true` (gây **gộp nhầm căn hộ khác đường** của cùng chủ nhà hoặc cùng phân khúc), và `Geocache` lưu chung tọa độ cho toàn khu vực dưới 1 key duy nhất `"an thuong|Ngũ Hành Sơn"`.
  - **Nhóm 2 — Xóa sạch tên đường là ngày/số:** Các trục lớn như `"Đường 2/9"`, `"30/4"`, `"3/2"` cho ra `streetKey === ""`, khiến `checkDeterministicMatch`, `checkTripletMatch` và `geocodeStreet` bỏ qua hoàn toàn.
  - **Nhóm 3 — Chuỗi giữ chỗ không được loại trừ:** `ADDRESS_PLACEHOLDER = 'Đang cập nhật địa chỉ'` cho `streetKey = "dang cap nhat dia chi"` (khác rỗng). Khi `location.street` trống và fallback sang `location.address` (`similar-apartment.ts:65`, `dedup.service.ts:42`), 2 căn cùng thiếu địa chỉ có thể bị coi là trùng tên đường, và script `geocode-streets.ts` (cũng không lọc `deletedAt: null`) gửi chuỗi placeholder lên Nominatim.

---

### [HIGH-02] Giải mã Plus Code Google Maps gắn sai tiền tố `'7P8C'` cho toàn bộ phía Nam Đà Nẵng (< 16.0°N)
- **Tệp liên quan:**
  - `backend/src/utils/google-maps.ts` (dòng 60, 70–72)
  - `backend/src/scripts/test-google-maps.ts` (dòng 45–50)
- **Mô tả lỗi:** `decodePlusCode` gắn cứng `DANANG_OLC_PREFIX = '7P8C'` cho mã Plus Code rút gọn (`plusIdx === 4`). Theo chuẩn Open Location Code, lưới `7P8C` chỉ nằm từ vĩ độ `16.0°N` đến `17.0°N`. Toàn bộ khu vực phía Nam `16.0°N` (FPT City, Hòa Hải, phía Nam Hòa Xuân, Nam Ngũ Hành Sơn, Điện Ngọc/Hội An) nằm trong lưới **`7P7C`** (`15.0°N – 16.0°N`). Ghép cứng `7P8C` làm tọa độ nhảy +1° lên hướng Bắc (~111 km tới Quảng Trị) rồi bị bộ lọc Đà Nẵng từ chối.
- **Đề xuất sửa:** Khi `plusIdx === 4`, thử cả tiền tố `7P8C` và `7P7C` (chọn cặp nằm trong `isValidDanangCoordinates` và gần tâm Đà Nẵng hơn, hoặc phân biệt theo chữ cái đầu của mã ngắn — chữ cái vĩ độ `2..9` tương ứng phía Bắc lưới `7P7C` vs `C..X` phía Nam/Bắc).

---

### [HIGH-03] AI Ingestion & AI Search biến căn Studio (`bedrooms = 0`) thành `1` phòng ngủ hoặc bỏ qua bộ lọc
- **Tệp liên quan:**
  - `backend/src/modules/ingestion/gemini.service.ts` (dòng 247)
  - `backend/src/modules/chat/chat.service.ts` (dòng 40)
  - `backend/src/modules/search/filter.builder.ts` (dòng 78–80)
- **Mô tả lỗi:**
  - `gemini.service.ts:247`: `bedrooms: Number(ext.bedrooms) || 1` — số `0` là falsy trong JS nên mọi căn Studio do Gemini trả về `bedrooms: 0` đều bị ghi sai thành **`1` phòng ngủ**!
  - `chat.service.ts:40`: `suggestApartments` truyền `bedrooms: bedrooms || undefined`, làm rớt mất tiêu chí Studio (`bedrooms = 0`) khi khách chat với AI.
  - `filter.builder.ts:78`: `else if (options.bedrooms)` bỏ qua lọc `attributes.bedrooms = 0` khi không có `roomType`.
- **Đề xuất sửa:** Kiểm tra `Number.isFinite(Number(ext.bedrooms))` và `options.bedrooms !== undefined && options.bedrooms !== null`.

---

### [HIGH-04] Tìm kiếm câu tự nhiên sai trên chế độ Bản đồ và gọi thừa API Gemini
- **Tệp liên quan:**
  - `frontend/src/pages/ApartmentsPage.tsx` (dòng 29, 171–174)
  - `frontend/src/hooks/useApartmentSearch.ts` (dòng 85–98)
  - `frontend/src/hooks/useMapPins.ts` (dòng 26–27)
  - `backend/src/modules/search/map-pins.service.ts` (dòng 12–14)
- **Mô tả lỗi:**
  - Khi người dùng đang bật chế độ **Bản đồ** (`view === 'map'`) và gõ truy vấn tự nhiên như `"studio Hải Châu dưới 6tr"`:
    1. `useMapPins` gọi `/apartments/map-pins` → `findMapPins` chỉ gọi `SearchService.buildContext` (chạy `QueryAnalyzer` + `FilterBuilder`), hoàn toàn **không qua `NaturalSearchService`**. Các từ chỉ giá `"dưới"`, `"6tr"` bị `meaningfulWords` lược bỏ nên bản đồ trả về căn **ở mọi mức giá** (kể cả 15tr, 20tr), lệch hoàn toàn so với danh sách.
    2. Đồng thời ở `ApartmentsPage`, hook `useApartmentSearch()` không bị vô hiệu hóa khi `view === 'map'`, nên mỗi lần tìm kiếm/lọc trên Bản đồ vẫn gọi ngầm thêm `/apartments/search/natural` (tốn quota Gemini và tải dữ liệu thừa không dùng).

---

### [HIGH-05] Popover chia sẻ bị cắt trên thẻ căn & bấm vào modal Zalo Studio / WhatsApp Preview tự mở nhầm chi tiết căn
- **Tệp liên quan:**
  - `frontend/src/components/apartment/ApartmentCard.tsx` (dòng 74, 86–92)
  - `frontend/src/components/apartment/MultiChannelSharePopover.tsx` (dòng 103–199)
  - `frontend/src/components/apartment/ZaloPostStudioModal.tsx` (dòng 51–56)
  - `frontend/src/components/apartment/WhatsAppPreviewModal.tsx` (dòng 36–41)
- **Mô tả lỗi:**
  1. **Menu popover bị cắt cạnh:** Thẻ mặc định (`layout === 'card'`) gán `overflow-hidden` lên `<article>` (`ApartmentCard.tsx:89`). Nút `MultiChannelSharePopover` đặt bên trái hai nút khác; menu thả xuống có `w-64 right-0` mở lệch sang trái vượt khỏi biên trái của card trên màn hình điện thoại (360–390px) và bị cắt mất chữ.
  2. **Event bubbling mở nhầm chi tiết căn:** `ZaloPostStudioModal` và `WhatsAppPreviewModal` được render trực tiếp bên trong `MultiChannelSharePopover` (nằm trong `<article role="button" onClick={activate}>`) mà **không dùng `createPortal`** và **không chặn `e.stopPropagation()`**. Trong React, sự kiện tổng hợp nổi bọt theo cây component → bấm bất kỳ nút nào trong 2 modal này (sao chép, đổi tone, mở Zalo, đóng X...) đều kích hoạt `activate()` của `ApartmentCard`, làm mở chồng `ApartmentDetailModal` hoặc chọn nhầm vào Tour dẫn khách!

---

### [HIGH-06] Telegram `getStatus` che giấu phiên hỏng & thông báo ngắt kết nối dẫn Manager vào trang cấm
- **Tệp liên quan:**
  - `backend/src/modules/ingestion/telegram-userbot.service.ts` (dòng 92–102, 158–172)
  - `frontend/src/components/layout/NotificationBell.tsx` (dòng 85–86)
  - `frontend/src/components/admin/AdminLayout.tsx` (dòng 64)
- **Mô tả lỗi:**
  1. Trong `TelegramUserbotService.getStatus`, nếu `this.getClient(userId)` ném lỗi không nằm trong `DROP_SESSION_CODES` (ví dụ lỗi giải mã `decryptSession` khi đổi secret, chuỗi session lỗi, thiếu `TELEGRAM_API_ID` hoặc lỗi Telegram khác), khối `catch` (dòng 163–166) nuốt lỗi và vẫn **trả về `{ isConnected: true }`**.
  2. Khi phiên Telegram cá nhân của Manager bị thu hồi, `notifyDisconnected` (dòng 96–101) gửi thông báo `type: 'SERVICE_INCIDENT'` nhắc *"Vào Cào tin Telegram để kết nối lại"*. Tuy nhiên `NotificationBell.tsx:85-86` lại điều hướng mọi `SERVICE_INCIDENT` tới `/admin/health` — tuyến đường chỉ dành cho `ADMIN`, khiến Manager bấm vào thông báo lập tức bị `AdminLayout` đẩy ra `/apartments`.

---

## Phần III. Lỗi Trung Bình & Lỗi Workflow Người Dùng (Medium)

### [MED-01] `ProfileModal` không xóa được SĐT Zalo / Lời chào đã lưu & `TelegramLinkSection` không tự cập nhật UI
- **Tệp:** `frontend/src/components/profile/ProfileModal.tsx` (dòng 38–45); `frontend/src/components/profile/TelegramLinkSection.tsx` (dòng 6–24)
- **Chi tiết:**
  - `ProfileModal` gửi `zaloPhone: zaloPhone || undefined`, `greetingMessage: greetingMessage || undefined`. Khi `axios` serialize JSON, trường có giá trị `undefined` bị lược bỏ hoàn toàn → người dùng xóa trống SĐT Zalo hoặc Lời chào cũ và bấm Lưu sẽ không xóa được giá trị cũ trong DB.
  - `TelegramLinkSection` mở `t.me/...` trong tab mới sau khi bấm "Liên kết Telegram" nhưng không lắng nghe hay kiểm tra lại `/auth/me` khi người dùng quay về tab web, khiến UI vẫn giữ nguyên trạng thái "Chưa liên kết" cho tới khi F5.

### [MED-02] Chia sẻ Zalo 1-chạm (`dispatchZaloShare`) đếm sai số ảnh tải & dễ bị mobile browser chặn popup
- **Tệp:** `frontend/src/utils/shareChannel.ts` (dòng 12–28, 52–77)
- **Chi tiết:**
  - `downloadSinglePhoto` nuốt mọi lỗi mạng/CORS trong `catch` (`return void`) nhưng vòng lặp ở dòng 58 vẫn tăng `photosDownloaded++` vô điều kiện → toast luôn báo `"đã tải 4 ảnh"` dù tải thất bại.
  - Việc `await Promise.all(...)` tải 4 ảnh rồi mới gọi `window.location.href = 'zalo://'` và `setTimeout(() => window.open('https://zalo.me/share', '_blank'), 600)` trên iOS Safari làm mất quyền user-gesture cho hành động mở popup fallback, đồng thời 4 lệnh `link.click()` liên tiếp hay bị trình duyệt di động chặn tải nhiều file cùng lúc.

### [MED-03] `MatchShareModal` tự ghi lịch sử CRM khi mới mở xem thử & không đồng bộ về `LeadDetailModal`
- **Tệp:** `frontend/src/components/leads/MatchShareModal.tsx` (dòng 25–34)
- **Chi tiết:** Ngay trong `useEffect` lúc tải modal, ứng dụng tự gọi `leadApi.addNote(leadId, 'Đã xem căn gợi ý: ...')` dù CTV chỉ bấm xem thử rồi đóng. Hơn nữa `MatchShareModal` không cập nhật lại state `lead` cho `LeadDetailModal` bên dưới; mở/đóng cùng một căn nhiều lần sẽ sinh hàng loạt ghi chú trùng nhau chỉ thấy sau khi F5.

### [MED-04] `usePagedList` không khóa double-click ở `"Tải thêm"` & `usePullToRefresh` xung đột khi cuộn danh sách con
- **Tệp:** `frontend/src/hooks/usePagedList.ts` (dòng 42–55); `frontend/src/hooks/usePullToRefresh.ts` (dòng 25–33)
- **Chi tiết:**
  - `loadMore` không có bảo vệ `if (loadingMore) return;` và nối mảng `[...list, ...result.items]` không khử trùng `_id` → bấm nhanh 2 lần tạo 2 request cùng `page + 1` và gây trùng `key` trong danh sách Quản trị.
  - `usePullToRefresh` chỉ kiểm tra `window.scrollY <= 0` khi `touchstart`, không kiểm tra nếu thao tác chạm bắt đầu bên trong vùng cuộn con (như cột Kanban trang Khách hàng hoặc carousel ngang).

### [MED-05] `cleanupSubmissionMedia` thiếu kiểm tra video đang dùng & `AdminAnnouncementsPage` nuốt lỗi thu hồi
- **Tệp:** `backend/src/modules/submissions/submission-cleanup.ts` (dòng 33–40); `frontend/src/pages/AdminAnnouncementsPage.tsx` (dòng 84–92)
- **Chi tiết:**
  - `cleanupSubmissionMedia` gom cả `data.images` và `data.videos` vào mảng `urls` cần dọn cho tin `REJECTED`/`WITHDRAWN` quá 30 ngày, nhưng câu query check trùng ở tin khác (`ListingSubmission.find`) chỉ kiểm tra `'data.images': { $in: urls }` mà quên `'data.videos': { $in: urls }`.
  - Hàm `revoke` ở `AnnouncementRow` thiếu khối `catch`, nên lỗi khi thu hồi thông báo không hiển thị phản hồi nào cho Admin.

### [MED-06] `reverseGeocoding.ts` phân vùng GPS Đà Nẵng sai & thiếu các khu vực hợp lệ
- **Tệp:** `frontend/src/utils/reverseGeocoding.ts` (dòng 13–47); `frontend/src/utils/danang.ts` (dòng 6)
- **Chi tiết:** `inferDanangZone` không bao giờ trả về `'An Hải'`, `'Khuê Mỹ'`, `'Hòa Xuân'` (ví dụ tọa độ Hòa Xuân bị phân thành `'Khác'`), và hộp giới hạn của `'Sơn Trà'` (`lng >= 108.215`, `lat >= 16.065`) chồng lấn sang bờ Tây sông Hàn (phường Thuận Phước, Hải Châu) khiến các căn khu này khi ghim tay bị gán nhầm khu vực `'Sơn Trà'`. Comment dòng 47 ghi *"kèm User-Agent định danh"* nhưng code không truyền header (và trình duyệt cũng không cho phép ghi đè `User-Agent`).

### [MED-07] Chi tiết căn mở từ Bản đồ hoặc từ trang khác không nhận cập nhật realtime
- **Tệp:** `frontend/src/pages/ApartmentsPage.tsx` (dòng 61–65, 238)
- **Chi tiết:** Dòng 238 cập nhật `apartment` đang mở dựa trên `apartments.find(item => item._id === selectedApartment._id) || selectedApartment`. Khi người dùng mở căn từ `MapPanel` (vốn dùng danh sách ghim `useMapPins` riêng) mà căn đó không nằm trong 12 căn trang hiện tại của `apartments`, mọi sự kiện realtime SSE (đổi giá, cọc, thuê, chờ xác minh) sẽ không cập nhật lên hộp chi tiết đang mở.

### [MED-08] Kiểm tra biên dữ liệu ở `livingCost.ts` và `ModerationCard.tsx`
- **Tệp:** `frontend/src/utils/livingCost.ts` (dòng 51–69); `frontend/src/components/admin/ModerationCard.tsx` (dòng 23–29, 74–84)
- **Chi tiết:**
  - `estimateMonthlyCost` chưa chặn `usdRate <= 0` (chia 0 gây `NaN`/`Infinity`) và coi `fees.water === 0` như chưa nhập giá nên vẫn tính thêm 100.000đ/người nếu thiếu cờ `WATER` trong `includedServices`.
  - `ModerationCard` cho phép lưu giá cập nhật chỉ với `Number(price) > 0` (có thể lưu nhầm `6` đồng/tháng nếu Quản lý gõ `6` thay vì `6000000`), và hàm `run` thiếu `catch` để hiện thông báo khi thao tác kiểm duyệt thất bại.

---

## Phần IV. Hiệu Năng, Thuật Toán Chưa Tối Ưu & Kiến Trúc

### [PERF-01] Chưa tách code (Code Splitting) ở `App.tsx` khiến bundle chính vượt 694 kB
- **Bằng chứng đo đạc (`vite build`):** `dist/assets/index-CDfuCiqQ.js` đạt **`694.43 kB`** (`gzip: 207.80 kB`), Vite phát cảnh báo kích thước chunk > 500 kB.
- **Nguyên nhân:** `frontend/src/App.tsx` (dòng 3–22) import tĩnh toàn bộ 13 trang Admin (`/admin/*`), `ModerationPage`, `TelegramScraperPage`, `MapQAPage`, `LeadsPage`, `SubmissionsPage`, `PublicListingPage`. Mọi CTV chỉ dùng Bảng hàng trên 4G đều phải tải và cache toàn bộ mã nguồn trang quản trị.
- **Đề xuất:** Dùng `React.lazy` + `Suspense` cho các route không thuộc luồng khởi động chính (đặc biệt toàn bộ nhánh `/admin/*`, `/telegram-scraper`, `/moderation`).

### [PERF-02] Fallback Geo Search chỉ lấy 100 dòng ngẫu nhiên & thuật toán đối chiếu ảnh pHash quét toàn bộ DB theo quận
- **Tệp:** `backend/src/modules/search/search.service.ts` (dòng 213–228); `backend/src/modules/dedup/dedup.service.ts` (dòng 64–84)
- **Chi tiết:**
  - Khi `$geoNear` fallback về `searchByGeoRadius`, lệnh `Apartment.find(filter).limit(100)` không sắp xếp và không lọc `coordinates.1: { $exists: true }`, dẫn tới bỏ sót các căn gần điểm mốc nằm sau 100 dòng đầu trong DB.
  - `checkVisualMatch` tải toàn bộ trường `imageHashes` của mọi căn cùng quận trong 180 ngày vào bộ nhớ Node.js và so khớp vét cạn $O(C \times K_1 \times K_2)$. Ngoài ra biểu thức `hashes.filter(newHash => existingHashes.some(...))` không ép ghép 1-1: nếu một tin mới có nhiều ảnh góc tương tự nhau cùng khớp vào *một* ảnh duy nhất của căn cũ thì `matchCount` vẫn đạt ngưỡng `>= 2`.

### [PERF-03] Chạy thừa truy vấn danh sách & AI Search khi đang ở chế độ Bản đồ
- **Tệp:** `frontend/src/pages/ApartmentsPage.tsx` (dòng 29, 171); `frontend/src/hooks/useApartmentSearch.ts` (dòng 85–115)
- **Chi tiết:** Dù `view === 'map'`, `useApartmentSearch` vẫn kích hoạt tìm kiếm danh sách (và gọi `/apartments/search/natural` qua Gemini) trên mỗi lần đổi từ khóa/bộ lọc dù danh sách không được render. Nên truyền cờ `enabled: view !== 'map'` để tạm hoãn tải danh sách cho tới khi người dùng chuyển về `cards`/`list` (và hiển thị số lượng ghim từ `useMapPins` khi ở chế độ bản đồ).

### [PERF-04] Lưu ý bảo mật Offline Cache & Thiếu kiểm thử tự động
- **PWA Offline Cache (`frontend/vite.config.ts:50-58`):** Cache `api-apartments` lưu response `GET /api/v1/apartments(/search)?` trong 7 ngày theo URL (không phân biệt role/token). Dù ứng dụng có xóa cache khi logout/401/403 (`client.ts:55`), nếu Quản lý bị hạ quyền xuống CTV hoặc phiên hết hạn khi thiết bị mất mạng trước khi gọi API, response cache cũ có chứa SĐT chủ nhà vẫn có thể hiển thị từ Service Worker trong lúc offline.
- **Thiếu test suite tự động:** Nhiều lỗi hồi quy trong báo cáo này (như `/p/${apartment._id}`, `bedrooms: 0 || 1`, `media` thay vì `images` ở MapQA, `streetKey` cắt mất số đường, Plus Code `7P8C`) đều có thể phát hiện ngay nếu bổ sung unit/integration test cho các module `dedup`, `search`, `share`, `apartments`, và `telegram-login`.

---

## Kế Hoạch Khắc Phục Đề Xuất (Ưu Tiên)

1. **Sửa ngay trong tuần (P0 — Blocker):**
   - Sửa `zaloPostGenerator.ts` & `whatsappFormatter.ts` (CRIT-01 & CRIT-02): gọi `shareApi.createLink` trước khi tạo bài, bỏ fallback `location.address`, đọc tiện ích thật từ `apartment.attributes` + `includedServices`.
   - Sửa `TelegramConnectCard.tsx` (CRIT-03) để không gọi `startQr` ghi đè `pendingLogin` OTP khi vừa mở trang trên desktop.
   - Sửa `DedupService` trả về `apartment: master` ở các nhánh trùng lặp (CRIT-04).
   - Sửa `getMapQAPending` (`images hiddenImages`), guard `coordinates.length === 2` và validate số ở `calibrateLocation` + reset `selectedId` khi đổi zone trên `MapQAPage` (CRIT-05).
2. **Xử lý kế tiếp (P1 — Core Logic & UX):**
   - Sửa `streetKey` giữ nguyên token số thuộc tên đường (`2/9`, `30/4`, `An Thượng 1..40`) và loại `ADDRESS_PLACEHOLDER` (HIGH-01).
   - Sửa `decodePlusCode` hỗ trợ cả `7P7C` cho khu vực `< 16.0°N` (HIGH-02).
   - Sửa xử lý `bedrooms === 0` (`!== undefined`, `Number.isFinite`) ở Gemini, Chat AI và FilterBuilder (HIGH-03).
   - Bổ sung hỗ trợ Natural Search cho `/map-pins` và tắt `useApartmentSearch` khi đang ở `view === 'map'` (HIGH-04, PERF-03).
   - Chuyển `ZaloPostStudioModal` / `WhatsAppPreviewModal` sang `createPortal` hoặc chặn `stopPropagation()`, xử lý overflow popover trên `ApartmentCard` (HIGH-05).
   - Sửa `TelegramUserbotService.getStatus` và route điều hướng `SERVICE_INCIDENT` cho Manager (HIGH-06).
3. **Cải thiện ổn định & hiệu năng (P2):**
   - Triển khai `React.lazy` cho nhóm Admin/Scraper trong `App.tsx` (PERF-01).
   - Khắc phục các lỗi Medium (`ProfileModal` cho phép xóa trường rỗng, `TelegramLinkSection` poll trạng thái, `cleanupSubmissionMedia` check thêm `data.videos`, `usePagedList` chặn double-click, `livingCost` chặn `usdRate <= 0`).
   - Bổ sung bộ test tối thiểu (`vitest`) cho các hàm thuần & luồng API trọng yếu (`streetKey`, `decodePlusCode`, `zaloPostGenerator`, `shareLink`, `FilterBuilder`, `telegram-login`).
