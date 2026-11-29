# Mốc Hiệu Năng Epic 24 (Story 24.10)

Đo trên bản build production chạy cục bộ (`npm run build` → `npx vite preview --port 4173`), nhánh `feat/epic-24-ui-motion` sau Story 24.1.

## Cách đo (lặp lại được)
1. `cd frontend && npm run build && npx vite preview --port 4173 --strictPort`
2. Trang **không cần đăng nhập** (Đăng nhập) — tự động:
   `CHROME_PATH=<đường dẫn chrome> npx -y lighthouse@12 http://localhost:4173/login --form-factor=mobile --only-categories=performance --chrome-flags="--headless=new" --output=json --output-path=lh-login.json`
   (mặc định giả lập điện thoại 4G chậm + CPU chậm 4×).
3. Trang **cần đăng nhập** (Bảng hàng `/apartments`, Bản đồ `/map`) — đo tay: đăng nhập trên Chrome → DevTools → tab **Lighthouse** → Mode *Navigation*, Device *Mobile*, chỉ chọn *Performance* → *Analyze page load*. Backend phải chạy (dữ liệu thật hoặc dữ liệu thử ổn định để so sánh công bằng).
4. Kích thước JS: dòng `gzip:` trong kết quả `npm run build`.

## Ngân sách Epic 24
| Chỉ số | Ngân sách |
|---|---|
| LCP | ≤ 2.5s (hoặc không xấu hơn mốc nếu mốc đã vượt) |
| CLS | ≤ 0.1 |
| TBT (đại diện INP) | không tăng quá 10% so với mốc |
| JS chính (gzip) | không tăng quá **5 KB** |
| Chuyển động | chỉ `transform` / `opacity`; không animate `width / height / top / left` |

## Kết quả
| Mốc | Trang | Điểm | FCP | LCP | TBT | CLS | Speed Index |
|---|---|---|---|---|---|---|---|
| Mốc (30/11/2026, sau 24.1) | Đăng nhập | 95 | 2.2s | 2.6s | 10ms | 0 | 2.2s |
| **Sau GĐ1** (24.1–24.3) | Đăng nhập | 95 | 2.2s | 2.56s | 6ms | 0 | 2.2s |
| **Cuối Epic** (24.1–24.8, 3 lần đo) | Đăng nhập | 95 | 2.2s | 2.56s | 14–24ms | 0 | 2.2s |
| Mốc | Bảng hàng | _đo tay_ | | | | | |
| Mốc | Bản đồ | _đo tay_ | | | | | |

| Mốc | JS chính (index, gzip) | CSS chính (gzip) | MapPanel (gzip, tải lười) | Leaflet (gzip, tải lười) |
|---|---|---|---|---|
| Mốc (sau 24.1) | **203.78 KB** | 14.50 KB | 31.24 KB | 43.59 KB |
| Sau GĐ1 | **204.69 KB** (+0.91) | 14.96 KB | 31.24 KB | 43.59 KB |
| Cuối Epic | **≈ 205.9 KB** (+2.2) | 15.7 KB | 31.2 KB | 43.5 KB |

**Ghi chú:** LCP trang Đăng nhập 2.6s đã nhỉnh hơn ngân sách 2.5s ngay từ mốc (do bundle chính 204 KB gzip tải trước khi vẽ) → Epic 24 không được làm xấu thêm; giảm bundle chính là việc của 1 Epic tối ưu riêng (tách thêm route lười).

**Cuối Epic:** JS chính +2.2 KB (trong ngân sách 5 KB), LCP / CLS giữ nguyên. TBT 14–24ms so với mốc 10ms — vượt mốc "+10%" về tỉ lệ nhưng chênh tuyệt đối chỉ 4–14ms, dao động giữa các lần đo cùng bản build đã ~10ms, và vẫn rất xa ngưỡng "tốt" 200ms của Lighthouse. Cần đo tay Bảng hàng / Bản đồ khi đã đăng nhập để chốt.

## Kiểm tra tay (cuối mỗi giai đoạn)
- [ ] Android tầm trung: cuộn Bảng hàng 30 thẻ không giật; mở / đóng chi tiết căn; chuyển Bảng hàng ↔ Bản đồ.
- [ ] iPhone: như trên + bật *Giảm chuyển động* (Cài đặt → Trợ năng → Chuyển động) và *Giảm độ trong suốt*.
