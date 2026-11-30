# FE-06 — API và dữ liệu PMS

**Ngày:** 2026-11-30 · **Trạng thái:** M0 · [Đặc tả](01-business-spec.md) · Nguồn: [hợp đồng canonical](../../development/contracts/public-api-v1/README.md), mã PMS `c0457cbf` (chỉ đọc)

**Không thêm hay đổi operation, trường, mã lỗi, migration.** Mọi lời gọi qua `@/lib/pms`, phía server.

## 1. Operation

| Operation | Adapter | Hạn | Đặc điểm |
| --- | --- | --- | --- |
| `GET /site-config` | `getSiteConfig` | 5 s | `bookingEnabled`, `bookingMode`, chính sách hủy theo ngôn ngữ |
| `GET /room-types` | `listRoomTypes` | 5 s | `roomTypeCode`, `slug`, tên, sức chứa, diện tích, ảnh bìa |
| `GET /room-types/{slug}` | `getRoomType` | 5 s | mô tả, tiện nghi |
| `POST /availability/search` | `searchAvailability` | 10 s | không ghi; `no-store` |
| `POST /quotes` | `createQuote` | 10 s | **ghi một báo giá**; `201`; không khóa chống trùng |

## 2. Tìm phòng

Request: `checkInDate`, `checkOutDate`, `adults` (1…20), `children` (0…20).
Response: `currency`, `roomTypes[{roomTypeCode, soldOut, availableQuantity, maxSelectable, nightlyBreakdown[{date, rate}], subtotal}]`.

Hành vi đã đọc ở `PublicAvailabilityService`:

| Điều | Hệ quả cho website |
| --- | --- |
| Kiểm ngày (không quá khứ theo múi giờ khách sạn; trả sau nhận; ≤ 366 đêm) và số khách trước | `INVALID_INPUT` kèm `fields` |
| Đặt phòng đóng hoặc thiếu điều kiện: `503 BOOKING_UNAVAILABLE` | không có giá khi đóng |
| Trả **mọi** loại phòng đủ điều kiện bán và định giá được, theo thứ tự website; **không lọc theo sức chứa** | loại 1 khách vẫn hiện khi tìm cho 2 khách |
| Loại không định giá được bị bỏ khỏi kết quả | không hiện, không gọi là hết phòng |
| `soldOut = free == 0`; `availableQuantity` = số phòng trống | |
| `maxSelectable` = nhỏ nhất của phòng trống, 20, và số phòng tối đa mỗi đặt phòng | dùng nguyên |
| Phòng bảo trì, ngừng sử dụng không tính; phòng bẩn hay đang có khách vẫn tính nếu không trùng ngày | không suy diễn thêm |
| Giá đêm = giá ngoại lệ của đêm, không có thì giá cơ bản; `subtotal` là một phòng | không nhân với số lượng |
| Quy tắc lưu trú tối thiểu, tối đa, đặt trước **không** áp ở tìm phòng | chỉ lộ khi báo giá |

## 3. Báo giá

Request: tiêu chí như trên và `rooms[{roomTypeCode, quantity 1…20}]`, mỗi loại một dòng.
Response `quote`: `quoteId`, `currency`, `total`, `bookingMode`, `cancellationPolicy{revision, freeCancellationHours, text}`, `deposit{policyRevision, type, percentage?, fixedAmount?, required, requiredAmount, currency, depositDeadlineHours, graceMinutes, text}`, `rooms[{roomTypeCode, quantity, nightlyBreakdown}]`, `expiresAt` (UTC).

Thứ tự kiểm ở `PublicQuoteWriter`: đặt phòng mở và có chính sách hủy → loại phòng được bán → sức chứa (`adults + children ≤ Σ sức chứa × số lượng`) → quy tắc lưu trú và số phòng → còn đủ phòng → định giá được.

| Điều | Chi tiết |
| --- | --- |
| Thời hạn | 15 phút (`quote-ttl`); PMS xóa sau hạn 48 giờ |
| Tồn phòng | báo giá không giữ, không khóa phòng |
| Chế độ | theo công tắc lúc báo giá; đổi giữa chừng thì submit nhận `MODE_CHANGED` |
| Đặt cọc | `REQUEST`: `required = false`, `requiredAmount = "0"`. `INSTANT`: tính theo chính sách hiện hành. Không có thông tin ngân hàng |
| Điều kiện cọc | thiếu tài khoản hay bộ tự hủy chỉ báo ở **submit** (`BOOKING_UNAVAILABLE`), báo giá vẫn thành công |
| Ngôn ngữ | không có tham số `locale`: chính sách hủy và cọc trả **bản tiếng Việt** |
| Tổng tiền | chỉ ở `total`; không có tổng theo dòng |
| Giá đổi | không có mã ở báo giá; `PRICE_CHANGED` thuộc submit (FE-07) |
| Không định giá được | `422 ROOM_TYPE_NOT_PUBLISHED` |

## 4. Ma trận lỗi

