# STG-WEB: quyết định, điều kiện và trình tự triển khai STAGING

Ngày 2026-12-01. PO chấp thuận kiến trúc của [STG-WEB-01](01-survey-report.md). Mục tiêu hiện tại là **STAGING**; production chưa được triển khai.

## 1. Quyết định của PO

| # | Quyết định |
| --- | --- |
| Q1 | Dùng lại GHCR của PMS, package riêng `hotel-website`. Không thêm GitHub Actions hay nền tảng CI/CD mới |
| Q2 | Compose project độc lập, network ngoài `hotel-web`; website gọi PMS qua Caddy bằng HTTPS và alias DNS nội bộ của Docker |
| Q3 | Chấp thuận sửa cấu hình PMS một lần; việc sửa và triển khai PMS giao riêng |
| Q4 | Website STAGING có Basic Auth và `noindex` |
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
| PMS trên VPS tương thích hợp đồng website | Image `v20261201-120251-fb3fb80` đang chạy. Phiên bản migration (repo cao nhất V104) và tương thích API **chưa xác minh** |
| Network `hotel-web` | Đã có trên VPS: `172.19.0.0/16`, IPv6 tắt; PO chốt [địa chỉ và trusted proxy](../../deployment/staging-runbook.md#22-network-dùng-chung) |
| Caddy, trusted proxy, link email | Implementation phía PMS đã được PO nghiệm thu local; **chưa áp dụng lên VPS** |
| DNS `customer` | Chưa có bản ghi |
| Dữ liệu STAGING: nội dung công bố vi/en, loại phòng, ảnh, chính sách, nguồn `HOTEL_WEBSITE`, quy tắc đặt phòng | Chưa kiểm; cần tài khoản PMS Admin |
| Mail và scheduler của PMS (Manage Booking, liên hệ) | Chưa kiểm |
| Quyền pull package `hotel-website` trên VPS | Chưa kiểm (package GHCR mới mặc định riêng tư) |

## 3. Blocker trước khi mở website STAGING

1. Lọc log Caddy chưa áp dụng (điều kiện C1).
2. Tương thích PMS chưa xác minh (C2).
3. Thay đổi phía PMS và DNS chưa làm.

Script deploy đã có ([STG-WEB-03](04-deploy-script.md), PO đã nghiệm thu local; chưa chạy với VPS). Cùng ngày, phiên PMS soạn cấu hình và runbook phía PMS (repo PMS `docs/operations/website-staging-infrastructure.md`: `compose.override.yaml`, `caddy-sites/website.caddy`, lọc toàn bộ chuỗi query trong log; ghi quyết định giữ `127.0.0.1:8080` cho STAGING), đã commit `b4f3e919` ở repo PMS; đó là bản chính thức cho C1, C3, C4, phần PMS của C5, và thay đoạn mẫu ở [01 mục 3.2](01-survey-report.md#32-caddy-gộp-ở-stg-web-05-phải-caddy-validate-trên-đúng-phiên-bản-vps).

## 4. Điều kiện bắt buộc

| ID | Điều kiện | Cách làm / cách kiểm | Task |
| --- | --- | --- | --- |
| C1 | **Lọc log Caddy là điều kiện trước khi mở website STAGING** | Bỏ header và địa chỉ khách, che `idempotencyKey` trong URL (website gọi `GET /bookings/reconcile?idempotencyKey=…`; mẫu trong repo PMS **chưa** che). Trước khi tạo lại Caddy: đếm `x-pms-service-key` trong log cũ, khác 0 thì đổi khóa (F11-IP-3). Sau đó thử bằng cách làm upstream lỗi và tìm khóa trong log: 0 | 05 |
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
| STG-WEB-04 | PO chạy [lệnh read-only](01-survey-report.md#phụ-lục-lệnh-read-only-còn-cần-trên-vps-stg-web-04); xác minh PMS (C2); PO deploy PMS nếu cần | blocker 2 đóng | đọc; PO deploy |
| STG-WEB-05 | Đợt PMS riêng: DNS → tạo `hotel-web` → đếm log cũ → backup → `caddy validate` bằng container rời → tạo lại `caddy` → tạo lại `app` → kiểm PMS và đăng nhập quản trị | C1, C3, C4, C5; PMS chạy bình thường; domain có TLS và 401 | có, PO duyệt |
| STG-WEB-06 | Secret trên VPS, dry-run, deploy đầu với **đặt phòng đóng**, deploy lần hai và diễn tập rollback | smoke đạt | có, PO duyệt |
| STG-WEB-07 | Nghiệm thu: hai mạng thật, nội dung vi/en, PO mở đặt phòng, email Manage Booking với override | PO nghiệm thu, ghi mục còn mở | có |

Cấu hình Caddy sai làm Caddy không chạy và **PMS mất truy cập**: luôn validate và có bản khôi phục trước khi tạo lại.

## 6. Rủi ro còn lại

- FE-09 chưa làm (kiểm `Host`, CSP, chống bot `hotel-system#154`, HTTP 503): Basic Auth che STAGING, production bị chặn.
- FE-08 chưa nghiệm thu với PMS thật.
- RAM, đĩa dùng chung với PMS; số đo trên máy phát triển không thay số đo trên VPS ([03](03-packaging.md#5-rủi-ro-và-việc-còn-lại)).
- Website là thành phần được PMS tin: bị chiếm thì chọn được địa chỉ khách (ADR 032).
- Nếu network `hotel-web` bị xóa, lệnh Compose của cả hai project sẽ lỗi.
