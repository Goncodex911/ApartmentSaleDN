# STORY 29.4 — Nhập giá thuê nhanh, chống gõ nhầm số 0

## Mô tả Story
**As a** CTV / Quản lý đang thêm hoặc sửa căn trên điện thoại,
**I want** gõ giá ngắn kiểu "16" hoặc "16,5" và thấy ngay số tiền đầy đủ, được cảnh báo khi giá trông vô lý,
**So that** nhập nhanh hơn và không lưu nhầm 1.600.000 / 160.000.000 thay cho 16.000.000.

## Bối cảnh
- Ô "Giá thuê (đ/tháng)" hiện là `type="number"`, phải gõ đủ 7–8 chữ số (16000000), không có dấu ngăn cách → khó đếm số 0, hay lộn.
- Ô "Giá USD" nhập tay riêng, không đối chiếu với giá VNĐ → có thể lệch (VD 16 triệu nhưng USD 62).
- Đã có sẵn `parsePrice()` trong `frontend/src/utils/priceInput.ts` (Story 25.6) hiểu "8" / "8tr" / "8,5 triệu" / "8.000.000" → dùng lại, không viết mới.

## Tiêu chí chấp nhận (AC)

**AC1 — Gõ tắt theo triệu, xem trước số đầy đủ**
- Given ô Giá thuê đang trống
- When gõ `16`, `16,5`, `16tr`, `16.000.000` hoặc `16000000`
- Then ngay dưới ô hiện "= 16.000.000 đ/tháng" (hoặc 16.500.000), chữ to rõ. Khi lưu, gửi lên đúng số đồng.
- And bàn phím điện thoại là bàn phím số có dấu phẩy (`inputMode="decimal"`), chữ trong ô ≥ 16px.

**AC2 — Chỉnh nhanh bằng nút**
- Given ô đã có giá
- When bấm "−500k" hoặc "+500k" (vùng bấm ≥ 44px)
- Then giá giảm / tăng 500.000 (không xuống dưới 0).

**AC3 — Cảnh báo giá bất thường (không chặn lưu)**
- Given giá sau khi hiểu < 1.000.000 hoặc > 200.000.000 đ/tháng
- Then hiện dòng vàng "Giá có vẻ sai — kiểm tra lại số 0" ngay dưới ô.

**AC4 — Gợi ý USD từ giá VNĐ**
- Given đã có giá VNĐ, ô USD trống
- Then dưới ô USD hiện nút "≈ $640 — điền" (giá VNĐ ÷ tỷ giá, làm tròn 10 USD); bấm thì điền vào ô.
- And nếu USD × tỷ giá lệch giá VNĐ quá 30% → dòng vàng "USD không khớp giá VNĐ (≈ $640)".

**AC5 — Dùng chung mọi nơi nhập giá thuê**
- Form Thêm / Sửa căn (`ApartmentModal`), sheet Bổ sung thông tin thiếu (`SuggestMissingInfoSheet`), ô giá mới khi duyệt tin (`ModerationCard`).
- Dữ liệu cũ (số đầy đủ) mở ra sửa vẫn hiện đúng.

## Phạm vi kỹ thuật
Chỉ frontend, không đổi API / DB.
- `frontend/src/components/apartment/PriceField.tsx` (mới, ~70 dòng): ô giá + xem trước + nút ±500k + cảnh báo; dùng `parsePrice` / `formatPrice`. Giữ giá trị dạng chuỗi như các form hiện tại để không phải sửa logic lưu.
- `frontend/src/utils/priceInput.ts`: thêm `priceWarning(value)` và `suggestUsd(vnd, rate)` / `usdMismatch(...)` (hàm thuần, dễ test).
- `MarketFieldsSection.tsx` (ô USD): nút gợi ý + cảnh báo lệch (AC4).
- `ApartmentModal.tsx`, `SuggestMissingInfoSheet.tsx`, `ModerationCard.tsx`: thay `<input type="number">` giá thuê bằng `PriceField`; khi lưu dùng `parsePrice(price)`.
- Tỷ giá: dùng 25.000 (khớp mặc định `USD_VND_RATE` của backend). Không thêm API.
- `frontend/tests/priceInput.test.ts`: thêm test cho `priceWarning`, `suggestUsd`, `usdMismatch`.

**Phương án đã cân nhắc:**
- **A (chọn):** gõ tắt theo triệu + xem trước số đầy đủ + cảnh báo. Gõ ít nhất (2–4 phím), không phải đếm số 0.
- B: ô tự chèn dấu chấm khi gõ (16.000.000). Dễ đọc hơn hiện tại nhưng vẫn phải gõ đủ 8 chữ số và con trỏ hay nhảy trên điện thoại. AC1 vẫn chấp nhận cách gõ này nên ai quen gõ đủ số vẫn dùng được.
- C: chip giá mẫu (5tr, 8tr, 10tr…) — giá căn hộ rất rải rác, ít khi trúng mẫu → không làm.

Ngoài phạm vi: ô phí Điện / Nước / Dịch vụ (số nhỏ, ít nhầm).

## DoD
- `npm run build` + `npm run lint` + test frontend chạy qua.
- Thử trên điện thoại: gõ "16" → thấy "= 16.000.000 đ/tháng", lưu đúng; gõ "1600" (hiểu là 1.600 đ) → hiện cảnh báo AC3.
- File mới < 250 dòng, comment tiếng Việt chỗ logic hiểu giá.
