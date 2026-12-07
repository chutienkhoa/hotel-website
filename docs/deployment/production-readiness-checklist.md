# Danh sách sẵn sàng production: FE-09, FE-10, FE-11 và phụ thuộc

**Lập:** 2026-12-03 · **Trạng thái:** **Chưa sẵn sàng production.** Danh sách gom mọi việc còn lại, không bỏ việc nào khỏi lộ trình ([roadmap](../specs/frontend/01-implementation-roadmap.md)); cột "Nguồn" trỏ tới nơi mô tả đầy đủ. Mục nào chưa **Đạt** thì không mở đặt phòng công khai. PO là người ký từng cổng; ô "Chủ" chỉ nêu ai làm.

Ký hiệu trạng thái: **Đạt** có bằng chứng; **Mở** chưa làm; **Hoãn** PO đã hoãn có chủ đích, phải xét lại ở cổng này; **Chờ PO** cần quyết định hay việc của PO.

> **Cập nhật 2026-12-07 (WEB-FINAL-A1):** phạm vi Website V1 đã đóng băng ở [WEB-FINAL/01](../specs/WEB-FINAL/01-gap-reconciliation-and-scope-freeze.md); mọi cổng ở mục 1 và các mục **Mở** còn lại thuộc giai đoạn "PMS V2 Commercial Readiness", **không bị miễn và không được đánh dấu Đạt** chỉ vì Website V1 hoàn thành phát triển.
>
> **Cập nhật 2026-12-07 (WEB-FINAL-A8):** Website V1 hoàn thành phát triển và có bằng chứng nghiệm thu kỹ thuật, chức năng ([WEB-FINAL/02](../specs/WEB-FINAL/02-website-v1-closeout.md)); phê duyệt cuối của PO ghi riêng. **Mọi cổng ở mục 1 vẫn mở, không cổng nào được miễn hay đánh dấu Đạt vì closeout.** Sẵn sàng thương mại: **chưa**.

