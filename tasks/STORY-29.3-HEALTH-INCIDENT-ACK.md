# STORY 29.3 — Cảnh báo sức khỏe hệ thống: "Đã biết" để ẩn + sửa báo lỗi nhầm CARTO

## Mô tả Story
**As an** Admin,
**I want** bấm "Đã biết" để ẩn dải cảnh báo đỏ của một dịch vụ đang lỗi, và lỗi hiển thị đúng nguyên nhân,
**So that** khu Quản trị không bị cảnh báo đè mãi cho lỗi tôi đã nắm, nhưng vẫn được báo lại khi có sự cố MỚI.

## Bối cảnh (kết quả kiểm tra 05/12/2026)
| Mục khoanh | Nguyên nhân | Sửa được bằng code? |
|---|---|---|
| Dải đỏ "Google Gemini đang gặp sự cố (không kết nối được). Kiểm tra và thay key…" | Google chặn IP máy chủ Render Singapore (400 "User location is not supported"). Key **không** sai — dải cảnh báo ghi sai nguyên nhân + khuyên thay key là sai. Groq đang thay thế nên dán tin vẫn chạy. | Không sửa được Gemini (phía Google). Sửa được: câu chữ đúng nguyên nhân + cho ẩn. |
| Thẻ CARTO "Không tải được ô bản đồ: key sai… Referer…" | **Báo nhầm.** Key + Referer đều đúng (thử thật: có Referer pages.dev → 200 image/png; không Referer → 403). Lỗi do trang Sức khỏe kiểm tra bằng `fetch()` mà CSP `connect-src` trong `frontend/public/_headers` không có `basemaps.cartocdn.com` → trình duyệt chặn. Bản đồ thật tải ảnh bằng `<img>` (được `img-src` cho phép) nên vẫn hiển thị bình thường. | Có. |

## Tiền điều kiện
- Story 16.8a (Sức khỏe hệ thống, IncidentBanner) và 29.2 (Groq dự phòng) đã chạy trên production.

## Tiêu chí chấp nhận (AC)

**AC1 — Nút "Đã biết" trên dải cảnh báo**
- Given dải đỏ đang hiện sự cố của Gemini
- When Admin bấm "Đã biết" ở dòng Gemini
- Then dòng đó ẩn ngay (các dịch vụ lỗi khác vẫn hiện); dải đỏ biến mất khi mọi dòng đã "Đã biết"; tải lại trang vẫn ẩn.

**AC2 — Sự cố mới thì báo lại**
- Given Gemini đã "Đã biết"
- When Gemini hồi phục (Bình thường) rồi lỗi lại, HOẶC chuyển sang loại lỗi khác (VD từ "Lỗi" sang "Cần thay key")
- Then dải đỏ hiện lại dòng Gemini.

**AC3 — Sau khi "Đã biết", trên trang Sức khỏe vẫn xử lý được**
- Given dịch vụ đã "Đã biết"
- When Admin mở Quản trị → Sức khỏe hệ thống
- Then thẻ dịch vụ hiện nhãn nhỏ "Đã biết" (kèm giờ bấm), vẫn có 2 nút **Hướng dẫn cấu hình** và **Kiểm tra lại**; có nút "Bỏ đánh dấu" để dải đỏ hiện lại.

**AC4 — Câu chữ đúng nguyên nhân**
- Given lỗi có nội dung "location is not supported" / "chặn IP"
- Then dải đỏ ghi "… bị nhà cung cấp chặn theo vùng máy chủ (Render). Không phải lỗi key." thay vì "Kiểm tra và thay key".
- And nếu dịch vụ lỗi là Gemini và Groq đang Bình thường → thêm "AI dự phòng Groq đang xử lý thay."

**AC5 — CARTO hết báo nhầm**
- Given key CARTO đúng, website được phép
- When mở trang Sức khỏe / bấm Kiểm tra lại thẻ CARTO
- Then thẻ CARTO "Bình thường" kèm độ trễ.
- And key sai / sai Referer / mất mạng thì vẫn báo "Lỗi" với câu hướng dẫn như cũ.

## Phạm vi kỹ thuật
Chỉ frontend, không đổi API / DB.
- `frontend/src/components/admin/incidentAck.ts` (mới, ~30 dòng): lưu "Đã biết" trong `localStorage` theo khóa `service → { state, at }`; `isAcknowledged(status)` đúng khi `state` trùng lúc bấm; dịch vụ về `OK` thì tự xóa đánh dấu (AC2); phát sự kiện `HEALTH_CHANGED` để banner + trang Sức khỏe cập nhật cùng lúc.
- `IncidentBanner.tsx`: lọc bỏ dịch vụ đã "Đã biết"; nút "Đã biết" cao ≥ 44px từng dòng; câu chữ theo AC4.
- `ServiceCard.tsx`: nhãn "Đã biết" + nút "Bỏ đánh dấu" (AC3).
- `AdminHealthPage.tsx` `checkCarto()`: bỏ `fetch`, kiểm tra bằng `new Image()` (onload = OK, onerror = Lỗi, hết 5 giây = Lỗi) — đúng cách bản đồ thật tải ô, đi qua `img-src`, **không** cần nới CSP `connect-src`.
- `frontend/tests/incidentAck.test.ts`: đánh dấu / tự xóa khi OK / hiện lại khi đổi trạng thái.

**Phương án đã cân nhắc cho "Đã biết":**
- **A (chọn):** lưu trên máy (`localStorage`), không cần backend. Mỗi Admin / mỗi máy bấm riêng.
- B: lưu trên server, dùng chung mọi Admin (thêm API + collection). Chỉ đáng làm khi có nhiều Admin — hiện chưa cần.

## DoD
- `npm run build` + `npm run lint` + test frontend chạy qua.
- Kiểm tra trên điện thoại: bấm "Đã biết" → dải đỏ ẩn; trang Sức khỏe vẫn có Hướng dẫn / Kiểm tra lại; CARTO "Bình thường".
- Không đổi CSP, không thêm package.
