# Public API v1 — Schema và fixture (GOV-04, hotel-system#126)

**Trạng thái** — Đã đối chiếu với backend V2A đã nghiệm thu (GOV-04 reconciliation, 2026-11-27): quote/submit/reconcile/lỗi mang phần đặt cọc của BE-17, có thêm `website-content` (BE-05), và đã kiểm với 509 phản hồi thật do test tích hợp của hotel-system lưu lại. **GOV-04 đã được Product Owner nghiệm thu (2026-11-27)**; Issue `hotel-system#126` chưa được cập nhật trạng thái. Quy tắc kèm theo cho khách dùng hợp đồng: khối `deposit` của `CONFIRMED` là tùy chọn trong schema, và **thiếu thông tin cọc không bao giờ được hiểu là không cần cọc**. Mô tả hành vi: `hotel-system/docs/specs/PMS-0034-public-api-contract.md`. Báo cáo đối chiếu, bằng chứng và điểm còn mở: [`docs/specs/GOV-04/`](../../../specs/GOV-04/01-reconciliation-report.md). Thư mục này là phần **máy đọc** của cùng hợp đồng; khi hai nơi khác nhau, sửa cả hai trong cùng lượt thay đổi.

- `schemas/*.schema.json` — JSON Schema 2020-12, `additionalProperties: false` (allowlist), dùng chung `common.schema.json#/$defs/*`. `$id` dùng miền `.invalid` (không phải URL thật, không tra cứu mạng).
- `fixtures/*.json` — ví dụ thành công và **một fixture cho mỗi mã lỗi** (26 mã từ FE-05 Liên hệ, kèm ba biến thể: `error.reservation-not-cancellable-pending-approval`, `error.booking-unavailable-deposit-account-not-configured`, `error.booking-unavailable-deposit-auto-cancel-not-operational`). `fixtures/manifest.json` ánh xạ từng fixture → schema → HTTP status (và `responseHeaders` cho biến thể replay), để mock server của FE-02 và test hợp đồng của BE-21 dùng chung một nguồn.
- `negative/negative-controls.json` — 81 payload **phải bị từ chối** (mỗi mục: `id`, `schema`, `reason`, `payload`). Là dữ liệu cho test hợp đồng của FE-02/BE-21; không phải fixture thành công.
- `corpus/room-type-code.json` — bộ mã Room Type kiểm tương thích V1 (26 mã) với phán quyết của validator V1 thật, ràng buộc DB V1 và schema công khai (F4).
- Số tiền là **chuỗi** thập phân (`"3300000"`), không phải số. Ngày là calendar date `YYYY-MM-DD`. Không có trường giá trung bình ở đâu cả: giá luôn là danh sách `{date, rate}` theo đêm.

## Operation → schema → fixture

