# FE-09: bảo mật và vận hành phía Next.js — đặc tả gọn và trạng thái

**Issue:** `hotel-website#10` (OPEN). **Phụ thuộc:** FE-07. **Cập nhật:** 2026-12-03. **Trạng thái:** **chưa hoàn thành**: M1 (header an toàn, CSP) và M2 (đối chiếu Host) đã được PO chấp nhận kỹ thuật ngày 2026-12-03; phần còn lại ở mục 4 cần quyết định của PO hoặc hạ tầng. Danh sách gom mọi việc trước production: [production-readiness-checklist](../../deployment/production-readiness-checklist.md).

Trước 2026-12-02 FE-09 chưa có thư mục đặc tả; việc đã có chỉ nằm rải rác ở FE-06 và FE-08 (origin, giới hạn body, địa chỉ khách, tần suất). Tài liệu này gom tiêu chí của Issue, ghi cái đã có, cái vừa làm và cái còn lại. Không lặp lại các cổng đã được nghiệm thu.

## 1. Tiêu chí của Issue và hiện trạng

| Tiêu chí (security/README, "Kiểm tra trước khi mở booking") | Trạng thái | Bằng chứng |
| --- | --- | --- |
| Gửi từ **origin lạ** hoặc thiếu origin bị từ chối | **Đạt** (đã có từ FE-05, FE-06, FE-07, FE-08; nay có bằng chứng ở biên HTTP cho cả chín cửa ghi) | `lib/request/guard.ts` (`sameSite`); `e2e/security.spec.ts` (403, `no-store`) |
| Giả **`Host`** hoặc **`X-Forwarded-Host`** | **Đạt (M2, mới)** | `proxy.ts`, `lib/request/host-guard.ts`; `proxy.test.ts`, `host-guard.test.ts`, `e2e/security.spec.ts` (400) |
| **Body quá lớn** bị từ chối | **Đạt** (đã có; nay có bằng chứng ở biên HTTP) | `readBody` dừng ngay khi quá cỡ; `e2e/security.spec.ts` (413 cho đủ chín cửa theo trần 4, 8 và 16 KB); thêm 415 với `Content-Type` sai |
| **URL ảnh ngoài allowlist** bị từ chối | **Đạt** (đã có) | `images.localPatterns` và `features/rooms/image-proxy.ts`; `e2e/security.spec.ts`: URL ngoài, địa chỉ nội bộ `169.254.…`, `//host`, `/api/health`, đường dẫn `..` đều 400 |
| Header an toàn (CSP theo nguồn dùng, `frame-ancestors`, `nosniff`, `Referrer-Policy`) | **Đạt (M1, mới)** | `lib/request/security-headers.ts`, `next.config.ts`; `e2e/security.spec.ts`; `e2e/csp.spec.ts` |
| Không bí mật trong bundle, HTML, props | **Đạt** (đã có) | `e2e/secret-leak.spec.ts`, `lib/config/hygiene.test.ts`, `test:boundary` |
| CORS không mở | **Đạt** (đã có; nay có kiểm tra trực tiếp) | không cửa nào trả `Access-Control-Allow-Origin`, kể cả với `Origin` lạ: `e2e/security.spec.ts` |
| Rà script bên thứ ba trên luồng booking | **Đạt** | không có script, kiểu, ảnh hay phông bên thứ ba; CSP chỉ cho Google ở khung bản đồ trang Vị trí |
| **WEB-10** có bằng chứng (header, sitemap, log, cache) | **Một phần**: header và cache `no-store` có bằng chứng tự động; sitemap, log, cache qua proxy và CDN phải kiểm ở **STAGING** (FE-11) | mục 4 |

## 2. M1: header an toàn và CSP (2026-12-02)

Áp cho **mọi đường dẫn**, kể cả `/api` và `/media`, qua `next.config.ts` (`headers()`):