| Mã (HTTP) | Tìm | Báo giá | `details`, ghi chú | Website |
| --- | --- | --- | --- | --- |
| `INVALID_INPUT` (400) | ✓ | ✓ | `fields[{field, code}]`: `PAST_DATE`, `INVALID_RANGE`, `OUT_OF_RANGE`, `REQUIRED`, `INVALID_FORMAT`, `DUPLICATE` | lỗi cạnh trường |
| `BOOKING_UNAVAILABLE` (503) | ✓ | ✓ | `reason` bốn giá trị | một câu chung, liên hệ |
| `ROOM_TYPE_NOT_PUBLISHED` (422) | — | ✓ | không nêu loại | làm mới kết quả |
| `CAPACITY_EXCEEDED` (422) | — | ✓ | — | đổi phòng hoặc khách |
| `STAY_RULE_VIOLATION` (422) | — | ✓ | `rule`, `limit` | câu theo `rule` |
| `SOLD_OUT` (409) | — | ✓ | `roomTypeCode` → đổi sang slug | chỉ loại phòng, làm mới |
| `RATE_LIMITED` (429) | ✓ | ✓ | `Retry-After` | chờ rồi thử lại |
| `UNAUTHENTICATED`, `FORBIDDEN`, `PAYLOAD_TOO_LARGE` | ✓ | ✓ | lỗi cấu hình hoặc lập trình | gián đoạn; log vận hành |
| `INTERNAL_ERROR` (500), transport, sai schema | ✓ | ✓ | | gián đoạn hoặc "chưa lấy được báo giá" |

`QUOTE_EXPIRED`, `QUOTE_INVALID`, `PRICE_CHANGED`, `MODE_CHANGED`, `POLICY_CHANGED`, `DEPOSIT_POLICY_CHANGED` chỉ phát sinh khi gửi đặt phòng (FE-07).

## 5. Ngân sách lời gọi

PMS: **60 lời gọi/phút mỗi địa chỉ** và **600/phút toàn website**. Website chưa chuyển tiếp IP khách nên mọi khách chung 60 (OPS-2). `N` = số loại phòng (Local: 5). Ước tính, chưa đo, chưa gồm ảnh.

| Thao tác | Lời gọi | N = 5 |
| --- | --- | --- |
| Trang kết quả, đủ thông tin (Q6-04 A) | site + search + list + N chi tiết | 8 |
| Trang kết quả, chỉ danh sách (Q6-04 B) | site + search + list | 3 |
| Báo giá | list + quote (+ site khi `/en`) | 2–3 |
| Khối chi tiết | search (site, chi tiết đã đọc khi tải trang) | 1 |

Với phương án A, khoảng **7 lượt tìm mỗi phút cho toàn website** đã chạm hạn. Đây là lý do Q6-05.

## 6. Khoảng trống của hợp đồng (không đề xuất đổi trong FE-06)

| Thiếu | Ảnh hưởng | Cách xử lý |
| --- | --- | --- |
| Múi giờ khách sạn | ô ngày không biết "hôm nay" | Q6-07 |
| Quy tắc lưu trú trước khi báo giá | không chặn sớm được | Q6-09 |
| `locale` cho báo giá | điều khoản tiếng Việt ở `/en` | Q6-13; ML-B2, ML-B4 |
| Tổng theo dòng, tổng giỏ ở tìm phòng | không hiện tổng trước báo giá | BR6-07 |
| Thuế, phí | không nói gì | BR6-13 |
| Chính sách hủy ngoài 24/48/72 | không xảy ra khi đặt phòng đang mở (PD-3) | B5-8, FE-07 |

## 7. Dữ liệu hiện có

**Local** (đọc chỉ đọc, 2026-11-30; không gọi `availability` hay `quotes`):

| Mục | Hiện trạng |
| --- | --- |
| Loại phòng bán trên website | 5, đều công bố: đơn (1), đôi (2), ba (3), hai giường (2), gia đình (4); giá cơ bản 1.000.000–1.500.000 VND |
| Phòng | 24 phòng đang dùng, trong đó 1 bảo trì |
| Giá theo đêm | đơn tới 2026-11-30, đôi tới 2026-12-08; loại khác chỉ giá cơ bản |
| Đặt phòng website | mở, `INSTANT`; tối thiểu 1 đêm, không giới hạn khác; nguồn `HOTEL_WEBSITE` hoạt động |
| Đặt cọc | phiên bản 1, `NONE` |
| Báo giá đã tạo | chưa có |

**Staging** (chỉ đọc cùng ngày): công tắc đặt phòng mở, `INSTANT`, nguồn sẵn sàng. Không kiểm giá, tồn, đặt cọc hay Public API.

**Cần cho nghiệm thu** (Q6-18, nhập qua PMS Admin): giá đêm khác nhau trong khoảng ngày thử; một loại phòng hết chỗ trong một khoảng ngày (đặt phòng mẫu của nhân viên hoặc chặn phòng); tùy chọn một chính sách cọc để thấy khối đặt cọc, sau đó trả về.

## 8. Đã đối chiếu ở M0

Đọc schema và fixture canonical của tìm phòng, báo giá, gửi đặt phòng, lỗi; mã PMS: controller, service, reader tồn phòng, tính giá, quy tắc lưu trú, sức chứa, gate, hạn mức, đặt cọc. **Chưa chạy** API thật; hành vi ở mục 2, 3 phải xác nhận bằng PMS Local khi triển khai.