| Operation | Request schema | Response schema | HTTP | Fixture chính |
| --- | --- | --- | --- | --- |
| `GET /site-config` | — | `site-config` | 200 | `site-config.ok`, `site-config.booking-disabled`, `site-config.no-cancellation-policy` |
| `GET /website-content` | — | `website-content-response` (`304` không body khi `If-None-Match` khớp) | 200 | `website-content.ok`, `website-content.sparse`; chưa xuất bản ⇒ `404` (`error.not-found`) |
| `GET /website-content/preview` | — (header `X-Preview-Token`) | `website-content-preview-response` | 200 | `website-content.preview`; token thiếu/sai/hết hạn hoặc chưa có bản nháp ⇒ `404` (`error.not-found`) |
| `GET /room-types` | — | `room-type-list` | 200 | `room-types.ok` |
| `GET /room-types/{slug}` | — | `room-type-detail` | 200 | `room-type-detail.ok` |
| `GET /room-types/{slug}/images/{imageId}` | — | byte ảnh (không phải JSON; qua proxy Next.js, mục 3.2 của hợp đồng) | 200 | — |
| `GET /gallery/images/{imageId}` | — | byte ảnh thư viện khách sạn (mục "Thư viện ảnh khách sạn") | 200 | — |
| `POST /availability/search` | `availability-search-request` | `availability-search-response` | 200 | `availability-search.request`, `availability-search.ok` |
| `POST /quotes` | `quote-request` | `quote-response` (có `deposit`, BE-17) | 201 | `quote.request`, `quote.request.v1-code-compat`, `quote.request.code-boundaries`, `quote.ok` (chưa cấu hình cọc: `type = NONE`), `quote.ok.deposit-required` (30%, bắt buộc), `quote.ok.mode-request` (chế độ Request: giữ chính sách nhưng `required = false`) |
| `POST /bookings` | `booking-submit-request` (thêm `acceptedDepositPolicyRevision`, bắt buộc) | `booking-submit-response` (`CONFIRMED` có thể mang `deposit`) | **201 cho cả `CONFIRMED` và `PENDING_APPROVAL`** (M3) | `booking-submit.request`, `booking-submit.request-mode-request`, `booking-submit.confirmed` (không có khối `deposit`: dạng câu trả lời đã lưu trước BE-17), `booking-submit.confirmed.deposit-none`, `booking-submit.confirmed.deposit-awaiting`, `booking-submit.confirmed.deposit-grace`, `booking-submit.pending-approval` |
| `GET /bookings/reconcile` | — | `reconcile-response` (phân biệt theo `state`, M1) | 200 | `reconcile.succeeded`, `reconcile.succeeded.pending-approval`, `reconcile.succeeded.deposit`, `reconcile.rejected`, `reconcile.rejected.price-changed`, `reconcile.rejected.deposit-policy-changed`, `reconcile.processing`, `reconcile.failed-retryable`, `reconcile.not-found` |
| `GET /bookings/status` (PMS-WEB-04, [mục riêng](#trạng-thái-hiện-tại-của-đặt-phòng-pms-web-04-2026-12-01)) | — (header `Idempotency-Key`) | `booking-status-response` (phân biệt theo `state`) | 200 | 17 tệp `booking-status.*`; lỗi khóa: `error.booking-status.missing-key`, `error.booking-status.malformed-key` |
| `POST /manage-booking/lookup` | `manage-lookup-request` | `manage-lookup-response` | 202 | `manage-lookup.request`, `manage-lookup.accepted` |
| `POST /manage-booking/exchange` | `manage-exchange-request` | `manage-exchange-response` | 200 | `manage-exchange.request`, `manage-exchange.ok` |
| `GET /manage-booking/detail` | — (header `X-Manage-Session`) | `manage-detail-response` | 200 | `manage-detail.cancellable`, `manage-detail.legacy-no-snapshot`, `manage-detail.pending-approval` (không tự hủy, PO-Q8), `manage-detail.expired` (PO-Q9), `manage-detail.rejected`, `manage-detail.deposit-awaiting`, `manage-detail.deposit-paid`, `manage-detail.cancelled-deposit-timeout`, `manage-detail.cancelled` (BE-19); `manage-detail.room-type-code-unavailable` ([PMS-WEB-05](#mã-loại-phòng-trong-chi-tiết-đặt-phòng-pms-web-05-2026-12-01)) |
| `POST /manage-booking/cancel` | Không thân (rỗng hoặc `{}`); header `X-Manage-Session` + `Idempotency-Key` | `manage-cancel-response` | 200 (replay: cùng status/body + `Idempotency-Replayed: true`) | `manage-cancel.ok` (manifest có biến thể `REPLAY`) |
| `POST /contact-inquiries` (FE-05, [mục Trang Liên hệ](#trang-liên-hệ-và-lời-nhắn-fe-05-2026-11-30)) | `contact-inquiry-request` | `contact-inquiry-response` | 202 | `contact-inquiry.request`, `contact-inquiry.accepted`; chưa nhận được ⇒ `503` (`error.contact-unavailable`) |
| Mọi phản hồi non-2xx | — | `error-envelope` | theo mã | `error.<code>` cho từng mã |

`error-envelope` ràng buộc theo mã: `details` bắt buộc đúng hình dạng cho `SOLD_OUT`, `PRICE_CHANGED`, `MODE_CHANGED`, `DEPOSIT_POLICY_CHANGED` (`currentRevision`), `RESERVATION_NOT_CANCELLABLE`, `STAY_RULE_VIOLATION`, `BOOKING_UNAVAILABLE` và **phải rỗng** cho các mã còn lại; `retryable` bị ép theo bảng mã (`REQUEST_IN_PROGRESS`, `RATE_LIMITED`, `INTERNAL_ERROR`, `BOOKING_UNAVAILABLE` = `true`; `DEPOSIT_POLICY_CHANGED` = `false`). `BOOKING_NOT_FOUND` vẫn có trong enum nhưng **không operation nào của PMS sinh ra** (GOV-04, mục "Thay đổi hợp đồng cho GOV-04").

## Replay (M3)

Replay một thao tác idempotent trả **cùng HTTP status và cùng body JSON (tương đương ngữ nghĩa)** với lần đầu, kèm header `Idempotency-Replayed: true`. Metadata replay **chỉ nằm ở header**, không có trường `replayed` trong body (schema từ chối: negative `NC-29`, `NC-30`). **Không** khẳng định byte-for-byte: `response_body` lưu `JSONB` (không giữ thứ tự khóa/khoảng trắng) và `X-Request-Id`, `Date`, `Idempotency-Replayed` thay đổi theo lần gọi. Manifest ghi các biến thể này bằng `scenario: "REPLAY"` + `responseHeaders`, dùng lại cùng tệp fixture.

## Reconcile là union phân biệt theo `state` (M1)

| `state` | `response` | Ràng buộc |
| --- | --- | --- |
| `SUCCEEDED` | bắt buộc | `httpStatus = 201`; `body` là `booking-submit-response` (`CONFIRMED` hoặc `PENDING_APPROVAL`); không có UUID nội bộ, `reservation_number`, email khách (allowlist, negative `NC-21…NC-23`) |
| `REJECTED` | bắt buộc | cặp `(httpStatus, error.code)` thuộc đúng 10 lỗi nghiệp vụ xác định: `QUOTE_INVALID` 422, `QUOTE_EXPIRED` 409, `MODE_CHANGED` 409, `POLICY_CHANGED` 409, `DEPOSIT_POLICY_CHANGED` 409, `PRICE_CHANGED` 409, `SOLD_OUT` 409, `CAPACITY_EXCEEDED` 422, `ROOM_TYPE_NOT_PUBLISHED` 422, `STAY_RULE_VIOLATION` 422; `body` là `error-envelope` hợp lệ, `retryable = false` |
| `PROCESSING`, `FAILED_RETRYABLE`, `NOT_FOUND` | **cấm** | chỉ có `state` (lỗi hạ tầng/cấu hình như `INTERNAL_ERROR`, `BOOKING_UNAVAILABLE` là `FAILED_RETRYABLE`, không bao giờ `REJECTED`) |

## `roomTypeCode` (F4)

`roomTypeCode` là `room_type.code` của PMS V1, nguyên văn và bất biến. Schema `common.schema.json#/$defs/roomTypeCode`: chuỗi 1–64 ký tự, không chứa khoảng trắng ASCII. Đây là **tập cha có chủ đích** của quy tắc V1 (không trống, tối đa 64, không khoảng trắng, không chữ thường): PMS vẫn áp dụng đầy đủ quy tắc V1 (kể cả "không chữ thường") và tra cứu khớp tuyệt đối. Không bao giờ đặt mã vào path/query của URL (URL dùng `slug`). `corpus/room-type-code.json` ghi phán quyết của validator V1 thật cho 26 mã (gồm `DBL-SEA`, mã 40 ký tự, ranh giới 1/64/65).

## Kiểm hợp lệ đã chạy (Round 4, 2026-11-11)

Chạy bằng script ngoài repo (thư mục tạm của phiên; `jsonschema` 4.25.1 trong virtualenv tạm, không thêm phụ thuộc vào dự án): generator sinh schema + fixture + negative controls rồi kiểm tất cả; script corpus chạy validator V1 thật (`RoomTypeCreateRequest`, Hibernate Validator 8.0.2.Final, các lớp đã biên dịch của dự án, chỉ đọc) và ràng buộc DB V57 trên PostgreSQL 17 dùng riêng. Kết quả thực: **18 schema hợp lệ về mặt meta-schema, 58/58 mục manifest (55 tệp fixture) hợp lệ, 31/31 negative control bị từ chối, 9/9 kiểm tra tương thích `roomTypeCode`** (30.026 mã gồm 30.000 chuỗi ngẫu nhiên: mọi mã V1 chấp nhận, 7.708 mã, đều được schema chấp nhận). Chi tiết ở `hotel-system/docs/specs/PMS-0034-codex-round4-remediation-2026-11-11.md` §9. Script không nằm trong repo; khi FE-02 dựng test hợp đồng thật, dùng `fixtures/manifest.json`, `negative/negative-controls.json` và `corpus/room-type-code.json` làm đầu vào. **Chưa** kiểm hợp lệ với một PMS thật (chưa có endpoint).

## Thay đổi hợp đồng cho BE-08 (2026-11-15, hotel-system#135, quyết định của PO)

- **Bỏ `shortDescription`** khỏi `room-type-list` (khỏi `properties` và `required` của từng phần tử) và khỏi `fixtures/room-types.ok.json`. PMS không có nguồn cho trường này; không thêm cột và không cắt `description`. Mô tả hiển thị cho khách là `description` của `GET /room-types/{slug}`.
- **`displayOrder` của ảnh bắt đầu từ 1** (cùng quy ước thư viện ảnh của PMS, BE-07): `fixtures/room-types.ok.json` (`coverImage`) và `fixtures/room-type-detail.ok.json` (`gallery[0]`) đổi từ `0` thành `1`. `common.schema.json` giữ nguyên (`displayOrder` vẫn là số nguyên, chưa có `minimum`).
- Logo và favicon không thuộc V2A: `site-config` không có và không thêm trường nào cho chúng.
- Đã kiểm lại bằng cùng cách của Round 4 (script ngoài repo, `jsonschema` 4.25.1 trong virtualenv tạm): 18 schema hợp lệ, 59 fixture của `manifest.json` hợp lệ, 34 negative control bị từ chối (xem mục "Thay đổi sau review Codex" bên dưới); payload còn `shortDescription` bị `room-type-list` từ chối. Hệ quả cho client: không hiển thị và không đọc `shortDescription` (repo này chưa có mã frontend nên không có chỗ dùng nào cần sửa).
- Bản sao dùng cho test của hotel-system nằm ở `hotel-system/src/test/resources/contracts/public-api-v1/` (có `PROVENANCE.sha256` và commit nguồn của repo này); mỗi lần các tệp ở đây đổi, bản sao phải được làm mới từng byte và `PublicApiContractDriftTest` của hotel-system sẽ báo nếu chúng lệch.

## Thay đổi sau review Codex của BE-08 (2026-11-15, hotel-system#135, quyết định của PO)

- **`site-config.cancellationPolicy` có thể là `null`** (`oneOf` giữa `cancellationPolicy` và `null`; thuộc tính vẫn **bắt buộc**, nên vắng mặt vẫn bị từ chối). `null` nghĩa là **PMS chưa có bản chính sách hủy nào**, không phải "hủy miễn phí" và không phải "chưa xuất bản": `404 NOT_FOUND` chỉ dành cho trường hợp chưa có bản xuất bản nào. Khách phải được hiển thị rằng chưa có điều khoản hủy, không phải một mặc định tự đặt; luật đặt phòng không đổi. Fixture mới: `site-config.no-cancellation-policy`.
- **`image.displayOrder` có `"minimum": 1`** (`common.schema.json#/$defs/image`). Chỉ `room-type-list` (`coverImage`) và `room-type-detail` (`gallery[]`) tham chiếu định nghĩa này; mọi fixture hiện có dùng `1` nên vẫn hợp lệ. Negative control mới `NC-32` (gallery) và `NC-33` (cover) cho `displayOrder: 0`.
- Negative control `NC-34`: `cancellationPolicy` bị bỏ khỏi `site-config` (null được phép, vắng mặt thì không).

## Thay đổi hợp đồng cho BE-19 (2026-11-26, hotel-system#146, quyết định của PO Q-1 và Q-3)

Chi tiết nghiệp vụ và lý do: `hotel-system/docs/specs/BE-19/` (01 mục 4–8, 03 mục 5). Chỉ `GET /manage-booking/detail` đổi; `lookup` (`202`, luôn `{"status":"ACCEPTED"}`) và `exchange` (`200`) giữ nguyên.

- **Header phiên:** `detail` nhận phiên trong header `X-Manage-Session` (hợp đồng trước chỉ nói "header"). Mọi lỗi token (thiếu, sai, hết hạn, đã dùng, sai loại) là cùng một `410 MANAGE_TOKEN_INVALID`.
- **`manage-detail-response.booking` có thêm sáu thuộc tính, đều bắt buộc:** `adults`, `children` (số nguyên ≥ 0), `guestName` (chuỗi hoặc `null`; PO Q-1), `request` (`null` hoặc `{expiresAt, decidedAt}`; `decidedAt` là `null` khi còn chờ), `deposit` (`null` hoặc khối cọc của BE-17 mục 9 của hợp đồng). **Không** thêm điện thoại, email, giấy tờ, ghi chú, định danh nội bộ, mã quyết định hay thông tin nhân viên (negative `NC-35`…`NC-38`).
- **`deposit`:** `state` ∈ `AWAITING_DEPOSIT`, `GRACE`, `CANCEL_PENDING`, `DEPOSIT_PAID`, `CANCELLED_DEPOSIT_TIMEOUT` (các trạng thái khác của PMS không bao giờ ra ngoài: negative `NC-39`); `total`, `required`, `received` (chỉ tiền đã xác minh), `outstanding`; `depositDeadlineAt`, `graceEndsAt`, `timeZone`; `instruction` (`transferReference`, `recipient{bankName, accountNumber, accountHolder, branch?}`) chỉ khi khách còn có thể thanh toán, ngược lại `null`; `cancellation` chỉ khi tự hủy do quá hạn cọc: `{reason: "DEPOSIT_PAYMENT_TIMEOUT", refund: null | {amount, status: PENDING | COMPLETED}}`.
- **`cancellation.freeUntil` và `policyText`** chỉ là `null` khi booking **không có snapshot chính sách hủy**. Request vẫn mang chính sách khách đã chấp nhận lúc submit (BE-18 ghi snapshot lúc submit), nên `manage-detail.pending-approval` và `manage-detail.expired` nay có chúng; khả năng hủy luôn lấy từ `cancellation.available`, không suy ra từ `freeUntil`.
- Fixture mới: `manage-detail.rejected`, `manage-detail.deposit-awaiting`, `manage-detail.deposit-paid`, `manage-detail.cancelled-deposit-timeout`, `manage-detail.cancelled`. Fixture đổi: `manage-detail.cancellable`, `.legacy-no-snapshot`, `.pending-approval`, `.expired`. `fixtures/manifest.json` thêm năm dòng (64 mục). Negative control mới `NC-35`…`NC-39` (39 mục).
- Đã kiểm bằng script ngoài repo (`jsonschema` 4.25.1 trong virtualenv tạm, `referencing` registry theo `$id`): 18 schema hợp lệ, 61 fixture khác nhau của `manifest.json` hợp lệ, 39 negative control bị từ chối. Bản sao của hotel-system đã được làm mới từng byte (`PROVENANCE.sha256`).
- Chưa stage, commit hay push ở repo này; chủ repo quyết định.

## Header và cache theo operation (GOV-04)

Header **không** nằm trong JSON Schema; bảng này tóm tắt từ mã nguồn PMS đã nghiệm thu (nguồn từng dòng: [`docs/specs/GOV-04/01-reconciliation-report.md`](../../../specs/GOV-04/01-reconciliation-report.md) mục 3). Mọi request tới PMS mang `X-PMS-Service-Key` (chỉ phía server); mọi response mang `X-Request-Id`.

| Operation | Header request riêng | `Cache-Control` | Khác |
| --- | --- | --- | --- |
| `GET /site-config`, `GET /room-types`, `GET /room-types/{slug}` | `If-None-Match` (tùy chọn) | `private, no-cache` | `ETag` = SHA-256 của thân; khớp ⇒ `304` không thân |
| `GET /room-types/{slug}/images/{imageId}?variant=card\|detail\|hero` | `If-None-Match` | `private, no-cache` | `ETag`, `X-Content-Type-Options: nosniff`; thân là byte ảnh |
| `GET /website-content` | `If-None-Match` | `private, no-cache` | `ETag: "website-content-v{contentVersion}"`; khớp ⇒ `304` không thân, kèm `ETag` và `Cache-Control`; chưa xuất bản ⇒ `404 NOT_FOUND` |
| `GET /website-content/preview` | `X-Preview-Token` | `no-store` | `X-Robots-Tag: noindex, nofollow, noarchive` trên **mọi** phản hồi kể cả lỗi; không `ETag`/`304`; token thiếu/sai/hết hạn ⇒ `404` |
| `POST /availability/search`, `POST /quotes` | — | `no-store` | |
| `POST /bookings` | `Idempotency-Key` (bắt buộc) | `no-store` | replay ⇒ `Idempotency-Replayed: true`; `409 REQUEST_IN_PROGRESS` kèm `Retry-After` |
| `GET /bookings/reconcile?idempotencyKey=` | — | `no-store` | |
| `POST /manage-booking/lookup`, `/exchange` | — | `no-store` | `X-Robots-Tag: noindex, nofollow, noarchive`; không token trong URL |
| `GET /manage-booking/detail` | `X-Manage-Session` | `no-store` | như trên |
| `POST /manage-booking/cancel` | `X-Manage-Session`, `Idempotency-Key` (bắt buộc) | `no-store` | như trên; replay ⇒ `Idempotency-Replayed: true` |
| Mọi non-2xx | — | `no-store` (mặc định của chuỗi công khai, `PublicApiRequestIdFilter`; các GET có `ETag` chỉ đổi thành `private, no-cache` cho `200`/`304`) | phong bì `error-envelope`; `429` và `409 REQUEST_IN_PROGRESS` kèm `Retry-After` |

## Thay đổi hợp đồng cho GOV-04 (2026-11-27, hotel-system#126)

Mục tiêu: đưa hợp đồng canonical về khớp triển khai backend V2A đã nghiệm thu (BE-05, BE-17…BE-21). **Không có yêu cầu nghiệp vụ mới.** Mỗi thay đổi có nguồn mã, đặc tả và bằng chứng test ở [`docs/specs/GOV-04/`](../../../specs/GOV-04/02-discrepancy-resolution.md).

**D-01 — đặt cọc BE-17.** `common.schema.json` thêm `$defs`: `wholeAmount`, `depositTransferReference`, `nullableText`, `quoteDeposit`, `bookingDeposit`, `websiteContentPublished`, `websiteContentDraft`.
- `quote-response`: `quote.deposit` **bắt buộc** (`quoteDeposit`). Hình dạng theo `type`: `NONE`/`FULL` không có `percentage`/`fixedAmount`; `PERCENTAGE` có `percentage`; `FIXED_AMOUNT` có `fixedAmount` (khớp CHECK `ck_deposit_policy_shape` của V90). `required = (requiredAmount > 0)`. Quote chế độ `REQUEST` luôn `required = false`, `requiredAmount = "0"` (BE-18 Q-01). Không có thông tin ngân hàng ở quote.
- `booking-submit-request`: thêm `acceptedDepositPolicyRevision` (số nguyên ≥ 1, **bắt buộc**, cả ở chế độ Request).
- `booking-submit-response`: `CONFIRMED` có thể mang `deposit` (`bookingDeposit`): `{required:false}` hoặc đủ trường của cọc bắt buộc (`state` ∈ `AWAITING_DEPOSIT|GRACE|CANCEL_PENDING`, hạn UTC `Z`, `transferReference` 12 ký tự, `recipient`, `consequence`). `PENDING_APPROVAL` không có `deposit`. **`deposit` để tùy chọn có chủ đích** vì lớp kiểm câu trả lời đã lưu của PMS (`PublicIdempotencyResponseRules`, BE-14) chấp nhận `CONFIRMED` không có khối này và `PublicIdempotencyResponseRulesContractTest` đòi cùng phán quyết với schema; PMS luôn gửi khối này cho đặt phòng mới. Điểm lệch được ghi ở GOV-04 mục "Còn mở".
- `error-envelope`: thêm `DEPOSIT_POLICY_CHANGED` (409, `retryable=false`, `details.currentRevision` số nguyên ≥ 1); `BOOKING_UNAVAILABLE.details.reason` thêm `DEPOSIT_ACCOUNT_NOT_CONFIGURED` và `DEPOSIT_AUTO_CANCEL_NOT_OPERATIONAL`.
- `reconcile-response`: `REJECTED` thêm cặp `409 DEPOSIT_POLICY_CHANGED` (10 cặp); `SUCCEEDED.body` thừa hưởng `deposit` từ `booking-submit-response`.
- **Không thêm** `site-config.depositPolicy`: đặc tả BE-17 đề xuất nhưng triển khai quyết định không làm (BE-17/06 mục 9, dòng 2).
- Fixture đổi (vẫn hợp lệ, thêm trường bắt buộc mới): `quote.ok`, `booking-submit.request`, `booking-submit.request-mode-request`. Fixture mới: `quote.ok.deposit-required`, `quote.ok.mode-request`, `booking-submit.confirmed.deposit-{none,awaiting,grace}`, `error.deposit-policy-changed`, `error.booking-unavailable-deposit-account-not-configured`, `error.booking-unavailable-deposit-auto-cancel-not-operational`, `reconcile.succeeded.deposit`, `reconcile.rejected.deposit-policy-changed`. `booking-submit.confirmed` và `reconcile.succeeded` giữ nguyên.

**D-06 — nội dung website BE-05.** Hai schema mới `website-content-response` và `website-content-preview-response`; ba fixture `website-content.ok`, `website-content.sparse`, `website-content.preview`. Mười trường nội dung luôn có mặt; văn bản có thể `null`; `highlights` là mảng (có thể rỗng); `heroTitle` của bản **đã xuất bản** không bao giờ `null` hay rỗng (xuất bản bị từ chối khi thiếu, `WebsitePublishReadiness`), còn bản nháp thì có thể `null`. Không đặt giới hạn độ dài hay định dạng mà PMS không áp dụng ở biên công khai.

**Sửa lệch nhỏ phát hiện khi đối chiếu.**
- `error-envelope`, `STAY_RULE_VIOLATION.details.rule`: enum cũ `MIN_STAY, MAX_STAY, LEAD_TIME, PAST_DATE, MAX_ROOMS` → `MIN_STAY, MAX_STAY, MIN_LEAD_TIME, MAX_ROOMS` (`PublicBookingRules`, `PublicBookingRulesTest`; PMS không bao giờ gửi `LEAD_TIME` hay `PAST_DATE` làm `rule`; `PAST_DATE` vẫn là mã trường của `INVALID_INPUT`).
- `BOOKING_NOT_FOUND` được giữ trong enum nhưng không operation nào sinh ra (BE-19 mục 6 hợp đồng PMS); gỡ khỏi enum là quyết định riêng, chưa làm.
- Hàng `POST /manage-booking/cancel` của bảng operation ghi sai tên header phiên (`SESSION`); đúng là `X-Manage-Session`.

**Không đổi (đã khớp, chỉ kiểm lại):** `site-config`, `room-types`, `room-type-detail`, ảnh, `availability-search`, `manage-lookup`, `manage-exchange`, `manage-detail`, `manage-cancel`, `PENDING_APPROVAL` của BE-18.

**Kiểm hợp lệ (2026-11-27)** bằng script ngoài repo (`jsonschema` 4.25.1 trong virtualenv tạm; không thêm phụ thuộc): 20 schema hợp lệ meta-schema; 77 dòng manifest (74 tệp fixture) hợp lệ và đủ chỗ (không dòng treo, không fixture ngoài manifest); 81/81 negative control bị từ chối (đã kiểm từng cái bị từ chối đúng lý do dự định); 509 phản hồi thật do test tích hợp của hotel-system lưu (`target/public-api-responses`; 465 từ lần hồi quy BE-21 và 44 tệp mới) hợp lệ với schema mới, **trừ một tệp cũ** (xem [`GOV-04/03`](../../../specs/GOV-04/03-verification-and-readiness.md) mục 3: fixture nền BE-20 dùng `freeCancellationHours = 0`, chốt chặn PD-3 ngăn điều đó ở sản phẩm thật). Ba phản hồi `website-content` được dựng từ chính các lớp DTO thật của PMS (không qua HTTP) và hợp lệ.

## Đọc theo ngôn ngữ và tiện ích khách sạn (UI-01…UI-03, 2026-11-29)

Đặc tả: [`docs/specs/UI-01-02/`](../../../specs/UI-01-02/03-api-integration.md). `GET /site-config`, `/website-content`, `/website-content/preview`, `/room-types`, `/room-types/{slug}` nhận `?locale=vi|en` (giá trị khác: `400 INVALID_INPUT`, `fields` gồm `locale`).

- **Không có `locale`:** hợp đồng cũ, **không schema hay fixture cũ nào đổi**.
- **Có `locale`:** schema `site-config-localized`, `website-content-localized-response`, `website-content-localized-preview-response`, `room-type-list-localized`, `room-type-detail-localized`. Thêm `localization { locale, fallbackFields }` (danh mục chỉ `{ locale }`); `website-content` thêm `heroEyebrow`, `heroSlogan`, `amenities[]` (tối đa 12, `icon` là khóa mở) và `highlightDetails[]` (cùng vị trí với `highlights`; tùy chọn để chấp nhận PMS chưa có trường này).
- `common` thêm `$defs`: `contentLocale`, `localization`, `hotelAmenity`, `highlightDetail`, `websiteContentPublishedLocalized`, `websiteContentDraftLocalized`.
- Fixture `*.localized-*` (11), `manifest.json` 88 dòng, negative control 100 mục (`NC-82`…`NC-100`), 25 schema.
- `ETag` của website-content: `"website-content-v{n}-{locale}"`. Website chỉ dùng hình dạng bản địa hóa.

## Thông tin loại phòng (FE-05, 2026-11-29)

Chỉ ở đọc có `locale`; cần PMS có migration `V100`. `room-type-detail-localized` thêm `detailDescription`, `areaSqm` (số nguyên hoặc `null`), `bedType`, `view`; `room-type-list-localized` thêm `areaSqm`; `fallbackFields` thêm `roomType.(detailDescription|bedType|view)`. Các trường mới **tùy chọn trong schema** để website mới vẫn nhận phản hồi của PMS cũ. Tiện nghi phòng vẫn là mảng khóa mở: website bỏ qua khóa không biết. **Phát hành website trước, PMS sau:** website bản cũ có `additionalProperties: false` nên sẽ từ chối phản hồi của PMS mới.

## Thư viện ảnh khách sạn (ADR 026, 2026-11-29)

Cần PMS có migration `V101`. Quyết định: [ADR 026](../../../decisions/026-pms-managed-hotel-gallery.md).

- **`GET /website-content?locale=vi|en&include=gallery`:** như đọc theo ngôn ngữ, thêm `gallery { categories: [{ id, name }], images: [{ imageId, contentVersion, categoryId, altText, width, height }] }`, cả hai theo thứ tự hiển thị; `categoryId` có thể `null`; danh mục không có ảnh vẫn được liệt kê. `fallbackFields` thêm `gallery.categories[i].name`, `gallery.images[i].altText`. `ETag`: `"website-content-v{n}-{locale}-gallery"`. `include` khác `gallery`, lặp hoặc thiếu `locale`: `400 INVALID_INPUT` (`fields` gồm `include`).
- **`GET /gallery/images/{imageId}?variant=card|detail|hero`:** byte WebP của ảnh trong **bản đang công bố**; ảnh khác (chỉ trong nháp, đã gỡ, không tồn tại) là cùng một `404 NOT_FOUND`. `ETag`, `Cache-Control: private, no-cache` và `nosniff` như ảnh phòng. Byte sau một `imageId` không đổi; thay ảnh là `imageId` mới.
- **Tương thích:** không gửi `include` thì phản hồi, `ETag` như trước; `gallery` là tùy chọn trong schema. PMS cũ bỏ qua `include`. Hai thứ tự phát hành đều không gián đoạn.
- Xem trước bản nháp chưa gồm thư viện. Giới hạn của PMS: 8 danh mục, 48 ảnh; đọc ảnh công khai có hạn mức riêng 300/phút mỗi địa chỉ khách.
- Fixture `website-content.localized-{vi,en}.gallery`, `manifest.json` 90 dòng, negative control 105 mục (`NC-101`…`NC-105`).

## Giới hạn

- Chưa phải OpenAPI hoàn chỉnh (không có `paths`, header, mã trạng thái theo operation ngoài `manifest.json`). Cần OpenAPI YAML hay không là quyết định mở của GOV-04; công cụ hợp lệ hóa YAML không có sẵn trong môi trường đã dùng.
- Schema `roomTypeCode` không thể diễn đạt "không chữ thường Unicode" một cách di động (`\p{Ll}` không có trong mọi engine JSON Schema); phần đó do PMS thực thi và test BE-13 kiểm chứng bằng corpus.
- Giá trị trong fixture (tên khách sạn, mã tham chiếu `7K3M9Q2XDA`, UUID) là ví dụ, không phải dữ liệu thật.
- `reservationReference` là mã công khai riêng (PO-Q6 đã duyệt): Crockford base32 10 ký tự, không tuần tự, không phải UUID nội bộ hay `reservation_number`, và một mình không cấp quyền quản lý. Không fixture nào chứa UUID/số của reservation.
- Schema không diễn đạt được các ràng buộc chéo trường sau (PMS thực thi): `quote.deposit.currency` bằng `quote.currency`; `requiredAmount` đúng bằng chính sách áp lên tổng quote; `deposit.graceEndsAt = depositDeadlineAt + graceMinutes`; `state` của `deposit` khớp thời điểm trả lời. Website không tự tính lại các giá trị này: hiển thị đúng những gì PMS trả.
- Thời điểm trong khối cọc của `POST /bookings` và `GET /manage-booking/detail` là UTC (hậu tố `Z`) kèm `timeZone` IANA của khách sạn để hiển thị; đặc tả BE-17/03 mục 1 từng ghi offset `+07:00` nhưng triển khai và quyết định đã nghiệm thu là UTC (BE-17/06 mục 9, dòng 4).

## Trang Giới thiệu (FE-05, 2026-11-30)

Cần PMS có migration `V102`. Quyết định: [ADR 028](../../../decisions/028-pms-managed-about-page.md).

- **`GET /website-content?locale=vi|en&include=about`** (hoặc `include=gallery,about`): như đọc theo ngôn ngữ, thêm `about { story { title, body, image }, features[{ icon, title, description }], hospitality { title, body, image, commitments[] } }`. `image` là `{ imageId, contentVersion, altText, width, height }` hoặc `null`; chữ chưa nhập là `null`; đặc trưng, cam kết chưa nhập không có trong danh sách (tối đa 3 và 8). `fallbackFields` thêm `about.story.title|body|image.altText`, `about.features[i].title|description`, `about.hospitality.title|body|image.altText`, `about.hospitality.commitments[i]`. `ETag` thêm hậu tố theo phần được xin.
- **Ảnh:** đọc bằng `GET /gallery/images/{imageId}` khi bản đang công bố dùng ảnh đó (thư viện hoặc trang Giới thiệu).
- **`include`** chỉ nhận đúng `gallery`, `about` hoặc `gallery,about`, một lần, kèm `locale`; khác thì `400 INVALID_INPUT`.
- **Tương thích:** không xin `about` thì phản hồi và `ETag` như trước. PMS cũ **từ chối** `include=about`: triển khai PMS trước, website sau.
- Fixture `website-content.localized-{vi,en}.about`, `manifest.json` 92 dòng, negative control 110 mục (`NC-106`…`NC-110`).

## Trang Vị trí (FE-05, 2026-11-30)

Cần PMS có migration `V103`. Quyết định: [ADR 029](../../../decisions/029-pms-managed-location-page.md).

- **`GET /website-content?locale=vi|en&include=location`** (hoặc `include=gallery,about,location`): như đọc theo ngôn ngữ, thêm `location { intro { title, body }, mapEmbedUrl, routes[{ type, title, description, origin, distanceKm, durationMinutes { from, to }, image }], attractions[{ name, description, distanceKm, image }], closing { title, body, image } }`. `image` như ảnh trang Giới thiệu; chữ, số, ảnh chưa nhập là `null`; cách di chuyển và địa điểm chưa nhập không có trong danh sách (tối đa 4 và 8). `mapEmbedUrl` chỉ có dạng `https://www.google.com/maps/embed?pb=…`. `fallbackFields` thêm `location.intro.title|body`, `location.routes[i].title|description|origin|image.altText`, `location.attractions[i].name|description|image.altText`, `location.closing.title|body|image.altText`. `ETag` thêm hậu tố theo phần được xin.
- Địa chỉ, điện thoại, email không nằm trong khối này (`site-config`); liên kết chỉ đường là `content.mapUrl`.
- **Ảnh:** đọc bằng `GET /gallery/images/{imageId}` khi bản đang công bố dùng ảnh đó.
- **`include`** chỉ nhận đúng `gallery`, `about`, `gallery,about`, `location` hoặc `gallery,about,location`, một lần, kèm `locale`; khác thì `400 INVALID_INPUT`.
- **Tương thích:** không xin `location` thì phản hồi và `ETag` như trước. PMS cũ **từ chối** hai giá trị mới: triển khai PMS trước, website sau.
- Fixture `website-content.localized-{vi,en}.location`, `manifest.json` 94 dòng, negative control 115 mục (`NC-111`…`NC-115`).

## Trang Liên hệ và lời nhắn (FE-05, 2026-11-30)

Cần PMS có migration `V104`. Quyết định: [ADR 030](../../../decisions/030-pms-managed-contact-page.md).

- **`GET /website-content?locale=vi|en&include=contact`**: như đọc theo ngôn ngữ, thêm `contact { intro { title, body }, image, features[{ icon, title, description }], inquiryAvailable }`. `image` như ảnh trang Giới thiệu; chữ, ảnh chưa nhập là `null`; mục hỗ trợ chưa nhập không có trong danh sách (tối đa 4). `inquiryAvailable` là `true` khi bản công bố bật biểu mẫu **và** PMS gửi được email; `ETag` thêm `-contact-open` hoặc `-contact-closed`. `fallbackFields` thêm `contact.intro.title|body`, `contact.image.altText`, `contact.features[i].title|description`. Liên hệ không nằm trong khối này (`site-config`); liên kết bản đồ và giờ lễ tân là `content.mapUrl`, `content.receptionHours`.
- **`POST /contact-inquiries`** (`contact-inquiry-request` → `202` `contact-inquiry-response`): `{ submissionId (UUID), locale, fullName (1–200), email (≤ 254), subject, message (10–2.000) }`; `subject` là `BOOKING`, `ROOMS`, `EXISTING_BOOKING`, `DIRECTIONS` hoặc `OTHER`. Không có trường người nhận (PMS gửi tới email của Cài đặt khách sạn, Reply-To là email khách). `202` nghĩa là đã **ghi vào outbox**, không phải email đã tới. Cùng `submissionId` và nội dung: `202` lại, không thêm lời nhắn; nội dung khác: `409 IDEMPOTENCY_KEY_REUSED`. Lỗi khác: `400`, `401`, `413`, `429 RATE_LIMITED` (kèm `Retry-After`), `503 CONTACT_UNAVAILABLE` (mã thứ 26, `retryable: true`, `details` rỗng), `500`. `Cache-Control: no-store`, `X-Robots-Tag: noindex`.
- **Ảnh:** đọc bằng `GET /gallery/images/{imageId}` khi bản đang công bố dùng ảnh đó.
- **`include`** nhận thêm đúng giá trị `contact`, một lần, kèm `locale`; không kết hợp với phần khác.
- **Tương thích:** không xin `contact` thì phản hồi và `ETag` như trước; website cũ không gọi thao tác gửi. PMS cũ **từ chối** `include=contact`: triển khai PMS trước, website sau; hoàn tác website trước.
- 27 schema; fixture `website-content.localized-{vi,en}.contact`, `contact-inquiry.request`, `contact-inquiry.accepted`, `error.contact-unavailable`; `manifest.json` 99 dòng, negative control 125 mục (`NC-116`…`NC-125`).

## Trạng thái hiện tại của đặt phòng (PMS-WEB-04, 2026-12-01)

Mô tả hành vi: `hotel-system/docs/specs/PMS-WEB-04/01-api-contract.md` (hợp đồng chính thức của PMS, PO chấp nhận). `GET /bookings/status` trả đặt phòng **hiện tại** của lần gửi mang khóa trong header; `Cache-Control: no-store`; hết hạn sau 48 giờ ⇒ `NOT_AVAILABLE`, và `NOT_AVAILABLE` không có nghĩa "không có đặt phòng". `deposit` luôn là object, phân biệt theo `state`. `reconcile` không đổi.

- Thêm schema `booking-status-response`, 19 fixture và 19 dòng `manifest.json` (nối vào cuối), chép từng byte từ bản mở rộng của PMS (`src/test/resources/contracts/public-api-v1/pms-web-04/`).
- Không thêm negative control; website kiểm `deposit: null`, trạng thái lạ và trường thừa ở test adapter.
- **Việc của phía PMS:** đồng bộ lại bản sao `canonical/` và bỏ thư mục mở rộng.

## Mã QR VietQR trong hướng dẫn chuyển khoản (PMS-WEB-03, 2026-12-02)

Mô tả hành vi: `hotel/docs/specs/PMS-WEB-03/04-m4b-vietqr-implementation.md` (hợp đồng chính thức của PMS M4B, kỹ thuật đã nghiệm thu; B-1 và B-2 còn mở). `deposit.instruction.qr` là **tùy chọn, không nullable**, đối tượng đóng `{ "format": "VIETQR", "payload": "…" }` (`payload`: ASCII in được, tối đa 255 ký tự, bắt đầu `000201010212`, kết thúc `6304` và 4 chữ số hex hoa). **Vắng** khi PMS không có mã cho đặt phòng (cờ `HOTEL_VIETQR_ENABLED` tắt, thiếu BIN, hết cọc hay không còn nhận cọc). Chỉ có ở `GET /bookings/status` và `GET /manage-booking/detail`; **không** có ở `POST /bookings`, `reconcile` hay bản idempotency đã lưu, và website kiểm điều đó bằng test hợp đồng. Website chỉ vẽ `payload`, không đọc hay dựng lại; số tiền hiển thị là `deposit.outstanding`.

- Thay schema `manage-detail-response` và `booking-status-response` (mỗi tệp thêm đúng một thuộc tính, cùng `$id`), thêm ba fixture (`manage-detail.deposit-awaiting-qr`, `booking-status.confirmed.deposit-awaiting-qr`, `booking-status.confirmed.deposit-grace-qr`) và ba dòng cuối `manifest.json` (123 dòng), chép từng byte từ `src/test/resources/contracts/public-api-v1/pms-web-03-qr/` của PMS (đã `cmp` từng tệp; mỗi fixture chỉ khác fixture gốc đúng ở `qr`; mỗi schema chỉ khác bản gốc đúng ở `qr`).
- Schema mới vẫn nhận phản hồi cũ: website đi trước, PMS sau; **không bật cờ PMS khi website chưa nhận trường này** (bộ kiểm tra chặt từ chối trường lạ).
- SHA-256 (16 ký tự đầu) để PMS đối chiếu khi đồng bộ: `manage-detail-response.schema.json` `a678979c286d6edf`, `booking-status-response.schema.json` `7dc6855196a79513`, `manage-detail.deposit-awaiting-qr.json` `c0824b10a7fceab4`, `booking-status.confirmed.deposit-awaiting-qr.json` `1db1fdb1019cbb4d`, `booking-status.confirmed.deposit-grace-qr.json` `be9f34c494254558`, `manifest.json` `d1b0566ad27b0a47` (đã gồm hai thay đổi cùng đợt chưa commit: múi giờ PMS-WEB-08 và QR).
- **Việc của phía PMS** (sau khi PO cho phép và website được commit để có "commit nguồn"): chép từng byte năm tệp trên và `manifest.json` vào bản sao `canonical/`, tái tạo `PROVENANCE.sha256` kèm commit của repo này, bỏ thư mục mở rộng `pms-web-03-qr/` và dòng phủ của nó trong `PublicApiContractSupport.current`. Trước đó `PublicApiContractDriftTest` của PMS sẽ báo lệch (đã biết, cùng tình huống PMS-WEB-08).
- Không thêm negative control; các biến thể `qr` sai (`null`, thiếu trường, `format` khác, payload sai mẫu hay quá dài, trường lạ) và việc `qr` không có ở submit và reconcile được kiểm trong `validator.test.ts` và `manage-booking.test.ts`.

## Mã ngân hàng của tài khoản nhận (PMS-WEB-03, logo ngân hàng, 2026-12-03)

Mô tả hành vi: `hotel/src/test/resources/contracts/public-api-v1/pms-web-03-bank-code/README.md` (PO duyệt trường 2026-12-03, PO nghiệm thu kỹ thuật phần PMS) và [`docs/specs/PMS-WEB-03-VIETQR/03-bank-logo.md`](../../../specs/PMS-WEB-03-VIETQR/03-bank-logo.md). `deposit.instruction.recipient.bankCode` là **tùy chọn, không nullable**, chuỗi `^[A-Z][A-Z0-9_]{1,19}$`: mã danh mục ngân hàng của PMS (`vietqr/banks.json`) có BIN bằng BIN của **bản lưu tài khoản đóng băng** của đặt phòng. **Vắng** khi bản lưu không có BIN ("Ngân hàng khác", bản lưu cũ) hoặc danh mục không biết BIN. Không phụ thuộc cờ `HOTEL_VIETQR_ENABLED` hay `qr`. Chỉ có ở `GET /bookings/status` và `GET /manage-booking/detail`; **không** có ở `POST /bookings`, `reconcile` hay bản idempotency đã lưu (`common.schema.json` không đổi). Website chỉ dùng mã để chọn logo đóng gói sẵn; mã lạ hoặc vắng thì biểu tượng chung; tên hiển thị luôn là `bankName`.

- Thay schema `manage-detail-response` và `booking-status-response` (mỗi tệp thêm đúng một thuộc tính, cùng `$id`, đúng delta [`bank-code-delta.json`](../../../specs/PMS-WEB-03-VIETQR/bank-code-delta.json)), thêm bảy fixture (`manage-detail.deposit-awaiting-bank-code`, `manage-detail.deposit-awaiting-qr-bank-code`, `manage-detail.deposit-awaiting-other-bank`, `booking-status.confirmed.deposit-awaiting-bank-code`, `booking-status.confirmed.deposit-awaiting-qr-bank-code`, `booking-status.confirmed.deposit-grace-qr-bank-code`, `booking-status.confirmed.deposit-awaiting-other-bank`) và bảy dòng cuối `manifest.json` (130 dòng), chép từng byte từ `pms-web-03-bank-code/` của PMS (đã `cmp` từng tệp; mỗi schema chỉ khác bản trước đúng ở `bankCode`). Thay đổi QR và múi giờ PMS-WEB-08 giữ nguyên.
- Schema mới vẫn nhận phản hồi cũ: **website đi trước, PMS sau**; PMS phát trường khi website chưa nhận sẽ làm bộ kiểm tra chặt từ chối hai phản hồi.
- **Nguồn:** lúc chép (2026-12-03), thư mục `pms-web-03-bank-code/` của PMS **chưa commit** (README của nó SHA-256 `777a2e079135a0f1`); đối chiếu lại với commit PMS trước khi phát hành.
- SHA-256 (16 ký tự đầu) để PMS đối chiếu khi đồng bộ: `manage-detail-response.schema.json` `4548a84570893436`, `booking-status-response.schema.json` `85512e3a83afa49a`, `manage-detail.deposit-awaiting-bank-code.json` `39e3c5735cfb47e4`, `manage-detail.deposit-awaiting-qr-bank-code.json` `7d3d1aab01e2ffb2`, `manage-detail.deposit-awaiting-other-bank.json` `aa7ac46481adda34`, `booking-status.confirmed.deposit-awaiting-bank-code.json` `5aa966f17e0ab210`, `booking-status.confirmed.deposit-awaiting-qr-bank-code.json` `892118719ab8982a`, `booking-status.confirmed.deposit-grace-qr-bank-code.json` `f7472f50d30d8475`, `booking-status.confirmed.deposit-awaiting-other-bank.json` `45b3ad34c2369397`, `manifest.json` `a3ee7de460fb1f0b`. Hai schema này thay giá trị băm của mục QR ở trên.
- **Việc của phía PMS** (sau khi PO cho phép và website được commit để có "commit nguồn"): chép từng byte hai schema, bảy fixture và `manifest.json` vào bản sao `canonical/`, tái tạo `PROVENANCE.sha256` kèm commit của repo này, bỏ thư mục mở rộng `pms-web-03-bank-code/` (và `pms-web-03-qr/` nếu chưa bỏ) cùng lớp phủ trong test. Trước đó `PublicApiContractDriftTest` của PMS báo lệch (đã biết; không che).
- Không thêm negative control; các giá trị `bankCode` sai (`null`, rỗng, chữ thường, ký tự lạ, quá dài, không phải chuỗi) và việc submit, reconcile không có trường được kiểm ở `src/lib/pms/contract/bank-code.test.ts`.

## Mã chuyển khoản bằng mã đặt phòng (PMS-WEB-03, phương án A, 2026-12-03)

Mô tả hành vi: `hotel/docs/specs/PMS-WEB-03/07-transfer-reference-unification.md` và `hotel/src/test/resources/contracts/public-api-v1/pms-web-03-transfer-reference/README.md` (PO chọn phương án A ngày 2026-12-03). Website ghi nhận ở [`docs/specs/PMS-WEB-03-VIETQR/04-transfer-reference.md`](../../../specs/PMS-WEB-03-VIETQR/04-transfer-reference.md).

- **Quy tắc:** đặt phòng mới có `deposit.transferReference` bằng `reservationReference` (10 ký tự); đặt phòng cũ giữ mã ngẫu nhiên 12 ký tự đã lưu. Website không sinh, không thay, không suy mã; hiển thị, sao chép và QR đều dùng đúng giá trị PMS trả.
- **Schema:** `common.schema.json#/$defs/depositTransferReference.pattern` đổi từ `^[0-9A-HJKMNP-TV-Z]{12}$` sang `^[0-9A-HJKMNP-TV-Z]{10}([0-9A-HJKMNP-TV-Z]{2})?$` (đúng 10 hoặc 12, không bao giờ 11), mô tả mới; chép từng byte từ overlay của PMS, khác bản trước đúng ở định nghĩa này ([`transfer-reference-delta.json`](../../../specs/PMS-WEB-03-VIETQR/transfer-reference-delta.json), bản sao từng byte của delta PMS). Định nghĩa này chỉ dùng ở `POST /bookings`, bản idempotency phát lại và `reconcile`. `manage-detail` và `booking-status` không đổi (trường là chuỗi bất kỳ); VietQR, `bankCode` và múi giờ PMS-WEB-08 giữ nguyên.
- **Fixture:** sáu tệp chép từng byte (`booking-submit.confirmed.deposit-awaiting-public-reference`, `booking-submit.confirmed.deposit-awaiting-legacy-reference`, `reconcile.succeeded.deposit-public-reference`, `reconcile.succeeded.deposit-legacy-reference`, `manage-detail.deposit-awaiting-qr-public-reference`, `booking-status.confirmed.deposit-awaiting-qr-public-reference`), sáu dòng cuối `manifest.json` (136 dòng). Hai dòng QR trỏ tới schema canonical cùng tên (trùng từng byte với schema `pms-web-03-bank-code/` của PMS).
- **Khác manifest overlay của PMS:** hai dòng `booking-submit` ghi `httpStatus` **201**, không phải 200 như overlay. `POST /bookings` trả 201, kể cả khi phát lại (`PublicBookingController`); mọi fixture `booking-submit.confirmed.*` khác đều 201, và bản `legacy-reference` trùng từng byte với `booking-submit.confirmed.deposit-awaiting` (201). Với 200, adapter website coi phản hồi là sai.
- **Negative control NC-59** (chỉ có ở canonical website, PMS không chép) trước đây khẳng định "mã 10 ký tự bị từ chối", trái với quy tắc mới. Giữ mã số NC-59, đổi thành mã **11 ký tự** (độ dài hợp đồng mới cấm). Số mục không đổi (125).
- **Nguồn:** lúc chép (2026-12-03), overlay và tài liệu bàn giao của PMS **chưa commit** (README overlay SHA-256 `f3f4f701a02573b5`, tài liệu 07 `7418eaca360b84d2`); đối chiếu lại với commit PMS trước khi phát hành.
- SHA-256 (16 ký tự đầu) để PMS đối chiếu khi đồng bộ: `common.schema.json` `55cb3bcff5cdf4f5`, `booking-submit.confirmed.deposit-awaiting-public-reference.json` `13dcdd91ab6cae59`, `booking-submit.confirmed.deposit-awaiting-legacy-reference.json` `ba758bf23c68771f`, `reconcile.succeeded.deposit-public-reference.json` `fe4cf44182aec54d`, `reconcile.succeeded.deposit-legacy-reference.json` `5d8ea158cb525641`, `manage-detail.deposit-awaiting-qr-public-reference.json` `e5b084a47b6b570f`, `booking-status.confirmed.deposit-awaiting-qr-public-reference.json` `b7f425310c5ac280`, `manifest.json` `2379d2e4dfae9f15`.
- **Thứ tự:** website đi trước. Schema mới vẫn nhận mã 12 ký tự, nên website mới chạy được với cả PMS cũ và PMS mới. Website cũ từ chối mã 10 ký tự, nên **không khởi động lại PMS LOCAL bản mới trước khi website nạp schema này**.
- **Việc của phía PMS** (sau khi PO cho phép và website được commit để có "commit nguồn"): chép từng byte `common.schema.json`, sáu fixture và `manifest.json` vào bản sao `canonical/`, tái tạo `PROVENANCE.sha256` kèm commit của repo này, bỏ overlay `pms-web-03-transfer-reference/`. Sửa `httpStatus` của hai dòng submit trong overlay nếu overlay còn được dùng trước khi đồng bộ. Trước đó `PublicApiContractDriftTest` của PMS báo lệch (đã biết; không che).
- Các giá trị sai (9, 11, 13 ký tự, chữ thường, `I L O U`, ký tự lạ, khoảng trắng, rỗng, `null`, số) được kiểm ở `src/lib/pms/contract/transfer-reference.test.ts`.

## Múi giờ của đặt phòng trong chi tiết (PMS-WEB-08, 2026-12-02)

Mô tả hành vi: `hotel/docs/specs/PMS-WEB-08/02-final-contract-and-integration.md` (hợp đồng chính thức của PMS, PO duyệt D1–D6). `GET /manage-booking/detail` thêm `booking.timeZone`: **tùy chọn, không nullable**, chuỗi IANA 1–64 ký tự theo mẫu `^[A-Za-z][A-Za-z_]*(/[A-Za-z0-9_+-]+)+$`; PMS luôn phát. Là múi giờ để hiển thị `cancellation.freeUntil`, `request.expiresAt`, `request.decidedAt` (đóng băng lúc khách đặt; `deposit.timeZone` giữ nguyên). Website không có múi giờ mặc định; vắng hoặc không nhận ra thì không hiện các hạn.

- Thay schema `manage-detail-response` (thêm đúng một thuộc tính, cùng `$id`), cập nhật 10 fixture `manage-detail.*`, thêm `manage-detail.time-zone-other` (`Asia/Singapore`) và một dòng cuối `manifest.json` (120 dòng), chép từng byte từ `src/test/resources/contracts/public-api-v1/pms-web-08/` của PMS.
- Schema mới vẫn nhận phản hồi cũ: website đi trước, PMS sau. Không thêm negative control; website kiểm giá trị sai mẫu và trường lạ ở test adapter.
- **Việc của phía PMS:** đồng bộ lại bản sao `canonical/`, bỏ thư mục mở rộng `pms-web-08/` và lớp phủ ở test.

## Mã loại phòng trong chi tiết đặt phòng (PMS-WEB-05, 2026-12-01)

Mô tả hành vi: `hotel-system/docs/specs/PMS-WEB-05/01-api-contract.md` (hợp đồng chính thức của PMS, PO chấp nhận). `GET /manage-booking/detail` thêm `booking.rooms[].roomTypeCode`: **tùy chọn, không nullable**; không có mã công khai thì trường vắng hẳn. Website ghép đúng mã với `GET /room-types` để lấy slug và ảnh; mã không đi vào URL và không ra trình duyệt. Mã có thể thuộc loại phòng đã ngừng công bố, khi đó không khớp.

- Thay schema `manage-detail-response` (thêm đúng một thuộc tính, cùng `$id`), cập nhật 9 fixture `manage-detail.*`, thêm `manage-detail.room-type-code-unavailable` và một dòng cuối `manifest.json` (119 dòng), chép từng byte từ `src/test/resources/contracts/public-api-v1/pms-web-05/`.
- Schema mới vẫn nhận phản hồi cũ: website đi trước, PMS sau. Không thêm negative control; website kiểm `null`, chuỗi rỗng và giá trị sai mẫu ở test adapter.
- **Việc của phía PMS:** đồng bộ lại bản sao `canonical/` và bỏ thư mục mở rộng.

## Nội dung đa ngôn ngữ `localizationVersion=2` (WEB-I18N-01 M3B, 2026-12-08)

Đối chiếu với [tài liệu M2](../../../specs/WEB-I18N-01/03-m2-implementation-and-api-contract.md), schema trong `hotel-system` (`web-i18n-01/`) và phản hồi PMS LOCAL. Các schema `*-localized` nhận cả hai hợp đồng:

- `common.schema.json`: thêm `appLocale`, `textLocale`, `localizationV2`; `localization` nhận thêm nhánh v2; `cancellationPolicy` và nội dung công bố nhận `textLocale`, `privacyTextLocale`, `termsTextLocale` (tùy chọn). Điều kiện "văn bản pháp lý có chữ thì phải có ngôn ngữ" do adapter kiểm.
- Schema mới `localization-readiness-response` cho `GET /localization-readiness`.
- Fixture v2 (dữ liệu giả): `site-config.v2-ja`, `website-content.v2-ja`, `room-types.v2-ko`, `room-type-detail.v2-ja`, `localization-readiness.ok`.
- Quote, Manage Booking và preview v2 chưa đưa vào (M4).

