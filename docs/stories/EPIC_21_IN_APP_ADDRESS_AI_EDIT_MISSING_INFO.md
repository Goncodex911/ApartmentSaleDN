# EPIC-21: Tìm Địa Chỉ Ngay Trong App, Nhập Tin AI → Sửa Ngay, Nhắc Căn Thiếu Thông Tin (In-App Address Search, AI Import → Edit, Missing-Info Alerts)

## Mục tiêu
Xử lý phản hồi người dùng ngày 29/11/2026:
1. CTV / Quản lý **tìm địa chỉ ngay trong app**, không phải mở Google Maps tìm rồi copy link dán vào.
2. **Nhập tin bằng AI xong → mở ngay form sửa** căn vừa tạo để thêm ảnh và chỉnh thông tin.
3. **Thông báo căn còn thiếu thông tin quan trọng** (địa chỉ, loại căn, giá thuê) để CTV / Quản lý biết và bổ sung.

**Tiêu chí thành công của Epic:**
* Thêm căn mới mà không cần rời app vẫn có vị trí chính xác (`EXACT`).
* Dán tin AI → trong ≤ 1 thao tác đã ở form sửa căn vừa tạo, thêm được ảnh.
* Số căn "thiếu thông tin" hiển thị rõ trên Bảng hàng và giảm dần mỗi tuần.

---

## Phân tích phản hồi & hiện trạng (đối chiếu code 29/11/2026, nhánh `feat/epic-20-user-feedback` @ d6a1733)

### A. Tìm địa chỉ ngay trong app
* **Story 20.4 đã làm một phần** nhưng **chưa merge / chưa phát hành** → người dùng đang dùng bản cũ (chỉ có "Dán link Maps").
* 20.4 đặt ô tìm **bên trong** màn "Đặt vị trí chính xác" và chỉ tìm khi bấm Enter (Nominatim cấm gợi ý theo từng phím). Ở form, chế độ mặc định vẫn là 2 tab "Nhập địa chỉ" / "Dán link Maps" (`LocationSection.tsx`).
* Người dùng muốn: gõ địa chỉ ngay ở form → **gợi ý hiện ra khi đang gõ** → chọn 1 dòng là điền xong tên đường / phường / khu vực và có vị trí.
* **Cần quyết định nguồn gợi ý** (Nominatim không cho phép gợi ý theo từng phím):

| | Phương án A — Photon (komoot, dữ liệu OSM) | Phương án B — Google Places Autocomplete |
| :--- | :--- | :--- |
| Chi phí | Miễn phí (dùng hợp lý, không cam kết SLA; tự host được sau này) | Cần API key + bật billing Google Cloud (có hạn mức miễn phí theo tháng — kiểm tra bảng giá hiện hành) |
| Gợi ý khi gõ | Được phép | Được phép (dùng session token để tính phí theo phiên) |
| Độ phủ Đà Nẵng | Như Nominatim: tốt với tên đường, điểm mốc; **yếu với tên tòa căn hộ dịch vụ, số nhà trong kiệt** | Tốt nhất: tên tòa, khách sạn, số nhà |
| Độ chính xác cuối | Như nhau — luôn ghim xác nhận trên bản đồ thu nhỏ | Như nhau |

**✅ Quyết định 29/11/2026 (Project Owner):** chọn **Phương án A — Photon** (không cần API key / biến môi trường). Nguồn gợi ý viết sau **1 hàm backend duy nhất** để đổi sang B chỉ sửa 1 file nếu người dùng vẫn thấy thiếu tên tòa.
**✅ Quyết định 29/11/2026:** Story 21.7 theo hướng **CTV đề xuất → Quản lý duyệt** (không mở quyền sửa căn cho CTV).

### B. Nhập tin AI xong → sửa ngay
* `QuickPasteModal` (mở từ `AppShell`) hiện chỉ báo kết quả. `AppShell.tsx` **đã có sẵn** `ApartmentModal` (form thêm / sửa) → chỉ cần mở form với căn vừa tạo.
* Tin AI không có ảnh (dán chữ) → người dùng phải tự tìm căn trong Bảng hàng → mở → Sửa → thêm ảnh: 4 bước.

