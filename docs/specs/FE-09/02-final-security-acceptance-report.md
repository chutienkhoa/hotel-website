# FE-09-M8: báo cáo nghiệm thu bảo mật cuối

**Ngày:** 2026-12-07 · **Người lập:** Claude Code · **Trạng thái:** **M8: PO APPROVED. Phạm vi phát triển FE-09: COMPLETED. Sẵn sàng thương mại: NOT READY.**

M8 chỉ rà soát và cập nhật tài liệu. Không đổi mã, cấu hình, CSDL hay hạ tầng; không chạy lại test; không truy cập VPS; không sửa Issue. Mọi kết quả dưới đây lấy từ bản ghi đã có. Chi tiết kỹ thuật và số đo ở [01-spec-and-status](01-spec-and-status.md); báo cáo này không chép lại.

## 1. Hai trạng thái, không gộp

| Trạng thái | Kết luận |
| --- | --- |
| **Phạm vi phát triển FE-09** | **COMPLETED** (PO, 2026-12-07): M1 đến M5 (M6 và M7 gộp trong M5), Turnstile UI Refinement và M8 |
| **Sẵn sàng mở cửa thương mại** | **NOT READY.** Mọi cổng G-1 đến G-9 của [production-readiness-checklist](../../deployment/production-readiness-checklist.md) chưa được đánh dấu Đạt. Hoàn thành FE-09 không đổi điều này |

## 2. Phạm vi FE-09

Issue `hotel-website#10`: kiểm soát bảo mật tầng Next.js (origin, giới hạn body và tần suất, header an toàn và CSP, đối chiếu Host, không lộ bí mật, CORS). PO bổ sung chống bot bằng Turnstile (M4) và gia cố Caddy trên STAGING (M5).

Ngoài phạm vi: FE-09A (`hotel-website#15`), phần nâng cao của `hotel-system#154`, mọi thay đổi trên production.

## 3. Kết quả từng milestone

| Milestone | Nội dung | Kết quả | Nghiệm thu của PO |
| --- | --- | --- | --- |
| M1 | Header an toàn, CSP | Hoàn thành | Chấp nhận kỹ thuật 2026-12-03 |
| M2 | Đối chiếu `Host`, `X-Forwarded-Host` (kèm sửa STG-WEB-BUG-05) | Hoàn thành | Chấp nhận kỹ thuật 2026-12-03 (BUG-05 sửa cùng ngày) |
| M3 | Security Gap Analysis, chốt phạm vi chống bot | Hoàn thành, không đổi mã | Bảy quyết định ngày 2026-12-07 |
| M4 | Turnstile và xác minh ở server | Hoàn thành, đã lên STAGING | **PO ACCEPTED ON STAGING** (khóa thật, 2026-12-07) |
| M5 | Chặn public API, trusted proxy, HSTS, access log | Hoàn thành, áp dụng STAGING 2026-12-07 | **PO ACCEPTED ON STAGING** (2026-12-07) |
| M6, M7 | Theo PO: đã tích hợp trong M5 | Không có công việc hay bản ghi riêng trong repo | Theo M5 |
| Turnstile UI Refinement | Widget `interaction-only` (commit `c9cbbcd`) | Hoàn thành | **PO ACCEPTED ON LOCAL** (2026-12-07); STAGING chưa |
| M8 | Closeout (báo cáo này) | Hoàn thành tài liệu | **PO APPROVED** (2026-12-07) |

Xác nhận của PO cho M4 và M5 là xác nhận chung, không liệt kê kịch bản. Vì vậy các kịch bản ghi NOT VERIFIED ở mục 5 giữ nguyên.

## 4. Ma trận trạng thái

Ba cột là ba loại bằng chứng khác nhau, không thay thế nhau. **PASS**: có bản ghi cho đúng phần đó. **FAIL**: đã kiểm và không đạt. **NOT VERIFIED**: chưa có bản ghi. **DEFERRED**: PO đã hoãn. "—": không áp dụng.

