# FE-06 — Tìm phòng, phòng trống và báo giá: đặc tả nghiệp vụ và thiết kế trang (M0)

**Ngày:** 2026-11-30 · **Người soạn:** Claude Code · **Issue:** `hotel-website#7` (đang mở), cha `hotel-system#30` · **Phụ thuộc:** FE-02, FE-05
**Trạng thái: M0, chờ PO.** Chưa viết mã. Chưa có bản chấp nhận **Cổng 4**. Đặc tả viết theo phương án đề xuất của [bảng câu hỏi](06-reconciliation-and-open-questions.md#3-câu-hỏi-cần-po-quyết-định) (Q6-01…Q6-18); PO chọn khác thì sửa trước khi triển khai.
**Căn cứ mã:** website `develop` `c9f18ff` cộng thay đổi chưa commit của FE-05 Policies; PMS `develop-v2` `c0457cbf` (chỉ đọc).

Bộ tài liệu: **01** · [02 thiết kế kỹ thuật](02-technical-design.md) · [03 API](03-api-integration.md) · [04 kiểm thử](04-test-plan.md) · [05 nhóm việc](05-tasks-and-readiness.md) · [06 đối chiếu và câu hỏi](06-reconciliation-and-open-questions.md).

## 1. Nguồn

[client-specs](../client-specs.md) mục 5, 6, 7; AC-04…09, AC-19; [WEB-03, 04, 07, 09, 10](../../requirements/acceptance-criteria.md); ADR [002](../../decisions/002-shared-booking-engine.md), [003](../../decisions/003-pms-booking-authority.md), [005](../../decisions/005-nightly-pricing-snapshot.md), [006](../../decisions/006-public-occupancy-capacity.md), [009](../../decisions/009-hotel-time-zone.md), [014](../../decisions/014-po02-booking-request-price-guarantee.md), [017](../../decisions/017-nightly-pricing-flat-and-daily-modes.md), [019](../../decisions/019-website-visual-baseline-and-staged-mockup-gates.md), [021](../../decisions/021-single-menu-font.md), [027](../../decisions/027-photo-banner-standard.md); [GOV-05/01](../GOV-05/01-mockup-inventory.md), [02](../GOV-05/02-business-and-contract-reconciliation.md); [hợp đồng canonical](../../development/contracts/public-api-v1/README.md); Issue #7 (đọc 2026-11-30).

| Mockup | Tệp (`docs/designs/mockups/PMS-0034-…`) | SHA-256 | Dùng cho |
| --- | --- | --- | --- |
| M02 | `room-search-approved.png` | `6398465246cedc91f786ac508925a275fa3d25e59a2f36c1f39bf23dbed5c842` | kết quả tìm phòng |
| M03 | `room-detail-approved.png` | `7e8583492956fd86c0ddf89b82b8b12ce040f64f21ad6944c88cfc619de5645f` | khối "Check Your Stay" |
| M01 | `homepage-approved.png` | `f5bfa7a63575e304c86a3f8c3ee0230b49d17c72b74fde9fe45589a76eab8f36` | thanh tìm phòng trang chủ |
| M04 | `booking-information-approved.png` | `a9c7b305c46727e396c80afbd6e41115ea88360f4af7b1fc0d515067a8b9d5ba` | chỉ để chuẩn bị bàn giao FE-07 |

Không tệp nào bị sửa.

## 2. Mục tiêu và phạm vi

Khách chọn ngày và số khách, xem loại phòng còn trống và giá do PMS trả, chọn một hay nhiều loại phòng kèm số lượng, nhận **báo giá** của PMS gồm tổng tiền, giá từng đêm, chế độ đặt, chính sách hủy và đặt cọc.

| Trong FE-06 | Ngoài FE-06 |
| --- | --- |
| Bật tìm phòng ở trang chủ, danh mục, chi tiết phòng | Thông tin khách, xem lại, gửi đặt phòng, kết quả (**FE-07**) |
| Kết quả theo ngày, hết phòng, giỏ nhiều loại phòng | Hướng dẫn chuyển khoản, trạng thái cọc (PAY-F1) |
| Báo giá, hết hạn, lỗi nghiệp vụ, PMS gián đoạn | Manage Booking, hủy (FE-08) |
| Dữ liệu bàn giao cho FE-07 | Địa chỉ khách tin cậy, CSP (FE-09, Q6-05) |
| VI và EN, responsive, accessibility | Mọi thay đổi PMS, hợp đồng, database, mockup |

## 3. Luồng

```text
Trang chủ ─┐
Danh mục ──┼─ chọn ngày, khách ─▶ /rooms?checkIn&checkOut&adults&children
Chi tiết ──┘   (chi tiết: tìm ngay trong khối)        │ PMS: availability/search
                                                      ▼
                           chọn loại phòng × số lượng (giỏ)
                                                      │ "Xem tổng giá" → PMS: quotes
                                                      ▼
                           báo giá (15 phút) ─▶ [FE-07: thông tin khách]
```

## 4. Quy tắc nghiệp vụ

| ID | Quy tắc | Nguồn |
| --- | --- | --- |
| BR6-01 | Giá, tổng, tiền tệ, tồn phòng, chế độ, điều khoản lấy nguyên từ PMS. Website **không** cộng, nhân hay lấy trung bình giá, không suy ra tình trạng phòng | ADR 003, 017 |
| BR6-02 | Ngày lưu trú là ngày lịch `YYYY-MM-DD`; không đổi theo múi giờ trình duyệt. Nhận phòng trước trả phòng; người lớn 1…20, trẻ em 0…20 | ADR 009; hợp đồng |
| BR6-03 | Một nguồn tiêu chí hiện hành. Đổi tiêu chí hoặc giỏ thì kết quả, báo giá cũ **không còn hiệu lực**; phản hồi cũ đến sau bị bỏ | Issue #7, WEB-04 |
| BR6-04 | **Hết phòng** (PMS trả `soldOut`) khác **lỗi tải**. Loại phòng PMS không trả trong kết quả thì không hiện và không gắn nhãn hết phòng | AC-04 |
| BR6-05 | Số lượng mỗi loại từ 0 tới `maxSelectable` | hợp đồng |
| BR6-06 | Sức chứa do PMS quyết khi báo giá, tính cả người lớn và trẻ em trên cả giỏ | ADR 006 |
| BR6-07 | Giá ở kết quả tìm là **giá tham khảo** cho một phòng cả kỳ; tổng giỏ chỉ có từ báo giá | Issue #7 Round 3 |
| BR6-08 | Báo giá **không giữ phòng**. Hết hạn thì không dùng được; lấy báo giá mới là thao tác của khách | hợp đồng; client-specs 6 |
| BR6-09 | Báo giá đúng tiêu chí và giỏ đang hiển thị mới cho đi tiếp | Issue #7 |
| BR6-10 | Đặt phòng đóng (`bookingEnabled = false` hoặc `BOOKING_UNAVAILABLE`): không hiện giá, có cách liên hệ | U-6 |
| BR6-11 | Chế độ `REQUEST`: không trình bày cọc như khoản phải trả; không câu nào hứa đã giữ hay xác nhận phòng | ADR 004; BE-18 |
| BR6-12 | Không thu dữ liệu cá nhân ở FE-06; URL chỉ có ngày, số khách, slug và số lượng | bảo mật |
| BR6-13 | Không nói về thuế, phí đã gồm hay chưa (hợp đồng không có trường) | client-specs 6 |

## 5. Màn hình

Số đo theo khung 1440. Phần mockup không vẽ là **thiết kế mới cần PO duyệt** (Q6-01); sai khác ở [06 mục 2](06-reconciliation-and-open-questions.md#2-sổ-sai-khác-chờ-duyệt).

### S1 — Thanh tìm phòng (trang chủ, `/rooms`)

Hình thức đang có (M01, M02), nay hoạt động: ngày nhận, ngày trả (ô ngày của trình duyệt, Q6-06), khách (mở ra hai ô người lớn, trẻ em), nút "Tìm phòng". Không điền sẵn ngày; 2 người lớn, 0 trẻ em (Q6-08). Lỗi hiện cạnh ô, focus tới ô lỗi đầu. Gửi thì chuyển tới `/rooms?…` (client-side). Đóng đặt phòng: ô vô hiệu, thông báo và liên hệ (Q6-17).

### S2 — `/rooms` khi chưa có tiêu chí

Giữ nguyên danh mục đã nghiệm thu (lưới thẻ, không giá). Chỉ thanh tìm phòng thành hoạt động (Q6-02).

### S3 — `/rooms` có tiêu chí: kết quả (M02)

```text
Sơ đồ chữ 1440, không phải mockup
[header][banner "rooms"]
        ┌──── thanh tìm phòng, đã điền tiêu chí ────┐
┌ Lựa chọn của bạn ─┐  {n} loại phòng · 3 đêm, 20/09 – 23/09, 2 khách
│ (thay cột lọc)    │  ┌ ảnh │ Tên · 2 khách · 24 m²      │ Cả kỳ, 1 phòng    ┐
│ Phòng đôi × 1  −+ │  │     │ mô tả ngắn · tiện nghi     │ 3.300.000 ₫       │
│ Phòng gia đình×1  │  │     │ Xem chi tiết               │ Giá từng đêm ▾    │
│ [Xem tổng giá]    │  └─────┴────────────────────────────┤ Còn phòng  [− 1 +]┘
│ ── sau báo giá ── │  ┌ … loại hết phòng: nhãn "Hết phòng cho ngày đã chọn"│
│ Tổng tiền         │
│ giá từng đêm ▾    │
│ Chính sách hủy    │
│ Đặt cọc           │
│ Hiệu lực: 14 phút │
│ [Liên hệ khách sạn]│
└───────────────────┘
```

| Khối | Dữ liệu | Quy tắc |
| --- | --- | --- |
| Tóm tắt tiêu chí | URL; số đêm = số dòng `nightlyBreakdown` | |
| Hàng phòng | tên, ảnh bìa, sức chứa, diện tích (danh sách phòng); mô tả ngắn, tiện nghi (chi tiết) (Q6-04) | thứ tự theo PMS |
| Giá | `subtotal` (một phòng, cả kỳ) và bảng giá từng đêm mở rộng được | không "/ đêm" trung bình |
| Tình trạng | "Còn phòng" hoặc "Hết phòng cho ngày đã chọn" | không nêu số phòng còn (Q6-11) |
| Số lượng | 0…`maxSelectable` | `maxSelectable = 0`: không có bộ chọn |
| Lựa chọn của bạn | tên × số lượng, bỏ từng dòng; nút "Xem tổng giá" khi giỏ có phòng | không cộng tiền |

Không bộ lọc, không sắp xếp (Q6-03).

**Responsive:** ≥ 1280 hai cột (≈ 290 : còn lại); 768–1279 một cột, "Lựa chọn của bạn" nằm dưới danh sách và có thanh tóm tắt dính đáy khi giỏ có phòng; < 768 như trên, hàng phòng xếp dọc, ảnh trên.

### S4 — Báo giá (trong "Lựa chọn của bạn")

| Khối | Dữ liệu |
| --- | --- |
| Từng loại | tên × `quantity`; giá từng đêm **cho một phòng** |
| Tổng tiền | `total`, `currency` |
| Chế độ | Instant: "Xác nhận ngay khi đặt". Request: "Yêu cầu chờ khách sạn duyệt" |
| Chính sách hủy | `cancellationPolicy.text` nguyên văn, liên kết `/cancellation-policy` (Q6-13) |
| Đặt cọc | `deposit.text`; khi `required`: số tiền `requiredAmount` và hạn `depositDeadlineHours` giờ. Chưa hiện thông tin ngân hàng (chỉ có sau khi đặt) |
| Hiệu lực | đếm ngược phút; "Báo giá chưa giữ phòng" (Q6-12) |
| Hành động | trước FE-07: "Liên hệ khách sạn để hoàn tất đặt phòng" (Q6-15) |
| Giá đổi so với lúc tìm | thông báo "Giá đã cập nhật", hiện giá của báo giá |

### S5 — Khối "Check Your Stay" (chi tiết phòng, M03; Q6-14)

Chọn ngày, khách → "Xem phòng trống" tìm ngay trong khối: "Còn phòng" hoặc "Hết phòng", giá từng đêm và `subtotal` của đúng loại phòng đó, nút "Chọn phòng này" chuyển sang S3 với loại phòng đã chọn số lượng 1. Loại phòng không có trong kết quả: "Chưa xem được giá cho phòng này, vui lòng liên hệ khách sạn". Giữ liên kết "Liên hệ khách sạn".

### S6 — Nút "Đặt phòng" ở header (Q6-16)

Khi đặt phòng mở, trỏ tới `/rooms` thay vì `/booking`.

## 6. Trạng thái

| Tình huống | Mã | Khách thấy | Hành động |
| --- | --- | --- | --- |
| Đang tìm, đang báo giá | — | spinner hiện có; nút bận | — |
| Dữ liệu nhập sai | kiểm tại website; `INVALID_INPUT` | lỗi cạnh trường (ngày đã qua, trả phòng không sau nhận phòng, quá 366 đêm, số khách ngoài giới hạn) | sửa |
| Không loại phòng nào | danh sách rỗng | "Chưa có phòng phù hợp cho ngày đã chọn" | đổi ngày, liên hệ |
| Mọi loại hết phòng | `soldOut` | hàng gắn nhãn, câu gợi ý đổi ngày | đổi ngày |
| Hết phòng khi báo giá | `SOLD_OUT` (`roomTypeCode`) | chỉ đúng loại phòng; làm mới kết quả | chọn lại |
| Quá sức chứa | `CAPACITY_EXCEEDED` | "Các phòng đã chọn không đủ chỗ cho {n} khách" | thêm phòng, đổi khách |
| Phòng ngừng bán | `ROOM_TYPE_NOT_PUBLISHED` | làm mới kết quả, báo chung | chọn lại |
| Quy tắc lưu trú | `STAY_RULE_VIOLATION` (`rule`, `limit`) | câu theo `MIN_STAY`, `MAX_STAY`, `MIN_LEAD_TIME`, `MAX_ROOMS` | đổi ngày hoặc số phòng |
| Đặt phòng đóng | `BOOKING_UNAVAILABLE` (4 lý do, hiển thị một câu chung) | thông báo đóng | liên hệ |
| Quá nhiều yêu cầu | `RATE_LIMITED` | "Vui lòng thử lại sau {giây}" | thử lại |
| PMS lỗi, quá hạn, sai dữ liệu | `INTERNAL_ERROR`, transport, schema | tìm: khối gián đoạn trong vỏ, giữ tiêu chí. Báo giá: "Chưa lấy được báo giá", giữ giỏ | thử lại |
| Báo giá hết hạn | `expiresAt` | tổng bị đánh dấu hết hiệu lực | "Lấy báo giá mới" |

Không hiện mã, `message`, `requestId` của PMS.

## 7. Chuỗi giao diện đề xuất

| Vị trí | `vi` | `en` |
| --- | --- | --- |
| Nút tìm, khối chi tiết | Tìm phòng · Xem phòng trống | Search Rooms · Check availability |
| Khách | {n} người lớn, {m} trẻ em · Người lớn · Trẻ em | {n} adults, {m} children · Adults · Children |
| Kết quả | {n} loại phòng · {nights} đêm · Cả kỳ, 1 phòng · Giá từng đêm | {n} room types · {nights} nights · Whole stay, 1 room · Nightly rates |
| Tình trạng | Còn phòng · Hết phòng cho ngày đã chọn | Available · Sold out for these dates |
| Giỏ | Lựa chọn của bạn · Chưa chọn phòng nào · Xem tổng giá · Bỏ | Your selection · No rooms selected yet · See total price · Remove |
| Báo giá | Tổng tiền · Chính sách hủy · Đặt cọc · Không yêu cầu đặt cọc | Total · Cancellation policy · Deposit · No deposit required |
| Hiệu lực | Báo giá còn hiệu lực {m} phút. Phòng chưa được giữ. · Báo giá đã hết hạn · Lấy báo giá mới | This quote is valid for {m} more minutes. Rooms are not held. · This quote has expired · Get a new quote |
| Chế độ | Xác nhận ngay khi đặt · Yêu cầu chờ khách sạn duyệt | Confirmed when you book · The hotel reviews your request |
| Trước FE-07 | Liên hệ khách sạn để hoàn tất đặt phòng | Contact the hotel to complete your booking |

Câu `deposit.text` do khách sạn nhập; chuỗi "Không yêu cầu đặt cọc" chỉ dùng khi `type = NONE` và văn bản rỗng.

## 8. Tiêu chí nghiệm thu

| ID | Tiêu chí | Truy vết |
| --- | --- | --- |
| AC-F6-01 | Thanh tìm phòng ở trang chủ, `/rooms` và khối chi tiết hoạt động ở `vi`, `en`; tiêu chí giữ nguyên khi chuyển trang, đổi ngôn ngữ, Back, Forward, tải lại | client-specs 7 |
| AC-F6-02 | Kiểm ngày và số khách ở website và theo phản hồi PMS; lỗi cạnh trường, focus tới lỗi đầu; không gọi PMS khi tiêu chí sai | Issue #7 |
| AC-F6-03 | Ngày và giá từng đêm khớp phản hồi PMS, giống nhau khi trình duyệt ở múi giờ khác | AC-19, WEB-03 |
| AC-F6-04 | Kết quả đúng loại phòng, thứ tự, `subtotal`, giá từng đêm của PMS; website không tự tính, không giá trung bình | AC-08, ADR 017 |
| AC-F6-05 | Hết phòng hiện nhãn và không chọn được, phân biệt với lỗi tải và với không có kết quả | AC-04 |
| AC-F6-06 | Chọn nhiều loại phòng với số lượng trong `maxSelectable`; giỏ khớp báo giá | AC-05, 06 (phần chọn) |
| AC-F6-07 | Đổi tiêu chí hoặc giỏ khi đang tải: phản hồi cũ bị bỏ; không đi tiếp khi chưa có giá khớp | WEB-04 |
| AC-F6-08 | Báo giá hiện tổng, từng đêm, chế độ, chính sách hủy, đặt cọc đúng PMS ở cả `INSTANT` và `REQUEST`, có và không đặt cọc | client-specs 7 |
| AC-F6-09 | Hết hạn: không dùng được, lấy lại bằng thao tác của khách; không tự tạo báo giá | BR6-08 |
| AC-F6-10 | Mọi mã ở mục 6 cho đúng màn và hành động; thiếu tồn một loại thì không đi tiếp với giỏ đó | AC-07, WEB-07 |
| AC-F6-11 | Đặt phòng đóng: không giá, không gọi tìm hay báo giá, có liên hệ | BR6-10 |
| AC-F6-12 | Phản hồi giao dịch `no-store`; không có khóa, origin PMS, `roomTypeCode` hay dữ liệu cá nhân trong HTML, response, URL, log; kết quả `noindex` và ngoài sitemap | AC-20, WEB-10 |
| AC-F6-13 | 320, 390, 768, 1280, 1440 không cuộn ngang với tên dài, giá lớn, kỳ dài; dùng được bằng bàn phím; thay đổi trạng thái được báo cho công nghệ hỗ trợ; chữ đạt AA | AC-21, WEB-09 |
| AC-F6-14 | Số lời gọi PMS từng thao tác được đo và ghi; website giới hạn tần suất báo giá | OPS-2 |
| AC-F6-15 | Dữ liệu bàn giao FE-07 đủ và đúng ([02 mục 9](02-technical-design.md#9-bàn-giao-sang-fe-07)) | Q6-15 |
| AC-F6-16 | So với M01, M02, M03 ở 1440 theo sai khác đã duyệt; kiểm trên localhost `/` và `/en`, không lỗi console hay API | quy tắc frontend |

**Không thuộc FE-06:** AC-06 phần "tạo đúng một reservation" và AC-07 phần ghi (FE-07).
