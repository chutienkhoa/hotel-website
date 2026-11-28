# FE-02 — Operation, header, lỗi, cache và retry

**Ngày:** 2026-11-27 · **Trạng thái:** đã triển khai (chưa commit). Dòng "HỢP ĐỒNG" lấy từ [hợp đồng canonical](../../development/contracts/public-api-v1/README.md) và mã PMS (P2…P4 ở [01](01-business-spec.md#quy-ước-nguồn-và-trạng-thái)). Đường dẫn dưới đây đứng sau `/api/public/v1`.

## 1. Kiểm kê operation

14 operation, đúng kiểm kê GOV-04 ([GOV-04/01 mục 3](../GOV-04/01-reconciliation-report.md#3-kiểm-kê-operation-t1)); nguồn trong mã: [`operations/catalog.ts`](../../../src/lib/pms/operations/catalog.ts).

| # | Operation | Hàm adapter (tệp trong `src/lib/pms/operations/`) | Request (schema, header riêng) | Thành công | Timeout | Dùng bởi |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `GET /site-config` | `getSiteConfig` (`site-config.ts`) | `If-None-Match` | `200` `site-config` · `304` | 5 s | FE-04, FE-05 |
| 2 | `GET /website-content` | `getWebsiteContent` (`website-content.ts`) | `If-None-Match` | `200` `website-content-response` · `304` | 5 s | FE-04, FE-05 |
| 3 | `GET /website-content/preview` | `getWebsiteContentPreview` (`website-content.ts`) | `X-Preview-Token` | `200` `website-content-preview-response` | 10 s | chưa task nào (PO-5) |
| 4 | `GET /room-types` | `listRoomTypes` (`room-types.ts`) | `If-None-Match` | `200` `room-type-list` · `304` | 5 s | FE-04…FE-06 |
| 5 | `GET /room-types/{slug}` | `getRoomType` (`room-types.ts`) | `slug`; `If-None-Match` | `200` `room-type-detail` · `304` | 5 s | FE-05 |
| 6 | `GET /room-types/{slug}/images/{imageId}?variant=` | `getRoomTypeImage` (`room-type-image.ts`) | `slug`, `imageId`, `variant` ∈ `card\|detail\|hero`; `If-None-Match` | `200` byte `image/webp` · `304` | 15 s | FE-05 |
| 7 | `POST /availability/search` | `searchAvailability` (`availability.ts`) | `availability-search-request` | `200` `availability-search-response` | 10 s | FE-06 |
| 8 | `POST /quotes` | `createQuote` (`quote.ts`) | `quote-request` | `201` `quote-response` | 10 s | FE-06, FE-07 |
| 9 | `POST /bookings` | `submitBooking` (`booking.ts`) | `booking-submit-request`; `Idempotency-Key` | `201` `booking-submit-response` | 20 s | FE-07 |
| 10 | `GET /bookings/reconcile?idempotencyKey=` | `reconcileBooking` (`booking.ts`), nội bộ | query khóa | `200` `reconcile-response` | 10 s | FE-07 |
| 11 | `POST /manage-booking/lookup` | `requestManageLink` (`manage-booking.ts`) | `manage-lookup-request` | `202` `manage-lookup-response` | 10 s | FE-08 |
| 12 | `POST /manage-booking/exchange` | `exchangeManageToken` (`manage-booking.ts`), nội bộ | `manage-exchange-request` | `200` `manage-exchange-response` | 10 s | FE-08 |
| 13 | `GET /manage-booking/detail` | `getManageBooking` (`manage-booking.ts`) | `X-Manage-Session` | `200` `manage-detail-response` | 10 s | FE-08 |
| 14 | `POST /manage-booking/cancel` | `cancelManageBooking` (`manage-booking.ts`) | không body; `X-Manage-Session`, `Idempotency-Key` | `200` `manage-cancel-response` | 20 s | FE-08 |

Mã lỗi riêng của operation (HỢP ĐỒNG, P3, P4):

| Operation | Mã |
| --- | --- |
| 1, 2, 3, 5 | `NOT_FOUND` (3: token thiếu, sai, hết hạn hoặc không có nháp) |
| 6 | `NOT_FOUND`, `INVALID_INPUT` (variant) |
| 7 | `INVALID_INPUT`, `BOOKING_UNAVAILABLE` |
| 8 | `INVALID_INPUT`, `BOOKING_UNAVAILABLE`, `CAPACITY_EXCEEDED`, `STAY_RULE_VIOLATION`, `SOLD_OUT`, `ROOM_TYPE_NOT_PUBLISHED` |
| 9 | 10 mã từ chối (mục 3), `IDEMPOTENCY_KEY_REUSED`, `REQUEST_IN_PROGRESS`, `BOOKING_UNAVAILABLE`, `INVALID_INPUT` |
| 10, 11 | `INVALID_INPUT` |
| 12, 13 | `MANAGE_TOKEN_INVALID` |
| 14 | `MANAGE_TOKEN_INVALID`, `RESERVATION_NOT_CANCELLABLE`, `CANCELLATION_NOT_AVAILABLE`, `CANCELLATION_WINDOW_PASSED`, `IDEMPOTENCY_KEY_REUSED`, `REQUEST_IN_PROGRESS` |

**Mã chung:** `UNAUTHENTICATED`, `FORBIDDEN`, `RATE_LIMITED`, `INTERNAL_ERROR`, `INVALID_INPUT`, `PAYLOAD_TOO_LARGE` (operation có body). Không operation quản trị PMS nào được dùng.

Quan sát trên PMS cục bộ (2026-11-27): lý do `DEPOSIT_ACCOUNT_NOT_CONFIGURED` và `DEPOSIT_AUTO_CANCEL_NOT_OPERATIONAL` được ném ở **submit** (`ReservationDepositTermsService`), không ở báo giá: báo giá vẫn `201` khi bộ lập lịch tắt. Không trái hợp đồng; FE-06/FE-07 không được coi báo giá thành công là bảo đảm submit được.

## 2. Header

| Header | Chiều | Operation | Quy tắc | Nguồn |
| --- | --- | --- | --- | --- |
| `X-PMS-Service-Key` | gửi | tất cả | Từ cấu hình server; không log | P1 mục 1, P2 |
| `X-Request-Id` | gửi và nhận | tất cả | UUID mới mỗi lời gọi; PMS luôn trả | P2 |
| `Accept` | gửi | tất cả | `application/json`; ảnh `image/webp` | P3 |
| `Content-Type: application/json` | gửi | khi có body | Sai bị `INVALID_INPUT` | P3 |
| `X-Forwarded-For` | gửi, tùy chọn | tất cả | Đúng một IP tin cậy từ `context.clientIp`; PMS chỉ tin từ proxy được cấu hình | P2, PO-2 |
| `Idempotency-Key` | gửi | 9, 14 | 16–64 `[A-Za-z0-9._~-]`; bí mật | P1 mục 2 |
| `X-Manage-Session` | gửi | 13, 14 | Bí mật; không URL | P1 mục 6 |
| `X-Preview-Token` | gửi | 3 | Bí mật; không URL, không log | P1 mục 3.3 |
| `If-None-Match` / `ETag` | gửi / nhận | 1, 2, 4, 5, 6 | `304` không thân | P1 mục 3.1a, 3.2, 3.3 |
| `Idempotency-Replayed: true` | nhận | 9, 14 | Nguồn duy nhất của `replayed` | P1 mục 5.2 |
| `Retry-After` | nhận | `429`, `409 REQUEST_IN_PROGRESS` | Chỉ nhận số giây; vắng thì không bịa | P2, P4 |
| `Cache-Control`, `X-Robots-Tag` | nhận | xem README hợp đồng | Route phía website tự đặt header của mình | W8 |

Không header nào khác do adapter đặt (có test cho từng operation). PMS từ chối trường lạ và khóa trùng trong JSON; body tối đa 65 536 byte.

## 3. Phân loại lỗi

Nguồn trong mã: [`errors.ts`](../../../src/lib/pms/errors.ts). `next` là gợi ý cho feature, không phải chuỗi hiển thị. HTTP và `retryable`: P1 mục 2, `error-envelope.schema.json`.

| Mã | HTTP | `category` | `next` | Submit | Cancel |
| --- | --- | --- | --- | --- | --- |
| `INVALID_INPUT` | 400 | `invalid-input` | `fix-fields` | `invalid-input` | `invalid-input` |
| `UNAUTHENTICATED` | 401 | `configuration` | `report-operations` | `not-processed` | `not-processed` |
| `FORBIDDEN` | 403 | `configuration` | `report-operations` | `not-processed` | `not-processed` |
| `NOT_FOUND` | 404 | `not-found` | `show-not-found` | `unknown` | `unknown` |
| `BOOKING_NOT_FOUND` | 404 | `unexpected` | `report` | `unknown` | `unknown` |
| `PAYLOAD_TOO_LARGE` | 413 | `programming` | `fix-application` | `not-processed` | `not-processed` |
| `SOLD_OUT` | 409 | `refused` | `choose-again` | `refused` | `unknown` |
| `PRICE_CHANGED` | 409 | `refused` | `review-price` | `refused` | `unknown` |
| `MODE_CHANGED` | 409 | `refused` | `confirm-mode` | `refused` | `unknown` |
| `POLICY_CHANGED` | 409 | `refused` | `review-cancellation-terms` | `refused` | `unknown` |
| `DEPOSIT_POLICY_CHANGED` | 409 | `refused` | `review-deposit-terms` | `refused` | `unknown` |
| `QUOTE_EXPIRED` | 409 | `refused` | `new-quote` | `refused` | `unknown` |
| `QUOTE_INVALID` | 422 | `refused` | `new-quote` | `refused` | `unknown` |
| `ROOM_TYPE_NOT_PUBLISHED` | 422 | `refused` | `choose-again` | `refused` | `unknown` |
| `CAPACITY_EXCEEDED` | 422 | `refused` | `change-rooms-or-guests` | `refused` | `unknown` |
| `STAY_RULE_VIOLATION` | 422 | `refused` | `change-stay` | `refused` | `unknown` |
| `IDEMPOTENCY_KEY_REUSED` | 409 | `key-conflict` | `keep-key` | `key-conflict` | `key-conflict` |
| `REQUEST_IN_PROGRESS` | 409 | `in-progress` | `wait-and-reconcile` | `in-progress` | `in-progress` |
| `RESERVATION_NOT_CANCELLABLE` | 409 | `cancel-refused` | `show-by-status` | `unknown` | `refused` |
| `CANCELLATION_WINDOW_PASSED` | 409 | `cancel-refused` | `contact-hotel` | `unknown` | `refused` |
| `CANCELLATION_NOT_AVAILABLE` | 409 | `cancel-refused` | `contact-hotel` | `unknown` | `refused` |
| `MANAGE_TOKEN_INVALID` | 410 | `session-invalid` | `request-new-link` | `unknown` | `session-invalid` |
| `RATE_LIMITED` | 429 | `rate-limited` | `wait-retry-after` | `not-processed` | `not-processed` |
| `BOOKING_UNAVAILABLE` | 503 | `unavailable` | `booking-paused` | `unavailable` | `unknown` |
| `INTERNAL_ERROR` | 500 | `internal` | `check-outcome` | `unknown` | `unknown` |

Mã ngoài enum, status không khớp bảng, phong bì sai schema hoặc thân không phải JSON ⇒ `invalid-response`. Với submit và cancel, `invalid-response` và mọi lỗi truyền tải có `sent: 'unknown'` ⇒ `unknown`; `sent: 'no'` ⇒ `not-processed`. **Mọi** lỗi của đối soát ⇒ `unknown` (kể cả `429`, `401`: không nói gì về booking).

## 4. Ma trận cache và retry

Adapter **không tự retry** operation nào: mỗi lời gọi là đúng một request.

| # | Operation | Cache phía website | Người gọi được gọi lại khi | Idempotency |
| --- | --- | --- | --- | --- |
| 1, 2, 4, 5 | Đọc công bố | `no-store`; hỏi lại bằng `If-None-Match` mỗi lần, dùng lại thân đã kiểm khi `304`; không TTL; không bản cũ khi lỗi; `cache()` của React khử trùng một render | request sau | GET |
| 3 | Preview | không cache, không ETag | được | GET |
| 6 | Ảnh | adapter không cache; chuyển `ETag`/`If-None-Match` của người gọi; header bất biến do route FE-05 đặt | được | GET |
| 7 | Tìm phòng | `no-store` | khách tìm lại | không ghi |
| 8 | Báo giá | `no-store` | theo thao tác khách (mỗi lần tạo bản ghi, TTL 15 phút) | không có khóa |
| 9 | Submit | `no-store` | **cùng khóa, cùng nội dung** chỉ khi `not-processed` hoặc `unavailable`; sau `refused` là ý định mới (khóa mới) | `Idempotency-Key` |
| 10 | Đối soát | `no-store` | được lặp; gợi ý khi `in-progress`: cách 2 s, tối đa 5 lần (M0; **người gọi** thực hiện, FE-07) | đọc |
| 11 | Lookup | `no-store` | chỉ theo thao tác khách | không |
| 12 | Exchange | `no-store` | **không** (token dùng một lần) | không |
| 13 | Detail | `no-store` | được | đọc |
| 14 | Cancel | `no-store` | **cùng khóa** khi `unknown` hoặc `not-processed`; phiên hết hạn ⇒ liên kết mới rồi xem `detail` | `Idempotency-Key` |

## 5. Timeout

Hằng trong [`config.ts`](../../../src/lib/pms/config.ts); phủ cả thời gian đọc thân; không cấu hình bằng biến môi trường.

| Hạng mục | Operation | Giá trị | Căn cứ |
| --- | --- | --- | --- |
| Đọc nội dung công bố | 1, 2, 4, 5 | 5 s | PO-3 "Read operations" |
| Tìm phòng, báo giá | 7, 8 | 10 s | PO-3 |
| Submit, hủy | 9, 14 | 20 s | PO-3 |
| Preview | 3 | 10 s | M0 đã nghiệm thu |
| Ảnh | 6 | 15 s | M0 đã nghiệm thu |
| Đối soát | 10 | 10 s | M0 đã nghiệm thu |
| Lookup, trao đổi token, chi tiết | 11, 12, 13 | 10 s | M0 đã nghiệm thu |

**PO đã duyệt toàn bộ ma trận trên ngày 2026-11-27 (PO-C2).** Riêng `GET /manage-booking/detail` là thao tác đọc nhưng **giữ 10 s** theo quyết định tường minh của PO (PO-C1), không áp mức 5 s của đọc nội dung công bố.

Timeout của thao tác ghi không bao giờ là từ chối: submit và cancel ⇒ `unknown`; lookup, exchange, báo giá ⇒ `transport/timeout` với `sent: 'unknown'`.

Giới hạn PMS đã cấu hình (`application.yml`, giá trị khởi điểm):

| Giới hạn | Giá trị |
| --- | --- |
| Mỗi địa chỉ khách, mọi operation | **60/phút** (theo `ClientIpResolver`) |
| Toàn website (theo khóa dịch vụ) | 600/phút |
| `lookup` / `exchange` / `cancel` mỗi địa chỉ khách | 5 / 10 / 10 mỗi phút |
| Body tối đa | 65 536 byte |
| TTL báo giá | 15 phút |
| Lease idempotency / lưu giữ / số lần chiếm lại | 60 giây / 48 giờ / 5 |
| Token liên kết / phiên Manage | 15 phút, dùng một lần / 20 phút |

**Cảnh báo (OPS-2, chặn phát hành):** nếu website không chuyển địa chỉ khách, hoặc PMS không tin máy chủ website, **mọi khách chung một bộ đếm 60/phút**, kể cả đọc công bố (`304` vẫn tính). Đã tái hiện trên PMS cục bộ ([04 mục 8](04-test-plan.md#8-bằng-chứng-với-pms-thật-cục-bộ)).
