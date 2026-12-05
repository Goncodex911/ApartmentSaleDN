# STORY 29.1 — Chuyển backend sang vùng Render được Gemini hỗ trợ + báo đúng lỗi "chặn vùng"

**Epic:** 29 — Ổn định AI & hạ tầng
**Mức độ:** Khẩn cấp — AI đang hỏng hoàn toàn trên production (nhập tin AI, cào tin Telegram, tìm kiếm ngôn ngữ tự nhiên, chat AI)

## Bối cảnh (chẩn đoán 04/12/2026)
- Nhật ký `service_health_logs` (DB `apartment_sale_prod`): lần gọi Gemini thành công cuối **02/12 12:05 (giờ VN)**; từ đó mọi lượt trả
  `HTTP 400 FAILED_PRECONDITION — "User location is not supported for the API use."`
- Cùng API key + model `gemini-3.5-flash-lite` chạy từ máy local (Việt Nam) vẫn phân tích tin bình thường (3/3 lần, 4–10 giây).
  → Google chặn theo **IP đi ra của máy chủ Render vùng Singapore**, không phải do key / model / hạn mức.
- Code hiện xếp lỗi này vào `AI_ERROR` → giao diện báo sai "Không kết nối được AI"; trang Sức khỏe chỉ hiện "DOWN".
- Trang Usage của Google AI Studio không hiện các lượt bị chặn vùng (bị từ chối trước khi tính lượt).

## Mô tả Story
**As a** Quản lý / CTV dùng tính năng nhập tin bằng AI,
**I want** backend chạy ở vùng máy chủ được Gemini API hỗ trợ, và khi Google chặn vùng thì hệ thống nói rõ nguyên nhân,
**So that** AI hoạt động trở lại, và lần sau gặp lỗi tương tự Admin biết ngay phải sửa ở đâu thay vì đoán.

## Tiền điều kiện
- Có quyền vào Render Dashboard, Cloudflare Pages, cron-job.org (Story 26.1), Google AI Studio.
- Gói Render miễn phí: **750 giờ chạy / tháng / workspace** → không để 2 service cùng chạy lâu (cũ phải tạm dừng sau khi chuyển).
- Render **không đổi được vùng** của service có sẵn → phải tạo service mới.

## Tiêu chí chấp nhận

### Phần 1 — Code (AI làm, có test)

**AC1 — Mã lỗi riêng `AI_REGION`**
- Given Gemini trả `400` và nội dung có `User location is not supported` (hoặc `FAILED_PRECONDITION` + `location`),
  When người dùng bấm "Phân tích & lưu vào kho",
  Then API trả **503** `code: AI_REGION`, thông điệp: *"Google đang chặn AI theo vùng máy chủ — báo Admin chuyển vùng máy chủ. Tạm thời hãy nhập tay."*
  và giao diện vẫn hiện nút **Nhập tay** (như các lỗi AI khác — Story 26.2).
- Không thử lại / không chuyển model dự phòng với lỗi này (vô ích, chỉ tốn thời gian chờ).

**AC2 — Sức khỏe hệ thống ghi đúng nguyên nhân**
- `outcomeOf` xếp lỗi chặn vùng thành trạng thái **cấu hình** (giống key hỏng → "Cần xử lý"), không phải "lỗi kết nối".
- Trang Admin → Sức khỏe: dòng Gemini hiện thông điệp gợi ý *"Google chặn vùng máy chủ (Render region) — xem docs/DEPLOY_RENDER_NETLIFY.md mục Đổi vùng"*.
- Admin được báo (thông báo trong app — cơ chế sẵn có ≤ 1 lần / 6 giờ).

**AC3 — Cấu hình triển khai**
- `render.yaml`: `region: oregon` (kèm chú thích lý do — không dùng `singapore` vì Gemini chặn theo IP từ 12/2026).
- Tài liệu `docs/DEPLOY_RENDER_NETLIFY.md` thêm mục **"Đổi vùng máy chủ Render"** (checklist Phần 2 bên dưới).
- `EXTERNAL_CONFIG.md`, `frontend/public/_redirects`: thay URL cũ bằng placeholder rõ ràng rồi cập nhật URL mới **sau khi** bạn tạo xong service (bước 2.6).

### Phần 2 — Thao tác hạ tầng (BẠN làm theo checklist, AI hướng dẫn từng bước, AI không đụng vào tài khoản)