> **Cập nhật 2026-12-07 (FE-09 M4):** Turnstile cho gửi đặt phòng và liên hệ đã triển khai ở Local ([FE-09/01 mục 8](../specs/FE-09/01-spec-and-status.md#8-m3-và-m4-chống-bot-2026-12-07)), chờ PO nghiệm thu; **G-1 vẫn Mở**. Tìm phòng và báo giá không thêm xác minh (quyết định phạm vi của PO).

> **Cập nhật 2026-12-07 (FE-09 M4 closeout, M5):** PO xác nhận Turnstile hoạt động đúng trên STAGING bằng khóa thật ([FE-09/01 mục 8.7](../specs/FE-09/01-spec-and-status.md#87-closeout-po-xác-nhận-trên-staging-2026-12-07)). M5 (gia cố Caddy) **đã áp dụng trên STAGING, chờ PO nghiệm thu** ([runbook](staging-hardening-m5.md)); production chưa. **G-1 và G-2 vẫn Mở.**

> **Cập nhật 2026-12-07 (FE-09 final closeout):** M4, M5 PO ACCEPTED ON STAGING; Turnstile UI Refinement PO ACCEPTED ON LOCAL; M8 PO APPROVED; phạm vi phát triển FE-09 COMPLETED ([báo cáo](../specs/FE-09/02-final-security-acceptance-report.md)). **Không cổng nào đổi sang Đạt; sẵn sàng thương mại: NOT READY.**

## 1. Cổng chặn (không qua thì không phát hành production)

| ID | Việc | Chủ | Trạng thái | Nguồn |
| --- | --- | --- | --- | --- |
| G-1 | Chống bot và lạm dụng cho tìm phòng, báo giá, submit, liên hệ (`hotel-system#154`); nếu dùng dịch vụ bên thứ ba thì cập nhật CSP và quyền riêng tư | PO chọn giải pháp, PMS, Website | **Mở**. Đã làm: Turnstile ở submit và liên hệ (M4); PO xác nhận trên STAGING bằng khóa thật. Còn: kịch bản chưa có bằng chứng (FE-09/01 mục 8.7), UI Refinement trên STAGING, công bố quyền riêng tư, quyết định về phần hoãn của #154 | [FE-09/01 mục 8](../specs/FE-09/01-spec-and-status.md#8-m3-và-m4-chống-bot-2026-12-07) (F9-BOT) |
| G-2 | Reverse proxy: chặn `/api/public/v1` từ ngoài, header bí mật giữa proxy và website, log Caddy lọc khóa dịch vụ, địa chỉ khách và `X-Manage-Session` | FE-11, hạ tầng | **Mở**. M5: chặn public API và access log đã áp dụng trên STAGING ([kết quả](../specs/FE-09/01-spec-and-status.md#94-triển-khai-và-kiểm-trên-staging-2026-12-07-1051-utc)), PO xác nhận 2026-12-07; **header bí mật chưa làm** (backlog, PO 2026-12-07); IPv6, HTTP/3 và `404` sau Basic Auth chưa kiểm; production chưa | F9-PROXY; F11-IP-1…6; [guide 2.2](deployment-guide.md#22-địa-chỉ-khách-và-giới-hạn-tần-suất-adr-032) |
| G-3 | Giới hạn tần suất PMS (OPS-2): một lượt mở trang chủ dùng 15 đến 18 lời gọi trên bộ đếm 60/phút; kiểm bằng hai mạng thật (RL-09), NAT, IPv6, đăng nhập quản trị; kiểm tải đồng thời (FE-09A, `hotel-website#15`) | FE-11, PO | **Mở** | roadmap mục 12; F11-IP-4, 5 |
| G-4 | Một instance website, không triển khai chồng khi đang mở đặt phòng; PMS giữ khóa chống trùng ≥ 48 giờ | FE-11 | **Mở** (kiểm khi triển khai) | F11-BK-2, F11-IP-6 |
| G-5 | `BOOKING_ATTEMPT_SECRET` đặt ở mọi môi trường trước khi triển khai mã FE-07 | FE-11 | **Mở** | F11-BK-1 |
| G-6 | FE-07 và FE-08 được PO nghiệm thu; không mở đặt phòng trước khi FE-08 hoàn thành (D9). Còn mở: PMS-WEB-08 chờ PO tích hợp LOCAL; mục F7-F6-1…7 kiểm với PMS thật | PO | **Chờ PO** | roadmap mục 41, 45, 46 |
| G-7 | VietQR (M5B đã được nghiệm thu kỹ thuật 2026-12-03; M6 chờ PMS M4C và lệnh của PO): **B-1** (văn bản NAPAS hoặc miễn trừ có điều kiện) và **B-2** (quét bằng ít nhất ba ứng dụng ngân hàng, iOS và Android, P-1…P-13) phải đạt trước khi bật `HOTEL_VIETQR_ENABLED` ở production; Website luôn phát hành trước PMS | PO (M6) | **Chờ PO** | [PMS-WEB-03-VIETQR/02](../specs/PMS-WEB-03-VIETQR/02-m5b-integration-and-local-acceptance.md) |
| G-8 | Cổng kiểm trước phát hành: nội dung công bố đúng schema ở `vi` và `en`, `heroTitle` hợp lệ, `bookingEnabled=false` tới khi luồng đặt phòng xong, giới hạn tần suất | FE-11 | **Mở** | [guide 2.1](deployment-guide.md#21-cổng-kiểm-bắt-buộc-trước-phát-hành) |
| G-9 | Văn bản chính thức VI và EN: Điều khoản, Quyền riêng tư, chính sách hủy (kể cả bản tiếng Anh), nội dung đồng ý xử lý dữ liệu; không chép văn bản demo của Local. Quyền riêng tư phải nêu **Cloudflare Turnstile** và bản đồ Google | PO, khách sạn | **Chờ PO** | F11-POL-1, F9-CON-3, F7-POL-1 |

## 2. FE-09: bảo mật và vận hành phía Next.js

| ID | Việc | Trạng thái |
| --- | --- | --- |
| FE9-1 | Header an toàn và CSP (M1) | **Đạt** (2026-12-02) |
| FE9-2 | Đối chiếu `Host` và `X-Forwarded-Host` (M2); kiểm lại khi deploy STAGING lần tới | **Đạt** ở Local; **Mở** trên STAGING |
| FE9-3 | Origin, body, ảnh ngoài allowlist, CORS có bằng chứng ở biên HTTP | **Đạt** |
| FE9-4 | **O-1** CSP bỏ `'unsafe-inline'` (nonce) | **Hoãn** (PO 2026-12-03). Hiện `script-src` và `style-src` còn `'unsafe-inline'`; nonce buộc mọi trang dựng động, mất bộ nhớ nội dung, tăng lời gọi PMS. **Xét lại ở cổng này** |
| FE9-5 | **F9-MAP-2** bản đồ Google: khách gọi Google khi bản đồ tới gần màn hình (địa chỉ IP, trình duyệt, origin, cookie trong khung) | **Hoãn** (PO 2026-12-03): không thêm hộp đồng ý; giữ hành vi hiện có. Ghi cho rà soát production: chính sách riêng tư của khách sạn phải nêu bản đồ Google; CSP đang mở `frame-src` và `connect-src` cho `https://www.google.com`; cân nhắc lại hộp đồng ý hoặc ảnh tĩnh nếu pháp lý yêu cầu |
| FE9-6 | F9-CON-1 giới hạn liên hệ theo từng địa chỉ khách | **Đạt** ở Local (2/phút và 5/giờ mỗi khách, 5/phút cả instance; PO duyệt, WEB-FINAL-A3 2026-12-07). **Mở:** kiểm trên STAGING bằng hai mạng thật (RL-09) |
| FE9-7 | F9-CON-2, 3: gia cố biểu mẫu liên hệ; nội dung đồng ý xử lý dữ liệu (chuẩn bị để PO duyệt) | **Chờ PO** |
| FE9-8 | F9-RL giới hạn tần suất phân tán | **Hoãn** tới khi cần nhiều instance (PO 2026-12-03) |
| FE9-9 | B-5 / F11-RES-4: cache ảnh lớn tùy ý | **Đạt** phần trần đĩa 256 MB (WEB-FINAL-A2). **Mở:** mỗi `v` lạ vẫn tốn một lời gọi PMS ảnh; chặn ở reverse proxy (G-2); đo đỉnh bộ nhớ và đĩa trên VPS (F11-RES) |
| FE9-10 | B-3: HTTP 503 khi PMS gián đoạn | **Mở** (kiểm ở FE-11) |
| FE9-11 | Theo dõi và cảnh báo: 429, 5xx, lỗi PMS, `OUTBOX_EVENT_FAILED`, `CONTACT_INQUIRY_LIMIT_REACHED` | **Mở** (FE-11, F11-CON-3) |
| FE9-12 | WEB-10: bằng chứng sitemap, log, cache qua proxy và CDN | **Mở** (STAGING) |
| FE9-13 | Access log của website xoay và xóa đúng hạn trên thực tế (14 ngày) | **Mở** (cấu hình đã đạt trên STAGING; cần quan sát qua ngày) |
| FE9-14 | Lần giao webhook SePay LIVE thật sau M5 (`hotel-system#183`, `#188` liên quan) | **Mở**: xem lần giao kế tiếp, không tạo giao dịch để thử |
| FE9-15 | CI cho repo website (lint, typecheck, test) | **Mở**; chưa có workflow và chưa có Issue ([nội dung đã soạn](../specs/FE-09/03-follow-up-issue-drafts.md#b-issue-mới-website-ci-workflow)). PO quyết có làm cổng hay không |
| FE9-16 | Turnstile UI Refinement (`c9cbbcd`) | **Đạt** ở Local (PO 2026-12-07); **Mở** trên STAGING |

## 3. FE-10: bộ test và bằng chứng

| ID | Việc | Trạng thái |
| --- | --- | --- |
| F10-01…05, 08 | Tương phản chữ trên ảnh banner và header trên ảnh chưa đạt AA; PO giữ nguyên chữ, bố cục, lớp phủ; cách xử lý cần PO quyết | **Chờ PO** |
| F10-06 | Mức sàn tương phản chữ banner trang chủ trên ảnh trắng | **Mở** |
| F10-07 | Firefox, thiết bị thật, trình đọc màn hình | **Mở**; thiết bị thật là việc của PO |
| F10-09 | E2E Thư viện ảnh trên WebKit khi dùng chung server hoặc `.next` cũ; chưa rõ nguyên nhân | **Mở** |
| F10-10 | Tắt JavaScript: hai mục stream trong trang chỉ hiện khung chờ | **Mở** |
| F10-11 | Gửi thư thật qua SMTP của biểu mẫu Liên hệ | **Mở** (môi trường thử) |
| F10-12 | Một lượt hồi quy đầy đủ cả hai trình duyệt, `test:pms-build`, `test:pms-live` (cần PO cho phép) | **Mở**; cố ý chưa chạy |
| F10-13 | Kiểm PMS thật: đổi phiên bản chính sách hủy, trạng thái chưa công bố, PMS ngắt | **Mở** |
| F10-14 | Spinner tablet WebKit chập chờn | **Chấp nhận có điều kiện**: nguyên nhân gốc chưa tách được; đã so `-0` và kéo dài độ trễ giả lập; 36/36 lần đạt; theo dõi khi chạy hồi quy đầy đủ |
| F10-15 | FE-06: tương phản chữ trên ảnh ở trang đặt phòng chưa kết luận; nền ngày chọn rất nhẹ (PO chấp nhận) | **Mở** |
| F10-16 | Kiểm tải và thời gian hiển thị ảnh trên phần cứng đích | **Mở** |
| F10-17 | Hai E2E `booking.spec` cũ chưa theo liên kết chi tiết phòng mang `?room=` | **Đạt** (sửa 2026-12-02) |
| F10-18 | VietQR: quét thật ở M6; lưu ảnh trên iOS và Android thật | **Chờ PO** |
| — | Mỗi mã WEB-01…10 và AC-01…22 có kết quả Đạt, Lỗi hoặc Chưa xác minh kèm bằng chứng, revision, môi trường, PMS test hay fixture | **Mở** (gom ở cuối FE-10) |

## 4. FE-11: triển khai và vận hành

| ID | Việc | Trạng thái |
| --- | --- | --- |
| FE11-1 | STAGING: kiểm soát truy cập, canonical, `ALLOWED_HOSTS`, rollback diễn tập; PO chạy runbook VPS | **Chờ PO** |
| FE11-2 | F11-IP-1…6: trusted proxy, log Caddy, kiểm bằng hai mạng thật, một instance | **Mở** |
| FE11-3 | F11-RES-1…4: bộ nhớ và độ trễ trên VPS thật, đỉnh bộ nhớ khi tối ưu ảnh, cache ảnh rỗng sau deploy, trần đĩa | **Mở** |
| FE11-4 | F11-LOC-1…5, F11-CON-1…4, F11-POL-1, F11-STG-1: dữ liệu Vị trí, Liên hệ, chính sách trên STAGING; thay `mapUrl` và địa chỉ thật; mail production; tạm đóng đặt phòng nếu FE-07 chưa xong | **Mở**, một phần **Chờ PO** |
| FE11-5 | Thứ tự phát hành: PMS (V103, V104, V106 và các V sau) trước website; PMS-WEB-03 ngược lại, **Website trước rồi mới bật cờ PMS**; hoàn tác website trước | **Mở** (kiểm khi triển khai) |
| FE11-6 | Smoke test production chỉ đọc; cơ chế ngừng nhận đặt phòng; Host ngoài allowlist bị từ chối | **Mở** |
| FE11-7 | Quyền dùng ảnh; mô tả ảnh tiếng Anh còn thiếu | **Chờ PO** |
| FE11-8 | WEB-10 còn lại từ FE-09 trên môi trường đích: header giao dịch `no-store`, header an toàn và CSP, URL, sitemap, `noindex`, analytics, log, cache và CDN, HTML, API và bundle, bản ghi bằng chứng ([danh sách đầy đủ](../specs/FE-09/03-follow-up-issue-drafts.md#a-bình-luận-cho-hotel-website12-fe-11-nhận-phần-web-10-còn-lại-từ-fe-09)). Đề xuất chuyển sang `hotel-website#12` | **Mở** |

## 5. Phụ thuộc phía PMS và hợp đồng

| ID | Việc | Trạng thái |
| --- | --- | --- |
| P-1 | Đồng bộ `canonical/` về PMS cho PMS-WEB-08 và PMS-WEB-03 (từng byte, `PROVENANCE.sha256`, bỏ thư mục mở rộng và dòng phủ); cần commit Website trước để có "commit nguồn" | **Mở** (PMS, khi PO cho phép) |
| P-2 | PMS-WEB-06 (một báo giá một đặt phòng; V105, khóa dòng quote, `PmsWeb06QuoteSingleConsumptionIntegrationTest`; PO nghiệm thu kỹ thuật 2026-12-02, commit PMS `dc9bd6c6`); PMS-PAY-01 (QR cũ, chuyển lặp hay dư) | PMS-WEB-06: **Đạt** về mã; **Mở** phần xác nhận V105 trong `flyway_schema_history` của từng môi trường đích. PMS-PAY-01: **Mở** (PMS) |
| P-3 | BE-21 (bằng chứng PMS test cho hành vi ghi), BE-22 (#148, vận hành và runbook) | **Mở** |
| P-4 | Danh mục BIN ngân hàng đối chiếu danh sách NHNN hoặc NAPAS (U-6) | **Mở** (PMS, PO) |

## 6. Cách dùng

Trước mỗi lần xin phát hành, cập nhật cột trạng thái cùng ngày và ghi bằng chứng (lệnh, môi trường, kết quả) vào tài liệu của task liên quan. Không đánh dấu Đạt khi chỉ có test bằng giả lập đối với hành vi ghi, tương phản, thiết bị thật, ứng dụng ngân hàng hoặc hạ tầng.
