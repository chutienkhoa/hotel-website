# Cấu hình môi trường Hotel Website

**Trạng thái:** áp dụng từ FE-01 (2026-11-27). Bốn biến đầu đã được PO duyệt tên và ngữ nghĩa (Q-05); `TRUSTED_CLIENT_IP_HEADER` thêm ở FE-06.1 (2026-11-30, [ADR 032](../decisions/032-trusted-client-ip-and-booking-limits.md)); `BOOKING_ATTEMPT_SECRET` thêm ở FE-07 M1 (2026-12-01, [ADR 034](../decisions/034-booking-submission-and-recovery.md)); `TURNSTILE_SITE_KEY` và `TURNSTILE_SECRET_KEY` thêm ở FE-09 M4 (2026-12-07, [FE-09/01 mục 8](../specs/FE-09/01-spec-and-status.md#8-m3-và-m4-chống-bot-2026-12-07)). Tất cả được triển khai trong `src/lib/config/`. Các kiểm soát vận hành khác (kích thước body, nguồn ảnh, làm mới cache) **chưa có cấu hình** vì thuộc các task sau; xem mục "Chưa cấu hình".

Mỗi instance phục vụ một khách sạn. Giá trị gắn với đúng khách sạn và đúng môi trường (local, test, staging, production).

## Biến đã triển khai

Tất cả là biến **server**, đọc lúc **chạy** qua `getServerConfig()` trong `src/lib/config/server.ts`, nơi duy nhất đọc `process.env` của ứng dụng (ESLint cấm nơi khác). **Không có biến `NEXT_PUBLIC_*`.**

| Biến | Bắt buộc | Bí mật | Quy tắc | Dùng cho |
| --- | --- | --- | --- | --- |
| `PMS_ORIGIN` | Có | Không | Origin dạng chuẩn `scheme://host[:port]`: không path, query, hash, thông tin đăng nhập, không dấu `/` cuối, host chữ thường, không viết cổng mặc định. `https` bắt buộc, trừ hostname `localhost`, `127.0.0.1`, `[::1]` được dùng `http` | Địa chỉ PMS; adapter ở FE-02 ghép với đường dẫn hợp đồng `/api/public/v1` (hằng số, không phải biến) |
| `PMS_PUBLIC_SERVICE_KEY` | Có | **Có** | ≥ 32 ký tự, ≥ 8 ký tự khác nhau, không chứa (không phân biệt hoa thường) `changeme`, `replace`, `placeholder`, `example`, `your-key`, `todo`, `<`, `>`. Phản chiếu quy tắc của PMS | Giá trị header `X-PMS-Service-Key` (FE-02). Cùng tên với biến phía PMS (`hotel-system` BE-22) |
| `CANONICAL_ORIGIN` | Có | Không | Cùng quy tắc origin | Dựng URL tuyệt đối, metadata, canonical, sitemap (FE-04) |
| `ALLOWED_HOSTS` | Có | Không | Danh sách phân cách dấu phẩy, mỗi mục `host` hoặc `host:port` (chữ thường, không scheme và path). **Phải chứa host của `CANONICAL_ORIGIN`** | Đối chiếu `Host` và `X-Forwarded-Host` ở `proxy.ts` (FE-09 M2, 400 khi lạ; `/api/health` được miễn) và `Origin` của thao tác ghi. Mở website bằng host không có trong danh sách (như `127.0.0.1`) trả 400 |
| `TRUSTED_CLIENT_IP_HEADER` | **Có, khi `CANONICAL_ORIGIN` không phải loopback** | Không | Tên một header riêng (chữ, số, gạch nối, ≤ 64; chuẩn hóa chữ thường) mà reverse proxy **ghi đè** bằng địa chỉ khách, ví dụ `x-client-ip`. Không nhận `forwarded`, `x-forwarded-*`, `host`, `cookie`, `authorization`. Cục bộ để trống | Website đọc đúng header này và gửi địa chỉ cho PMS (`X-Forwarded-For`) để PMS và website giới hạn theo từng khách ([hướng dẫn triển khai mục 2.2](../deployment/deployment-guide.md#22-địa-chỉ-khách-và-giới-hạn-tần-suất-adr-032)) |
| `BOOKING_ATTEMPT_SECRET` | **Có, khi `CANONICAL_ORIGIN` không phải loopback** | **Có** | Cùng quy tắc độ mạnh với khóa dịch vụ (≥ 32 ký tự, ≥ 8 ký tự khác nhau, không mẫu giữ chỗ) và **khác** `PMS_PUBLIC_SERVICE_KEY`. Cục bộ để trống được: các cửa đặt phòng và quản lý đặt phòng trả `503`, báo giá không kèm bản niêm phong | Bí mật gốc, mỗi việc một khóa dẫn xuất: niêm phong báo giá, mã hóa cookie lần đặt, suy khóa chống đặt trùng ([FE-07/02](../specs/FE-07/02-technical-design.md#3-báo-giá-niêm-phong)); mã hóa cookie phiên quản lý đặt phòng và suy khóa chống hủy lặp ([ADR 035](../decisions/035-manage-booking-session.md)) |
| `PMS_CONTENT_CACHE_TTL_SECONDS` | Không (mặc định `60`) | Không | Số nguyên từ 0 đến 600 (giây). Vắng hoặc rỗng: 60. `0` tắt bộ nhớ nội dung (kể cả bản cũ khi PMS trả `429`) | Thời gian website tin nội dung công bố đã đọc (cấu hình, nội dung, loại phòng, theo ngôn ngữ) mà không hỏi lại PMS ([STG-WEB-BUG-03](../specs/STG-WEB/05-pms-call-reduction.md)). Không áp cho tồn phòng, báo giá, đặt phòng, quản lý đặt phòng, ảnh. E2E đặt `0` để mỗi ca thấy ngay dữ liệu mock vừa đổi |
| `TURNSTILE_SITE_KEY` | **Có, khi `CANONICAL_ORIGIN` không phải loopback** | Không (đưa xuống trình duyệt) | 16 đến 128 ký tự chữ, số, `-`, `_`. Đi cặp với khóa bí mật. Ngoài loopback không được là khóa thử | Dựng widget chống bot ở bước Xem lại và biểu mẫu Liên hệ |
| `TURNSTILE_SECRET_KEY` | **Có, khi `CANONICAL_ORIGIN` không phải loopback** | **Có** | Cùng quy tắc; khác khóa công khai; cùng loại (cả hai thật hoặc cả hai thử). Ngoài loopback không được là khóa thử | Server gọi Siteverify cho `POST /api/booking/submit` và `POST /api/contact` |
| `PUBLISHED_LOCALES` | Không (mặc định `vi,en`) | Không | Danh sách phân cách dấu phẩy trong `vi`, `en`, `ja`, `zh-CN`, `ko` (phân biệt hoa thường), luôn gồm `vi` và `en` | Ngôn ngữ bộ đổi ngôn ngữ mời khách chọn ([WEB-I18N-01 M3A](../specs/WEB-I18N-01/05-m3a-website-foundation.md)). Route của locale chưa công bố vẫn mở được bằng địa chỉ và luôn `noindex`. Locale đã công bố chỉ được lập chỉ mục ở trang PMS báo đã dịch đủ. Không đặt `ja,zh-CN,ko` ở môi trường phục vụ khách trước khi M4–M5 hoàn tất |
| `PMS_LOCALIZATION_VERSION` | Không (mặc định `1`) | Không | `1` hoặc `2` | Hợp đồng nội dung đa ngôn ngữ với PMS ([WEB-I18N-01 M3B](../specs/WEB-I18N-01/06-m3b-dynamic-content.md)). `1`: chỉ hỏi `vi`, `en`; văn bản pháp lý là bản tiếng Việt. `2`: hỏi đúng ngôn ngữ trang. Chỉ đặt `2` khi PMS đã hỗ trợ `localizationVersion=2`; trước khi lùi PMS phải đặt lại `1` |

Cấu hình đã chuẩn hóa mà `getServerConfig()` trả về: `pmsOrigin`, `pmsServiceKey`, `canonicalOrigin`, `allowedHosts`, `contentCacheTtlSeconds` và, khi có, `trustedClientIpHeader`, `bookingAttemptSecret`, `turnstile`.

**Chỉ đặt biến này khi website chỉ nhận request qua proxy đó.** Không có proxy ghi đè header thì trình duyệt tự chọn được địa chỉ của mình. Host từ request chỉ dùng để đối chiếu allowlist, không chọn khách sạn hay PMS upstream.

## Khi nào được đọc và hành vi khi sai

Đã đo trên Next.js 16.4.6 với bản build production thật.

| Tình huống | Hành vi |
| --- | --- |
| `pnpm build` (kể cả không có biến nào, hoặc biến sai) | **Thành công.** Build không gọi kiểm tra cấu hình, nên không cần bí mật lúc build |
| `pnpm start` (`NODE_ENV=production`), cấu hình sai hoặc thiếu | In `Cấu hình không hợp lệ: <TÊN> (<quy tắc>); …` ra stderr và **thoát mã 1** trước khi nhận request |
| Nếu chỉ ném lỗi trong `instrumentation.ts` | Đã đo: tiến trình **vẫn chạy** và trả `500` cho mọi request. Vì vậy `src/instrumentation-node.ts` thoát tường minh ở production |
| `pnpm dev`, cấu hình sai | Ném lỗi để Next.js hiển thị; không thoát tiến trình |
| Cấu hình hợp lệ | Khởi động bình thường; kết quả được giữ trong bộ nhớ, không đọc lại môi trường |

Thông điệp lỗi chỉ gồm **tên biến và quy tắc**, không bao giờ chứa giá trị (có thể là bí mật). Có test cho thông điệp, `issues` và đầu ra của tiến trình thật.

## Turnstile theo môi trường (FE-09 M4)

Hostname được chấp nhận **không có biến riêng**: server đối chiếu `hostname` do Siteverify trả với tên miền trong `ALLOWED_HOSTS` (bỏ cổng). Widget trên Cloudflare phải khai đúng các tên miền đó.

| Môi trường | Khóa | Ghi chú |
| --- | --- | --- |
| LOCAL | Cặp **khóa thử** công khai: `1x00000000000000000000AA` và `1x0000000000000000000000000000000AA` (luôn đạt) | Chỉ chạy khi `CANONICAL_ORIGIN` là loopback. Siteverify trả `hostname` `example.com`, không có `action`, nên server chỉ đối chiếu hostname đó. Để trống cả hai thì gửi đặt phòng và lời nhắn bị từ chối. Dùng khóa thật của widget không khai `localhost` thì widget lỗi `110200` (Cloudflare trả `400`). Đổi biến xong phải khởi động lại server |
| Test tự động | Cặp khóa tổng hợp; `api.js` và Siteverify **giả lập** (`e2e/support/turnstile*.{ts,mjs}`) | Không phụ thuộc Cloudflare |
| STAGING | Khóa thật của widget, hostname `customer.pmshotelvietnam.com` | Đặt trong `/opt/hotel-website/.env` ([runbook](../deployment/staging-runbook.md#turnstile-fe-09-m4)) |
| PRODUCTION | Khóa thật, widget riêng của khách sạn, đúng tên miền | Thiếu hoặc là khóa thử thì website không khởi động |

Khóa thử khác để dựng tình huống ở LOCAL: sitekey `2x00000000000000000000AB` (widget luôn thất bại), `3x00000000000000000000FF` (bắt khách tương tác); secret `2x0000000000000000000000000000000AA` (Siteverify luôn từ chối).

## Hằng của adapter và biến chỉ dùng cho công cụ (FE-02)

Timeout website → PMS là hằng trong `src/lib/pms/config.ts` (PO-3, [FE-02/03 mục 5](../specs/FE-02/03-api-integration.md#5-timeout)), không phải biến môi trường. FE-02 không thêm biến cấu hình nào cho ứng dụng. Các biến sau chỉ dùng cho công cụ phát triển và test, **không** đặt trong cấu hình triển khai:

| Biến | Dùng cho |
| --- | --- |
| `MOCK_PMS_SERVICE_KEY`, `MOCK_PMS_PORT` | `pnpm mock:pms` (khóa tổng hợp; cổng mặc định 3999) |
| `PMS_LIVE_ORIGIN`, `PMS_LIVE_SERVICE_KEY`, `PMS_LIVE_PHASE`, `PMS_LIVE_PREVIEW_TOKEN`, `PMS_LIVE_UNPUBLISHED_CODE`, `PMS_LIVE_REPORT` | `pnpm test:pms-live` với PMS test cục bộ (chỉ loopback) |

## Bí mật

- `PMS_PUBLIC_SERVICE_KEY` chỉ nằm trong `src/lib/config/server.ts` (`import 'server-only'`): import từ Client Component làm `next build` thất bại (`pnpm test:boundary`).
- Không `NEXT_PUBLIC_*`, không đưa vào props của Client Component, log, URL hay HTML. Quét bản build: `.next/static`, HTML dựng sẵn và toàn bộ `.next` (trừ cache) không chứa khóa mẫu (`e2e/secret-leak.spec.ts`).
- Cấp khóa riêng cho từng môi trường, khác nhau giữa các môi trường, có cách thu hồi và đổi khóa. Cơ chế cấp và quay vòng do vận hành quyết định cùng BE-22 và FE-11.
- `BOOKING_ATTEMPT_SECRET` cũng chỉ ở server; tạo bằng `openssl rand -base64 48`, riêng cho từng instance. **Đổi giá trị** làm mất khả năng theo dõi lượt đặt đang mở: đóng đặt phòng ở PMS, chờ ít nhất 1 giờ (hạn báo giá dài nhất) rồi đổi. Phiên quản lý đặt phòng đang mở cũng mất (khách xin liên kết mới).
- Không dùng khóa PMS thật khi phát triển hay chạy test. Test dùng khóa tổng hợp (`e2e/support/env.ts` và các tệp `*.test.ts`).

## Thiết lập cục bộ

```bash
cp .env.example .env.local
```

Sửa `.env.local`:

```text
PMS_ORIGIN=http://localhost:3999          # PMS test hoặc giá trị giả khi chưa nối PMS
PMS_PUBLIC_SERVICE_KEY=<khóa ≥ 32 ký tự, riêng cho local>
CANONICAL_ORIGIN=http://localhost:3000
ALLOWED_HOSTS=localhost:3000
TRUSTED_CLIENT_IP_HEADER=                 # để trống: chạy cục bộ không có proxy ghi đè header
BOOKING_ATTEMPT_SECRET=<chuỗi ngẫu nhiên ≥ 32 ký tự>   # cần để chạy bước đặt phòng
TURNSTILE_SITE_KEY=1x00000000000000000000AA                    # khóa thử công khai của Cloudflare
TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA       # chỉ dùng được ở localhost
```

- `.env.example` là tệp duy nhất được commit; giá trị khóa mẫu trong đó **cố ý không hợp lệ**, và có test bảo đảm sao chép nguyên văn sẽ bị từ chối.
- `.env` và `.env.*` (trừ `.env.example`) nằm trong `.gitignore`. Next.js nạp tệp `.env*` từ thư mục gốc dự án, không từ `src/`. `.env.local` không được nạp khi `NODE_ENV=test`.
- Staging và production nhận biến qua cơ chế triển khai (FE-11), không qua tệp trong repo.

## Image Docker (STG-WEB-02)

Trên STAGING, [deploy/compose.yaml](../../deploy/compose.yaml) chỉ truyền vào container các biến nó khai trong `environment`; biến mới của website phải được thêm ở đó, không chỉ trong `.env`. `PUBLISHED_LOCALES` và `PMS_LOCALIZATION_VERSION` được khai dạng `${TÊN:-}`, nên không đặt thì website nhận chuỗi rỗng và dùng mặc định ([runbook](../deployment/staging-runbook.md#đa-ngôn-ngữ-web-i18n-01)).

Các biến ở trên truyền vào container **lúc chạy**; build image không cần biến nào và không đọc tệp `.env*` (bị loại khỏi build context). Image đặt sẵn các biến của máy chủ, không phải cấu hình ứng dụng: `NODE_ENV=production`, `HOSTNAME=0.0.0.0` (thiếu thì Docker đặt bằng ID container và server chỉ nghe địa chỉ đó), `PORT=3000`, `NEXT_TELEMETRY_DISABLED=1`. `NODE_OPTIONS=--max-old-space-size=512` đặt ở Compose khi triển khai ([số đo](../specs/STG-WEB/03-packaging.md#4-giới-hạn-tài-nguyên)).

## Chưa cấu hình (thuộc task sau)

| Cấu hình cần quản lý | Task | Ghi chú |
| --- | --- | --- |
| Nguồn ảnh được phép | FE-05 | **Không có nguồn ảnh từ xa** (Q-06): `images.remotePatterns` để trống. Ảnh phòng đi qua route cùng origin; Next.js 16 yêu cầu `images.localPatterns` có `search` cho URL ảnh có query. Cấu hình ảnh được cố định lúc **build**, không phải runtime |
| Kích thước body, mức giới hạn tần suất | FE-09 | Nằm trong mã (`src/features/booking/limit.ts`, `api.ts`, `checkout-api.ts`; `features/contact/rate-limit.ts`), không phải biến |
| Proxy và danh sách tin cậy trên máy chủ thật | FE-11 | Website đã gửi địa chỉ khách (FE-06.1). Caddy, Compose và `LOGIN_THROTTLE_TRUSTED_PROXIES` của PMS áp khi triển khai; kiểm trên staging (OPS-2) **chặn phát hành** |
| Làm mới cache nội dung công bố | FE-04, FE-11 | Đã làm ở STG-WEB-BUG-03: bộ nhớ tiến trình, `PMS_CONTENT_CACHE_TTL_SECONDS` (mặc định 60 giây), hỏi lại bằng `ETag` khi hết hạn |
| Origin cho thao tác ghi | FE-09 | Suy từ `ALLOWED_HOSTS` và scheme của `CANONICAL_ORIGIN`; FE-09 (2026-12-02) quyết: **không cần biến riêng** |
| Dùng cùng một bản build cho nhiều môi trường | FE-04, FE-11 | Cấu hình hiện đọc lúc chạy nên phù hợp; metadata prerender ở FE-04 phải kiểm tra lại |

Tham chiếu: [bảo mật](../security/README.md), [tích hợp PMS](api-integration.md), [triển khai](../deployment/deployment-guide.md), [biến môi trường trong Next.js](https://nextjs.org/docs/app/guides/environment-variables).