### C. Căn thiếu thông tin quan trọng
* Tin nhập tự động (Telegram, AI) hay thiếu: **tên đường** (lưu chuỗi giữ chỗ `ADDRESS_PLACEHOLDER` = "Đang cập nhật địa chỉ"), **loại căn** (AI không rõ → tạm "Căn hộ" + cờ `needsReview`), **giá** (`price = 0`, không có `priceUsd`).
* Hiện có cờ chung `needsReview` + `reviewReason` (1 lý do, **chỉ Quản lý thấy**), không có danh sách "thiếu gì", không có nhắc định kỳ.
* **CTV không có quyền sửa căn** (`PUT /apartments/:id` chỉ ADMIN / MANAGER — `apartment.routes.ts` dòng 50). CTV muốn "nhập thông tin" phải qua **đề xuất bổ sung → Quản lý duyệt**. Có thể mở rộng hệ thống **báo lỗi tin** sẵn có (`listing-report`, đã có hành động `UPDATE_PRICE`).
* Hạ tầng có sẵn: chuông thông báo (`NotificationService`, `NOTIFICATION_TYPES`), việc hằng ngày `runDailyJobsIfDue` (`daily-jobs.ts`), bộ lọc mẫu `needsLocation` (Story 15.7).

---

## Danh mục User Stories

Cột **Người làm**: việc **dễ** (1–2 file, không đụng logic nghiệp vụ) giao **Antigravity**, Claude rà diff + build; việc **khó / trung bình** do Claude làm.

| Story | Tên | Ưu tiên | Độ khó | Người làm | Ước lượng |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **21.1** | Ô tìm địa chỉ có gợi ý khi gõ ngay trong form | P0 | Khó | Claude | 1,5 ngày |
| **21.2** | Form Vị trí: tìm địa chỉ là mặc định, dán link thành tùy chọn phụ | P0 | Dễ | Antigravity | 0,5 ngày |
| **21.3** | Nhập tin AI xong → mở form sửa căn vừa tạo | P0 | Trung bình | Claude | 0,5 ngày |
| **21.4** | Nhận diện & hiển thị căn thiếu thông tin | P0 | Trung bình | Claude | 1 ngày |
| **21.5** | Form sửa đánh dấu ô còn thiếu | P1 | Dễ | Antigravity | 0,5 ngày |
| **21.6** | Thông báo hằng ngày cho Quản lý về căn thiếu thông tin | P1 | Trung bình | Claude | 0,5 ngày |
| **21.7** | CTV đề xuất bổ sung thông tin thiếu → Quản lý duyệt 1 chạm | P1 | Khó | Claude | 1,5 ngày |

**Tổng ước lượng:** ~6 ngày. **Thứ tự đề xuất:** (phát hành Epic 20) → 21.3 → 21.4 → 21.5 → 21.1 → 21.2 → 21.6 → 21.7.
**Phụ thuộc:** Epic 21 làm trên nền Epic 20 (đã có `GeoPlace`, `PlaceSearchBox`, `LocationPicker` có ô tìm, `RoomCountPicker`).

---

## Chi tiết từng Story

