# FE-07 — Tích hợp API

**Ngày:** 2026-12-01 · Hợp đồng PMS: [canonical](../../development/contracts/public-api-v1/README.md), **không đổi** trong FE-07 M1. Đối chiếu với PMS `develop-v2` `b86876f9` bằng đọc mã; gọi ghi tới PMS thật Local từ M4 ([mục 8](#8-đã-kiểm-với-pms-thật-local-m4-m5)), theo phép của PO 2026-12-01 thay cho môi trường tách riêng D12.

Bộ tài liệu: [01](01-business-spec.md) · [02](02-technical-design.md) · **03** · [04](04-test-plan.md) · [05](05-tasks-and-readiness.md) · [06](06-reconciliation-and-open-questions.md) · [07](07-design-gate5-requirements.md) · [08](08-content-vi-en.md) · [09](09-acceptance-record.md).

## 1. Website và PMS

| Thao tác của khách | Lời gọi PMS | Operation |
| --- | --- | --- |
| Lấy báo giá (FE-06, thêm `token`) | 2 (EN: 3), không đổi | `listRoomTypes`, `createQuote` |
| Mở lần đặt | 0; 1 khi lần trước chưa rõ | `reconcileBooking` |
| Gửi | đúng 1 | `submitBooking` với `Idempotency-Key` |
| Kiểm tra kết quả, tải lại, đổi ngôn ngữ | lượt đã đặt: 1 · lượt chưa rõ: 1, thêm 1 khi đối soát biết đã đặt | `getBookingStatus`; lượt chưa rõ: `reconcileBooking` trước ([mục 9](#9-trạng-thái-hiện-tại-pms-web-04)) |

Địa chỉ khách đi kèm như FE-06.1. Adapter (`lib/pms/operations/booking.ts`) giữ nguyên hành vi; M1 chỉ sửa chú thích: "chưa xử lý" của đối soát không đủ để kết luận không có đặt phòng.

Dữ liệu submit: `quoteId`, tiêu chí, phòng (`roomTypeCode`, `quantity`), `bookingMode`, hai phiên bản chính sách lấy **từ cookie**; `guest {fullName, email, phone, notes?}` đã chuẩn hóa. PMS lập dấu vân tay trên toàn bộ các trường này.

## 2. Trình duyệt và website

`POST`, JSON, cùng origin, ≤ 16 KB. Kiểu: `src/features/booking/checkout-model.ts`. Giao diện chỉ nhánh theo `status`.

| Cửa | Thân gửi |
| --- | --- |
| `/api/booking/attempt` | `{token, acknowledge?}` |
| `/api/booking/submit` | `{attemptId, locale, guest{fullName, email, phone, notes?}, consent: true}` |
| `/api/booking/status` | `{attemptId?, locale}` |

| `status` | HTTP | attempt | submit | status | Nghĩa |
| --- | --- | --- | --- | --- | --- |
| `ready` {attemptId} | 200 | ✓ | | | lần đặt sẵn sàng |
| `new-quote` {reason: `expired`\|`used`} | 200 | ✓ | ✓ | | cần báo giá mới |
| `previous-booked` | 200 | ✓ | ✓ | | lần trước đã thành công |
| `booked` {result} | 200 | | ✓ | ✓ | `confirmed`, `request-received`; ở `status` thêm `lifecycle`, `unverified` |
| `refused` {refusal} | 200 | | ✓ | ✓ | từ chối xác định |
| `pending` | 200 | ✓ | ✓ | ✓ (+attemptId) | đang xử lý |
| `unknown` | 200 | | ✓ | ✓ (+attemptId) | chưa rõ |
| `retryable` {attemptId} | 200 | | | ✓ | được gửi lại đúng nội dung |
| `exhausted` | 200 | | ✓ | ✓ (+attemptId) | hết lượt gửi lại |
| `not-booked` | 200 | | | ✓ | chắc chắn không có đặt phòng |
| `superseded`, `none` | 200 | | ✓ | ✓ | cookie thuộc lần khác, hoặc không có |
| `invalid` (submit: {fields, stay?}) | 400 | ✓ | ✓ | ✓ | đầu vào sai |
| `limited` {retryAfterSeconds} | 429 | ✓ | ✓ | ✓ | quá giới hạn (website hoặc PMS) |
| `closed` | 503 | | ✓ | | khách sạn tạm không nhận đặt |
| `unavailable` | 502; 403, 415, 413, 503 ở biên | ✓ | ✓ | ✓ | gián đoạn hoặc bị từ chối ở biên |

`result.confirmed`: `reference`, `total` (đã định dạng), `deposit`: `none` · `unknown` · `hidden` · `required` {`status` `AWAITING_DEPOSIT`\|`GRACE`\|`CANCEL_PENDING`, `amount`, `received?`, `outstanding?`, `deadlineAt`, `graceEndsAt`, `timeZone`, `transferReference?`, `recipient?`} · `paid` {`amount`, `received`} · `timed-out` {`amount`, `received`, `refund?`}. `result.request-received`: `reference`, `expiresAt?` (chỉ ở câu trả lời lúc gửi; UTC, xem P1). `result.lifecycle`: `status` `REJECTED`\|`EXPIRED`\|`CANCELLED`\|`CHECKED_IN`\|`CHECKED_OUT`\|`NO_SHOW`, `reference`, `total`, `deposit`. `result.unverified`: `reference?`.

`refusal.reason`: `quote-expired`, `quote-invalid`, `price-changed` {newTotal?}, `mode-changed` {mode?}, `policy-changed`, `deposit-changed`, `sold-out` {slug?}, `not-published` {slug?}, `capacity`, `stay-rule` {rule, limit}, `other`.

Không trường nào chứa khóa, `quoteId`, `roomTypeCode`, mã lỗi gốc, `message`, `requestId` hay lý do cấu hình của PMS.

## 3. Kết quả PMS → trả lời của `submit`

| Kết quả adapter | Trả lời | Ghi sổ (dùng lượt · có thể đã đặt) | Cookie |
| --- | --- | --- | --- |
| `confirmed`, `request-received` | `booked` | ✓ · ✓ | `booked` |
| `refused` | `refused` | ✓ · — | `refused` |
| `in-progress` | `pending` | — · ✓ | giữ |
| `key-conflict` | `unknown` | — · ✓ | giữ |
| `unknown` (quá hạn, `500`, sai dữ liệu) | `unknown` | ✓ · ✓ | giữ |
| `unavailable` (`BOOKING_UNAVAILABLE`) | `closed` | ✓ · — | giữ |
| `invalid-input` | `invalid` | — · — | giữ |
| `not-processed: rate-limited` | `limited` | — · — | giữ |
| `not-processed: configuration, payload-too-large, not-sent`; `invalid-request` | `unavailable` | — · — | giữ |

Bốn dòng cuối trả `unknown` khi một lần trước có thể đã đặt được hoặc sổ không đủ.

## 4. Giới hạn tần suất

| Cửa | Mỗi khách | Cả website | Lời gọi PMS tối đa/phút |
| --- | --- | --- | --- |
| attempt | 10/phút | 30/phút | 30 |
| submit | 5/phút, 20/giờ | 15/phút | 15 |
| status | 30/phút | 60/phút | 60 |

Cộng với tìm và báo giá (290): tối đa 395 trên trần 600 của PMS. Mỗi khách vẫn chịu 60/phút của PMS. Một instance (ADR 032).

## 5. PMS giả lập

`e2e/support/mock-pms/server.mjs`: kho idempotency cho submit và đối soát; thêm kịch bản `lost-response` (lưu kết quả rồi ngắt kết nối). Giả lập **không** kiểm hạn báo giá, lease hay giới hạn lượt của khóa; các ngữ nghĩa đó dựa trên đọc mã PMS và phải kiểm với PMS thật ở M4.

## 6. Phụ thuộc hợp đồng

Không blocker cho M1. Thiếu ở hợp đồng (không đổi trong M1): múi giờ khách sạn (P1), ngôn ngữ đặt phòng (P2), phát hiện đặt trùng giữa các khóa (L1). Chi tiết: [06 mục 5](06-reconciliation-and-open-questions.md#5-backlog-riêng-p1-p2-và-đề-xuất).

## 7. Cần kiểm với PMS thật (M4, M6)

Instant và Request; cọc (cần API đặt chính sách, tài khoản nhận và scheduler); mất phản hồi rồi đối soát; gửi trùng đồng thời (`REQUEST_IN_PROGRESS`); khóa trùng nội dung khác; báo giá hết hạn (`quote-ttl` ngắn trên instance tách riêng); đóng đặt phòng; giới hạn `429`; số điện thoại và email biên.

## 8. Đã kiểm với PMS thật Local (M4, M5)

2026-12-01, PMS `develop-v2` đang chạy ở Local, chế độ `INSTANT`, không đặt cọc. Hợp đồng không đổi.

| Điều | Kết quả |
| --- | --- |
| Gửi đặt phòng Instant | PO đặt `EX159DZ30A` (`R20261201-000001`): một đặt phòng, idempotency một lượt |
| Mất phản hồi rồi đối soát | `48MYYFRMVA` (`R20261201-000002`): PMS tạo đặt phòng, trình duyệt không nhận phản hồi; sau tải lại, đối soát bằng cùng khóa trả đúng mã; một lượt gửi, một đặt phòng; hỏi lại nhiều lần không tạo thêm |
| Email | `BOOKING_CONFIRMED` đã gửi (LOCAL chuyển về địa chỉ override) |

**Chưa kiểm với PMS thật:** Instant có cọc, Request, từ chối khi gửi (giá, chính sách, hết phòng, quy tắc), báo giá hết hạn, đóng đặt phòng, `429`, gửi trùng đồng thời, khóa trùng nội dung khác.

**Đọc mã, chưa kiểm chạy:** PMS tính trạng thái cọc tại thời điểm xác nhận và đối soát trả lại câu trả lời đã lưu, nên `result.confirmed.deposit.status` luôn là `AWAITING_DEPOSIT` với PMS `b86876f9` ([02 mục 11, L9](02-technical-design.md#11-giới-hạn-đã-biết-và-phương-án-tối-thiểu)). PO nghiệm thu 2026-12-01: Instant không cọc và khôi phục với PMS Local **Accepted**; Instant có cọc và Request **Pending Real PMS Acceptance** ([09 mục 3](09-acceptance-record.md#3-nghiệm-thu-tích-hợp-với-pms-thật)).

## 9. Trạng thái hiện tại (PMS-WEB-04)

Hợp đồng chính thức: `hotel/docs/specs/PMS-WEB-04/01-api-contract.md` (PMS, 2026-12-01; PO chấp nhận). Schema, 19 fixture và dòng manifest đã đưa vào [hợp đồng canonical](../../development/contracts/public-api-v1/README.md#trạng-thái-hiện-tại-của-đặt-phòng-pms-web-04-2026-12-01), giống từng byte với bản PMS giao. Bảng đề xuất trước đây của website ở mục này đã được hợp đồng chính thức thay.

`GET /bookings/status`, header `X-PMS-Service-Key` và `Idempotency-Key` (chỉ phía server; không URL, log hay trình duyệt). Adapter: `getBookingStatus`.

| PMS trả | Website |
| --- | --- |
| `PENDING_APPROVAL` | chờ khách sạn xác nhận; không tự suy hết hạn |
| `CONFIRMED` | màn đã xác nhận, tổng tiền hiện tại |
| `REJECTED`, `EXPIRED`, `CANCELLED`, `CHECKED_IN`, `CHECKED_OUT`, `NO_SHOW` | cùng khối giao diện, chữ của FE-08; tổng tiền chỉ ở đã nhận, đã trả phòng |
| `NOT_AVAILABLE`, mọi lỗi, giá trị ngoài schema | chưa xác minh được trạng thái hiện tại |

| `deposit.state` | Trang kết quả |
| --- | --- |
| `NO_TERMS`, `CLOSED` | không khối cọc, không kết luận gì (kể cả không nói "không yêu cầu đặt cọc") |
| `ZERO_DEPOSIT` | "Không yêu cầu đặt cọc" cạnh tổng tiền |
| `AWAITING_DEPOSIT`, `GRACE` | số yêu cầu, đã nhận, còn thiếu, hạn theo `timeZone`; tài khoản chỉ khi `CONFIRMED` và có `instruction`, thiếu thì mời liên hệ |
| `CANCEL_PENDING` | chờ hủy; không đưa tài khoản ra trình duyệt |
| `DEPOSIT_PAID` | đã đặt cọc, theo `state`, không so số tiền |
| `CANCELLED_DEPOSIT_TIMEOUT` | đã hủy do thiếu cọc; khoản hoàn đúng như PMS nêu |

Giới hạn truy cập: PMS trả `NOT_AVAILABLE` sau 48 giờ kể từ lần gửi; cookie của website không đổi (L10). Giới hạn tần suất website: [FE-07/02 mục 5.3](02-technical-design.md#53-status-trạng-thái-hiện-tại-pms-web-04-tối-đa-hai-lời-gọi); trần cả website 455 lời gọi đặt phòng và tìm phòng mỗi phút trong trường hợp xấu nhất.
