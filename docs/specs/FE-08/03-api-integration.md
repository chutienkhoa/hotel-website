# FE-08 — Hợp đồng API và đối chiếu PMS

**Ngày:** 2026-12-01 · M1 dùng nguyên bốn operation, không đổi hợp đồng. **Cách đối chiếu:** đọc schema canonical của repo này và mã PMS (`PublicManageBookingController`, `ManageBooking*Service`, `ManageBookingProperties`, `PublicApiSecurityConfig`, `DepositStateResolver`, mẫu email). **Không gọi API, không chạy PMS.**

Bộ tài liệu: [01](01-business-spec.md) · [02](02-technical-design.md) · **03** · [04](04-test-plan.md) · [05](05-tasks-and-readiness.md) · [06](06-reconciliation-and-open-questions.md) · [07](07-design-gate6-requirements.md) · [08 nghiệm thu](08-po-acceptance.md).

Nguồn máy đọc: [`public-api-v1`](../../development/contracts/public-api-v1/README.md). Đặc tả PMS: `docs/specs/BE-19`, `BE-20` ở repo PMS.

## 1. Operation

Mọi lời gọi: server website → PMS, `X-PMS-Service-Key`, kèm địa chỉ khách tin cậy. Mọi phản hồi `/manage-booking/**` mang `Cache-Control: no-store`, `X-Robots-Tag: noindex`, `X-Request-Id`.

| Operation | Header riêng | Request | Thành công | Lỗi |
| --- | --- | --- | --- | --- |
| `POST /manage-booking/lookup` | — | `{reference, email}` | `202 {"status":"ACCEPTED"}` | `400 INVALID_INPUT` (chỉ sai định dạng), `429` |
| `POST /manage-booking/exchange` | — | `{token}` | `200 {sessionToken, expiresAt}` | `410 MANAGE_TOKEN_INVALID`, `400`, `429` |
| `GET /manage-booking/detail` | `X-Manage-Session` | — | `200 {booking}` | `410`, `429` |
| `POST /manage-booking/cancel` | `X-Manage-Session`, `Idempotency-Key` | không thân | `200 {"outcome":"CANCELLED"}`; replay thêm header `Idempotency-Replayed: true` | `409 RESERVATION_NOT_CANCELLABLE` (`details.status`), `409 CANCELLATION_NOT_AVAILABLE`, `409 CANCELLATION_WINDOW_PASSED`, `409 IDEMPOTENCY_KEY_REUSED`, `409 REQUEST_IN_PROGRESS`, `410`, `400`, `429`, `500` |

Xác thực: khóa dịch vụ cho chuỗi công khai; phiên Manage Booking ủy quyền đúng một đặt phòng. `BOOKING_NOT_FOUND` có trong enum nhưng không operation nào sinh ra.

## 2. Quy tắc xác minh

| Mục | Giá trị (mặc định PMS, cấu hình được) |
| --- | --- |
| Mã | `public_reference`, `^[0-9A-HJKMNP-TV-Z]{10}$`, chữ hoa. Không phải `reservation_number` (`R…`) |
| Email | email liên hệ **của đặt phòng**, không phân biệt hoa thường; ≤ 254 ký tự |
| Đủ điều kiện | mọi đặt phòng có mã công khai, mọi trạng thái trừ `DRAFT`. Đặt phòng do nhân viên hoặc OTA tạo không có mã công khai nên không bao giờ khớp |
| Chống dò | cùng phản hồi, sàn thời gian 250 ms, lỗi phát liên kết vẫn trả `202` |
| Token liên kết | 256 bit, lưu băm, một lần, 15 phút |
| Phiên | 256 bit, lưu băm, 20 phút cố định |
| Giới hạn | lookup 5, exchange 10, cancel 10 mỗi phút mỗi địa chỉ; chung 60/phút/địa chỉ, 600/phút/khóa; 5 liên kết mỗi đặt phòng mỗi 24 giờ (quá trần vẫn `202`, không gửi) |
| Email liên kết | tới địa chỉ đã lưu; **tiếng Việt**; đường dẫn từ `hotel.outbox.email.manage-link-template` |

## 3. Hủy

Thứ tự PMS: phiên → khóa idempotency → replay câu trả lời đã lưu → khóa Reservation và Payment → đọc đồng hồ → nếu chính khách đã hủy thì `200` replay → quy tắc đủ điều kiện → hủy, audit, email.

- Vân tay idempotency gắn phiên: cùng khóa ở phiên khác ⇒ `IDEMPOTENCY_KEY_REUSED`.
- Từ chối xác định được lưu: cùng khóa luôn nhận lại lỗi cũ dù điều kiện đã đổi.
- Không có đối soát cho hủy. Phiên mới + khóa mới sau khi đã hủy vẫn `200`.

## 4. Dữ liệu chi tiết

`booking` bắt buộc đủ các trường; schema cấm trường lạ.