### Story 21.1 — Ô tìm địa chỉ có gợi ý khi gõ ngay trong form
**Là** CTV / Quản lý thêm hoặc sửa căn, **tôi muốn** gõ địa chỉ ngay trong form và chọn từ gợi ý, **để** không phải mở Google Maps tìm rồi copy link.
* **AC1:** Mục Vị trí có ô **"Tìm địa chỉ"** (chữ ≥ 16px). Gõ ≥ 3 ký tự, ngừng gõ 350 ms → hiện tối đa 6 gợi ý trong Đà Nẵng (tên + dòng phụ phường / quận). Gõ tiếp → hủy request cũ (`AbortController`), không hiện kết quả lỗi thời.
* **AC2:** Chọn 1 gợi ý → tự điền **Tên đường**, **Phường**, **Khu vực** (chỉ điền ô đang trống, không ghi đè ô người dùng đã gõ) và hiện **bản đồ thu nhỏ** có ghim tại điểm đó.
* **AC3:** Vị trí chỉ thành `EXACT` khi người dùng bấm **"Đúng vị trí"** trên bản đồ thu nhỏ (hoặc kéo chỉnh rồi xác nhận qua `LocationPicker`). Chưa xác nhận → lưu như hiện nay (`STREET` theo tên đường).
* **AC4:** Dán link Google Maps / Plus Code vào chính ô này vẫn hoạt động (tái dùng 20.4: bay đúng điểm, điền `mapUrl`).
* **AC5:** Backend `GET /api/v1/apartments/search/geo/suggest?q=` (đăng nhập, mọi vai trò): nguồn gợi ý theo phương án được chọn (mặc định **Photon**, giới hạn khung Đà Nẵng, ngôn ngữ vi), cache bộ nhớ theo chuỗi chuẩn hóa, rate limit **60 lần / phút / tài khoản**, timeout 3s. Nguồn đặt trong **1 hàm** `suggestPlaces(q)` để đổi sang Google Places chỉ sửa 1 file. Không gửi SĐT / thông tin chủ.
* **AC6:** Trạng thái: đang tìm (spinner trong ô), không có kết quả ("Không thấy — thử tên đường khác, hoặc đặt ghim trên bản đồ"), lỗi mạng (thông báo, form vẫn nhập tay được). Danh sách gợi ý dùng được bằng bàn phím (↑ ↓ Enter, Esc đóng), `role="listbox"` / `role="option"`, mỗi dòng ≥ 44px.
* **Phạm vi:** `backend/src/modules/search/geo-search.service.ts` (thêm `suggestPlaces`), `search.controller.ts`, `search.routes.ts`; frontend `components/apartment/AddressSearchField.tsx` (mới), `LocationSection.tsx`, `api/apartmentApi.ts`, tái dùng `PlaceSearchBox` logic / `LocationPicker`.

### Story 21.2 — Form Vị trí: tìm địa chỉ là mặc định, dán link thành tùy chọn phụ
**Là** người nhập căn, **tôi muốn** mục Vị trí mở ra là ô tìm địa chỉ ngay, **để** không bị dẫn sang luồng copy link Google Maps.
* **AC1:** Bỏ 2 tab "Nhập địa chỉ / Dán link Maps". Thứ tự mới: **Tìm địa chỉ** (21.1) → Khu vực → Tên đường → Số nhà / Phường → Tên tòa → nút "Đặt vị trí trên bản đồ".
* **AC2:** Ô link Google Maps chuyển vào dòng phụ thu gọn **"Có sẵn link Google Maps?"** — bấm mới mở ô dán. Căn đã có `mapUrl` → dòng phụ mở sẵn, hiện link.
* **AC3:** Bỏ câu hướng dẫn nhắc dán link; dữ liệu gửi API **không đổi**.
* **Phạm vi:** `frontend/src/components/apartment/LocationSection.tsx`.

### Story 21.3 — Nhập tin AI xong → mở form sửa căn vừa tạo
**Là** Quản lý nhập tin bằng AI, **tôi muốn** được đưa thẳng tới form sửa căn vừa tạo, **để** thêm ảnh và chỉnh thông tin ngay.
* **AC1:** Kết quả **"Đã thêm căn mới"** (kể cả căn "có thể trùng" — Story 20.1) → đóng hộp Nhập tin, **mở form Sửa căn** đó (tải bản đầy đủ `GET /apartments/:id`), cuộn tới mục **Ảnh & video**, có dòng nhắc "Căn vừa nhập bằng AI — thêm ảnh và kiểm tra thông tin".
* **AC2:** Căn "có thể trùng": thẻ chọn **Giữ riêng / Gộp** (Story 20.2) hiện **trước**; chọn Giữ riêng → mở form sửa; chọn Gộp → không mở form.
* **AC3:** Kết quả **"Tin trùng — đã gộp"** → không tự mở form; thẻ kết quả có thêm nút **"Thêm ảnh / sửa căn này"** mở form sửa căn Master.
* **AC4:** Tin rác / không phải tin cho thuê → giữ hộp Nhập tin như cũ.
* **AC5:** Đóng form sửa không lưu → căn vẫn còn (đã tạo), danh sách tự cập nhật. Lưu → `APARTMENTS_CHANGED` như hiện nay.
* **Phạm vi:** `frontend/src/components/layout/AppShell.tsx`, `QuickPasteModal.tsx` (prop `onCreated(apartmentId)`), `MergeResultCard.tsx`, `ApartmentModal.tsx` (prop `focusSection` + dòng nhắc).

