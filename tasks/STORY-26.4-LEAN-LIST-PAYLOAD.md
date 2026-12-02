# STORY 26.4: Danh Sách Căn Gọn Nhẹ + Giới Hạn Số Căn Mỗi Trang (Lean List Payload)

**Bối cảnh:** `docs/stories/EPIC_26_SYSTEM_STABILITY.md` (mục 3).
**Độ khó:** Dễ — **Claude làm** (có thể giao agy phần test).

---

## 1. Mô tả Story
* **Là một:** CTV / Quản lý lướt Bảng hàng trên điện thoại (4G).
* **Tôi muốn:** Danh sách tải nhanh, ít dữ liệu.
* **Để:** Không chờ lâu và máy chủ (512MB RAM) không bị nặng khi nhiều người cùng xem.

## 2. Tiền điều kiện
* `SearchService.searchApartments` trả nguyên document (kể cả `subListings[].rawContent`, `subListings[].images`, `imageHashes`).
* Giao diện chỉ dùng ở danh sách / chi tiết: `subListings[].sourceName | sourceType | ownerContact.phone | price` (`ApartmentDetailModal`). Không chỗ nào dùng `rawContent`, `subListings[].images`, `imageHashes`.

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Bỏ trường nặng khỏi danh sách
* **When** gọi `GET /apartments/search` (mọi nhánh: regex, Atlas Search, bán kính `$geoNear`, bán kính dự phòng)
* **Then** kết quả **không** có `imageHashes`, `subListings[].rawContent`, `subListings[].images`; các trường giao diện đang dùng giữ nguyên (chi tiết căn vẫn hiện "Nguồn đăng gom chung").
* **And** `GET /apartments/:id` **giữ nguyên** dữ liệu đầy đủ như cũ.

### AC2 — Giới hạn trang
* **Then** `limit` tối đa **50** (gửi lớn hơn → dùng 50); `page` < 1 → 1.
* **And** tìm theo bán kính đường dự phòng chỉ lấy trường cần + tối đa 500 căn.

### AC3 — Đo trước / sau
* **Then** ghi vào báo cáo dev: dung lượng JSON 1 trang 12 căn (vai trò Quản lý) trước và sau.

## 4. Phạm vi Kỹ thuật
* **Sửa** `backend/src/modules/search/search.service.ts`: hằng `LIST_EXCLUDE = '-imageHashes -subListings.rawContent -subListings.images'` dùng cho `.select()` và `$project` ở Atlas / `$geoNear`.
* **Sửa** `search.controller.ts`: chặn `limit` / `page`.
* **Sửa** test hiện có nếu kỳ vọng trường bị bỏ.

## 5. Kiểm thử & DoD
* [ ] Test chặn `limit=100000` → 50.
* [ ] Thử tay: danh sách + chi tiết căn có nguồn gom chung hiển thị đúng.
* [ ] `npm test` + `npm run build` (backend, frontend) đạt.