| Chỉ thị M0 nêu | Trường | Ghi chú |
| --- | --- | --- |
| Mã trực tuyến | `reference` | |
| Trạng thái | `status` (8 giá trị) | |
| Chế độ đặt | **không có** | `request != null` cho biết đã đi theo luồng Request |
| Thông tin khách | `guestName` (có thể `null`) | không email, điện thoại (BE-19 Q-1) |
| Ngày | `checkInDate`, `checkOutDate` | |
| Số đêm | **không có** | đếm từ hai ngày lịch |
| Người lớn, trẻ em | `adults`, `children` | |
| Loại phòng, số lượng | `rooms[{roomTypeCode?, roomTypeName, quantity}]` | `roomTypeCode` từ PMS-WEB-05, tùy chọn, không nullable; ghép với `GET /room-types` để có tên theo ngôn ngữ, slug, ảnh, sức chứa, diện tích |
| Giá từng đêm | **không có** | chỉ tổng |
| Tổng, tiền tệ | `totalAmount`, `currency` | tổng hiện hành của đặt phòng |
| Chính sách hủy | `cancellation{available, freeUntil, policyText}` | `freeUntil`, `policyText` `null` khi không có chính sách đã ghi nhận; `policyText` tiếng Việt |
| Yêu cầu đặc biệt | **không có** | |
| Booking Request | `request{expiresAt, decidedAt}` hoặc `null` | không lý do, không người quyết định |
| Cọc | `deposit` hoặc `null` | mục 5 |
| Hướng dẫn thanh toán | `deposit.instruction` | chỉ khi cọc còn mở |
| Hành động được phép | `cancellation.available` | hành động duy nhất |
| Múi giờ khách sạn | chỉ `deposit.timeZone` | thiếu khi không có khối cọc (P1) |

## 5. Cọc

`deposit`: `state`, `total`, `required`, `received` (chỉ tiền đã xác minh), `outstanding`, `depositDeadlineAt`, `graceEndsAt`, `timeZone`, `instruction{transferReference, recipient{bankName, accountNumber, accountHolder, branch?}}|null`, `cancellation{reason: "DEPOSIT_PAYMENT_TIMEOUT", refund{amount, status: PENDING|COMPLETED}|null}|null`.

| `state` | PMS suy ra | `instruction` |
| --- | --- | --- |
| `AWAITING_DEPOSIT` | trước hạn | có (có thể `null` nếu thiếu tài khoản) |
| `GRACE` | qua hạn, còn gia hạn | như trên |
| `CANCEL_PENDING` | qua gia hạn, chờ job hủy | PMS vẫn gửi; website ẩn |
| `DEPOSIT_PAID` | đủ cọc (gồm trường hợp từng đủ rồi bị giảm) | `null` |
| `CANCELLED_DEPOSIT_TIMEOUT` | job đã hủy | `null`; có `cancellation` |

Khác trang kết quả FE-07: `detail` **tính trạng thái tại thời điểm đọc**, nên `GRACE` và `CANCEL_PENDING` xuất hiện thật dù job chưa chạy (giải quyết giới hạn L-D1/Q7-6 về phía hiển thị). `deposit = null` gồm: không có điều khoản cọc, cọc bằng 0, mọi Request, hoặc cọc không còn ý nghĩa.

## 6. Cần kiểm với PMS thật (M4)

| ID | Kiểm |
| --- | --- |
| R8-01 | Mail tới được, liên kết mở đúng `/manage-booking`, fragment còn nguyên qua ứng dụng thư |
| R8-02 | Liên kết dùng lần hai, quá 15 phút: `410` |
| R8-03 | Phiên quá 20 phút: `410` |
| R8-04 | Chi tiết Instant không cọc (hai đặt phòng thử FE-07 nếu còn đủ điều kiện) |
| R8-05 | Chi tiết Request chờ duyệt, đã duyệt, từ chối, quá hạn chưa quét |
| R8-06 | Cọc: chờ, gia hạn, đã nhận, hủy do quá hạn |
| R8-07 | Hủy thành công, quá hạn, còn tiền đã nhận; email hủy |
| R8-08 | Hủy lặp và mất phản hồi: một lần hủy |
| R8-09 | `429` theo địa chỉ khách; header `no-store`, `noindex` |

## 7. Đề xuất thay đổi hợp đồng (không thực hiện ở M0)

| ID | Thay đổi PMS | Lý do | Mức |
| --- | --- | --- | --- |
| P1 | Múi giờ khách sạn trong `site-config` hoặc `detail` | viết đúng hạn hủy, hạn Request (Issue #9) | **Đã giải quyết ở hợp đồng bằng PMS-WEB-08 (2026-12-02):** `detail.booking.timeZone` tùy chọn; website đã nhận; chờ PO tích hợp LOCAL ([05 mục 6](05-tasks-and-readiness.md#6-task-p1-cho-phiên-pms)) |
| P2 | Ngôn ngữ email (lookup mang `locale`) | khách `/en` nhận email Việt | trước production (backlog sẵn) |
| B8-1 | Bản dịch `policyText`, tên loại phòng | F8-POL-1, ML-B4 | sau; tên loại phòng đang công bố đã có bản theo ngôn ngữ qua PMS-WEB-05 |
| B8-2 | Giá từng đêm trong `detail` | chỉ khi PO muốn (Q8-9) | tùy chọn |

Lưu ý thứ tự phát hành (G11): schema cấm trường lạ, nên thêm trường vào **trả lời** phải phát hành website nhận được trường mới **trước** PMS; thêm trường vào **yêu cầu** thì PMS trước.
