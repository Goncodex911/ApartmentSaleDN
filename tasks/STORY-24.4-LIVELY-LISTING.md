# STORY 24.4: Danh Sách Sống Động — Thẻ Hiện Lần Lượt, Ảnh Blur-up, Số Đếm Chạy (Lively Listing)

**Bối cảnh:** `docs/stories/EPIC_24_MODERN_UI_MOTION_UPGRADE.md` (Story 24.4).
Đã kiểm tra:
* `ApartmentsPage`: `status === 'loading'` → 4 `ApartmentCardSkeleton`; xong → render thẳng lưới thẻ (đổi đột ngột).
* `CardPhotoCarousel`: ảnh `cardSizeUrl` (`c_fill,w_640,h_480`), khung `aspect-[4/3]` cố định (CLS tốt), ảnh hiện "bụp" khi tải xong.
* `utils/cloudinaryImage.ts`: `withTransform(url, transform)` → tạo được ảnh mờ siêu nhỏ (VD `w_24,e_blur:200,q_1`).
* Số căn: `ListingsHeader` ("87 căn hộ"), `MapPage` ("N căn hộ").

**Độ khó:** Trung bình — **Claude làm**.

---

## 1. Mô tả Story
* **Là một:** CTV lướt Bảng hàng trên điện thoại.
* **Tôi muốn:** Danh sách hiện ra mượt, ảnh không "bụp" xuất hiện, số căn đổi có nhịp.
* **Để:** Đọc nhanh hơn, cảm giác app chất lượng.

## 2. Tiền điều kiện
* Story 24.1 (`animate-rise-in`, token).

## 3. Tiêu chí Chấp nhận (Gherkin AC)

### AC1 — Thẻ hiện lần lượt
* **When** danh sách tải xong (lần đầu / đổi bộ lọc / đổi trang)
* **Then** **6 thẻ đầu** hiện bằng `rise-in` (mờ + nhích lên 8px, `--dur-base`, `ease-spring`), cách nhau **40ms**; thẻ thứ 7 trở đi hiện ngay.
* **And** cập nhật real-time (đổi giá / trạng thái 1 thẻ) **không** chạy lại hiệu ứng.

### AC2 — Khung chờ → nội dung
* **Then** khung chờ mờ dần ra khi nội dung mờ vào (không nháy trắng giữa 2 trạng thái); trạng thái trống / lỗi cũng mờ vào.

### AC3 — Ảnh blur-up
* **Then** mỗi ảnh thẻ có ảnh nền mờ siêu nhỏ (Cloudinary `w_24`, mờ, chất lượng thấp — vài trăm byte) hiện ngay, ảnh nét mờ dần đè lên khi tải xong (`onLoad`); ảnh không phải Cloudinary → giữ nền xám như cũ.
* **And** giữ khung tỉ lệ cố định (CLS ≈ 0), ảnh ngoài khung nhìn vẫn tải lười.

### AC4 — Số đếm chạy
* **Then** khi tổng số căn đổi (lọc / bỏ lọc), số đếm chạy từ giá trị cũ tới mới trong `--dur-slow` (`requestAnimationFrame`), dùng `tabular-nums` để chữ không nhảy; lần đầu tải hiện thẳng.

### AC5 — Giảm chuyển động
* **Then** không dịch chuyển / không đếm chạy; ảnh nét chỉ mờ vào nhanh.

## 4. Phạm vi Kỹ thuật
* **Sửa** `pages/ApartmentsPage.tsx` (gán chỉ số thẻ cho độ trễ, bọc khu nội dung), `components/apartment/ApartmentCard.tsx` (nhận `enterIndex?`), `CardPhotoCarousel.tsx` + `utils/cloudinaryImage.ts` (`blurPlaceholderUrl`), `ListingsHeader.tsx` + `pages/MapPage.tsx` (số đếm).
* **Tạo** `components/ui/CountUp.tsx` (~25 dòng) hoặc hook `useCountUp`.
* Không cài package.

## 5. Kiểm thử & DoD
* [ ] `npm run build` + `npm test` đạt; Lighthouse 24.10: CLS không tăng, LCP không xấu đi.
* [ ] Thử thật trên Slow 4G: ảnh mờ hiện ngay rồi nét dần; đổi bộ lọc → thẻ hiện lần lượt, số đếm chạy.
* [ ] File ≤ 300 dòng, không `console.log`.
