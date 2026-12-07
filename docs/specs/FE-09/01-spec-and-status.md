# FE-09: bảo mật và vận hành phía Next.js — đặc tả gọn và trạng thái

**Issue:** `hotel-website#10` (OPEN). **Phụ thuộc:** FE-07. **Cập nhật:** 2026-12-07 (final closeout). **Trạng thái:** **phạm vi phát triển FE-09 COMPLETED; M8 PO APPROVED.** M1, M2 PO chấp nhận kỹ thuật (2026-12-03); M4, M5 PO ACCEPTED ON STAGING (M6, M7 gộp trong M5); Turnstile UI Refinement PO ACCEPTED ON LOCAL (STAGING chưa). **Sẵn sàng thương mại: NOT READY.** Tổng kết: [02-final-security-acceptance-report](02-final-security-acceptance-report.md); mọi việc trước production: [production-readiness-checklist](../../deployment/production-readiness-checklist.md).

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
- **Lời gọi lại nội bộ của bộ tối ưu ảnh** (sửa ở STG-WEB-BUG-05, mục 7): Next.js 16.4.6 tự gọi lại `/media/*` **không có `Host`**, với `X-Forwarded-Host` là địa chỉ lắng nghe của server (`HOSTNAME`; Docker: `0.0.0.0`). `proxy.ts` bỏ qua đối chiếu cho đúng trường hợp `/media/*` không có `Host`. Mọi request có `Host` (mọi request đi qua Caddy) vẫn bị đối chiếu đủ, kể cả ở `/media/*`. `Host` và `X-Forwarded-Host` khớp **đúng nguyên giá trị**, kể cả cổng. Quy tắc cũ "khớp `X-Forwarded-Host` theo tên miền không cổng" đã bỏ: nó chỉ đúng khi server lắng nghe `localhost` và `ALLOWED_HOSTS` có `localhost:<cổng>`, nên che lỗi trên STAGING.
- Cấu hình lỗi (`ConfigError`) thì `proxy` không chặn: trang cấu hình lỗi hiện có xử lý như cũ.
- Website không dùng `Host` hay `X-Forwarded-Host` để dựng địa chỉ; URL tuyệt đối vẫn lấy từ canonical origin. `Forwarded` không được đọc ở đâu cả.
- **Thay đổi hành vi ở Local:** mở website qua địa chỉ không có trong `ALLOWED_HOSTS` (ví dụ `127.0.0.1:3000` hoặc IP mạng nội bộ để thử trên điện thoại) nay trả 400 cho cả trang. Trước đây chỉ các cửa `POST` bị từ chối. Thêm host vào `ALLOWED_HOSTS` nếu cần thử như vậy.
- **STAGING:** Caddy giữ nguyên `Host` công khai (đã có trong `compose.yaml`: `ALLOWED_HOSTS` cố định). Smoke test chỉ `GET` kèm `Host` công khai nên đi qua; **kiểm lại khi deploy lần tới** vì chưa chạy trên STAGING.

## 4. Phần còn lại của FE-09

