# WEB-FINAL-A8: đóng Website V1 (chuẩn bị closeout)

**Ngày:** 2026-12-07 · **Người lập:** Claude Code · **Trạng thái:** chuẩn bị closeout; **chờ PO ghi nhận phê duyệt cuối** (ghi riêng). Chỉ tài liệu và chuẩn bị: không đổi mã ứng dụng, không chạy thêm test, không đổi CSDL, không commit, không đóng hay sửa Issue, không truy cập STAGING hay PRODUCTION.
**Căn cứ:** [WEB-FINAL/01](01-gap-reconciliation-and-scope-freeze.md) mục 12 đến 19 (A2 đến A7C) và chỉ thị WEB-FINAL-A8.

## 1. Năm lớp trạng thái (không được gộp)

| Lớp | Trạng thái | Căn cứ |
| --- | --- | --- |
| Hoàn thành phát triển Website V1 | **Hoàn thành** trong phạm vi đóng băng A1 đến A8. Không thêm tính năng; hành vi hủy giữ nguyên | WEB-FINAL/01 mục 7, 12 |
| Bằng chứng nghiệm thu kỹ thuật và chức năng | **Có**, chia hai loại ở mục 2 | WEB-FINAL/01 mục 13, 15 đến 19 |
| Phê duyệt cuối của PO | **Chưa ghi**; sẽ ghi riêng | PO |
| STAGING | Chạy theo bản đã triển khai trước đó với Basic Auth bật. **Chưa chạy mã A2 và A3** (trần cache ảnh, giới hạn liên hệ theo khách). Chuẩn lệnh: `./deploy-production.sh --basic-auth`. Việc triển khai cần chỉ thị riêng của PO | [staging-runbook](../../deployment/staging-runbook.md) |
| Sẵn sàng phát hành thương mại | **KHÔNG sẵn sàng.** Mọi cổng ở mục 5 còn mở; hoàn thành phát triển không phải phê duyệt thương mại | [production-readiness-checklist](../../deployment/production-readiness-checklist.md) |

## 2. Bằng chứng nghiệm thu

### 2.1 Kiểm mới (WEB-FINAL-A6, A6B, A7, A7B, A7C; LOCAL `:3000` và `:8080`, trình duyệt thật)

- **Giao diện:** 40 lượt tải VI/EN trên desktop, tablet, mobile (200, một `h1`, không tràn ngang, không ảnh lỗi, không lỗi console); điều hướng client-side không tải tài liệu, không tải trước; bàn phím cơ bản; so mockup trang chủ và kết quả.
- **Booking Engine:** Instant có cọc (VI; EN và mobile tới bước xem lại); Request gửi, duyệt, từ chối; kiểm tồn phòng khi duyệt (yêu cầu thứ hai bị tự từ chối); đóng nhận đặt phòng; quy tắc lưu trú qua API (số đêm tối thiểu, tối đa, VI/EN, đã khôi phục); xác thực tìm kiếm.
- **Manage Booking:** tra cứu không lộ tồn tại; liên kết email thật (PO xác nhận nhận thư); chi tiết, múi giờ khách sạn, hủy miễn phí, liên kết dùng lại và hết hạn; phí hủy trên PMS Admin (900.000 ₫, 75%).
- **Thay đổi gần đây:** ảnh sau trần cache 256 MB; Liên hệ 2/phút theo khách, 429 VI/EN.
- **Thanh toán:** cọc, mã chuyển khoản 10 ký tự, VietQR, lưu ảnh QR; trạng thái trống và lỗi.
- **Tự động:** `pnpm test:pms-build` 54 đạt; nhóm E2E hợp nhất cuối 325 đạt; Vitest 2720 đạt (A6); lint, typecheck đạt.

### 2.2 Bằng chứng lịch sử (dùng lại, không kiểm lại)

