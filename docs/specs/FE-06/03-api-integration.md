# FE-06 — API, dữ liệu PMS và ngân sách lời gọi

**Ngày:** 2026-11-30 · **Trạng thái:** M0 · [Đặc tả](01-business-spec.md) · Nguồn: [hợp đồng canonical](../../development/contracts/public-api-v1/README.md), mã PMS `c0457cbf` (chỉ đọc), API Local, bản build production của website `abcda33`

**Không thêm hay đổi operation, trường, mã lỗi, migration, hạn mức PMS.** Mọi lời gọi qua `@/lib/pms`, phía server.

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

| Điều (mã `PublicAvailabilityService`) | Hệ quả cho website |
| --- | --- |
| Kiểm ngày (không quá khứ theo giờ khách sạn; trả sau nhận; ≤ 366 đêm) và số khách trước | `INVALID_INPUT` kèm `fields` |
| Đặt phòng đóng hoặc thiếu điều kiện: `503 BOOKING_UNAVAILABLE` | không có giá khi đóng |
| Trả **mọi** loại phòng đủ điều kiện bán và định giá được, theo thứ tự website; **không lọc theo sức chứa** | loại 1 khách vẫn hiện khi tìm cho 2 khách |
| Loại không định giá được bị bỏ khỏi kết quả | không hiện, không gọi là hết phòng |
| `soldOut = free == 0`; `availableQuantity` = số phòng trống | |
| `maxSelectable` = nhỏ nhất của phòng trống, 20, số phòng tối đa mỗi đặt phòng | dùng nguyên |
| Phòng bảo trì, ngừng sử dụng không tính; phòng bẩn hay đang có khách vẫn tính nếu không trùng ngày | không suy diễn thêm |
| Giá đêm = giá ngoại lệ của đêm, không có thì giá cơ bản; `subtotal` là một phòng | không nhân với số lượng |
| Không có trường giá trung bình đêm | thẻ phòng tự chia `subtotal` cho số đêm, chỉ để hiển thị ([02 mục 13](02-technical-design.md#13-giá-trung-bình-đêm-ở-thẻ-phòng-po-2026-12-01)) |
| Quy tắc lưu trú không áp ở tìm phòng | chỉ lộ khi báo giá |

## 3. Báo giá

Request: tiêu chí như trên và `rooms[{roomTypeCode, quantity 1…20}]`, mỗi loại một dòng.
Response `quote`: `quoteId`, `currency`, `total`, `bookingMode`, `cancellationPolicy{revision, freeCancellationHours, text}`, `deposit{policyRevision, type, percentage?, fixedAmount?, required, requiredAmount, currency, depositDeadlineHours, graceMinutes, text}`, `rooms[{roomTypeCode, quantity, nightlyBreakdown}]`, `expiresAt` (UTC).

Thứ tự kiểm (`PublicQuoteWriter`): đặt phòng mở và có chính sách hủy → loại phòng được bán → sức chứa (`adults + children ≤ Σ sức chứa × số lượng`) → quy tắc lưu trú và số phòng → còn đủ phòng → định giá được.

| Điều | Chi tiết |
| --- | --- |
| Thời hạn | 15 phút (`quote-ttl`); PMS xóa sau hạn 48 giờ |
| Tồn phòng | không giữ, không khóa phòng |
| Chế độ | theo công tắc lúc báo giá; đổi giữa chừng thì gửi đặt phòng nhận `MODE_CHANGED` |
| Đặt cọc | `REQUEST`: `required = false`, `requiredAmount = "0"`. `INSTANT`: theo chính sách hiện hành. Không thông tin ngân hàng |
| Điều kiện cọc | thiếu tài khoản hay bộ tự hủy chỉ báo ở **gửi đặt phòng** (`BOOKING_UNAVAILABLE`) |
| Ngôn ngữ | không có `locale`: chính sách hủy và cọc trả **bản tiếng Việt** |
| Tổng tiền | chỉ ở `total`; không tổng theo dòng |
| Giá đổi | không có mã ở báo giá; `PRICE_CHANGED` thuộc FE-07 |
| Không định giá được | `422 ROOM_TYPE_NOT_PUBLISHED` |

### Ma trận lỗi

| Mã (HTTP) | Tìm | Báo giá | `details` | Website |
| --- | --- | --- | --- | --- |
| `INVALID_INPUT` (400) | ✓ | ✓ | `fields[{field, code}]`: `PAST_DATE`, `INVALID_RANGE`, `OUT_OF_RANGE`, `REQUIRED`, `INVALID_FORMAT`, `DUPLICATE` | lỗi cạnh trường |
| `BOOKING_UNAVAILABLE` (503) | ✓ | ✓ | `reason` bốn giá trị | một câu chung, liên hệ |
| `ROOM_TYPE_NOT_PUBLISHED` (422) | — | ✓ | không nêu loại | làm mới kết quả |
| `CAPACITY_EXCEEDED` (422) | — | ✓ | — | đổi phòng hoặc khách |
| `STAY_RULE_VIOLATION` (422) | — | ✓ | `rule`, `limit` | câu theo `rule` |
| `SOLD_OUT` (409) | — | ✓ | `roomTypeCode` → đổi sang slug | nêu loại phòng, làm mới |
| `RATE_LIMITED` (429) | ✓ | ✓ | `Retry-After` | chờ rồi thử lại |
| `UNAUTHENTICATED`, `FORBIDDEN`, `PAYLOAD_TOO_LARGE` | ✓ | ✓ | | gián đoạn; log vận hành |
| `INTERNAL_ERROR` (500), transport, sai schema | ✓ | ✓ | | gián đoạn hoặc "chưa lấy được báo giá" |

`QUOTE_EXPIRED`, `QUOTE_INVALID`, `PRICE_CHANGED`, `MODE_CHANGED`, `POLICY_CHANGED`, `DEPOSIT_POLICY_CHANGED` chỉ phát sinh khi gửi đặt phòng (FE-07).

## 4. Điều kiện đặt phòng biết được trước báo giá

| Điều kiện | Public API hiện có | Dùng |
| --- | --- | --- |
| Đặt phòng mở, chế độ đặt, chính sách hủy | `site-config` | báo sớm |
| Giới hạn ngày, số khách | hợp đồng; lỗi của `availability` | báo khi nhập |
| Sức chứa từng loại | danh sách phòng | hiện, không chặn |
| Số phòng chọn được (đã gồm số phòng tối đa mỗi đặt phòng và 20) | `availability.maxSelectable` | giới hạn bộ đếm |
| **Số đêm tối thiểu, tối đa; thời gian đặt trước; số phòng tối đa** (dạng quy tắc) | **không có**; chỉ API quản trị `/api/website-settings/booking-rules`, website không được dùng | chỉ biết khi báo giá trả `STAY_RULE_VIOLATION` |

PO quyết (R-4) **giữ nguyên hợp đồng**: PMS kiểm khi tạo báo giá, website nêu rõ kết quả. Thêm trường vào Public API là backlog B6-1 (cần cập nhật schema canonical và website theo đúng thứ tự).

## 5. Phân loại dữ liệu và cache

| Loại | Dữ liệu | Hợp đồng | Website làm |
| --- | --- | --- | --- |
| Tĩnh | giao diện, phông, ảnh của instance | — | phục vụ từ website, 0 lời gọi PMS |
| Bất biến theo URL | ảnh phòng, thư viện qua route của website (đổi ảnh thì đổi URL) | ảnh có bộ đếm riêng | cache lâu ở trình duyệt như hiện tại |
| Công bố, ít đổi | `site-config`, danh sách và chi tiết phòng, `website-content` | `private, no-cache` + `ETag` | giữ như hiện tại: gửi `If-None-Match` (đỡ băng thông, **vẫn tính một lời gọi**); khử trùng lặp trong một lần render; tại trang kết quả dùng lại thông tin phòng đã đọc khi mở trang |
| Giao dịch | `availability`, `quotes` | `no-store` | **không cache**, mỗi lần hỏi PMS |

**Không đề xuất** cache theo thời gian hay gộp lời gọi giữa các request cho dữ liệu công bố: trái `no-cache` và quyết định PO-4 (không hiển thị dữ liệu cũ). Muốn giảm hơn nữa phải đổi hợp đồng PMS.

## 6. Ngân sách lời gọi

### Đo được trên website hiện tại

Bản build production trỏ PMS Local, 5 loại phòng, 2026-11-30; đếm theo log `pms_call`.

| Thao tác | Lời gọi dữ liệu | Thành phần | Ảnh |
| --- | --- | --- | --- |
| Mở trang chủ (lần đầu) | **6** | site 1, nội dung 1, danh sách 1, chi tiết 3 | 7 |
| Tải lại trang chủ | 6 (cả 6 trả `304`) | | 0 |
| Mở danh mục | **7** (tải lại: 7) | site 1, danh sách 1, chi tiết 5 | 2 |
| Mở chi tiết phòng | **3** (tải lại: 3) | site, chi tiết, danh sách | 9 |
| Chuyển trang trong website: chủ → danh mục | 7 | | 0 |
| Danh mục → chi tiết | 3 | | 5 |
| Đổi ngôn ngữ ở chi tiết | 3 (`200`) | | 0 |
| Back | 0 | | 0 |

Số ảnh phụ thuộc bộ đệm trình duyệt ở thời điểm đo.

### Thiết kế FE-06

Đo trên PMS Local 2026-12-01, cột B đúng ở mọi dòng đã đo ([04 mục 7](04-test-plan.md#7-kết-quả-fe-062068-2026-12-01)).

A: dựng lại ở server mỗi lần tìm (không chọn). B: **tìm tại chỗ**, PO chấp nhận (R-3, [02 mục 4](02-technical-design.md#4-tìm-tại-chỗ)). N = 5.

| Thao tác | A | B | Thành phần của B |
| --- | --- | --- | --- |
| Mở trang chủ, danh mục, chi tiết | 6 · 7 · 3 | 6 · 7 · 3 | thanh tìm không gọi PMS |
| Tìm từ trang khác (mở trang kết quả) | 8 | 8 | site, danh sách, tìm, 5 chi tiết |
| Đổi ngày hoặc số khách ở kết quả | 8 | **2** | tìm, danh sách |
| Chọn, đổi số lượng, bỏ phòng | 0 | 0 | không gọi báo giá |
| Tạo báo giá (`vi` · `en`) | 2 · 3 | 2 · 3 | danh sách, báo giá (+ site `en`) |
| Lấy báo giá mới | 2 · 3 | 2 · 3 | như trên |
| Giá đổi hoặc hết phòng khi báo giá | +8 | +2 | tìm lại một lần |
| Kiểm tra ở chi tiết phòng | 2 | 2 | tìm, danh sách |
| Back, Forward ở kết quả | 0–8 | 2 | |
| Đổi ngôn ngữ ở kết quả | 8 | 8 | |

PO giữ đầy đủ thông tin phòng, nên mở trang kết quả tốn 8.

### Một lượt của khách

| Kịch bản (`vi`) | A | B |
| --- | --- | --- |
| Ngắn: trang chủ → tìm → báo giá | 16 | 16 |
| Điển hình: trang chủ → tìm → đổi tiêu chí 2 lần → xem 1 chi tiết → Back → báo giá → lấy lại 1 lần | 37–45 | **27** |
| Xem nhiều: điển hình + mở danh mục | 44–52 | 34 |

## 7. Giới hạn 60 lời gọi/phút và phân chia FE-06, FE-09

Cấu hình PMS đã đọc: **60/phút mỗi địa chỉ khách** cho lời gọi dữ liệu; ảnh **300/phút mỗi địa chỉ**; **600/phút cho cả khóa dịch vụ**, tính cả ảnh. Tìm phòng và báo giá không có hạn mức riêng.

**Vấn đề:** website chưa gửi địa chỉ khách, nên cả website chung 60/phút, khoảng **2 lượt điển hình mỗi phút**. Đủ để phát triển, không đủ để phát hành.

**Đánh giá:** 60/phút **cho mỗi khách** là đủ (một lượt điển hình 27). Không tăng hạn mức. Khi PMS phân biệt được khách, trần là 600/phút: khoảng **22 lượt điển hình/phút** không tính ảnh, khoảng **13** khi khách mới tải thêm khoảng 18 ảnh. Đây là ước lượng; chưa có số liệu lưu lượng, kiểm ở FE-10, FE-11. FE-06.1 đã xác nhận trên chuỗi cô lập rằng mỗi khách có bộ đếm riêng và trần 600 hoạt động ([04 mục 6](04-test-plan.md#6-kết-quả-fe-061-2026-11-30)).

| FE-06 | FE-09 (kiểm ở FE-11) |
| --- | --- |
| tìm tại chỗ; báo giá chỉ khi bấm; không tự gọi lại | CSP, chống bot, theo dõi `429` |
| **06.1:** địa chỉ khách tin cậy, giới hạn theo khách cho tìm và báo giá, trần hệ thống, cấu hình Local và Staging, kiểm nhiều khách ([08](08-client-ip-and-rate-limit.md)) | giới hạn liên hệ theo khách, giới hạn nhiều instance, hardening còn lại |

## 8. Đã kiểm trên API Local (2026-11-30)

Gọi trực tiếp, khóa dịch vụ chỉ nạp vào tiến trình, không in. **Tạo 3 báo giá thử**; không đặt phòng (số reservation giữ 125), không đổi giá, loại phòng hay cấu hình.

| Gọi | Kết quả |
| --- | --- |
| Tìm 30/11 → 01/12 | `200`, ≈ 194 ms; còn trống đơn 3, đôi 6, ba 3, hai giường 1, gia đình 3 |
| Tìm 01 → 04/12 | đôi: đêm 1.000.000 / 1.200.000 / 1.200.000, tổng 3.400.000, còn 6; đơn 3.000.000 (5); ba 3.900.000 (4); hai giường 3.600.000 (4); gia đình 4.500.000 (3) |
| Tìm 30 đêm | `200`, 6,5 KB, 158 ms |
| Ngày đã qua · trùng ngày · 21 người lớn | `400 INVALID_INPUT`: `PAST_DATE` · `INVALID_RANGE` · `OUT_OF_RANGE` |
| 6 + 2 khách | vẫn trả đủ 5 loại |
| Báo giá đôi 1 + gia đình 1, 01 → 04/12, 4 + 1 khách | `total` 7.900.000, `INSTANT`; chính sách hủy phiên bản 2, ba dòng tiếng Việt; cọc `NONE`, `required: false`; hạn ≈ 899 giây |
| Báo giá lại cùng nội dung | mã báo giá mới |
| Quá sức chứa · vượt tồn · mã lạ | `422 CAPACITY_EXCEEDED` · `409 SOLD_OUT` kèm `roomTypeCode` · `422 ROOM_TYPE_NOT_PUBLISHED` |
| Header | `POST`: `no-store`; danh sách phòng: `private, no-cache` |

**Chưa kiểm trên PMS thật:** `STAY_RULE_VIOLATION` (quy tắc đang mặc định), chế độ `REQUEST`, đặt cọc khác `NONE`, đặt phòng đóng, `429`. Các nhánh này kiểm bằng PMS giả lập; kiểm thật cần PO đổi cấu hình thử.

## 9. Dữ liệu

| Local | Hiện trạng |
| --- | --- |
| Loại phòng bán trên website | 5: đơn (1 khách, 18 m²), đôi (2, 24), ba (3, 32), hai giường (2, 26), gia đình (4, 36) |
| Giá khác theo đêm | có ở khoảng đầu tháng 12 cho phòng đôi |
| Hết phòng trọn một loại | **chưa có** khoảng ngày nào đã biết; cần PO tạo qua PMS Admin (Q6-18) |
| Đặt phòng website | mở, `INSTANT`; tối thiểu 1 đêm; cọc `NONE` |

Staging (chỉ đọc, 2026-11-30): công tắc đặt phòng mở, `INSTANT`; không kiểm giá, tồn hay Public API.

## 10. Khoảng trống của hợp đồng (không đổi trong FE-06)

| Thiếu | Cách xử lý |
| --- | --- |
| Múi giờ khách sạn | website chặn lỏng, PMS quyết |
| Quy tắc lưu trú trước báo giá | mục 4, R-4 |
| `locale` cho báo giá | dự phòng tiếng Việt (ML-B2, ML-B4) |
| Tổng theo dòng, tổng lựa chọn ở tìm phòng | không hiện tổng trước báo giá |
| Thuế, phí | không nói |
| Chính sách hủy ngoài 24/48/72 | không xảy ra khi đặt phòng mở (PD-3); B5-8, FE-07 |