| ID | Việc | Phụ thuộc | Ghi chú |
| --- | --- | --- | --- |
| F9-BOT | Chống bot cho tìm phòng, báo giá, submit, liên hệ (`hotel-system#154`) | PO chọn Cloudflare Turnstile cho **gửi đặt phòng và liên hệ** (2026-12-07, mục 8); tìm phòng và báo giá không thêm xác minh | M4 đã triển khai; PO xác nhận trên STAGING (mục 8.7). `hotel-system#154` **vẫn mở** (mục 8.4); cổng production giữ nguyên |
| F9-RL | Giới hạn tần suất của website là bộ đếm trong bộ nhớ của **một instance**; chưa có giới hạn phân tán | **Hoãn** (PO 2026-12-03) tới khi cần nhiều instance | V2A hiện một instance cho mỗi khách sạn |
| F9-CON-1 | Giới hạn gửi lời nhắn liên hệ theo từng địa chỉ khách | địa chỉ khách tin cậy (OPS-2), có từ FE-06.1 | **Đã làm (WEB-FINAL-A3, 2026-12-07; PO duyệt số):** 2/phút và 5/giờ mỗi khách, giữ 5/phút cho cả instance và 20/giờ của PMS. Test đơn vị và E2E Chromium, WebKit. **Còn lại: kiểm trên STAGING với hai mạng thật** (thương mại, RL-09) |
| F9-CON-2, 3 | Gia cố biểu mẫu liên hệ; nội dung đồng ý xử lý dữ liệu | Chuẩn bị để PO duyệt trước production (PO 2026-12-03); nội dung pháp lý | [roadmap mục 25, 26](../frontend/01-implementation-roadmap.md) |
| F9-MAP-2 | Quyền riêng tư của bản đồ Google: khách gọi Google khi bản đồ tới gần màn hình (địa chỉ IP, trình duyệt, origin, cookie trong khung) | **Hoãn** (PO 2026-12-03): không thêm hộp đồng ý, giữ hành vi hiện có. Ghi cho rà soát production: chính sách riêng tư của khách sạn phải nêu bản đồ Google; CSP đang mở `frame-src` và `connect-src` cho `https://www.google.com`; cân nhắc lại hộp đồng ý hoặc ảnh tĩnh nếu pháp lý yêu cầu | |
| B-5 / F11-RES-4 | Route ảnh nhận mọi `v` nguyên dương nên cache ảnh có thể lớn tùy ý; trần đĩa | thiết kế nhỏ + FE-11 | `/media` đã qua kiểm tra Host (M2). **Đã làm (WEB-FINAL-A2, 2026-12-07; PO duyệt):** `images.maximumDiskCacheSize` 256 MB (LRU) ở `next.config.ts`, có test đơn vị. Mỗi `v` lạ vẫn tốn một lời gọi PMS ảnh: chặn ở reverse proxy (G-2, thương mại) |
| B-3 | HTTP 503 khi PMS gián đoạn | kiểm ở FE-11 | |
| F9-PROXY | Chặn `/api/public/v1` từ ngoài ở reverse proxy; header bí mật giữa proxy và website; log proxy lọc `X-Manage-Session` (F11-IP-2) | Giữ làm điều kiện production (PO 2026-12-03); hạ tầng FE-11 (Caddy) | Không thuộc mã website. M5 (mục 9) đã áp dụng trên STAGING phần chặn public API, trusted proxy, HSTS và access log (PO xác nhận 2026-12-07; production chưa). **Header bí mật giữa proxy và website chưa làm** |
| F9-MON | Theo dõi và cảnh báo (429, 5xx, lỗi PMS) | FE-11 (vận hành, PO 2026-12-03); hạ tầng | |
| O-1 | CSP không `'unsafe-inline'` (nonce) | **Hoãn** (PO 2026-12-03), xét lại ở cổng production, mục 2 | |
| WEB-10 | Bằng chứng sitemap, log, cache qua proxy/CDN | STAGING (FE-11) | Header và `no-store` đã có bằng chứng tự động. Đề xuất chuyển sang `hotel-website#12`: [03 mục A](03-follow-up-issue-drafts.md#a-bình-luận-cho-hotel-website12-fe-11-nhận-phần-web-10-còn-lại-từ-fe-09) |

F9-BOT và F9-PROXY **vẫn chặn production**: phạm vi phát triển FE-09 hoàn thành (M8) không đổi điều này. Không có mục nào trong bảng đòi hợp đồng PMS mới ngoài F9-BOT.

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
| Kiểm Host làm bộ tối ưu ảnh nhận 400 | lúc đầu khớp `X-Forwarded-Host` theo tên miền không cổng. Cách này chỉ đúng ở máy phát triển và gây lỗi STG-WEB-BUG-05 trên STAGING; đã thay ở mục 7 |
| `interest-cohort` gây lỗi console | bỏ khỏi `Permissions-Policy` |
| Hai E2E `booking.spec.ts` (`bộ đệm router`, `Back của router`) **lỗi sẵn trên HEAD** | test cũ chưa theo commit `cae4c45` (liên kết chi tiết phòng mang `?room=slug:n`, STG-WEB-BUG-04). Đã sửa kỳ vọng URL; không phải lỗi do FE-09 |

## 7. STG-WEB-BUG-05: ảnh PMS qua bộ tối ưu trả 400 trên STAGING (2026-12-03)

**Hiện tượng.** Trên STAGING, ảnh lấy từ PMS không hiện ở About, Gallery, danh mục phòng và chi tiết phòng; ảnh tĩnh vẫn hiện.
- Gọi thẳng `/media/...` trả 200 `image/webp`.
- Gọi qua `/_next/image` trả 400 `"url" parameter is valid but internal response is invalid`.
- Log website: `internal image response failed for /media/... 400`.

**Nguyên nhân gốc (đo trên bản standalone như Docker).** Bộ tối ưu ảnh tự gọi lại `/media/*` bằng một request giả lập. Request đó **không có header nào** (`headers: {}` trong `fetchInternalImage`). Next.js (`base-server.js`) điền `X-Forwarded-Host` theo công thức `req.headers.host ?? this.hostname`. Vì không có `Host`, giá trị được điền là địa chỉ lắng nghe của server. `proxy.ts` nhận đúng các header sau:

```text
x-forwarded-for: 127.0.0.1 (địa chỉ socket của request /_next/image; trên STAGING là Caddy)
x-forwarded-host: 0.0.0.0
x-forwarded-port: 3000
x-forwarded-proto: http
(không có host)
```

Dockerfile đặt `HOSTNAME=0.0.0.0`, và `ALLOWED_HOSTS=customer.pmshotelvietnam.com`. `host-guard` thấy `X-Forwarded-Host` là `0.0.0.0`, nằm ngoài danh sách, nên trả **400** (thân rỗng, `no-store`). Bộ tối ưu chuyển mã 400 đó thành lỗi `internal response is invalid`. Route ảnh không bao giờ trả 400: nó chỉ trả 404, 502 hoặc 503.

**Vì sao M2 không bắt được.**
- Ở máy phát triển và E2E, `next start` lắng nghe `localhost`, nên `X-Forwarded-Host` là `localhost`.
- Quy tắc cũ khớp tên miền không cổng, nên `localhost` khớp với `ALLOWED_HOSTS=localhost:3200`.
- Trên STAGING không có trùng hợp đó. Thử với `Host: localhost:3000` hay host công khai đều 400, vì lỗi nằm ở request nội bộ chứ không ở request của khách.

**Cách sửa.**
- `proxy.ts`: một request tới `/media/*` mà **không có `Host`** được coi là lời gọi lại nội bộ và không bị đối chiếu.
- `host-guard.ts`: bỏ quy tắc khớp theo tên miền không cổng; `X-Forwarded-Host` nay khớp đúng nguyên giá trị như `Host`.
- Không đổi `ALLOWED_HOSTS`, `next.config.ts`, route ảnh, PMS hay hợp đồng. Bộ tối ưu ảnh giữ nguyên.

**Vì sao không mở cho khách.**
- Caddy luôn gửi `Host`.
- Node.js trả 400 cho request HTTP/1.1 thiếu `Host` (đã thử).
- Container không publish cổng (`deploy/compose.yaml`); chỉ Caddy tới được qua mạng `hotel-web`.
- Ngoại lệ chỉ áp cho `/media/*`, nơi chỉ có ảnh công khai, và route ảnh không dùng `Host` hay `X-Forwarded-Host`. Trang, API và `/media` có `Host` vẫn bị đối chiếu như M2. Khách gửi `X-Forwarded-Host: 0.0.0.0` kèm `Host` vẫn bị 400.
- Kiểm tra origin của các cửa `POST` và allowlist của bộ tối ưu (`localPatterns`) không đổi.

**Kiểm thử.**

| Kiểm | Trước khi sửa (mã HEAD) | Sau khi sửa |
| --- | --- | --- |
| Bản standalone `HOSTNAME=0.0.0.0`, `ALLOWED_HOSTS=customer.pmshotelvietnam.com`, PMS giả lập ảnh thật: `/media/gallery/...` | 200 `image/webp` | 200 `image/webp` |
| Cùng cấu hình: `/_next/image?url=/media/gallery/...` | **400**, log `internal image response failed ... 400` | 200, ảnh |
| E2E mới `security.spec.ts` › STG-WEB-BUG-05 (`next start --hostname 0.0.0.0`, host kiểu STAGING): ảnh PMS ở About, Gallery, danh mục, chi tiết phòng; ảnh tĩnh; Host lạ | ca ảnh PMS **lỗi** (`optimized.status()` 400); 2 ca còn lại đạt | 3/3 đạt |
| Vitest `proxy.test.ts`, `host-guard.test.ts` | — | 24 đạt |
| Playwright `node-checks`: `security.spec.ts`, `client-ip.spec.ts` | — | 39 đạt, 1 lỗi có sẵn (dưới bảng) |
| Playwright chromium: `gallery`, `about`, `rooms` | — | 47 đạt |
| Chromium thật sau proxy giả Caddy (Host công khai), 10 trang `/` và `/en`: trang chủ, About, Gallery, danh mục, chi tiết phòng | — | mọi ảnh PMS và ảnh tĩnh tải được; không ảnh hỏng, không lỗi `/_next/image`, không lỗi console |

`client-ip.spec.ts` › "mỗi lời gọi PMS mang đúng địa chỉ của khách đó, kể cả khi đồng thời" lỗi **giống hệt trên mã HEAD**: thiếu lời gọi `getRoomType` của trang chủ khi tải đồng thời. Lỗi này không liên quan Host hay ảnh, và chưa được xử lý trong task này.

**Còn lại.**
- Chưa chạy trên STAGING thật và chưa chạy WebKit.
- Nếu một phiên bản Next.js sau gửi `Host` cho request nội bộ, hoặc đổi cách điền `X-Forwarded-Host`, ngoại lệ sẽ không còn khớp. Khi đó E2E STG-WEB-BUG-05 sẽ lỗi, nên cần chạy nó khi nâng Next.js.

## 8. M3 và M4: chống bot (2026-12-07)

### 8.1 Quyết định của PO (2026-12-07, sau báo cáo M3)

| # | Quyết định |
| --- | --- |
| 1 | Nhà cung cấp: **Cloudflare Turnstile** |
| 2 | **Next.js server** xác minh token; không đổi hợp đồng, mã hay CSDL của PMS |
| 3 | Chỉ bảo vệ `POST /api/booking/submit` và `POST /api/contact` |
| 4 | Không xác minh được thì **từ chối** (fail closed) |
| 5 | Giữ nguyên ô bẫy, giới hạn tần suất, xác thực và kiểm tra nghiệp vụ |
| 6 | **Hoãn** chấm điểm rủi ro, xác minh email, phân loại spam; không migration |
| 7 | Widget đặt ngay trên nút gửi cuối, theo thiết kế đã duyệt |

M3 chỉ là rà soát và chốt phạm vi, không đổi mã. Hai khoảng trống còn lại của M3 (chặn `/api/public/v1` từ ngoài, HSTS và log ở reverse proxy) thuộc M5 (mục 9).

### 8.2 Thiết kế đã làm

| Phần | Chi tiết |
| --- | --- |
| Kiểm ở server | `features/anti-bot/verify.ts` (`server-only`): gọi Siteverify, chỉ gửi bí mật và token (**không `remoteip`**), hạn chờ 5 giây, không tự gọi lại. Đạt khi `success`, `hostname` thuộc `ALLOWED_HOSTS` và đúng `action` |
| `action` | `booking_submit`, `contact_inquiry`: token của biểu mẫu này không dùng được cho cửa kia |
| Kết quả | `failed` (thiếu, sai, hết hạn, đã dùng, sai hostname hay action; HTTP 403) và `unavailable` (chưa cấu hình, quá hạn, nhà cung cấp lỗi, bí mật sai; HTTP 503). Cả hai **không gọi PMS** |
| Cửa đặt phòng | Xác minh sau biên và giới hạn tần suất, **trước** sổ lần gửi: bị từ chối thì sổ, cookie, khóa chống trùng giữ nguyên. Trả `challenge` kèm `mayHaveBooked` nếu một lần gửi trước có thể đã đặt được. `attempt` và `status` (kể cả tự kiểm cọc) không xác minh |
| Cửa liên hệ | Ô bẫy và kiểm trường → lượt xác minh (10/phút, 60/giờ mỗi khách; 120/phút cả instance) → xác minh → lượt gửi cũ (2/phút, 5/giờ; 5/phút instance). Xác minh hỏng không tốn lượt gửi |
| Thân request | Thêm trường tùy chọn `turnstileToken` ở hai cửa; thiếu thì bị coi là `failed` |
| Trình duyệt | `api.js` chỉ nạp ở bước Xem lại, màn "Gửi lại" và biểu mẫu Liên hệ. Nút gửi khóa tới khi có token; mỗi lần gửi một token mới. Rộng từ 300px dùng `flexible`, hẹp hơn dùng `compact`; ngôn ngữ theo trang. Từ 2026-12-07 (yêu cầu PO) widget dùng `appearance: 'interaction-only'`: tự xác minh thì không hiện và không chiếm chỗ, câu "Hoàn tất bước xác minh để gửi" chỉ còn cho trình đọc màn hình; Cloudflare cần khách thao tác thì widget và câu đó hiện, bấm xong widget giữ nguyên tới lần dựng lại. Thông báo lỗi không đổi |
| Khi dịch vụ lỗi | Thông báo VI/EN kèm điện thoại, email khách sạn công bố trên PMS |
| CSP | Thêm đúng `https://challenges.cloudflare.com` vào `script-src` và `frame-src`, cho mọi trang (chuyển trang client-side giữ CSP của tài liệu đầu tiên) |
| Cấu hình | `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` ([biến môi trường](../../development/environment-variables.md)). Ngoài loopback: thiếu hoặc là khóa thử thì website **không khởi động**. Không có công tắc tắt xác minh |
| Log | Chỉ `{"event":"turnstile_unverified","reason":…}` cho lỗi cấu hình, nhà cung cấp hoặc sai hostname/action; không token, bí mật, địa chỉ hay dữ liệu khách. Trình duyệt: `console.warn` `[turnstile] widget error <mã số>` khi widget lỗi, giá trị khác dạng số ghi `unknown` |

### 8.3 Giới hạn bảo mật

- Turnstile làm tăng chi phí cho bot, không loại được người thật hoặc dịch vụ giải thử thách thuê ngoài.
- Cloudflare ghi nhận token đã dùng theo kiểu nhất quán sau cùng: hai request dùng lại token sát nhau có thể cùng lọt. Đặt trùng vẫn bị chặn bởi sổ lần gửi, khóa idempotency và PMS (PMS-WEB-06); lời nhắn trùng bị chặn bởi `submissionId`.
- PMS **không** kiểm token: ai có service key và đường tới PMS đều bỏ qua được. M5 đóng đường từ Internet.
- Lượt gửi đặt phòng của cả instance (15/phút) vẫn đếm trước khi xác minh như trước M4, nên nhiều địa chỉ gửi rác có thể làm cạn lượt của phút đó.
- Giới hạn mới (lượt xác minh liên hệ) cũng nằm trong bộ nhớ của một instance. Các con số này là đề xuất kỹ thuật, PO đổi được.
- Cloudflare ngừng hoạt động hoặc bị chặn ở máy khách thì khách **không** đặt phòng và gửi lời nhắn được trên website; họ được chỉ sang điện thoại, email.

### 8.4 `hotel-system#154`: đã làm gì, còn gì (Issue giữ mở)

| Yêu cầu của #154 và đặc tả đề xuất (repo PMS, `docs/specs/PMS-0034-public-booking-abuse-prevention.md`) | Trạng thái |
| --- | --- |
| Turnstile, kiểm ở backend (success, hostname, action), từ chối token sai, hết hạn, đã dùng | **Đã làm ở server website**, không ở PMS như đề xuất (PO duyệt). Mã lỗi là của website, không phải `422 CHALLENGE_FAILED` |
| Không khả dụng thì xử lý thế nào (Q3) | **Đã quyết và làm:** từ chối |
| Replay cùng khóa không gọi lại Turnstile (AC-ABP-03) | **Khác:** mỗi `POST` gửi cần token mới; kiểm trạng thái thì không |
| Khách không cần tài khoản; không CAPTCHA hình ảnh khi không cần | Giữ (chế độ Managed) |
| Rate limit ba lớp (phút, 24 giờ, 7 ngày) theo email và phiên, policy cấu hình được | **Chưa làm**; chỉ có giới hạn sẵn có |
| Phát hiện trùng theo email, phòng, ngày | **Hoãn** |
| Chấm điểm rủi ro, `OBSERVE`/`ENFORCE`, xác minh email có điều kiện | **Hoãn** |
| Nhân viên đánh dấu spam, audit, giám sát, cảnh báo, retention | **Hoãn** |
| Xác minh cho `manage-booking/lookup` (Q11) | **Ngoài phạm vi M4**: chỉ gửi thư khi mã và email khớp, tối đa 5 liên kết mỗi đặt phòng mỗi ngày |
| Biểu mẫu liên hệ | **Đã làm** (ngoài phạm vi ban đầu của #154) |

Phần "Hoãn" và "Chưa làm" cần PO quyết riêng trước khi đóng #154 hoặc mở production.

### 8.5 Quyền riêng tư (yêu cầu công bố)

Ở bước Xem lại, màn Gửi lại và biểu mẫu Liên hệ, trình duyệt khách tải mã và khung của Cloudflare, nên Cloudflare nhận địa chỉ IP, thông tin trình duyệt và tín hiệu của thử thách. Chính sách quyền riêng tư công bố của khách sạn (VI, EN) **phải nêu** việc này trước production (cổng G-9). Tài liệu này không khẳng định đã đáp ứng quy định pháp lý nào.

### 8.6 Kiểm thử

| Kiểm (2026-12-07, Local) | Kết quả |
| --- | --- |
| Vitest toàn bộ | 2778 đạt (93 tệp) |
| `tsc --noEmit`, `eslint --max-warnings 0 .` | đạt |
| `scripts/deploy/test-deploy.sh` | 153 đạt, gồm thiếu khóa và dùng khóa thử |
| Playwright Chromium và `node-checks`: `contact`, `csp`, `checkout`, `result`, `security`, `secret-leak`, `config-failure` | lượt đầu 143 đạt, 9 lỗi: 7 khẳng định "không request bên thứ ba" chưa tính `api.js`, 2 lỗi `429` dây chuyền do worker khởi động lại; sau khi sửa test, `result` đạt đủ |
| Playwright `anti-bot` (mới), Chromium và WebKit | 18 đạt (VI/EN, 320/390/768/1440, lỗi và chặn script) |
| Playwright WebKit: `contact`, `checkout` | đạt sau khi thêm token cho ca gọi thẳng `/api/contact` |
| Playwright Chromium: ca chạm trang Liên hệ của `policy`, `navigation`, `loading`, `shell` | 18 đạt |
| Widget và Siteverify **thật**, khóa thử, PMS giả lập, bản build production | `/contact`, `/en/contact` gửi `202`; đặt phòng `booked`; không lỗi console hay API; không tràn ngang ở 320 đến 1440 |
| Instance riêng nối PMS cục bộ, khóa thử, chỉ mở trang | `/contact`, `/en/contact` ở 390 và 1440: widget xác minh xong, không lỗi |
| Website của PO ở `:3000` (Chrome thật, PMS cục bộ, khóa thử), sau khi sửa cấu hình | `/contact` gửi `202`, thiếu token `403`; `/en/contact` và bước Xem lại VI, EN xác minh xong, nút gửi bật; không lỗi console hay API; không bấm đặt phòng |

**Sự cố nghiệm thu Local (2026-12-07), không phải lỗi mã:** `.env.local` còn khóa thật của widget không khai `localhost` (khóa thử đã sửa trong editor chưa được ghi vào tệp). Widget báo "Không thể kết nối với trang web", Cloudflare trả `400`, `error-callback` nhận mã **`110200`** (tên miền không được phép). Sửa: đặt cặp khóa thử rồi khởi động lại `next start` (biến chỉ đọc lúc khởi động).

**Chưa kiểm (lúc chạy ở Local; STAGING xem mục 8.7):** khóa thật của STAGING, hành vi thật khi Cloudflare ngừng hoặc khi thử thách bắt tương tác, thiết bị thật, toàn bộ E2E (cố ý không chạy).

### 8.7 Closeout: PO xác nhận trên STAGING (2026-12-07)

PO xác nhận **Cloudflare Turnstile hoạt động đúng trên STAGING với khóa thật**. Khảo sát chỉ đọc cùng ngày: STAGING chạy image website `v20261207-091934-d7df264`. Không chạy lại test M4.

| Kịch bản | Bằng chứng nghiệm thu |
| --- | --- |
| Turnstile trên STAGING với khóa thật (widget và xác minh ở server) | **PO xác nhận** |
| Gửi đặt phòng và gửi lời nhắn, có và không có token, VI/EN, lỗi và chặn script, 320 đến 1440 | Chỉ ở Local bằng khóa thử và giả lập (mục 8.6) |
| Trên STAGING: từng biểu mẫu và từng ngôn ngữ riêng | Chưa có (xác nhận của PO là xác nhận chung, không liệt kê kịch bản) |
| Trên STAGING: token thiếu, sai, hết hạn, dùng lại bị từ chối | Chưa có |
| Cloudflare ngừng hoặc bị chặn ở máy khách; thử thách bắt tương tác | Chưa có |
| Thiết bị thật | Chưa có |

**Turnstile UI Refinement** (`interaction-only`, mục 8.2, commit `c9cbbcd`), làm sau closeout này: **PO ACCEPTED ON LOCAL** (2026-12-07). Kết quả đã báo cáo khi triển khai: unit 147/147, E2E anti-bot 24/24, E2E booking 72/72, lint, typecheck, build PASS. **Chưa có bằng chứng triển khai và nghiệm thu trên STAGING.**

`hotel-system#154` **vẫn mở** (mục 8.4). Cổng production G-1 giữ nguyên.

## 9. M5: gia cố hạ tầng (2026-12-07)

Chỉ cấu hình Caddy của STAGING, **đã áp dụng ngày 2026-12-07** (mục 9.4). Áp dụng và hoàn tác: [runbook M5](../../deployment/staging-hardening-m5.md). Cấu hình: `deploy/caddy/`.

### 9.1 Khảo sát STAGING (chỉ đọc, 2026-12-07)

| Điểm | Kết quả |
| --- | --- |
| Caddy 2.11.7 | `172.18.0.4` (`backend`), `172.19.0.2` (`hotel-web`) |
| Website | `172.19.0.10`, chỉ trên `hotel-web`, không publish port; phân giải `pmshotelvietnam.com` ra `172.19.0.2` |
| Địa chỉ nguồn từ Internet | DNAT vào `172.18.0.4`, giữ địa chỉ khách. Kết nối IPv6 (không có bản ghi AAAA) đi qua `docker-proxy` nên mang địa chỉ gateway, cũng không phải `172.19.0.10` (suy từ cấu hình, chưa gửi thử) |
| PMS `app` | chỉ `127.0.0.1:8080` trên host; `SERVER_FORWARD_HEADERS_STRATEGY=framework`; `LOGIN_THROTTLE_TRUSTED_PROXIES=172.18.0.4,172.19.0.10`; 0 dòng `Ignoring X-Forwarded-For` |
| Public API từ Internet | hiện tới được PMS (`401` khi không khóa): service key là lớp bảo vệ duy nhất |
| HSTS | PMS đang gửi `max-age=31536000 ; includeSubDomains`; site website không có |

### 9.2 Thiết kế

| Phần | Cách làm |
| --- | --- |
| A. Public API | Tên miền PMS: `404` cho `/api/public/v1` và dưới nó, trừ khi **địa chỉ kết nối** (`remote_ip`) là `172.19.0.10`. Không dùng `client_ip` (với website đó là địa chỉ khách). Tên miền website: `404` luôn (sau Basic Auth). Thêm `404` cho mọi đường dẫn có `;` ở PMS: `/api;x/public/v1` lọt matcher đường dẫn, và PMS vốn đã từ chối `;` |
| B. Trusted proxy | Giữ nguyên `trusted_proxies`, `LOGIN_THROTTLE_TRUSTED_PROXIES`, `X-Client-IP`. Caddy đã tự ghi đè `X-Forwarded-For`, `-Host`, `-Proto` của khách. **Khoảng trống tìm thấy:** `Forwarded`, `X-Forwarded-Port`, `-Prefix`, `-Ssl` đi thẳng tới PMS, vốn tin chúng ở chế độ `framework`; nay bị bỏ (cùng `X-Real-IP`) |
| C. HSTS | PO quyết 2026-12-07: hai tên miền PMS giữ nguyên `max-age=31536000; includeSubDomains` của PMS; website `max-age=300`, không `includeSubDomains`, không `preload`. Website là tên miền con nên có thể đã chịu HSTS kế thừa ([runbook mục 2](../../deployment/staging-hardening-m5.md#2-quyết-định-và-hệ-quả)) |
| D. Access log | Chỉ site website, ghi ở Caddy: thời gian, method, giao thức, host, đường dẫn không query, status, thời lượng, kích thước, địa chỉ cắt còn `/24` hoặc `/48`. Không header, cookie, `Authorization`, thân request, TLS, tên Basic Auth. Xoay mỗi ngày hoặc 10 MiB, 14 tệp, 14 ngày. Đường dẫn của website không chứa token (liên kết quản lý đặt phòng để token ở fragment) |

Cấu hình nằm ở hai nơi giống hệt nhau (`deploy/caddy/` ở đây và `scripts/deploy/caddy/` của repo PMS, nơi tệp mẫu đã có hai dòng `import`) để dựng lại proxy không làm mất M5.

Không đụng: Booking, Payment, VietQR, SePay, Turnstile, mã website và PMS, CSDL, Basic Auth, LOCAL, log bền của ứng dụng PMS (`hotel-system#178`).

### 9.3 Kiểm thử trên máy phát triển (2026-12-07)

| Kiểm | Kết quả |
| --- | --- |
| `scripts/deploy/test-caddy-hardening.sh` (Caddy 2.11.7, container tạm; PMS và website giả lập) | 65 đạt: chặn và các biến thể đường dẫn, header giả, HSTS (PMS giữ nguyên, website `300`, kể cả `401`, `404`, `502`), access log và log lỗi, đường không bị ảnh hưởng, áp dụng bằng `reload` và hoàn tác, hai repo khớp nhau |
| Cùng bộ test trên cấu trúc đang chạy (tệp mẫu PMS ở HEAD, khớp checksum VPS) | 65 đạt |
| PMS cục bộ, `GET` đường dẫn có `;` | `400` hoặc chuyển về `/login`, không tới public API |

Không chạy Vitest hay Playwright vì không đổi mã website; không chạy test Java vì không đổi mã PMS.

### 9.4 Triển khai và kiểm trên STAGING (2026-12-07, 10:51 UTC)

PO duyệt áp dụng. `caddy reload`, không container nào được tạo lại hay khởi động lại. Bản sao lưu: `/opt/hotel-pms/backups/m5-20261207-105102`. Không cần hoàn tác. Không gửi email, đặt phòng, giao dịch hay webhook.

| Kiểm | Kết quả | Bằng chứng |
| --- | --- | --- |
| `caddy validate` bằng đúng image đang chạy (2.11.7) | PASS | `Valid configuration`; mỗi tệp thêm đúng một dòng |
| `/api/public/v1` và bên dưới từ Internet, hai tên miền PMS (gồm 11 biến thể đường dẫn, header giả, kèm khóa sai, `HEAD`) | PASS | tất cả `404`; trước M5 là `401` |
| Cùng đường trên tên miền website, **chưa** xác thực | PASS | `401` của Basic Auth |
| Cùng đường trên tên miền website, **đã** xác thực | NOT VERIFIED | không có mật khẩu. Cấu hình đang chạy có `404` cho đường này giữa `basic_auth` và `reverse_proxy`; hành vi đã kiểm bằng container |
| Nguồn khác: host VPS (IPv4, IPv6 toàn cục), container khác trên `hotel-web` | PASS | `404` |
| IPv6 và HTTP/3 từ Internet | NOT VERIFIED | không có bản ghi AAAA; `curl` dùng để kiểm không có HTTP/3 |
| Website → PMS qua mạng nội bộ | PASS | phân giải `172.19.0.2`; không khóa `401`, khóa sai `401`, khóa đúng `200` |
| Header chuyển tiếp giả tới PMS | PASS | `X-Forwarded-Prefix` giả hiện **30 lần** ở `/login` trước M5, **0** sau |
| Giả `X-Forwarded-For` đối với giới hạn đăng nhập | NOT VERIFIED trên STAGING | không thử đăng nhập sai; đã kiểm bằng container; 0 dòng `Ignoring X-Forwarded-For` |
| PMS Admin (trang đăng nhập, chuyển hướng), API nghiệp vụ, ảnh email | PASS | mã, chuyển hướng và HSTS giống hệt trước |
| PMS Admin sau khi đăng nhập | NOT VERIFIED | chờ PO |
| Route webhook SePay vẫn tới PMS | PASS (chỉ `GET`) | `404` kèm HSTS của PMS, giống trước |
| Lần giao webhook SePay thật | NOT VERIFIED | chờ lần giao kế tiếp |
| Website: health, 8 trang công khai và một trang phòng, ảnh | PASS (hỏi thẳng trong container) | `200`; không liên kết nào trỏ trình duyệt vào tên miền PMS; 0 `pms_call` lỗi |
| Website qua Caddy sau Basic Auth, bằng trình duyệt | NOT VERIFIED | chờ PO |
| Basic Auth, service key | PASS | `401` khi chưa xác thực; hai thứ không bị sửa |
| HSTS | PASS | hai tên miền PMS giữ `max-age=31536000 ; includeSubDomains`; website `max-age=300` |
| Access log: nội dung | PASS | chuỗi đánh dấu ở query, header, cookie, tài khoản, thân request: 0 lần; địa chỉ đã cắt; chỉ site website |
| Xoay và lưu log: cấu hình đang chạy | PASS | 24 giờ hoặc 10 MiB, 14 tệp, 14 ngày |
| Xoay và xóa log theo thời gian thực | NOT VERIFIED | cần chạy qua ngày |
| Không đi vòng qua Caddy | PASS | từ Internet `8080`, `5432`, `3000`, `2019`, `8443` đóng; `app` chỉ `127.0.0.1:8080`; UFW chỉ mở 22, 80, 443 |
| Hoàn tác trên VPS | NOT VERIFIED | không cần dùng; đã kiểm bằng container |

### 9.5 Còn lại sau M5

**PO kiểm tra và xác nhận M5 hoạt động đúng trên STAGING (2026-12-07); M6 và M7 đã tích hợp trong M5.** Xác nhận chung, không liệt kê kịch bản: các dòng NOT VERIFIED ở mục 9.4 giữ nguyên.

- Header bí mật giữa proxy và website (G-2) chưa làm, giữ trong backlog production.
- Kiểm hai mạng thật (G-3, RL-09).
- Basic Auth không giới hạn số lần thử (đã ghi ở runbook PMS).
- Script deploy PMS sao lưu `Caddyfile` và `website.caddy`, chưa sao lưu hai snippet (nguồn của chúng nằm trong hai repo).
