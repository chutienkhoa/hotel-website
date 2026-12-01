# FE-06.1 — Địa chỉ khách tin cậy và giới hạn tần suất cho đặt phòng

**Ngày:** 2026-11-30 · **Trạng thái:** PO chấp thuận P-1…P-4 ("FE-06 – Client IP & Rate Limit Approval"); **đã triển khai (FE-06.1), PO nghiệm thu ở phạm vi Local ngày 2026-12-01** ([bản nghiệm thu](09-fe-06-1-acceptance-record.md), [ADR 032](../../decisions/032-trusted-client-ip-and-booking-limits.md)). Kết quả kiểm: [04 mục 6](04-test-plan.md#6-kết-quả-fe-061-2026-11-30). Chưa áp dụng, chưa kiểm trên Staging.
**Căn cứ:** website `develop` từ `abcda33`, Next.js 16.4.6; PMS `develop-v2` `c0457cbf`. Mục 2, 3 mô tả hiện trạng **trước** 06.1.

## 1. Quyết định đã có (R-3)

Tìm tại chỗ, giữ đủ thông tin phòng. **Không** lấy giới hạn chung cho mọi khách (15 tìm/phút, 6 báo giá/phút) làm giải pháp chính. Đưa địa chỉ khách tin cậy và giới hạn liên quan trực tiếp tới đặt phòng vào subtask đầu của FE-06. Không tăng hạn mức PMS, không bỏ chống spam, không làm cả FE-09.

## 2. Bộ giới hạn hiện tại của PMS

| Bộ đếm | Hạn mức mỗi phút | Khóa | Tính |
| --- | --- | --- | --- |
| Theo khách, dữ liệu | 60 | địa chỉ khách | mọi lời gọi trừ ảnh, **trước** xác thực |
| Theo khách, ảnh | 300 | địa chỉ khách | hai thao tác đọc ảnh |
| Tra cứu · đổi liên kết · hủy (FE-08) | 5 · 10 · 10 | địa chỉ khách | thêm vào bộ đếm theo khách |
| Toàn website | 600 | khóa dịch vụ | mọi lời gọi đã xác thực, gồm ảnh |

Tìm phòng và báo giá không có hạn mức riêng. Cửa sổ cố định 60 giây, trong bộ nhớ một instance, tối đa 50.000 khóa rồi dồn vào một khóa tràn; vượt trả `429 RATE_LIMITED` kèm `Retry-After`; log không ghi địa chỉ (`PublicApiRateLimitFilter`, `PublicApiRateLimiter`).

**Cách PMS xác định khách** (`ClientIpResolver`): lấy địa chỉ kết nối TCP; **chỉ khi** địa chỉ đó thuộc `LOGIN_THROTTLE_TRUSTED_PROXIES` mới đọc `X-Forwarded-For`, từ phải sang trái, lấy địa chỉ đầu tiên không tin cậy; header sai dạng hoặc đến từ nguồn lạ thì bỏ. Mặc định danh sách rỗng. Cùng danh sách này dùng cho giới hạn đăng nhập quản trị.

PMS đã có đủ cơ chế. Test hiện có đã phủ: không tin nguồn lạ, chuỗi nhiều proxy tin cậy, header giả đứng trước, IPv6, giá trị sai (`ClientIpResolverTest`), và đầu cuối qua adapter website (`e2e/pms-live`, pha `client-ip-trusted`, `client-ip-untrusted`).

## 3. Hiện trạng đường đi của địa chỉ

| Chặng | Hiện nay |
| --- | --- |
| Trình duyệt → reverse proxy → website | website chưa triển khai; chưa có cấu hình proxy cho website |
| Trong website | không mã nào đọc địa chỉ khách. Adapter **đã** nhận `clientIp`, kiểm là đúng một IP rồi gửi `X-Forwarded-For` |
| Next.js | tự đặt `x-forwarded-for` bằng địa chỉ kết nối **chỉ khi header vắng** (`base-server.js`): header do trình duyệt gửi đi thẳng qua, nên **không được tin** |
| Ảnh qua `next/image` | bộ tối ưu gọi route ảnh bằng request **không mang header** của khách (`image-optimizer.js`) |
| Website → PMS | mọi khách chung một địa chỉ, tức chung 60 lời gọi/phút |
| PMS Staging | Caddy → `app:8080`, app không mở cổng; tài liệu quy định chỉ tin `/32` của Caddy (quyết định 2026-10-25). Việc đã đặt biến trên máy chủ **chưa được xác nhận** (SEC-LOGIN-01, BE-22 OPS-2) |

## 4. Phương án đề xuất

### 4.1 Chuỗi trên Staging và production

```text
Trình duyệt ──TLS──▶ Caddy ──▶ website:3000 ──TLS──▶ Caddy (tên miền PMS, địa chỉ nội bộ) ──▶ app:8080
                      │ đặt X-Client-IP = địa chỉ kết nối      │ giữ và nối X-Forwarded-For        │ PMS tin Caddy và website
                      │ (ghi đè mọi giá trị khách gửi)          │ chỉ vì nguồn là website           │ → lấy địa chỉ khách
```

Website chạy cùng VPS, không mở cổng; gọi PMS bằng đúng `https://<tên-miền-PMS>`, tên này trong mạng Docker trỏ về Caddy. Không đổi quy tắc "bắt buộc https" của website, không đổi mã PMS.

**Điều chỉnh khi triển khai:** website nằm trên mạng `web` riêng chỉ có Caddy (không phải mạng `backend`), để không container nào khác tới được website và website không tới thẳng `app`, `postgres`. Mạng `web` chỉ IPv4.

Phương án khác:

| Phương án | Đổi | Đánh giá |
| --- | --- | --- |
| **A (đề xuất)** qua Caddy như trên | cấu hình Caddy, Compose, danh sách tin cậy PMS | khóa dịch vụ vẫn đi qua TLS; website không đổi quy tắc an toàn. Caddy có thêm một `trusted_proxies` |
| B gọi thẳng `http://app:8080` trong mạng Docker | như A bỏ phần Caddy-PMS; **website phải cho phép http với một host nội bộ** | ít chặng hơn, nhưng nới quy tắc an toàn và đổi mã cấu hình |
| C website ở máy chủ khác | `trusted_proxies` và danh sách PMS theo địa chỉ ra cố định của website | cần khi hosting tách rời; phụ thuộc địa chỉ ổn định |

Gọi tên miền công khai mà không trỏ nội bộ thì gói tin đi vòng qua NAT của Docker, PMS và Caddy có thể thấy địa chỉ gateway; **không** tin gateway.

### 4.2 Chống giả mạo

| Nguy cơ | Biện pháp |
| --- | --- |
| Trình duyệt gửi `X-Client-IP`, `X-Forwarded-For`, `X-Real-IP`, `Forwarded` | Caddy **ghi đè** `X-Client-IP`; website chỉ đọc đúng header tên trong cấu hình, không đọc header khác |
| Vào thẳng website, bỏ qua Caddy | website không mở cổng ra ngoài; container khác trong mạng vẫn tới được (chấp nhận, ghi ở mục 10) |
| Giá trị nhiều phần, có cổng, tên miền, zone | chỉ nhận đúng một địa chỉ IP; sai thì coi như không có |
| Chưa cấu hình | website **không đọc và không gửi** gì (hành vi hiện nay) |
| Giả `X-Forwarded-For` gọi thẳng PMS | Caddy bỏ header của nguồn không tin; PMS chỉ tin hai địa chỉ `/32` |
| Tin rộng cả mạng | cấm `/16`, `0.0.0.0/0` (quy tắc PMS hiện có) |
| Lộ địa chỉ khách | không ghi vào log, response, URL, analytics; chỉ giữ trong bộ đếm bộ nhớ |

## 5. Giới hạn: theo khách và bảo vệ toàn hệ thống

| Lớp | Ở đâu | Mức mỗi phút | Mục đích | Mới |
| --- | --- | --- | --- | --- |
| Theo khách, dữ liệu · ảnh | PMS | 60 · 300 | mỗi khách một phần | không đổi số; **thành theo khách** khi có địa chỉ |
| Theo khách, tìm phòng | website | 20 | chặn lặp ở cửa tìm tại chỗ | có |
| Theo khách, báo giá | website | 6, và 30 mỗi giờ | chặn spam bản ghi báo giá | có |
| Trần hệ thống, tìm · báo giá | website | 100 · 30 | cửa đặt phòng dùng tối đa 290 lời gọi PMS, chừa hơn nửa cho xem trang | có |
| Toàn website | PMS | 600 | chốt cuối bảo vệ PMS | không đổi |
| Biểu mẫu liên hệ | website, PMS | 5 chung; 20/giờ | chống spam thư | không đổi (theo khách: F9-CON-1) |

Hành vi của giới hạn website:

- Kiểm theo khách trước, trần sau; vượt thì trả `RATE_LIMITED` kèm giây chờ, **0** lời gọi PMS, không tự gọi lại.
- Khóa: địa chỉ khách; IPv6 gộp theo `/64`; IPv4 trong IPv6 quy về IPv4.
- Đã cấu hình nhưng request thiếu hoặc sai header: dùng chung một khóa "không rõ" với mức theo khách (chặt, dễ thấy) và ghi cảnh báo không kèm địa chỉ.
- Cửa sổ cố định; dọn khóa hết hạn mỗi phút; trần 10.000 khóa với khóa tràn dùng chung. Chỉ lượt được nhận mới tạo khóa nên trần chung đã giữ bộ nhớ dưới khoảng 2.100 khóa.
- Bộ nhớ một instance (V2A một instance mỗi khách sạn).
- Số là hằng trong mã, chỉnh sau khi đo.
- Giới hạn website chỉ ở hai cửa `POST`. Tìm phòng do mở trang (server dựng) và mọi lượt xem trang chịu bộ đếm theo khách của PMS.

Một lượt khách điển hình (27 lời gọi PMS, 3 lần tìm, 2 báo giá) nằm trong mọi mức trên. Với 600/phút: khoảng 22 lượt/phút không tính ảnh.

## 6. Cấu hình

### 6.1 Local

| Việc | Cấu hình |
| --- | --- |
| Làm việc hằng ngày của PO | **không đổi**: website không đặt biến header; PMS Local không tin proxy |
| Kiểm nhiều khách | dựng PMS cô lập (bản sao repo, cổng và database thử riêng) với `LOGIN_THROTTLE_TRUSTED_PROXIES=127.0.0.1/32,::1/128`; website bản sao với `TRUSTED_CLIENT_IP_HEADER=x-client-ip`, công cụ kiểm tự gửi header |

Không khởi động lại PMS hay website PO đang chạy. Đặt biến header khi không có proxy thì trình duyệt tự chọn được địa chỉ, nên chỉ dùng ở môi trường kiểm.

### 6.2 Staging (PO áp dụng khi triển khai website, FE-11; **chưa thay đổi gì**)

Tệp mẫu ở repo PMS, đã kiểm trong môi trường cô lập: `scripts/deploy/caddy/website.Caddyfile.example`, `scripts/deploy/compose.website.example.yaml`; các bước và bảng kiểm: hướng dẫn triển khai PMS mục 14.11, tóm tắt ở [hướng dẫn website mục 2.2](../../deployment/deployment-guide.md#22-địa-chỉ-khách-và-giới-hạn-tần-suất-adr-032).

| Nơi | Thay đổi |
| --- | --- |
| `compose.yaml` | mạng `web` (IPv4); Caddy thêm vào `web` kèm bí danh tên miền PMS; service `website` chỉ ở `web`, địa chỉ cố định, không `ports:` |
| `Caddyfile` | tin đúng `<IP website>/32`; site website ghi đè `X-Client-IP`; **lọc header và địa chỉ khỏi log** |
| PMS `.env` | `LOGIN_THROTTLE_TRUSTED_PROXIES=<IP Caddy>/32,<IP website>/32` |
| Website | `PMS_ORIGIN=https://<tên-miền-PMS>`, `TRUSTED_CLIENT_IP_HEADER=x-client-ip` |

Nếu sau này có CDN trước Caddy, phải khai dải của CDN và dùng `{client_ip}`; chưa thuộc phương án này.

## 7. Phạm vi đã thay đổi

### 7.1 `hotel-website`

| Tệp | Thay đổi |
| --- | --- |
| `src/lib/request/client-ip.ts`, `pms-context.ts` (+ test) | **mới**: đọc header cấu hình, kiểm một IP, ngữ cảnh PMS, cảnh báo không kèm địa chỉ |
| `src/features/booking/limit.ts` (+ test) | **mới**: giới hạn theo khách và trần; hàm trả `429` cho route 06.4, 06.6 |
| `src/lib/config/schema.ts` (+ test, `server.test.ts`) | biến `TRUSTED_CLIENT_IP_HEADER` |
| loader nội dung, phòng, trang chủ, thư viện, cấu hình; `app/sitemap.ts` | truyền ngữ cảnh khách |
| `rooms/image-proxy.ts`, `contact/submit.ts`, `contact/rate-limit.ts` | địa chỉ khách; `Retry-After` cho biểu mẫu liên hệ |
| `eslint.config.mjs`, `e2e/boundary-check.mjs` | ranh giới server |
| `e2e/client-ip.spec.ts` (mới), `config-failure.spec.ts`, `support/env.ts`, `support/pms-harness.ts`, `playwright.config.ts` | kiểm thử |
| `.env.example`, tài liệu | cấu hình |

Không thêm dependency. Kịch bản nhiều khách đồng thời chạy bằng bộ Docker tạm ngoài repo (dự kiến ban đầu `e2e/concurrency-check.mjs` không thêm).

### 7.2 `hotel` (PMS)

**Không đổi mã Java, migration, hạn mức hay mặc định.** Hai tệp cấu hình mẫu mới trong `scripts/deploy/`; tài liệu: hướng dẫn triển khai (mục 5.1, 9.2, 14.5, 14.8, 14.11 mới), `configuration-and-secrets.md`, `email-delivery-runbook.md`, runbook và checklist staging V1, BE-22 02 và 06.

## 8. Kiểm thử nhiều khách đồng thời

| ID | Môi trường | Kịch bản | Đạt khi |
| --- | --- | --- | --- |
| RL-01 | unit website | header thiếu, lặp, nhiều phần, có cổng, IPv6, IPv4 trong IPv6, header giả khác tên, chưa cấu hình | đúng một IP hoặc không có |
| RL-02 | unit website | nhiều khóa, hết cửa sổ, theo giờ, trần, số khóa tối đa | độc lập giữa khách; vượt thì không gọi PMS; bộ nhớ có trần |
| RL-03 | E2E, PMS giả lập ghi header | 3 khách song song mở trang, gửi liên hệ; khách gửi `X-Forwarded-For` giả; không header; ảnh qua `next/image` | mỗi lời gọi mang đúng địa chỉ của khách đó, không lẫn; giá trị giả không tới PMS; ảnh qua bộ tối ưu không mang địa chỉ |
| RL-04 | PMS cô lập, tin loopback | 10 khách ảo đồng thời, mỗi khách 27 lời gọi trong một phút (270) | **0** `429` |
| RL-05 | như RL-04 | 1 khách gửi 100 lời gọi trong khi 9 khách chạy bình thường | chỉ khách đó nhận `429`; 9 khách 0 |
| RL-06 | như RL-04 | 25 khách đồng thời (675 lời gọi) | bộ đếm toàn website chặn phần quá 600; ghi số `429` và `Retry-After` |
| RL-07 | PMS cô lập, **không** tin proxy | như RL-04 | chung một bộ đếm (đối chứng) |
| RL-08 | website bản sao, sau 06.4 và 06.6 | nhiều khách gọi tìm, báo giá vượt mức theo khách và trần | đúng ngưỡng ở mục 5; số bản ghi báo giá bằng số lần được nhận |
| RL-09 | Staging (PO, FE-11) | hai mạng thật khác nhau; một bên vượt mức; gửi header giả từ ngoài; thử vào thẳng cổng website | bên kia không bị chặn; header giả vô tác dụng; cổng từ chối; PMS không log `Ignoring X-Forwarded-For` |

RL-04…08 ghi dữ liệu chỉ trong database thử riêng; không dùng database của PO.

## 9. Tiêu chí nghiệm thu

| ID | Tiêu chí | Kiểm | Nhóm |
| --- | --- | --- | --- |
| AC-F6-20 | Website chỉ lấy địa chỉ khách từ header cấu hình; chưa cấu hình thì không gửi; header khác do trình duyệt gửi vô tác dụng | RL-01, 03 | 06.1 |
| AC-F6-21 | Lời gọi PMS phát sinh từ request của khách mang đúng một `X-Forwarded-For` của khách đó, không lẫn khi đồng thời; lời gọi không gắn khách không mang | RL-03 | 06.1 |
| AC-F6-22 | Với PMS tin đúng nguồn: bộ đếm riêng từng khách, một khách vượt mức không ảnh hưởng khách khác; không tin thì header bị bỏ qua | RL-04, 05, 07 | 06.1 |
| AC-F6-23 | Giới hạn theo khách của tìm và báo giá đúng mục 5; `429` kèm giây chờ, 0 lời gọi PMS | RL-02, 08 | 06.1 (bộ đếm, đã nghiệm thu); 06.4, 06.6 (route): **đạt 2026-12-01** ([04 mục 7](04-test-plan.md#7-kết-quả-fe-062068-2026-12-01)) |
| AC-F6-24 | Trần website và 600/phút của PMS hoạt động độc lập; không hạn mức PMS nào bị đổi; chống spam liên hệ giữ nguyên | RL-02, 06 | 06.1 |
| AC-F6-25 | Địa chỉ khách không xuất hiện trong log, response, URL | RL-01, 03 | 06.1 |
| AC-F6-26 | Môi trường không phải loopback thiếu biến header thì website không khởi động, thông báo nêu tên biến | test cấu hình | 06.1 |
| AC-F6-27 | Kết quả RL-04…07 được ghi số liệu | báo cáo | 06.1 |

RL-09 là **điều kiện phát hành** (FE-11), không phải điều kiện xong của FE-06.

## 10. Rủi ro còn lại và phần thuộc FE-09

| Rủi ro | Hiện xử lý | Thuộc |
| --- | --- | --- |
| Nhiều khách sau cùng một địa chỉ (CGNAT di động, Wi-Fi khách sạn) chia 60/phút và mức báo giá | đo; chỉnh số website; đổi số PMS cần PO | theo dõi, FE-09 |
| Docker làm Caddy thấy địa chỉ gateway thay vì khách | kiểm RL-09 trước khi phát hành (guide PMS mục 14.3) | FE-11 |
| Khoảng 5 địa chỉ lạm dụng có thể dùng hết trần tìm phòng | trần bảo vệ PMS; chống bot | FE-09 |
| PMS tính IPv6 theo địa chỉ đầy đủ | trần 600; website gộp `/64` ở cửa đặt phòng | FE-09 |
| Website bị chiếm thì chọn được địa chỉ, ảnh hưởng cả giới hạn đăng nhập | website là thành phần tin cậy | FE-09 |
| Ảnh qua bộ tối ưu chung 300/phút khi bộ đệm lạnh | ảnh được Next đệm theo `max-age` (đọc mã, chưa đo) | FE-09, FE-11 |
| Cửa sổ cố định cho phép dồn gấp đôi ở ranh giới | chấp nhận, cùng cách của PMS | — |

**Vẫn ở FE-09:** CSP, chống bot, giới hạn phân tán nhiều instance, giới hạn liên hệ theo khách, chặn `/api/public/v1` từ ngoài ở proxy, header bí mật giữa proxy và website, theo dõi và cảnh báo.

## 11. Điểm PO chấp thuận khi duyệt phương án

**Chấp thuận cả bốn ngày 2026-11-30**, kèm điều kiện ở [06 mục 3](06-reconciliation-and-open-questions.md#3-quyết-định-đã-có) (P-1…P-4).

| # | Nội dung | Đề xuất |
| --- | --- | --- |
| P-1 | Website cùng VPS với PMS và đi theo phương án A (mục 4.1) | A |
| P-2 | PMS tin thêm `<IP website>/32`, sửa quyết định 2026-10-25 "chỉ tin `/32` của Caddy" | đồng ý; vẫn cấm dải rộng |
| P-3 | Biến `TRUSTED_CLIENT_IP_HEADER`, bắt buộc ngoài loopback | đồng ý |
| P-4 | Mức giới hạn website: tìm 20/phút; báo giá 6/phút và 30/giờ; trần 100 và 30/phút | đồng ý, chỉnh sau khi đo |

Triển khai 06.1 cần thêm chỉ thị của PO; sửa tài liệu ở repo PMS cần PO cho phép riêng.
