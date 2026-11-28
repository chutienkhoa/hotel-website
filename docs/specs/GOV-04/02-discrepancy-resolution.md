# GOV-04 — Ma trận sai lệch và cách xử lý

Thuộc [báo cáo đối chiếu](01-reconciliation-report.md). Phân biệt rõ trong từng dòng: **hành vi đã duyệt** (đặc tả và quyết định PO), **triển khai thực tế** (mã và test), **sửa hợp đồng** (thay đổi ở tệp máy đọc) và **chưa giải quyết/hoãn**. Quy ước phân loại: MATCHED, CONTRACT OUTDATED, CONTRACT MISSING, IMPLEMENTATION MISMATCH, UNRESOLVED.

## 1. Ma trận sai lệch

| ID | Sai lệch | Hành vi đã duyệt | Triển khai thực tế | Phân loại | Xử lý |
| --- | --- | --- | --- | --- | --- |
| G4-01 | `quote-response` không có `quote.deposit` (baseline D-01) | BE-17/03 mục 2 | `PublicQuoteResponse.Deposit`, `PublicQuoteWriter.depositOf`; 59 quote thật có khối này | CONTRACT OUTDATED | Đã thêm `deposit` bắt buộc (`quoteDeposit`) |
| G4-02 | `booking-submit-request` không có `acceptedDepositPolicyRevision` | BE-17/03 mục 3: bắt buộc | `PublicBookingSubmitRequest`; `PublicBookingService.revision(...)`: thiếu ⇒ `INVALID_INPUT` (`REQUIRED`), `< 1` ⇒ `INVALID_FORMAT` | CONTRACT OUTDATED | Đã thêm, số nguyên ≥ 1, bắt buộc |
| G4-03 | `booking-submit-response` `CONFIRMED` không có `deposit` | BE-17/03 mục 3 | `PublicBookingService.answer` luôn ghi `deposit` cho đặt phòng mới | CONTRACT OUTDATED | Đã thêm `deposit` (`bookingDeposit`) **tùy chọn** vì G4-12 |
| G4-04 | `error-envelope` không có `DEPOSIT_POLICY_CHANGED` | BE-17/03 mục 4: `409`, `retryable=false`, `details.currentRevision` | `PublicApiErrorEnvelope.Code`, `PublicApiBusinessException.depositPolicyChanged(int)` (số nguyên) | CONTRACT MISSING | Đã thêm mã, `details`, `retryable=false` |
| G4-05 | `BOOKING_UNAVAILABLE.details.reason` thiếu hai lý do cọc | BE-17/03 mục 4 | `PublicDepositUnavailableException`: `DEPOSIT_ACCOUNT_NOT_CONFIGURED`, `DEPOSIT_AUTO_CANCEL_NOT_OPERATIONAL` | CONTRACT OUTDATED | Đã thêm; hai fixture biến thể |
| G4-06 | `reconcile-response` `REJECTED` chỉ có 9 cặp | BE-17/03 mục 4: `DEPOSIT_POLICY_CHANGED` thuộc danh sách xác định | `PublicIdempotentExecutor.SUBMIT_REFUSALS` có 10 mã | CONTRACT OUTDATED | Đã thêm cặp `409 DEPOSIT_POLICY_CHANGED`; `SUCCEEDED.body` thừa hưởng `deposit` |
| G4-07 | `website-content` và `/preview` không có schema/fixture (baseline D-06) | Hợp đồng PMS mục 3.3 (PO 2026-11-14) | `PublicWebsiteContentController`, `WebsiteContentFields` | CONTRACT MISSING | Đã thêm 2 schema, 3 fixture, 3 dòng manifest |
| G4-08 | `STAY_RULE_VIOLATION.details.rule` liệt kê `LEAD_TIME`, `PAST_DATE` | Hợp đồng PMS mục 2: `details: rule, limit` (không nêu giá trị) | `PublicBookingRules`: `MIN_STAY`, `MAX_STAY`, `MIN_LEAD_TIME`, `MAX_ROOMS`; `PublicBookingRulesTest` khẳng định `MIN_LEAD_TIME` | CONTRACT OUTDATED | Enum sửa còn 4 giá trị của PMS; negative control `NC-68` |
| G4-09 | Bảng operation của README ghi header hủy là `SESSION` | BE-20/03 mục 2 | `PublicManageBookingController.SESSION_HEADER = "X-Manage-Session"` | CONTRACT OUTDATED (tài liệu) | Sửa dòng README |
| G4-10 | Đặc tả BE-17/03 mục 5 và hợp đồng PMS mục 9 đề xuất `site-config.depositPolicy` | Quyết định triển khai đã nghiệm thu: **không làm** (BE-17/06 mục 9, dòng 2) | `PublicSiteConfigResponse` không có trường này | MATCHED với quyết định; văn bản đặc tả cũ | Canonical **không đổi**; văn bản hợp đồng PMS mục 9 đã chú thích |
| G4-11 | BE-17/03 mục 1 viết thời điểm có offset `+07:00` | Quyết định đã nghiệm thu: UTC hậu tố `Z` (BE-17/06 mục 9, dòng 4) | `Instant.toString()`; `common#/$defs/instant` yêu cầu `Z` | MATCHED với quyết định; văn bản đặc tả cũ | Canonical không đổi; chú thích ở hợp đồng PMS mục 9 và README |
| G4-12 | **Khối `deposit` của `CONFIRMED` có bắt buộc không?** | BE-17/03: luôn có | Đặt phòng mới: luôn có. Nhưng `PublicIdempotencyResponseRules.requireSuccessBody` chấp nhận `CONFIRMED` không có `deposit`, và `PublicIdempotencyResponseRulesContractTest` đòi cùng phán quyết với schema | **UNRESOLVED** (quan sát, không phải lỗi sản xuất) | Schema giữ `deposit` tùy chọn để khớp lớp kiểm đã nghiệm thu; xem mục 5 |
| G4-13 | `BOOKING_NOT_FOUND` có trong enum, fixture và manifest nhưng PMS không sinh ra | BE-19 mục 6 hợp đồng PMS: "không được `lookup`/`detail` sinh ra" | `grep` `src/main`: không có | UNRESOLVED (mã dư thừa, vô hại) | Giữ nguyên; gỡ là quyết định riêng; xem mục 5 |
| G4-14 | Ràng buộc request của khách (`guest.phone`, `guest.email`) trong schema lỏng hơn PMS | Hợp đồng PMS mục 5 | `GuestContactRules`: điện thoại `^\+?[0-9]{9,14}$` sau chuẩn hóa, email kiểm chi tiết; schema: điện thoại 5–32 ký tự, email `^[^@\s]+@[^@\s]+$` | UNRESOLVED (quan sát) | Không đổi: schema lỏng không làm FE gửi payload mà PMS chấp nhận sai; FE phải xử lý `INVALID_INPUT` + `fields[]`. Siết schema cần quy tắc chuẩn hóa mà JSON Schema không diễn đạt được |
| G4-15 | Fixture nền BE-20 đặt `freeCancellationHours = 0`, ngoài enum `24/48/72` của `cancellationPolicy` | BE-16: chính sách `0` bị chốt chặn khi kích hoạt (PD-3) | Ghi nhận ở BE-21/02 mục "Ghi nhận bảo lưu" | Quan sát về test, không phải sai lệch hợp đồng | Không đổi; xem [03 mục 3](03-verification-and-readiness.md#3-kiểm-chứng-t6) |
| G4-16 | Tài liệu PMS còn ghi "đề xuất", "chưa có schema/fixture", "9 lỗi" | — | — | Tài liệu lỗi thời | Cập nhật có chọn lọc `PMS-0034-public-api-contract.md` và README bản sao |

Không có sai lệch loại IMPLEMENTATION MISMATCH cần sửa backend. Không có mâu thuẫn giữa đặc tả đã duyệt và triển khai buộc phải dừng chờ quyết định PO để hoàn tất việc sửa hợp đồng; hai điểm UNRESOLVED còn lại (G4-12, G4-13) không chặn.

## 2. D-01 — hợp đồng đặt cọc BE-17

**Quyết định đã duyệt giữ nguyên** (xem [01 mục 1](01-reconciliation-report.md#1-phạm-vi-nghiệp-vụ)). Truy vết từng phần tử đã thêm:

| Phần tử hợp đồng | Quy tắc đã nạp vào schema | Nguồn triển khai | Đặc tả đã duyệt | Bằng chứng |
| --- | --- | --- | --- | --- |
| `quote.deposit.policyRevision` | số nguyên ≥ 1 | `DepositPolicyRevision.revision`; CHECK `revision > 0` (V90) | BE-17/03 mục 2 | quote thật (59), `Be17…shouldAcceptOnlyTheDepositRevisionOfTheQuote` |
| `quote.deposit.type` | `NONE`, `PERCENTAGE`, `FIXED_AMOUNT`, `FULL` | CHECK `ck_deposit_policy_type` (V90) | BE-17/03 mục 2 | quote thật: `NONE`, `FULL`, `PERCENTAGE` |
| `percentage` / `fixedAmount` | chỉ với `PERCENTAGE` / `FIXED_AMOUNT`; `percentage` 1–2 chữ số, thập phân ≤ 2; `fixedAmount` số nguyên dương | CHECK `ck_deposit_policy_shape` (V90); `PublicQuoteWriter.depositOf` bỏ `null` (`NON_NULL`) | BE-17/03 mục 2 | quote thật `PERCENTAGE` "30"; negative `NC-41`…`NC-44` |
| `required`, `requiredAmount` | `required` ⇔ `requiredAmount > 0`; `NONE` ⇒ `false` và `"0"` | `PublicQuoteWriter` (`required.signum() > 0`), `DepositTermsCalculator.required` | BE-17/01 mục 4.2 | `NC-45`…`NC-47` |
| Chế độ `REQUEST` | `required = false`, `requiredAmount = "0"`, giữ `type` và `policyRevision` của chính sách | `PublicQuoteWriter`: `instant ? calculator : BigDecimal.ZERO` | **BE-18 Q-01 = B** | quote thật `REQUEST`+`PERCENTAGE`; `Be18…shouldNeverAskForOrBindADepositInRequestMode`; `NC-48` |
| `currency`, `depositDeadlineHours` 1–168, `graceMinutes` 0–1440, `text` 1–4000 | như trên | `quote.getCurrency()`; CHECK `ck_deposit_policy_deadline/grace/text` (V90) | BE-17/03 mục 2 | `NC-51` |
| Không có thông tin ngân hàng ở quote | `additionalProperties:false` | `Deposit` record không có trường ngân hàng | BE-17/03 mục 2 | `NC-50` |
| `acceptedDepositPolicyRevision` | số nguyên ≥ 1, **bắt buộc** (cả `REQUEST`) | `PublicBookingService.revision(...)` | BE-17/03 mục 3; BE-18 (hình dạng vẫn bắt buộc) | `NC-52`…`NC-55` |
| `booking.deposit = {required:false}` | chỉ trường `required` | `PublicBookingService.answer` | BE-17/03 mục 3 | `booking-submit.confirmed.deposit-none`; `NC-57` |
| `booking.deposit` bắt buộc | `state` ∈ `AWAITING_DEPOSIT\|GRACE\|CANCEL_PENDING`; `requiredAmount` > 0; `depositDeadlineAt`, `graceEndsAt` UTC `Z`; `timeZone`; `transferReference` Crockford 12 ký tự; `recipient{bankName, accountNumber, accountHolder, branch?}`; `consequence = AUTO_CANCEL_AFTER_GRACE` | `PublicBookingService.answer/stateOf`; `PublicBookingCodes.transferReference`; `ReservationDepositTerms.requiresDeposit`; V90 (giới hạn cột ngân hàng), V92 | BE-17/03 mục 3; OQ-01 = B (`GRACE`/`CANCEL_PENDING` khi đặt sát giờ) | 10 `deposit` thật; `NC-56`…`NC-62` |
| `DEPOSIT_POLICY_CHANGED` | `409`, `retryable=false`, `details.currentRevision` số nguyên ≥ 1 | `PublicApiExceptionHandler` + enum | BE-17/03 mục 4 (PO 2026-11-20) | `Be17…shouldRefuseWhenTheDepositPolicyChangedAfterTheQuote`; `NC-64`…`NC-66` |
| `BOOKING_UNAVAILABLE` lý do cọc | hai giá trị thêm; `retryable=true` | `PublicDepositUnavailableException` | BE-17/03 mục 4 | `NC-67` |
| Reconcile | `SUCCEEDED.body` mang `deposit`; `REJECTED` thêm `DEPOSIT_POLICY_CHANGED` | `PublicIdempotentExecutor.SUBMIT_REFUSALS` | BE-17/03 mục 3, 4 | `NC-69`, `NC-70` |

Không bịa: không thêm trạng thái thanh toán, biên lai, nút xác nhận chuyển khoản, `site-config.depositPolicy`, hay thuật ngữ PAY-F1/PAY-F2 (baseline D-03: PMS và hợp đồng dùng `deposit`, `acceptedDepositPolicyRevision`, `DEPOSIT_POLICY_CHANGED`).

Phủ ca dương và âm: 10 fixture dương mới và 3 fixture đổi cho cọc (xem README hợp đồng); 31 negative control mới (`NC-40`…`NC-70`: cọc, mã lỗi, hai enum) và 11 cho `website-content` (`NC-71`…`NC-81`). `PENDING_APPROVAL` không có `deposit` (`NC-63`). Đã kiểm từng negative control bị từ chối **đúng lý do dự định**, không do lỗi khác.

## 3. D-06 — `website-content` (BE-05)

| Mục | Kết quả đối chiếu | Nguồn |
| --- | --- | --- |
| Endpoint | `GET /api/public/v1/website-content`, `GET /api/public/v1/website-content/preview` (hai route, có thật) | `PublicWebsiteContentController` |
| Xác thực | Service key như mọi operation; preview thêm `X-Preview-Token` | controller; `PMS-0034-public-api-contract.md` 3.3 |
| Tham số | Không có query; `If-None-Match` tùy chọn cho bản xuất bản | `WebRequest.checkNotModified` |
| Response | `contentVersion` (số nguyên ≥ 1), `templateCode`, `publishedAt` (`Instant`), `content` với **đúng** 10 trường; preview: `preview: true`, `draftVersion`, `templateCode`, `content`, **không** `contentVersion`/`publishedAt` | `PublicWebsiteContentResponse`, `PublicWebsitePreviewResponse`, `WebsiteContentFields`; test khẳng định đủ tên trường |
| Nội dung | 9 văn bản (`null` được), `highlights` mảng chuỗi (rỗng được) | `WebsiteContent.Draft`; null được tuần tự hóa (không có cấu hình Jackson loại null) |
| Xuất bản | Chỉ bản mới nhất, không bao giờ đọc nháp; chưa xuất bản ⇒ `404 NOT_FOUND`; `heroTitle` của bản xuất bản luôn có (điều kiện xuất bản) | `WebsitePublishReadiness.missing`, `PublishedWebsiteContentReader` |
| Phiên bản và cache | `contentVersion` tăng một khi xuất bản, lưu nháp không đổi; `ETag: "website-content-v{n}"`; `Cache-Control: private, no-cache`; `If-None-Match` khớp ⇒ `304` | `WebsitePublicContentHttpIntegrationTest` (15 test, chạy lại) |
| Preview | `no-store` + `noindex` ở mọi phản hồi kể cả lỗi; không `ETag`/`304`; token lỗi ⇒ `404` | như trên |
| Lỗi | `404 NOT_FOUND`, `401 UNAUTHENTICATED`, `429 RATE_LIMITED` qua phong bì chung | `PublicApiErrorEnvelope` |

Hợp đồng PMS và triển khai **khớp nhau**; không có mâu thuẫn cần báo. Không bịa nội dung CMS, trường dịch, ảnh hay quy tắc xuất bản: schema không đặt độ dài, định dạng URL hay giá trị `templateCode` mà PMS không ép ở biên công khai. Quyết định "bản xuất bản có `heroTitle` không `null`" lấy từ `WebsitePublishReadiness` (điều kiện xuất bản đã duyệt, PO 2026-11-14), không phải suy diễn. Ba mẫu đầu ra của chính các lớp DTO thật hợp lệ với hai schema mới (mục 3 của [03](03-verification-and-readiness.md#3-kiểm-chứng-t6)); chưa có phản hồi HTTP `website-content` nào do test PMS lưu lại vì test hiện không gọi `assertValid` cho operation này.

## 4. BE-18, BE-19, BE-20

| Task | Hạng mục kiểm | Kết quả |
| --- | --- | --- |
| **BE-18** | `PENDING_APPROVAL`: `reservationReference` + `expiresAt` UTC `Z`, đúng ba trường, không giá, không cọc | **MATCHED** (`booking-submit.pending-approval`; 7 phản hồi thật; `NC-63`) |
| | Hạn Request | **MATCHED**: PMS quyết định (mặc định 24 giờ); hợp đồng chỉ mang `expiresAt` |
| | Quote ở chế độ `REQUEST` (Q-01 = B) | Đã thêm ràng buộc `required=false` (G4-01); `acceptedDepositPolicyRevision` vẫn bắt buộc về hình dạng |
| | Submit/reconcile: replay và `REJECTED` | **MATCHED**; thêm cặp `DEPOSIT_POLICY_CHANGED` (G4-06). Request không kiểm tồn nên không có `SOLD_OUT` ở submit Request (hành vi, không phải schema) |
| **BE-19** | `lookup` `202 {status: ACCEPTED}`; `exchange` `200 {sessionToken, expiresAt}`; header `X-Manage-Session`; mọi lỗi token là `410 MANAGE_TOKEN_INVALID` | **MATCHED** (6 + 6 phản hồi thật) |
| | `detail`: `adults`, `children`, `guestName`, `request{expiresAt, decidedAt}`, `deposit{…}`, `cancellation.available/freeUntil/policyText`, trạng thái `PENDING_APPROVAL`/`EXPIRED`/`REJECTED` | **MATCHED** (140 phản hồi thật; `Be19` 27 test chạy lại). Thay đổi BE-19 đã có trong canonical từ trước được **giữ nguyên** |
| | `no-store`, `noindex`, không token ở URL | **MATCHED** (ghi vào bảng header của README) |
| **BE-20** | `POST /manage-booking/cancel`: không thân (rỗng hoặc `{}`), header `X-Manage-Session` + `Idempotency-Key`; `200 {outcome: CANCELLED}`; replay `Idempotency-Replayed: true`, không có `replayed` trong body | **MATCHED** (49 phản hồi thật; `Be20` 27 test chạy lại); sửa một dòng văn bản README (G4-09) |
| | Từ chối: `RESERVATION_NOT_CANCELLABLE` (+ `details.status`), `CANCELLATION_NOT_AVAILABLE`, `CANCELLATION_WINDOW_PASSED`; phiên trước idempotency (`410` kể cả sau thành công) | **MATCHED** |
| | Không thêm preview hủy; không lộ UUID, nhân viên, dữ liệu thanh toán nhạy cảm | Xác nhận: hợp đồng không có |

## 5. Quyết định giữ và điểm cần chủ repo biết

- **G4-12 (`deposit` tùy chọn).** Lựa chọn thay thế là bắt `deposit` ở `CONFIRMED`. Nhưng `PublicIdempotencyResponseRules` (mã sản xuất đã nghiệm thu) chấp nhận `CONFIRMED` không có khối này, và test hợp đồng của PMS đòi schema và lớp kiểm cho **cùng phán quyết**; bắt buộc ở schema sẽ làm test đó đỏ và chỉ sửa được bằng đổi mã sản xuất (ngoài phạm vi, đóng băng tính năng). Hệ quả cho FE-02: phản hồi đặt phòng mới luôn có `deposit` theo triển khai và đặc tả, nhưng schema không cho phép dựa vào đó; khi `deposit` vắng ở `CONFIRMED`, không suy diễn "không cần cọc" mà coi là "chưa rõ" và dùng `manage-booking/detail`/email xác nhận. Đề xuất sửa gọn: một task sửa lỗi nhỏ siết `requireSuccessBody` (`CONFIRMED` phải có `deposit`) rồi đổi schema thành bắt buộc; cần PO quyết định có đáng làm không.
- **G4-13 (`BOOKING_NOT_FOUND`).** Giữ vì gỡ khỏi enum là thay đổi hợp đồng không có đặc tả yêu cầu; FE-02 vẫn nên ánh xạ như lỗi chung.

**Quyết định PO khi nghiệm thu (2026-11-27):** G4-12 giữ `deposit` tùy chọn, và **thiếu thông tin cọc không bao giờ được hiểu là không cần cọc**; G4-13 giữ `BOOKING_NOT_FOUND` để tương thích. Cả hai không còn mở.

## 6. FE-02 và Issue lỗi thời

Issue `hotel-website#3` (FE-02) còn ghi "bảng 24 mã", không nêu các fixture `manage-*`, `website-content`, `deposit`; Issue `hotel-system#126` còn ghi 18 schema, 52–55 fixture, 24 mã và "chưa thực hiện" duyệt hai repo. Số liệu đúng hiện nay: 20 schema, 74 tệp fixture (77 dòng manifest), 81 negative control, 25 mã lỗi. **Không sửa Issue** (ngoài phạm vi); danh sách cập nhật cho chủ repo ở [03 mục 5](03-verification-and-readiness.md#5-độ-sẵn-sàng-fe-02).
