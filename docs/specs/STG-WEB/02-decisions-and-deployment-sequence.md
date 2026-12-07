# STG-WEB: quyết định, điều kiện và trình tự triển khai STAGING

Ngày 2026-12-01. PO chấp thuận kiến trúc của [STG-WEB-01](01-survey-report.md). Mục tiêu hiện tại là **STAGING**; production chưa được triển khai.

## 1. Quyết định của PO

| # | Quyết định |
| --- | --- |
| Q1 | Dùng lại GHCR của PMS, package riêng `hotel-website`. Không thêm GitHub Actions hay nền tảng CI/CD mới |
| Q2 | Compose project độc lập, network ngoài `hotel-web`; website gọi PMS qua Caddy bằng HTTPS và alias DNS nội bộ của Docker |
| Q3 | Chấp thuận sửa cấu hình PMS một lần; việc sửa và triển khai PMS giao riêng |
| Q4 | Website STAGING có Basic Auth và `noindex`. **Cập nhật 2026-12-02:** PO tạm tắt Basic Auth trên Caddy để truy cập từ nhiều thiết bị; HTTPS và `noindex, nofollow` giữ nguyên. Script deploy hỗ trợ cả hai chế độ, mặc định tắt ([04](04-deploy-script.md#6-chế-độ-truy-cập-staging-stg-web-bug-02)). **Cập nhật 2026-12-07 (WEB-FINAL-A1):** PO đã khôi phục Basic Auth trên STAGING; lệnh deploy chuẩn là `./deploy-production.sh --basic-auth`. Mặc định `off` bên trong script không đổi. Phải giữ Basic Auth ([runbook](../../deployment/staging-runbook.md)) |
| Q5 | Ảnh instance đóng vào image từ máy deploy |
| Q6 | Được deploy STAGING trước FE-09, có kiểm soát truy cập. **Production vẫn bị chặn** |
| Q7 | Lần deploy đầu đóng đặt phòng; PO mở sau khi smoke đạt. Email ban đầu chuyển về địa chỉ override; sau khi xác minh dữ liệu STAGING, PO có thể bỏ override để thử gửi thật |
| Q8 | PO tự chạy lệnh khảo sát VPS; không SSH từ phía Claude |

Domain website: `https://customer.pmshotelvietnam.com`.

Hướng triển khai (PO, cùng ngày): build trên Mac bằng Buildx cho `linux/amd64`, không build trên VPS; một instance; không publish port website; giới hạn khởi điểm 768 MiB RAM, 1 vCPU, heap Node 512 MiB. Không tối ưu tài nguyên chuyên sâu trong STG-WEB-02; phần còn lại vào backlog FE-10, FE-11.

Bỏ override email: làm đủ mục 1.1 của runbook email PMS (chỉ với database kiểm thử; rà địa chỉ và thư đang chờ trong outbox).

## 2. Phụ thuộc

| Phụ thuộc | Trạng thái |
| --- | --- |
| PMS trên VPS tương thích hợp đồng website | **Đã xác minh phần đọc** (2026-12-01): image `v20261201-120251-fb3fb80`, revision `fb3fb80e`, 101 migration, mới nhất V104, 0 lỗi; public API trả đúng mã. Trang vi/en và `invalid-response` kiểm ở STG-WEB-06 |
| Network `hotel-web` | Đã có trên VPS: `172.19.0.0/16`, IPv6 tắt; Caddy đã ở `172.19.0.2` với alias PMS; PO chốt [địa chỉ và trusted proxy](../../deployment/staging-runbook.md#22-network-dùng-chung) |
| Caddy, trusted proxy, link email | **Đã áp dụng trên VPS, PO nghiệm thu** 2026-12-01 |
| DNS `customer` | Đã cấu hình; HTTPS hoạt động, Basic Auth và `noindex` đúng (2026-12-01) |
| Dữ liệu STAGING: nội dung công bố vi/en, loại phòng, ảnh, chính sách, nguồn `HOTEL_WEBSITE`, quy tắc đặt phòng | `site-config`, `room-types`, `website-content` trả 200, có năm `roomTypeCode`. Phần còn lại chưa kiểm; cần tài khoản PMS Admin |
| Mail và scheduler của PMS (Manage Booking, liên hệ) | Cả hai đang bật, có địa chỉ override; **chưa kiểm gửi thực tế** |
| Quyền pull package `hotel-website` trên VPS | Chưa kiểm (package GHCR mới mặc định riêng tư) |

## 3. Blocker trước khi mở website STAGING

Ba blocker ban đầu (lọc log Caddy theo C1, xác minh tương thích PMS theo C2, thay đổi phía PMS và DNS) **đã đóng** ngày 2026-12-01 theo nghiệm thu hạ tầng của PO (repo PMS, runbook `docs/operations/website-staging-infrastructure.md`). Còn lại: deploy website (STG-WEB-06) và nghiệm thu (STG-WEB-07), gồm trang vi/en, gửi email thực tế, tích hợp đầu cuối, hai mạng thật và HTTP/3.

Script deploy đã có ([STG-WEB-03](04-deploy-script.md), PO đã nghiệm thu local; chưa chạy với VPS). Cùng ngày, phiên PMS soạn cấu hình và runbook phía PMS (repo PMS `docs/operations/website-staging-infrastructure.md`: `compose.override.yaml`, `caddy-sites/website.caddy`, lọc toàn bộ chuỗi query trong log; ghi quyết định giữ `127.0.0.1:8080` cho STAGING), đã commit `b4f3e919` ở repo PMS; đó là bản chính thức cho C1, C3, C4, phần PMS của C5, và thay đoạn mẫu ở [01 mục 3.2](01-survey-report.md#32-caddy-gộp-ở-stg-web-05-phải-caddy-validate-trên-đúng-phiên-bản-vps).

## 4. Điều kiện bắt buộc

| ID | Điều kiện | Cách làm / cách kiểm | Task |
| --- | --- | --- | --- |
| C1 | **Lọc log Caddy là điều kiện trước khi mở website STAGING** | **Đã áp dụng 2026-12-01**: lọc cả header, địa chỉ và toàn bộ query; log cũ 0 khóa, thử upstream lỗi 0 trường nhạy cảm. Yêu cầu ban đầu: Bỏ header và địa chỉ khách, che `idempotencyKey` trong URL (website gọi `GET /bookings/reconcile?idempotencyKey=…`). Trước khi tạo lại Caddy: đếm `x-pms-service-key` trong log cũ, khác 0 thì đổi khóa (F11-IP-3). Sau đó thử bằng cách làm upstream lỗi và tìm khóa trong log: 0 | 05 |
| C2 | Xác minh tương thích phiên bản PMS | Đọc `flyway_schema_history`; trên STAGING mở mọi trang vi/en và không có `pms_call` nào `invalid-response` | 04, 06 |
| C3 | Script PMS không được ghi đè routing của website | Script PMS hiện không sửa `Caddyfile` hay `compose.yaml` (chỉ backup). Rủi ro nằm ở thao tác tay theo tệp mẫu: khối site website đặt ở tệp riêng `website.caddy`, `Caddyfile` `import` tệp đó; tài liệu PMS ghi giữ dòng `import`, khối toàn cục và network khi cập nhật | 05 |
| C4 | Thông tin Basic Auth không được chuyển tới ứng dụng ngoài ý muốn | `header_up -Authorization`; kiểm cấu hình đã `adapt` và thử với upstream chỉ in header trong môi trường cô lập | 05 |
| C5 | Trusted proxy đúng topology thật | Đọc địa chỉ thật của Caddy trên `backend`, ghim; PMS tin đúng hai `/32`; Caddy tin đúng `/32` website. Caddy nhận cả 443 UDP (HTTP/3) nên kiểm địa chỉ khách qua HTTP/3; `hotel-web` tắt IPv6. Kiểm bằng hai mạng thật (F11-IP-4, 5). Xét sai lệch `app` publish `127.0.0.1:8080` | 05, 07 |
| C6 | Hai script deploy phối hợp khi đổi tài nguyên dùng chung | Đã làm ở script website (STG-WEB-03): tài nguyên chung là Caddy, `Caddyfile`, network `hotel-web`, Compose và `.env` của PMS. Không script ứng dụng nào sửa chúng. Sửa tay: giữ cả hai khóa (`/opt/hotel-pms/.deploy.lock`, `/opt/hotel-website/.deploy.lock`) rồi mới sửa, xong thì nhả. Script PMS đã dừng khi có khóa của nó; script website dừng khi có khóa của mình **hoặc** của PMS | 03, 05 |
| C7 | Không rollback hay xóa tài nguyên của project còn lại | Script website chỉ thao tác project `hotel-website`, thư mục `/opt/hotel-website`, image `hotel-website`; không `down`, `prune`, `network rm`; không `docker image prune -a` trên VPS (mất image rollback của PMS) | 03 |

## 5. Trình tự triển khai

| Bước | Việc | Điều kiện xong | Chạm VPS |
| --- | --- | --- | --- |
| STG-WEB-02 | Đóng gói image | [03](03-packaging.md); **PO đã nghiệm thu** 2026-12-01 | không |
| STG-WEB-03 | Script deploy, Compose, thử guard và rollback | [04](04-deploy-script.md); **PO đã nghiệm thu local** | không |
| STG-WEB-04 | PO chạy [lệnh read-only](01-survey-report.md#phụ-lục-lệnh-read-only-còn-cần-trên-vps-stg-web-04); xác minh PMS (C2); PO deploy PMS nếu cần | blocker 2 đóng. **PO đã nghiệm thu trên VPS** 2026-12-01; không cần deploy lại PMS | đọc; PO deploy |
| STG-WEB-05 | Đợt PMS riêng: DNS → tạo `hotel-web` → đếm log cũ → backup → `caddy validate` bằng container rời → tạo lại `caddy` → tạo lại `app` → kiểm PMS và đăng nhập quản trị | C1, C3, C4, C5; PMS chạy bình thường; domain có TLS và 401. **PO đã nghiệm thu hạ tầng** 2026-12-01; phần kiểm hai mạng và HTTP/3 của C5 chờ 07 | có, PO duyệt |
| STG-WEB-06 | Secret trên VPS, dry-run, deploy đầu với **đặt phòng đóng**, deploy lần hai và diễn tập rollback | smoke đạt | có, PO duyệt |
| STG-WEB-07 | Nghiệm thu: hai mạng thật, nội dung vi/en, PO mở đặt phòng, email Manage Booking với override | PO nghiệm thu, ghi mục còn mở | có |

Cấu hình Caddy sai làm Caddy không chạy và **PMS mất truy cập**: luôn validate và có bản khôi phục trước khi tạo lại.

### Lỗi phát hiện khi nghiệm thu (STG-WEB-07)

| ID | Nội dung | Trạng thái |
| --- | --- | --- |
| STG-WEB-BUG-01 | Kiểm họ tên, email, điện thoại ở bước thông tin khách ([quy tắc](../FE-07/01-business-spec.md#41-kiểm-thông-tin-khách-stg-web-bug-01-po-2026-12-02), [kết quả](../FE-07/04-test-plan.md#7-stg-web-bug-01-kiểm-thông-tin-khách-2026-12-02)) | Đã sửa và nằm trong commit `bf9560e` (2026-12-02); **chưa deploy STAGING** |
| STG-WEB-BUG-02 | Deploy dừng ở phase B: script bắt buộc STAGING trả `401` trong khi PO đã tạm tắt Basic Auth trên Caddy (`FATAL ... answered 200 without a password`). Chưa đổi VPS, không cần rollback ([04, mục 6](04-deploy-script.md#6-chế-độ-truy-cập-staging-stg-web-bug-02)) | Sửa ở local 2026-12-02: script hỗ trợ Basic Auth tắt (mặc định) và bật (`--basic-auth`); chưa commit, **chưa deploy STAGING** |
| STG-WEB-BUG-03 | STAGING hiện "Website tạm thời gián đoạn" khi chuyển trang và đổi ngôn ngữ nhiều lần: mỗi lượt xem trang hỏi PMS 2 đến 6 lần (kể cả `304`), vượt 60 lời gọi/phút của PMS; `429` ở `site-config` làm cả website gián đoạn ([05](05-pms-call-reduction.md)) | Sửa ở local 2026-12-02: bộ nhớ nội dung 60 giây, gộp request đồng thời, bản cũ có giới hạn khi `429`; 93 xuống 14 lời gọi cho cùng kịch bản. **PO chấp nhận implementation 2026-12-02; chờ nghiệm thu STAGING**; chưa commit, chưa deploy. Backlog PMS-R1..R3 (R2 High) ở [05 mục 7](05-pms-call-reduction.md#7-backlog-cho-pms-agent-không-sửa-repo-pms) |

## 6. Rủi ro còn lại

- FE-09 chưa làm (kiểm `Host`, CSP, chống bot `hotel-system#154`, HTTP 503): Basic Auth che STAGING, production bị chặn.
- FE-08 chưa nghiệm thu với PMS thật.
- RAM, đĩa dùng chung với PMS; số đo trên máy phát triển không thay số đo trên VPS ([03](03-packaging.md#5-rủi-ro-và-việc-còn-lại)).
- Website là thành phần được PMS tin: bị chiếm thì chọn được địa chỉ khách (ADR 032).
- Nếu network `hotel-web` bị xóa, lệnh Compose của cả hai project sẽ lỗi.