| # | Hạng mục | Tự động hoặc máy phát triển | STAGING | PO nghiệm thu | Ghi chú và bằng chứng |
| --- | --- | --- | --- | --- | --- |
| 1 | Security Gap Analysis | — | PASS (khảo sát chỉ đọc) | PASS (quyết định M3) | [01 mục 1, 4, 8.1, 9.1](01-spec-and-status.md#81-quyết-định-của-po-2026-12-07-sau-báo-cáo-m3) |
| 2 | Turnstile và xác minh ở server | PASS (khóa thử, PMS giả lập, LOCAL) | PASS (xác nhận chung) | PASS (M4) | [01 mục 8.6, 8.7](01-spec-and-status.md#86-kiểm-thử) |
| 2b | Turnstile UI Refinement | PASS (mục 6) | NOT VERIFIED (chưa có bằng chứng triển khai và nghiệm thu) | PASS trên LOCAL | Commit `c9cbbcd` |
| 3 | Giới hạn mạng cho PMS public API | PASS (container Caddy, 65 kiểm tra) | PASS (hai tên miền PMS, nguồn nội bộ khác) | PASS (M5) | [01 mục 9.4](01-spec-and-status.md#94-triển-khai-và-kiểm-trên-staging-2026-12-07-1051-utc) |
| 4 | Bảo vệ PMS service key | PASS (`secret-leak`, `hygiene`, `test:boundary` ở lần chạy trước đó) | PASS (không khóa, khóa sai `401`; khóa đúng `200`) | Trong M5 | `test:boundary` chưa chạy lại sau khi sửa `temp-project.mjs` ([WEB-FINAL/02 mục 4](../WEB-FINAL/02-website-v1-closeout.md#4-khoảng-trống-còn-lại-không-chặn-đóng-phát-triển-website-v1-không-chạy-lại-ở-a8)) |
| 5 | Trusted proxy | PASS (container Caddy; E2E `client-ip`) | PASS (header chuyển tiếp giả bị bỏ) | PASS (M5) | [01 mục 9.2, 9.4](01-spec-and-status.md#92-thiết-kế) |
| 6a | Header an toàn và CSP | PASS (`security`, `csp`) | NOT VERIFIED | Chấp nhận kỹ thuật (M1) | [01 mục 2, 5](01-spec-and-status.md#2-m1-header-an-toàn-và-csp-2026-12-02) |
| 6b | HSTS | PASS (container Caddy) | PASS | PASS (M5) | Website `max-age=300`; tên miền PMS giữ một năm |
| 7 | Access log của website | PASS (container Caddy) | PASS (nội dung, cấu hình xoay) | PASS (M5) | Xoay và xóa theo thời gian thực: NOT VERIFIED |
| 8 | Giới hạn tần suất | PASS (unit, E2E; `429` thật ở LOCAL) | NOT VERIFIED | Số liên hệ đã duyệt; chưa nghiệm thu trên STAGING | ADR 032; [WEB-FINAL/01 mục 19](../WEB-FINAL/01-gap-reconciliation-and-scope-freeze.md#19-a7c-email-thật-manage-booking-hủy-khoảng-phạt-dọn-dữ-liệu-2026-12-07); đếm trong bộ nhớ một instance |
| 9 | Chống đặt trùng và khôi phục | PASS (unit, E2E giả lập; PMS thật LOCAL: gửi đồng thời cùng khóa, khóa dùng lại nội dung khác) | NOT VERIFIED | FE-07 M4, M5 (phạm vi mã); chưa nghiệm thu cuối toàn FE-07 | [FE-07/04 mục 8](../FE-07/04-test-plan.md), [FE-07/09](../FE-07/09-acceptance-record.md) |
| 10 | Basic Auth trên STAGING | PASS (script deploy, container Caddy) | PASS (`401` khi chưa xác thực) | PASS (M5) | Không giới hạn số lần thử |
| 11 | Bảo vệ dữ liệu nhạy cảm và bí mật | PASS (`secret-leak`, `hygiene`; `no-store`) | PASS một phần: access log không chứa chuỗi đánh dấu. HTML, bundle, URL, cache (WEB-10): NOT VERIFIED | — | Ngày 2026-12-07 `git ls-files` chỉ có `.env.example` trong các tệp `.env*` |

**FAIL:** không hạng mục nào có bản ghi FAIL còn mở. Điều này không phải là PASS cho các ô NOT VERIFIED.

## 5. NOT VERIFIED và DEFERRED

### 5.1 NOT VERIFIED

| Nhóm | Kịch bản |
| --- | --- |
| Turnstile trên STAGING | Từng biểu mẫu và từng ngôn ngữ; token thiếu, sai, hết hạn, dùng lại; Cloudflare ngừng hoặc bị chặn; thử thách bắt tương tác; thiết bị thật |
| UI Refinement | Triển khai và nghiệm thu trên STAGING |
| Public API | `404` trên tên miền website sau khi đã qua Basic Auth; IPv6 và HTTP/3 từ Internet |
| Trusted proxy | Giả `X-Forwarded-For` đối với giới hạn đăng nhập quản trị; hai mạng thật (RL-09), NAT, IPv6 |
| PMS sau M5 | PMS Admin sau khi đăng nhập (không có bản ghi riêng ngoài xác nhận chung); **lần giao webhook SePay thật**; hoàn tác M5 trên VPS |
| Website trên STAGING | Header và CSP; `Host` lạ bị từ chối và ảnh qua `/_next/image` (STG-WEB-BUG-05) sau deploy; WEB-10 |
| Service key | Kiểm log Caddy không chứa khóa theo [deployment guide mục 2.2](../../deployment/deployment-guide.md#22-địa-chỉ-khách-và-giới-hạn-tần-suất-adr-032); diễn tập đổi khóa |
| Log | Xoay và xóa access log theo thời gian thực |
| Tải | Mức đồng thời mục tiêu, không `429` ngoài ý muốn (FE-09A) |
| Đặt phòng | Đối soát sau mất phản hồi với PMS thật; xác nhận V105 (PMS-WEB-06) ở từng môi trường đích |

### 5.2 DEFERRED (PO đã hoãn)

| Việc | Ghi chú |
| --- | --- |
| O-1: CSP bỏ `'unsafe-inline'` | Xét lại ở cổng production |
| Giới hạn tần suất phân tán (F9-RL) | Tới khi cần nhiều instance |
| Hộp đồng ý cho bản đồ Google (F9-MAP-2) | Chính sách riêng tư phải nêu |
| Chấm điểm rủi ro, xác minh email, phân loại spam | Phần nâng cao của `hotel-system#154` |
| Header bí mật giữa Caddy và website | Giữ trong backlog production (G-2) |
| Theo dõi và cảnh báo (F9-MON) | Chuyển FE-11 |

## 6. Kiểm thử đã thực hiện (dùng lại, không chạy lại ở M8)

| Phạm vi | Kết quả đã ghi | Nơi ghi |
| --- | --- | --- |
| M1, M2 | Vitest 22 đạt; E2E có phạm vi (80; 202 đạt và 3 lỗi đã sửa; 77 và 49 đạt) | [01 mục 5, 6](01-spec-and-status.md#5-kiểm-thử-đã-chạy-2026-12-02-có-phạm-vi) |
| STG-WEB-BUG-05 | Vitest 24 đạt; E2E 3/3; một lỗi `client-ip` có sẵn, đã sửa ở WEB-FINAL-A4 | [01 mục 7](01-spec-and-status.md#7-stg-web-bug-05-ảnh-pms-qua-bộ-tối-ưu-trả-400-trên-staging-2026-12-03) |
| M4 | Vitest 2778 đạt; lint, typecheck đạt; script deploy 153 đạt; E2E `anti-bot` 18 đạt | [01 mục 8.6](01-spec-and-status.md#86-kiểm-thử) |
| M5 | `test-caddy-hardening.sh` 65 đạt; kiểm trên STAGING | [01 mục 9.3, 9.4](01-spec-and-status.md#93-kiểm-thử-trên-máy-phát-triển-2026-12-07) |
| Turnstile UI Refinement | Unit 147/147; E2E anti-bot 24/24; E2E booking 72/72; lint, typecheck, build PASS | Kết quả đã báo cáo khi triển khai, PO dẫn lại ở chỉ thị closeout; M8 không chạy lại |

Chưa có lượt hồi quy đầy đủ nào sau M4. Repo website **không có CI**, nên mọi kết quả trên là lượt chạy tay.

## 7. Trạng thái STAGING

| Điểm | Theo bản ghi gần nhất (M8 không truy cập VPS) |
| --- | --- |
| Image website | `v20261207-091934-d7df264` (khảo sát ở M4 closeout). Image này chứa `823559a`, tức giới hạn liên hệ theo khách và trần cache ảnh |
| Sau image đó | `c9cbbcd` (UI Refinement): chưa có bản ghi triển khai |
| Caddy | M5 áp dụng 10:51 UTC ngày 2026-12-07; sao lưu `/opt/hotel-pms/backups/m5-20261207-105102`. Hai snippet ở hai repo giống nhau và đã commit |
| Truy cập | Basic Auth bật; phải giữ |
| Thanh toán | STAGING đang nối tài khoản nhận tiền và SePay LIVE (theo [staging-runbook](../../deployment/staging-runbook.md), dẫn tài liệu PMS) |

## 8. Giới hạn và rủi ro còn lại

| Rủi ro | Hệ quả |
| --- | --- |
| STAGING nối tiền thật | Basic Auth là rào chắn truy cập duy nhất của website, và không giới hạn số lần thử mật khẩu |
| Webhook SePay thật sau M5 chưa được xác nhận | Nếu đường giao hỏng, thông báo chuyển khoản không tới PMS. Nên xem lần giao kế tiếp trên trang quản trị SePay, không tạo giao dịch để thử |
| PMS không kiểm token Turnstile | Ai có service key và đường nội bộ tới PMS đều bỏ qua được |
| Turnstile fail closed | Cloudflare ngừng hoặc bị chặn thì khách không đặt phòng và gửi lời nhắn được trên website |
| Token Turnstile dùng lại sát nhau có thể cùng lọt | Đặt trùng vẫn bị chặn bởi sổ lần gửi, khóa idempotency và PMS; lời nhắn trùng bởi `submissionId` |
| Giới hạn gửi đặt phòng 15/phút cả instance đếm trước khi xác minh | Gửi rác từ nhiều địa chỉ có thể làm cạn lượt của phút đó |
| Bộ đếm và sổ lần gửi trong bộ nhớ | Chỉ đúng với một instance; mất khi khởi động lại |
| CSP còn `'unsafe-inline'` | Giảm khả năng chặn script chèn nội tuyến |
| Website là tên miền con | Có thể đã chịu HSTS một năm kế thừa; gỡ M5 không gỡ được ([runbook mục 2](../../deployment/staging-hardening-m5.md#2-quyết-định-và-hệ-quả)) |

## 9. Backlog còn lại

Đối chiếu bằng `gh issue list` (chỉ đọc) ngày 2026-12-07. Không tạo, sửa hay đóng Issue.

| Hạng mục | Đang theo dõi ở | Chặn thương mại |
| --- | --- | --- |
| Header bí mật Caddy và website | Checklist G-2; **không có Issue riêng** | Có |
| FE-09A: giới hạn tần suất, địa chỉ khách, kiểm tải đồng thời | `hotel-website#15`; checklist G-3 | Có |
| Chống bot, chống spam nâng cao | `hotel-system#154`; checklist G-1 | Có |
| Kịch bản Turnstile chưa kiểm | Checklist G-1; mục 5.1 | Có (thuộc G-1) |
| IPv6 và HTTP/3 | Checklist G-2, G-3; không có Issue riêng | Có, nếu mở bản ghi AAAA hoặc HTTP/3 phục vụ khách |
| Xoay và lưu access log thực tế | Checklist FE9-13; không có Issue riêng (`hotel-system#178` là log ứng dụng PMS, khác việc) | Có (thuộc log production) |
| Webhook SePay LIVE sau M5 | Checklist FE9-14; gần nhất là `hotel-system#183` (gửi lại, trùng) và `#188` (rà soát phát hành) | Có |
| CI cho repo website | Checklist FE9-15; **chưa có Issue ở cả hai repo** (`hotel-system#185` là test PMS) | PO quyết; chưa là cổng |

Nội dung hai Issue mới (CI website, header bí mật) đã soạn ở [03 mục B, C](03-follow-up-issue-drafts.md); **chưa tạo trên GitHub**.

## 10. Điều kiện trước Commercial Release

Nguồn duy nhất: [production-readiness-checklist](../../deployment/production-readiness-checklist.md). Tóm tắt:

1. **G-1** chống bot và lạm dụng, gồm quyết định về phần hoãn của `hotel-system#154` và kịch bản Turnstile chưa kiểm.
2. **G-2** reverse proxy production: chặn public API, header bí mật, log lọc khóa và địa chỉ khách.
3. **G-3** giới hạn tần suất trên mạng thật (RL-09) và kiểm tải (FE-09A).
4. **G-4, G-5** một instance, khóa chống trùng PMS đủ lâu, `BOOKING_ATTEMPT_SECRET`.
5. **G-6** PO nghiệm thu FE-07 và FE-08.
6. **G-7** VietQR: B-1, B-2.
7. **G-8** cổng kiểm nội dung trước phát hành.
8. **G-9** văn bản pháp lý VI, EN, nêu Cloudflare Turnstile và bản đồ Google.
9. Ngoài các cổng G: WEB-10, theo dõi và cảnh báo, sao lưu, khôi phục và rollback, SePay (`hotel-system#182`, `#183`, `#184`, `#188`), và các mục Mở của FE-10, FE-11.
10. Triển khai và nghiệm thu trên chính môi trường production: kết quả STAGING không tự áp dụng.

## 11. Quyết định closeout và Issue

PO quyết định ngày 2026-12-07:

| Nội dung | Quyết định |
| --- | --- |
| Turnstile UI Refinement | PO ACCEPTED ON LOCAL |
| M4, M5 | PO ACCEPTED ON STAGING |
| M8 | PO APPROVED |
| Phạm vi phát triển FE-09 | COMPLETED |
| Sẵn sàng phát hành thương mại | NOT READY |

Các hạng mục NOT VERIFIED và DEFERRED ở mục 5 giữ nguyên trước Commercial Release.

| Issue | Xử lý |
| --- | --- |
| `hotel-website#10` (FE-09) | Tiêu chí đầu đã có bằng chứng; **WEB-10 mới đạt một phần**. Đề xuất chuyển phần còn lại sang `#12` bằng [nội dung đã soạn](03-follow-up-issue-drafts.md#a-bình-luận-cho-hotel-website12-fe-11-nhận-phần-web-10-còn-lại-từ-fe-09), sau đó PO đóng `#10`. Chưa chuyển thì giữ mở |
| `hotel-website#11` (FE-10), `#12` (FE-11), `#15` (FE-09A) | Giữ mở |
| `hotel-system#154` | Giữ mở |
