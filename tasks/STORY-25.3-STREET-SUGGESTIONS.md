# STORY 25.3: Ô Tìm Bảng Hàng Gợi Ý Tên Đường Có Trong Kho (Inventory Street Suggestions)

**Bối cảnh:** `docs/stories/EPIC_25_STREET_SEARCH_AND_PRICE_SLIDER.md` (Phần A).
**Độ khó:** Dễ – Trung bình — **Claude làm API, Antigravity làm giao diện, Claude rà**.

---

## 1. Mô tả Story
* **Là một:** CTV dùng điện thoại.
* **Tôi muốn:** Gõ vài chữ ("an thu") là thấy gợi ý "Đường An Thượng 26 · 4 căn", chạm là tìm luôn.
* **Để:** Không phải gõ đủ, đúng dấu; biết ngay đường đó có bao nhiêu căn.

## 2. Tiền điều kiện
* Story 25.1 (`getKnownStreets`, `meta.street`).

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Gợi ý theo kho
* **When** gõ ≥ 2 ký tự vào ô tìm Bảng hàng
* **Then** sau 250ms ngừng gõ, hiện tối đa 6 tên đường có trong kho chứa cụm vừa gõ (không dấu, khớp đầu từ), kèm **số căn đang hiện với vai trò người dùng** (CTV không đếm căn Đã thuê); sắp theo: khớp đầu tên trước, rồi nhiều căn trước.
* **And** gợi ý chỉ là tên đường + số căn — **không** lộ số nhà / chủ nhà.

### AC2 — Chọn gợi ý
* **When** chạm 1 gợi ý (hoặc ↑ ↓ + Enter trên máy tính)
* **Then** ô tìm điền đúng tên đường, chạy tìm ngay; danh sách hiện chip "Đường An Thượng 26" (theo `meta.street`), bấm × trên chip là bỏ.

### AC3 — Trải nghiệm
* **Then** danh sách gợi ý: vùng chạm ≥ 44px, phần chữ khớp in đậm, Esc / chạm ra ngoài là đóng; trợ năng `role="listbox"` / `aria-activedescendant`; không gợi ý thì không hiện khung trống.
* **And** request gợi ý không bật thanh tiến trình (thêm URL vào `SILENT_URLS`, Story 24.2); gõ tiếp thì hủy request cũ (`AbortController`).

## 4. Phạm vi Kỹ thuật
* **Backend:** `GET /api/v1/apartments/search/streets?q=` (auth, giới hạn 60 lần / phút / người như `/geo/suggest`) → `[{ street, count }]`; đếm bằng 1 aggregate `$group` theo `location.street` với bộ lọc trạng thái theo vai trò, cache 5 phút theo vai trò. Route → `SearchController.streets` → `street-match.ts`.
* **Frontend:** `apartmentApi.suggestStreets`; component `components/apartment/StreetSuggestList.tsx` gắn dưới ô tìm hiện có ở `ListingsHeader` (tái dùng cách làm của `AddressSearchField` — debounce, bàn phím); chip đường dùng `filterChips.ts` hiện có.
* Không cài package.

## 5. Kiểm thử & DoD
* [ ] `npm run build` + `npm test` (frontend, backend) đạt.
* [ ] Thử tay điện thoại: gõ "an thu", "my an", "2 thang"; chọn gợi ý; vai trò CTV không thấy số căn Đã thuê.
* [ ] File ≤ 300 dòng, không `console.log`; Claude rà diff của Antigravity.