| Header | Giá trị |
| --- | --- |
| `Content-Security-Policy` | `default-src 'self'`; `script-src 'self' 'unsafe-inline'`; `style-src 'self' 'unsafe-inline'`; `img-src 'self' data: blob:`; `font-src 'self'`; `connect-src 'self' https://www.google.com`; `frame-src https://www.google.com`; `manifest-src 'self'`; `object-src 'none'`; `base-uri 'self'`; `form-action 'self'`; `frame-ancestors 'none'`. Không có `*`, không có `upgrade-insecure-requests` (website cũng chạy HTTP ở máy phát triển) |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` (bổ sung cho `frame-ancestors`) |
| `Referrer-Policy` | `strict-origin-when-cross-origin`; `no-referrer` giữ nguyên ở trang `/manage-booking`, `/api/manage-booking/*` và chuyển hướng `/manage` (quy tắc riêng đứng sau quy tắc chung nên ghi đè đúng) |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=(), usb=()` |
| `Cross-Origin-Opener-Policy` | `same-origin` |
| `X-Powered-By` | bỏ (`poweredByHeader: false`) |

- `next dev` thêm `'unsafe-eval'` (React dev) và `ws:`/`wss:` (HMR); nhận biết bằng `phase` của Next.js, không đọc biến môi trường.
- **HSTS** không đặt ở đây: thuộc reverse proxy (FE-11).
- **Bản đồ Google (F9-MAP-1):** cần cả `frame-src` và `connect-src` cho `https://www.google.com`. Trang tự `fetch` địa chỉ nhúng trước khi gắn khung; đo ở E2E, thiếu `connect-src` thì trình duyệt báo vi phạm. Không cần `script-src`. **Cần PO kiểm bản đồ thật ở LOCAL** (E2E dùng trang giả cho Google).
- **Điều chỉnh sau khi đo:** `interest-cohort` bị bỏ khỏi `Permissions-Policy` vì Chrome báo lỗi console "Unrecognized feature".
- **Quyết định O-1 (PO hoãn, 2026-12-03): giữ `'unsafe-inline'` ở `script-src` và `style-src`; xét lại ở cổng production.** Next.js chèn script khởi tạo và kiểu nội tuyến. CSP theo `nonce` (loại bỏ `'unsafe-inline'`) buộc mọi trang dựng động trên từng request, mất bộ nhớ nội dung và tăng lời gọi PMS vốn bị giới hạn 60/phút. Không làm nonce; kiến trúc bộ nhớ nội dung giữ nguyên. CSP hiện tại vẫn chặn mọi nguồn script ngoài, nhúng khung, `<object>`, đổi `<base>` và gửi form ra ngoài.

## 3. M2: đối chiếu Host (2026-12-02)

Theo quyết định của PO ngày 2026-12-01 (làm trong FE-09, sau khi triển khai STAGING; `ALLOWED_HOSTS` giữ nguyên giá trị cố định ở `deploy/compose.yaml`).

- `proxy.ts` từ chối **400**, `Cache-Control: no-store`, không thân, khi `Host` hoặc `X-Forwarded-Host` nêu host ngoài `ALLOWED_HOSTS`. Áp cho trang, `/api/*` và `/media/*`; không áp cho `/_next/*` và tệp tĩnh có dấu chấm.
- `X-Forwarded-Host` có thể là danh sách phân cách dấu phẩy: một mục lạ là từ chối.
- **Ngoại lệ `/api/health`:** kiểm tra sức khỏe của Docker là yêu cầu HTTP/1.0 không có `Host`. Header vắng thì không bị đối chiếu.
- **Bộ tối ưu ảnh của Next.js 16.4.6** tự gọi lại `/media/*` với `X-Forwarded-Host` là tên miền **không cổng** và không có `Host` (đo: `localhost` trong khi `ALLOWED_HOSTS=localhost:3200`). Vì vậy `X-Forwarded-Host` được khớp cả theo tên miền không cổng; `Host` vẫn khớp đúng nguyên giá trị. Thiếu điều này mọi ảnh phòng và ảnh thư viện trả 400 (E2E đã bắt được lúc phát triển).
- Cấu hình lỗi (`ConfigError`) thì `proxy` không chặn: trang cấu hình lỗi hiện có xử lý như cũ.
- Website không dùng `Host` hay `X-Forwarded-Host` để dựng địa chỉ; URL tuyệt đối vẫn lấy từ canonical origin. `Forwarded` không được đọc ở đâu cả.
- **Thay đổi hành vi ở Local:** mở website qua địa chỉ không có trong `ALLOWED_HOSTS` (ví dụ `127.0.0.1:3000` hoặc IP mạng nội bộ để thử trên điện thoại) nay trả 400 cho cả trang. Trước đây chỉ các cửa `POST` bị từ chối. Thêm host vào `ALLOWED_HOSTS` nếu cần thử như vậy.
- **STAGING:** Caddy giữ nguyên `Host` công khai (đã có trong `compose.yaml`: `ALLOWED_HOSTS` cố định). Smoke test chỉ `GET` kèm `Host` công khai nên đi qua; **kiểm lại khi deploy lần tới** vì chưa chạy trên STAGING.

## 4. Phần còn lại của FE-09

| ID | Việc | Phụ thuộc | Ghi chú |
| --- | --- | --- | --- |
| F9-BOT | Chống bot cho tìm phòng, báo giá, submit, liên hệ (`hotel-system#154`) | Giữ làm điều kiện production (PO 2026-12-03); **PO chọn giải pháp** (dịch vụ bên thứ ba thì ảnh hưởng CSP và quyền riêng tư) và PMS | **Chặn production** theo `docs/security/README.md` |
| F9-RL | Giới hạn tần suất của website là bộ đếm trong bộ nhớ của **một instance**; chưa có giới hạn phân tán | **Hoãn** (PO 2026-12-03) tới khi cần nhiều instance | V2A hiện một instance cho mỗi khách sạn |
| F9-CON-1 | Giới hạn gửi lời nhắn liên hệ theo từng địa chỉ khách (hiện chỉ 5/phút và 20/giờ cho cả instance) | địa chỉ khách tin cậy (OPS-2), có từ FE-06.1; **kiểm trên STAGING** | |
| F9-CON-2, 3 | Gia cố biểu mẫu liên hệ; nội dung đồng ý xử lý dữ liệu | Chuẩn bị để PO duyệt trước production (PO 2026-12-03); nội dung pháp lý | [roadmap mục 25, 26](../frontend/01-implementation-roadmap.md) |
| F9-MAP-2 | Quyền riêng tư của bản đồ Google: khách gọi Google khi bản đồ tới gần màn hình (địa chỉ IP, trình duyệt, origin, cookie trong khung) | **Hoãn** (PO 2026-12-03): không thêm hộp đồng ý, giữ hành vi hiện có. Ghi cho rà soát production: chính sách riêng tư của khách sạn phải nêu bản đồ Google; CSP đang mở `frame-src` và `connect-src` cho `https://www.google.com`; cân nhắc lại hộp đồng ý hoặc ảnh tĩnh nếu pháp lý yêu cầu | |
| B-5 / F11-RES-4 | Route ảnh nhận mọi `v` nguyên dương nên cache ảnh có thể lớn tùy ý; trần đĩa | thiết kế nhỏ + FE-11 | `/media` đã qua kiểm tra Host (M2); chưa giới hạn số biến thể |
| B-3 | HTTP 503 khi PMS gián đoạn | kiểm ở FE-11 | |
| F9-PROXY | Chặn `/api/public/v1` từ ngoài ở reverse proxy; header bí mật giữa proxy và website; log proxy lọc `X-Manage-Session` (F11-IP-2) | Giữ làm điều kiện production (PO 2026-12-03); hạ tầng FE-11 (Caddy) | Không thuộc mã website |
| F9-MON | Theo dõi và cảnh báo (429, 5xx, lỗi PMS) | FE-11 (vận hành, PO 2026-12-03); hạ tầng | |
| O-1 | CSP không `'unsafe-inline'` (nonce) | **Hoãn** (PO 2026-12-03), xét lại ở cổng production, mục 2 | |
| WEB-10 | Bằng chứng sitemap, log, cache qua proxy/CDN | STAGING (FE-11) | Header và `no-store` đã có bằng chứng tự động |

**Chưa cho phép chuyển FE-09 sang "hoàn thành":** F9-BOT và F9-PROXY chặn production. Không có mục nào trong bảng đòi hợp đồng PMS mới ngoài F9-BOT.

## 5. Kiểm thử đã chạy (2026-12-02, có phạm vi)

| Kiểm | Kết quả |
| --- | --- |
| Vitest: `host-guard`, `security-headers`, `proxy` | 22 đạt (`host-guard` 6, `security-headers` 7, `proxy` 9) |
| Playwright `node-checks`: `security.spec.ts` | đạt: header ở trang, API, `robots.txt`; Host và `X-Forwarded-Host`; `/api/health` không Host; CORS; 403 và 413 cho chín cửa ghi; 415; ảnh ngoài allowlist; `no-referrer` ở `/manage-booking`, `/manage` và `/api/manage-booking/*` |
| Playwright chromium: `csp.spec.ts` (VI/EN, 7 trang, gồm khung bản đồ) | không vi phạm CSP, không lỗi console |
| Playwright chromium với CSP và Host bật, lượt A: `security`, `csp`, `shell`, `location`, `contact` | 80 đạt (sau khi sửa Host cho bộ tối ưu ảnh và `connect-src`; lần đầu 18 lỗi, đều do hai nguyên nhân đó) |
| Lượt B: `booking`, `checkout`, `result`, `manage-booking`, `gallery`, `navigation` | 202 đạt, 3 lỗi: hai test `booking` cũ lỗi sẵn trên HEAD và một test `manage-booking` do quy tắc `Referrer-Policy` (mục 6); đã sửa |
| Lượt C sau khi sửa: `security`, `csp`, `manage-booking`; và hai test `booking` đã sửa kèm `security`, `csp` | 77 đạt; 49 đạt |

Không chạy hồi quy toàn bộ và không chạy WebKit cho phần header và Host.

## 6. Lỗi phát hiện và sửa khi kiểm

| Phát hiện | Xử lý |
| --- | --- |
| Quy tắc `Referrer-Policy` chung ghi đè `no-referrer` do cửa `/api/manage-booking/*` tự đặt (`manage-booking.spec.ts:112` bắt được) | thêm `/api/manage-booking/:path*` vào quy tắc `no-referrer` ở `next.config.ts`; có kiểm tra riêng |
| Kiểm Host làm bộ tối ưu ảnh nhận 400 | khớp `X-Forwarded-Host` theo tên miền không cổng (mục 3) |
| `interest-cohort` gây lỗi console | bỏ khỏi `Permissions-Policy` |
| Hai E2E `booking.spec.ts` (`bộ đệm router`, `Back của router`) **lỗi sẵn trên HEAD** | test cũ chưa theo commit `cae4c45` (liên kết chi tiết phòng mang `?room=slug:n`, STG-WEB-BUG-04). Đã sửa kỳ vọng URL; không phải lỗi do FE-09 |