### Story 21.4 — Nhận diện & hiển thị căn thiếu thông tin
**Là** CTV / Quản lý, **tôi muốn** thấy ngay căn nào còn thiếu địa chỉ, loại căn hoặc giá, **để** biết cần bổ sung gì.
* **AC1:** Định nghĩa **"thiếu thông tin quan trọng"** (1 hàm thuần dùng chung backend): thiếu **tên đường** (rỗng hoặc chuỗi giữ chỗ "Đang cập nhật địa chỉ"), thiếu **loại căn** (không có `propertyType`, hoặc AI đã đánh dấu "Chưa rõ loại căn"), thiếu **giá** (`price = 0` và không có `priceUsd`). Trả danh sách `missingFields: ('ADDRESS' | 'TYPE' | 'PRICE')[]`.
* **AC2:** API danh sách / chi tiết trả kèm `missingFields` (mọi vai trò). Bộ lọc mới `missingInfo=true` (điều kiện MongoDB tương đương AC1, có test).
* **AC3:** Thẻ căn có nhãn vàng **"Thiếu: giá, địa chỉ"** (chữ + biểu tượng, không chỉ dựa màu; tương phản ≥ 4.5:1).
* **AC4:** Đầu Bảng hàng có dải nhắc **"12 căn còn thiếu thông tin · Xem"** (đếm theo quyền xem của người dùng); bấm → bật bộ lọc `missingInfo`. Không còn căn thiếu → ẩn dải. Bộ lọc có chip "Thiếu thông tin" xóa được.
* **AC5:** Chi tiết căn hiện khung "Còn thiếu: …" — Quản lý có nút **Bổ sung ngay** (mở form sửa, Story 21.5); CTV có nút **Đề xuất bổ sung** (Story 21.7).
* **Phạm vi:** `backend/src/modules/apartments/missing-info.ts` (mới, + test), `filter.builder.ts`, `search.controller.ts`, `apartment.service.ts` (`maskApartment` gắn `missingFields`), endpoint đếm (hoặc trả `missingCount` cùng danh sách); frontend `ApartmentCard.tsx`, `ApartmentsPage.tsx`, `useApartmentSearch.ts`, `filterChips.ts`, `ApartmentDetailModal.tsx`.

### Story 21.5 — Form sửa đánh dấu ô còn thiếu
**Là** Quản lý mở căn thiếu thông tin, **tôi muốn** form chỉ rõ ô nào cần điền, **để** bổ sung nhanh.
* **AC1:** Mở form sửa căn có `missingFields` → đầu form hiện "Còn thiếu: Địa chỉ, Giá thuê"; mỗi ô thiếu có viền vàng + dòng chữ "Cần bổ sung" (không chỉ dựa màu), tự cuộn tới ô thiếu đầu tiên.
* **AC2:** Ô "Tên đường" đang là chuỗi giữ chỗ "Đang cập nhật địa chỉ" → hiển thị **rỗng** để gõ (không bắt người dùng xóa chữ giữ chỗ).
* **AC3:** Chỉ đổi hiển thị; validate / payload không đổi. `ApartmentModal.tsx` ≤ 300 dòng (tách component nếu cần).
* **Phạm vi:** `ApartmentModal.tsx`, `LocationSection.tsx`, `ApartmentRoomFields.tsx`.