| # | Việc | Ghi chú quan trọng |
|---|---|---|
| 2.1 | Render → **New → Web Service** (hoặc Blueprint từ `render.yaml`), region **Oregon (US West)**, cùng repo / Dockerfile | Tên mới, VD `roommaster-api-us` |
| 2.2 | Chép **toàn bộ** biến môi trường từ service cũ sang | **Bắt buộc chép nguyên `JWT_SECRET`** (Blueprint sẽ tự sinh giá trị mới → toàn bộ người dùng bị đăng xuất), cùng `INGESTION_WEBHOOK_SECRET`, `MONGODB_URI`, Cloudinary, Telegram, `CORS_ORIGINS`, `CLIENT_URL`, `TRUST_PROXY`, VAPID… |
| 2.3 | `GEMINI_API_KEY`: dùng key thuộc project bạn quản lý trên AI Studio (project trong ảnh Usage) | Để trang Usage phản ánh đúng; nhân dịp này **tạo cặp VAPID mới** (khóa riêng cũ đã lộ trong chat) |
| 2.4 | Chờ deploy xong → mở `https://<service-mới>.onrender.com/api/v1/health` thấy `"status":"OK"` | |
| 2.5 | **Tạm dừng (Suspend) service cũ** ngay sau khi service mới chạy | Tránh 2 bot Telegram cùng nghe tin (lỗi 409) và vượt 750 giờ/tháng. Chưa xóa — giữ 1 tuần để lùi lại nếu cần |
| 2.6 | Cloudflare Pages → Settings → Environment variables → `VITE_API_URL` = URL mới + `/api/v1` → **Retry deployment** | Bản Cloudflare gọi thẳng backend; không đổi biến này thì giao diện vẫn gọi service cũ |
| 2.7 | cron-job.org (Story 26.1): đổi URL job giữ máy chủ thức sang URL mới | Không đổi → service mới ngủ sau 15 phút |
| 2.8 | Admin → Sức khỏe → **Kiểm tra lại** Gemini | Phải hiện OK |

**AC4 — Xác nhận sau chuyển**
- Given đã xong 2.1–2.8, When dán tin trong ảnh lỗi (căn 1PN Sơn Trà, 460 USD), Then phân tích thành công < 20 giây, căn vào kho.
- Đăng nhập cũ **không** bị đăng xuất (JWT_SECRET giữ nguyên).
- Bot Telegram nghe tin bình thường, không còn lỗi 409 trong 24 giờ.
- Trang AI Studio → Usage có lượt gọi mới trong ngày.

### Phần 3 — Dọn bản Netlify cũ (đi kèm, rủi ro thấp)
- Bản Netlify đang phục vụ giao diện **cũ hơn Epic 27** và vẫn chuyển tiếp `/api` sang Render cũ → người mở link Netlify sẽ lỗi sau khi service cũ tạm dừng.
- Đề xuất: Netlify → Site configuration → **Stop builds** + thay `_redirects` của site bằng chuyển hướng 301 về `https://apartmentsaledn.pages.dev` (AI viết sẵn nội dung, bạn quyết định có làm không).

## Phạm vi kỹ thuật
| File | Việc |
|---|---|
| `backend/src/modules/ingestion/gemini-errors.ts` | Thêm `AI_REGION` (503) + nhận diện trong `aiErrorFromResponse` |
| `backend/src/modules/ingestion/gemini.service.ts` | Không chuyển model dự phòng khi `AI_REGION` (kiểm tra lại luồng 400 hiện tại) |
| `backend/src/modules/health/service-health.ts` | `outcomeOf`: chặn vùng → `auth_error` (nhóm "cần xử lý cấu hình") + thông điệp gợi ý |
| `backend/tests/*.test.ts` | Test `aiErrorFromResponse` / `outcomeOf` với body chặn vùng thật (lấy từ nhật ký) |
| `frontend` (nơi xử lý mã lỗi AI — Story 26.2) | `AI_REGION` cũng hiện nút **Nhập tay** |
| `render.yaml`, `docs/DEPLOY_RENDER_NETLIFY.md`, `EXTERNAL_CONFIG.md`, `frontend/public/_redirects` | Vùng mới + checklist + URL mới (sau bước 2.6) |

Không thêm package, không đổi DB / API công khai.

## Rủi ro & phương án lùi
- **Oregon cũng bị chặn** (khả năng rất thấp): thử Frankfurt; vẫn không được → chuyển Vertex AI (phương án B đã nêu).
- **Độ trễ tăng ~150–200ms / request** (Mỹ ↔ Việt Nam): chấp nhận được; AI vốn mất 4–10 giây.
- **MongoDB Atlas** cluster có thể ở châu Á → mỗi truy vấn DB từ Oregon chậm hơn (~150ms). Nếu trang danh sách chậm rõ rệt → cân nhắc vùng **Frankfurt** hoặc dời cluster sau (story riêng).
- Lùi lại: bật lại service cũ (Resume) + trả `VITE_API_URL` cũ trên Cloudflare.

## Kiểm thử & DoD
- [ ] Backend `tsc` + test qua (thêm test AI_REGION); frontend `tsc` + build qua.
- [ ] Checklist Phần 2 hoàn tất, AC4 xác nhận trên điện thoại.
- [ ] Không lộ secret trong code / tài liệu / chat.
- [ ] Người dùng duyệt commit.