- SePay M1 đến M10 và PERF-1 (PO ACCEPTED 2026-12-04, Sandbox `:8081`, đặt phòng `AK8NKEHDYS`): thanh toán một phần và đủ cọc, Webhook, gửi trùng, REVIEW, tự kiểm tra cọc, nhiều tab, `429`. PERF-1C/M10 ở `b8d0d4f`.
- Nghiệm thu từng task FE-01…FE-08 và GOV-05 theo bản ghi riêng ([WEB-FINAL/01 mục 1](01-gap-reconciliation-and-scope-freeze.md#1-trạng-thái-hợp-nhất-và-bản-ghi-nghiệm-thu)).

## 3. Hành vi hủy đặt phòng giữ nguyên (hợp đồng hiện hành, không đổi)

- Hủy **miễn phí** đủ điều kiện làm được trên Website.
- Hủy **có phí** do nhân viên PMS xử lý (Website hiển thị "không hủy trực tuyến được"; đã xác minh PMS tính 900.000 ₫ và ghi `outstanding_due`).
- Đặt phòng **đã ghi nhận cọc** không đủ điều kiện khách tự hủy.
- Không thêm hành vi hủy mới, không giới hạn tầm xa đặt phòng (PMS trả phòng cho cả ngày năm 2029; Website không chặn).

## 4. Khoảng trống còn lại (không chặn đóng phát triển Website V1; không chạy lại ở A8)

| Khoảng trống | Loại |
| --- | --- |
| Bảng chọn ngày bằng bàn phím | Nghiệm thu chức năng |
| Spinner chuyển trang | Nghiệm thu chức năng |
| So mockup các trang ngoài trang chủ và kết quả | Nghiệm thu chức năng |
| Giới hạn số phòng tối đa mỗi đặt phòng | Nghiệm thu chức năng (chỉ có bằng chứng mock) |
| Thư thật của bước duyệt và từ chối (chỉ có `SENT` ở PMS) | Nghiệm thu chức năng |
| Nghiệm thu chức năng bổ sung trên WebKit/Safari | Nghiệm thu chức năng |
| `pnpm test:boundary` chưa chạy lại sau sửa `temp-project.mjs` | Kỹ thuật |
| Hai ca `test:pms-live` (preview, mã loại phòng chưa công bố) chưa xác minh: thiếu `PMS_LIVE_PREVIEW_TOKEN` và `PMS_LIVE_UNPUBLISHED_CODE` (hướng dẫn ở WEB-FINAL/01 mục 15.3) | Kỹ thuật |
| Chập chờn do tải máy: `home:195`, `vietqr-manage:127` (không tái hiện) | Kỹ thuật |
| 8 cảnh báo Prettier của mã PERF-1C đã commit | Kỹ thuật |
| Ghi nhận: quy tắc lưu trú chưa có giao diện quản trị ở PMS (chỉ API); hai khoản phải thu thử 750.000 ₫ và 900.000 ₫ (hủy có phí) còn trong dữ liệu LOCAL | Ghi nhận cho PO |

## 5. Cổng phát hành thương mại (giữ nguyên, không miễn)

Chống bot (`hotel-system#154`); bảo vệ API công khai và reverse proxy, ghi log và giám sát production; kiểm giới hạn tần suất trên mạng thật (RL-09); kiểm tải và năng lực đồng thời; văn bản pháp lý và dữ liệu cá nhân (G-9, F9-CON-2/3, F9-MAP-2); VietQR còn lại (B-1, B-2: quét bằng ứng dụng ngân hàng thật, thiết bị thật); sao lưu, khôi phục, giám sát và rollback; SePay (#182, #183, #184, #188) và toàn vẹn tài chính của PMS; triển khai production. Nguồn duy nhất: [production-readiness-checklist](../../deployment/production-readiness-checklist.md).

## 6. Đề xuất xử lý GitHub Issue (chỉ đề xuất, chưa sửa hay đóng Issue nào)

14 Issue đang mở (đọc bằng `gh issue list`, chỉ đọc). #4 (FE-03) đã đóng.

| # | Tiêu đề | Trạng thái thực tế | Bằng chứng | Đề xuất | Lý do |
| --- | --- | --- | --- | --- | --- |
| 1 | GOV-05 mockup đã duyệt | DONE | Cổng 1 đến 6 ACCEPTED | **CLOSE** | Hoàn thành, không còn việc |
| 2 | FE-01 khởi tạo | DONE | PO nghiệm thu 2026-11-27 | **CLOSE** | Hoàn thành |
| 3 | FE-02 client PMS | DONE | PO nghiệm thu 2026-11-27; `test:pms-build` 54 đạt (A6B) | **CLOSE** | Hoàn thành. Hai ca live còn thiếu dữ liệu là nợ kỹ thuật, theo dõi ở #11 |
| 5 | FE-04 trang chủ và SEO | IMPLEMENTED | Cổng 2; A7.1; tương phản banner chấp nhận ở V1 | **CLOSE** sau khi PO ghi nhận Closeout FE-04 | Phần SEO trên STAGING (WEB-10) là cổng thương mại, đã có trong checklist |
| 6 | FE-05 danh mục, chi tiết, gallery, chính sách | DONE | PO ACCEPTED Cổng 3; A7.1 | **CLOSE** | Hoàn thành |
| 7 | FE-06 tìm, chọn phòng, báo giá | DONE | PO ACCEPTED 2026-12-01; A7.2 (quy tắc lưu trú thật) | **CLOSE** | Hoàn thành; tồn đọng giới hạn số phòng là khoảng trống ghi nhận |
| 8 | FE-07 khách, review, submit, kết quả | IMPLEMENTED | M1 đến M6; A7.2 (Instant, Request, duyệt, từ chối, đóng nhận) | **CLOSE** sau PO phê duyệt cuối | Hoàn thành chức năng; thư duyệt/từ chối chỉ có `SENT` |
| 9 | FE-08 Manage Booking | IMPLEMENTED | M1 đến M4, PMS-WEB-08; A7.3 và A7C | **CLOSE** sau PO phê duyệt cuối | Hoàn thành; hủy có phí do nhân viên là hợp đồng |
| 10 | FE-09 bảo mật và vận hành Next.js | PARTIAL | M1, M2 kỹ thuật; A2, A3 | **KEEP OPEN** | Còn chống bot, proxy, log, pháp lý (cổng thương mại) |
| 11 | FE-10 bộ test và bằng chứng | PARTIAL | A6, A6B | **KEEP OPEN** (hoặc **DEFER** phần cải tiến) | Còn `test:boundary`, hai ca live, bàn phím bảng chọn ngày, WebKit, so mockup |
| 12 | FE-11 triển khai | PARTIAL | STAGING chạy; script, runbook | **KEEP OPEN** | Production, rollback, sao lưu là cổng thương mại |
| 13 | PAY-F1 báo giá và review: chính sách thanh toán | SUPERSEDED | Gộp vào FE-07 (D10), BE-17, cọc hiện hành | **CLOSE** (đã thay thế) | Cần PO viết lại hoặc ghi chú thân Issue trước khi đóng |
| 14 | PAY-F2 My Booking: thanh toán | SUPERSEDED | Gộp vào FE-08 (Q8-3); cọc, VietQR, M6 | **CLOSE** (đã thay thế) | Như trên |
| 15 | FE-09A giới hạn tần suất và nhận diện IP | PARTIAL | ADR 032; A3, A4; 429 VI/EN | **KEEP OPEN** | Kiểm hai mạng thật (RL-09) và tải là cổng thương mại |

Sau đề xuất: đóng 10 Issue (#1, #2, #3, #5, #6, #7, #8, #9, #13, #14; trong đó #5, #8, #9 chờ PO ghi nhận trước) và giữ mở 4 (#10, #11, #12, #15). Cải tiến hoãn (bàn phím bảng chọn ngày, spinner, so mockup, giới hạn số phòng, WebKit) chưa có Issue riêng; chỉ tạo khi PO duyệt.

## 7. Chuẩn bị kho mã

### 7.1 Bộ thay đổi A1 đến A8 chưa commit (25 tệp sửa, 1 tệp mã và 1 thư mục tài liệu mới)

| Nhóm | Tệp |
| --- | --- |
| Mã ứng dụng | `next.config.ts` (trần cache ảnh), `src/features/contact/rate-limit.ts`, `src/features/contact/submit.ts` |
| Test đơn vị | `src/features/contact/submit.test.ts`, `src/lib/config/image-cache.test.ts` (mới) |
| Test E2E và công cụ | `e2e/client-ip.spec.ts`, `e2e/contact.spec.ts`, `e2e/booking.spec.ts`, `e2e/config-failure.spec.ts`, `e2e/home.spec.ts`, `e2e/result.spec.ts`, `e2e/support/qr-decode.ts`, `e2e/support/temp-project.mjs`, `e2e/pms-build-check.mjs` |
| Tài liệu | `README.md`, `docs/README.md`, `docs/decisions/030-pms-managed-contact-page.md`, `docs/deployment/{deployment-guide,production-readiness-checklist,staging-runbook}.md`, `docs/security/README.md`, `docs/specs/FE-07/06-…`, `docs/specs/FE-09/01-…`, `docs/specs/STG-WEB/{02,04}-…`, `docs/specs/frontend/01-implementation-roadmap.md`, `docs/specs/WEB-FINAL/` (mới: 01, 02) |

**Loại trừ khỏi commit:** không còn thay đổi không liên quan. Hai tệp rác `a71.json` và `a71.err` do tôi lỡ ghi ở gốc repo trong A7 (lệnh `cd` thất bại) đã xóa; chúng chưa bao giờ được stage. `.env*`, `test-results`, `.next` đã bị `.gitignore`. Không sửa `deploy-production.sh`, PERF-1C, PMS, AGENTS.md, CLAUDE.md.

### 7.2 Đề xuất nhóm commit (mỗi commit chỉ stage theo đường dẫn tường minh; PO ra lệnh từng thao tác)

| # | Thông điệp đề xuất | Tệp |
| --- | --- | --- |
| 1 | `feat(contact): giới hạn gửi liên hệ theo từng khách (2/phút, 5/giờ), giữ 5/phút cả instance` + `Refs #10, #15` | `src/features/contact/{rate-limit,submit,submit.test}.ts`, `e2e/contact.spec.ts`, `docs/decisions/030-…`, `docs/security/README.md`, `docs/specs/FE-09/01-…` |
| 2 | `feat(images): trần cache ảnh tối ưu trên đĩa 256 MB` + `Refs #10` | `next.config.ts`, `src/lib/config/image-cache.test.ts` |
| 3 | `test(e2e): sửa test lỗi thời và điều kiện đua; khôi phục test:pms-build` + `Refs #11` | `e2e/client-ip.spec.ts`, `e2e/booking.spec.ts`, `e2e/config-failure.spec.ts`, `e2e/home.spec.ts`, `e2e/result.spec.ts`, `e2e/support/qr-decode.ts`, `e2e/support/temp-project.mjs`, `e2e/pms-build-check.mjs` |
| 4 | `docs: đối chiếu và đóng Website V1 (WEB-FINAL A1 đến A8), đồng bộ checklist và hướng dẫn triển khai` + `Refs #12` | `README.md`, `docs/README.md`, `docs/deployment/*.md`, `docs/specs/FE-07/06-…`, `docs/specs/STG-WEB/{02,04}-…`, `docs/specs/frontend/01-…`, `docs/specs/WEB-FINAL/` |

Mỗi thông điệp kết thúc bằng dòng `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. Chỉ commit khi PO chỉ thị riêng; test đạt không phải phê duyệt.

### 7.3 Tác động triển khai và thứ tự

- **Cần triển khai Website** vì có hai thay đổi chạy thật: giới hạn Liên hệ theo khách (commit 1) và trần cache ảnh (commit 2). Commit 3 và 4 không tác động runtime.
- **Không đổi biến môi trường, không migration, không đổi PMS, không đổi `deploy-production.sh`.**
- **Thứ tự:** (1) PO commit và push theo chỉ thị; (2) PMS không cần triển khai cho bộ này (PMS-WEB-06/V105 và PMS-WEB-08 đã có ở PMS `develop-v2`; xác nhận PMS đích đã chạy trước khi mở đặt phòng); (3) Website lên STAGING bằng `./deploy-production.sh --basic-auth` khi PO chỉ thị. **Giữ Basic Auth của STAGING.** Mặc định `off` của script giữ nguyên, ghi ở runbook.
- Sau triển khai STAGING: kiểm RL-09 hai mạng thật, đo bộ nhớ và đĩa của trần cache ảnh (F11-RES), chặn `v` lạ ở reverse proxy (G-2): đều thuộc cổng thương mại.

## 8. Việc cần PO phê duyệt

1. Ghi nhận phê duyệt cuối Website V1 (riêng), kèm danh sách khoảng trống ở mục 4 là không chặn.
2. Đề xuất đóng và giữ mở Issue ở mục 6 (#13, #14 cần PO viết lại thân trước).
3. Chỉ thị commit theo bốn nhóm ở mục 7.2, từng thao tác một.
4. Chỉ thị triển khai STAGING (`--basic-auth`) cho mã A2, A3.
5. Quyết định xử lý hai khoản phải thu thử (750.000 ₫, 900.000 ₫) trong dữ liệu LOCAL và việc có tạo Issue riêng cho các cải tiến hoãn.