### Story 21.6 — Thông báo hằng ngày cho Quản lý về căn thiếu thông tin
**Là** Quản lý, **tôi muốn** mỗi ngày được nhắc 1 lần số căn còn thiếu thông tin, **để** không bỏ sót.
* **AC1:** Việc hằng ngày (`runDailyJobsIfDue`) gửi mỗi Quản lý **1 thông báo** loại mới `MISSING_INFO_DIGEST`: "Còn 12 căn thiếu thông tin (5 thiếu giá, 4 thiếu địa chỉ, 3 thiếu loại căn)". Chạm → mở Bảng hàng với bộ lọc `missingInfo`.
* **AC2:** Không còn căn thiếu → không gửi. Mỗi người tối đa 1 thông báo loại này / ngày (không cộng dồn khi việc hằng ngày chạy lại).
* **AC3:** Căn **mới** từ Telegram / AI bị thiếu thông tin **không** báo từng căn (tránh spam) — chỉ gộp vào tin hằng ngày.
* **AC4:** Admin tắt / bật được trong Cấu hình hệ thống (mặc định bật).
* **Phạm vi:** `notification.model.ts` (`NOTIFICATION_TYPES`), `daily-jobs.ts`, `missing-info.ts`, cấu hình hệ thống (Story 13.5), `NotificationBell.tsx` (điều hướng).

### Story 21.7 — CTV đề xuất bổ sung thông tin thiếu → Quản lý duyệt 1 chạm
**Là** CTV biết giá / địa chỉ / loại căn của căn đang thiếu, **tôi muốn** gửi thông tin đó, **để** Quản lý cập nhật mà tôi không cần quyền sửa căn.
* **AC1:** Căn có `missingFields` → CTV thấy nút **Đề xuất bổ sung**: form nhỏ chỉ gồm **các ô đang thiếu** (tên đường + khu vực + tìm địa chỉ 21.1 / loại căn / giá), kèm ghi chú ngắn.
* **AC2:** Gửi → tạo đề xuất (mở rộng **báo lỗi tin** `listing-report` với lý do mới `MISSING_INFO` + dữ liệu đề xuất đã validate Zod); Quản lý nhận thông báo như báo lỗi hiện nay.
* **AC3:** Quản lý mở đề xuất ở trang Kiểm duyệt: thấy giá trị đề xuất cạnh giá trị hiện tại, bấm **Áp dụng** (ghi vào căn qua `ApartmentService.update`, ghi Nhật ký) hoặc **Bỏ qua**. Áp dụng → CTV được cộng điểm tin cậy như báo lỗi đúng (Story 13.6).
* **AC4:** Mỗi CTV tối đa 1 đề xuất đang chờ / căn; đề xuất **không** chứa / làm lộ SĐT chủ.
* **AC5:** Căn đã được bổ sung đủ trước khi duyệt → đề xuất tự đóng ("Đã có người bổ sung").
* **Phạm vi:** `backend/src/modules/reports/*` (model, validation, service, controller), `ReportListingSheet.tsx` hoặc `SuggestMissingInfoSheet.tsx` (mới), trang Kiểm duyệt (`ModerationPage.tsx`).

---

## Rủi ro & Ghi chú
* **21.1 Photon** là dịch vụ công cộng miễn phí, không cam kết SLA → có cache + rate limit; nếu bị chặn / chậm thường xuyên → chuyển Phương án B hoặc tự host Photon.
* **21.4** thêm `missingFields` vào mọi căn trả về: tính bằng hàm thuần trong bộ nhớ, không thêm truy vấn. Bộ lọc `missingInfo` dùng điều kiện có index sẵn (`price`, `attributes.propertyType`).
* **21.6** chỉ gửi Quản lý; CTV thấy dải nhắc trên Bảng hàng (21.4) — tránh làm phiền CTV bằng thông báo cho việc họ không tự sửa được.
* **21.7** là thay đổi quyền gián tiếp (CTV tác động dữ liệu căn) → luôn qua Quản lý duyệt, không ghi thẳng.

## Định nghĩa Hoàn thành Toàn Epic (DoD)
* Mọi AC đạt; `npm run build` + `npm test` backend & frontend không lỗi; hàm thuần mới (`missing-info`, lọc `missingInfo`, phân loại chuỗi tìm kiếm) có test.
* Thử thật trên điện thoại: thêm căn chỉ bằng ô tìm địa chỉ → vị trí `EXACT`; dán tin AI → vào thẳng form sửa thêm ảnh; căn thiếu giá hiện nhãn + dải nhắc; CTV đề xuất giá → Quản lý áp dụng 1 chạm.
* Story Antigravity làm đã được Claude rà diff trước khi báo cáo; mọi commit do Project Owner duyệt.
