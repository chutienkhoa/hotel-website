# GOV-05 — Đối chiếu nghiệp vụ và hợp đồng API (T2)

**Ngày:** 2026-11-27 · Mã mockup `M01…M13` ở [01](01-mockup-inventory.md); nguồn `S1…S8` ở [01 mục 1](01-mockup-inventory.md#1-nguồn-đã-kiểm); quyết định `D5-xx` ở [05](05-approval-and-fe03-readiness.md#3-quyết-định-và-ảnh-hưởng-của-chính-sách).

**Nguyên tắc:** hợp đồng canonical và quy tắc PMS đã duyệt quyết định dữ liệu và hành vi; mockup là chuẩn hình thức có thẩm quyền (chính sách PO 2026-11-27). Khi khác nhau giữa các bảng và [mục 9](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác), mục 9 được áp dụng. Khi mockup cho thấy thứ không được hỗ trợ, đề xuất là **điều chỉnh nhỏ nhất**, không thêm trường, endpoint hay quy tắc. Không đề xuất nào ở đây là quyết định đã duyệt.

Loại: **NV** sai quy tắc nghiệp vụ · **HĐ** không có nguồn trong hợp đồng · **TH** thiếu màn hình hoặc trạng thái · **TK** thiết kế, nội dung mẫu, accessibility.

## 1. Dữ liệu công khai thật sự có

| Operation | Trường |
| --- | --- |
| `GET /site-config` | `hotelName`, `tagline`, `template`, `bookingEnabled`, `bookingMode`, `contentVersion`, `contact{phone, email, address}`, `cancellationPolicy{revision, freeCancellationHours, text}` hoặc `null` |
| `GET /website-content` | `heroTitle`, `heroCtaLabel`, `tagline`, `aboutText`, `highlights[]` (chuỗi), `mapUrl`, `receptionHours`, `privacyText`, `termsText`, `displayDomain`; văn bản có thể `null` (trừ `heroTitle` đã xuất bản). **Không có ảnh nào** |
| `GET /room-types` | `roomTypeCode`, `slug`, `name`, `capacity`, `coverImage` hoặc `null`. **Không** giá, mô tả, tiện nghi, diện tích |
| `GET /room-types/{slug}` | thêm `description`, `amenities[]`, `gallery[]`. Danh mục tiện nghi PMS hiện chỉ có **`WIFI`, `AIR_CONDITIONING`** (danh sách đầy đủ chưa được PO duyệt, `RoomTypeAmenity`) |
| `POST /availability/search` | theo loại phòng: `soldOut`, `availableQuantity`, `maxSelectable`, `nightlyBreakdown[{date, rate}]`, `subtotal`; `currency` |
| `POST /quotes` | `quoteId`, `total`, `currency`, `bookingMode`, `cancellationPolicy`, `deposit{policyRevision, type, percentage/fixedAmount, required, requiredAmount, depositDeadlineHours, graceMinutes, text}`, `rooms[]`, `expiresAt` |
| `POST /bookings` | `CONFIRMED{reservationReference, totalAmount, currency, deposit?}` hoặc `PENDING_APPROVAL{reservationReference, expiresAt}` |
| `GET /manage-booking/detail` | xem [M09](01-mockup-inventory.md#m09--chi-tiết-đặt-phòng-nháp--pms-0034-my-booking-detail-draftpng) |

## 2. Sai lệch chung của vỏ giao diện

| ID | Loại | Mockup | Quan sát | Căn cứ | Điều chỉnh nhỏ nhất đề xuất | Quyết định |
| --- | --- | --- | --- | --- | --- | --- |
| G5-01 | HĐ | cả 13 | Logo cây cọ + "Sunset House / PHU QUOC" | Logo, favicon không thuộc V2A (BE-08) | Xem [DV-01](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác) | D5-07 |
| G5-02 | HĐ | các ảnh có footer | Facebook, Instagram, YouTube (M08 thêm TikTok) | Không có trường | Bỏ ([DV-02](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác)) | D5-03 |
| G5-03 | TH | cả 13 | Không có liên kết Privacy, Terms, Cancellation Policy | client-specs 3.1 mục 8; FE-05 | Thêm một hàng liên kết ở footer ([DV-04](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác)) | — |
| G5-05 | TK | M01…M13 | Ba kiểu header (trong suốt, đặc, mờ); M07 có mục "My Booking", M08 thay "Book Now" bằng "My Booking"; footer M08 khác; M02, M04 không có footer; mục menu đang chọn không nhất quán (M06 chọn "Home") | ADR 012 (một template) | Xem [DV-05](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác) | D5-05 |
| G5-06 | TH | các ảnh có "Book Now" | "Book Now" không có trạng thái khi `bookingEnabled = false` | `site-config` | Trạng thái "tạm ngừng đặt trực tuyến" kèm liên hệ | — |
| G5-07 | TH | cả 13 | Chỉ có tiếng Anh; locale mặc định là **`vi`**; không ảnh nào cho tiếng Việt | FE-01 Q-01 | Thêm bản tiếng Việt cho ít nhất vỏ và các màn hình giao dịch; kiểm chữ dài hơn và dấu | D5-08 |
| G5-08 | HĐ | M01, M02, M04, M06…M13 | Ảnh hero, ảnh khối nội dung, gallery khách sạn, ảnh điểm tham quan | Không operation nào trả ảnh cấp khách sạn; client-specs 3.2 cấm hardcode ảnh trong template | Xem [DV-16](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác) | D5-02 |
| G5-09 | HĐ | M01, M02, M04…M13 | Chữ riêng của khách sạn trong bố cục ("Phu Quoc", "Good Stays Brighter Days", "A Brighter Stay in Phu Quoc", mô tả hero từng trang) | client-specs 3.2 | Xem [DV-03](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác) | — |

## 3. Phòng và nội dung công bố

| ID | Loại | Mockup | Quan sát | Căn cứ | Điều chỉnh đề xuất | Quyết định |
| --- | --- | --- | --- | --- | --- | --- |
| G5-10 | HĐ | M01, M03 | "From 600,000 VND / night" | `room-types` không có giá; giá tham khảo chỉ khi có dữ liệu hợp lệ (client-specs 3.1); không được trình bày như giá đảm bảo | Xem [DV-20](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác) | D5-03 |
| G5-11 | HĐ | M01 | Mô tả ngắn trên thẻ phòng | PO bỏ `shortDescription` (BE-08) | Xem [DV-21](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác) | — |
| G5-12 | HĐ | M02, M03, M04 | Diện tích m² | Không có trường | Bỏ ([DV-27](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác)) | D5-03 |
| G5-13 | HĐ | M03 | Loại giường, hướng nhìn | Không có trường | Bỏ; mô tả tự do hiển thị `description` ([DV-29](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác)) | D5-03 |
| G5-14 | HĐ | M01, M02, M03 | Breakfast, Balcony, Private Bathroom, Garden/Sea View, tiện nghi cấp khách sạn | Danh mục chỉ có `WIFI`, `AIR_CONDITIONING` | Xem [DV-23](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác) | D5-03 |
| G5-15 | HĐ | M01 | Điểm nổi bật có tiêu đề, mô tả và icon riêng | `highlights[]` chỉ là chuỗi | Mỗi chuỗi một mục, một icon chung; số mục thay đổi được ([DV-22](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác)) | — |
| G5-16 | HĐ | M02 | Bộ lọc loại phòng, giá, tiện nghi; "Sort by" | Không có trong hợp đồng hay đặc tả | Xem [DV-26](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác) | D5-03 |
| G5-17 | NV | M02, M03, M04 | Một "giá / đêm" và "800,000 × 3 nights" | Giá theo từng đêm, không có giá trung bình (ADR 017; Issue #7) | Hiện `subtotal`/`total` và bảng giá từng đêm (mở rộng được) ([DV-28](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác)) | — |
| G5-18 | NV | M02, M03 | Chỉ "Select Room" / "Continue", không chọn số lượng, không giỏ | Một đặt phòng nhiều loại phòng (AC-05…07); `maxSelectable` | Thêm bộ chọn số lượng mỗi loại, tóm tắt giỏ, nút lấy báo giá ([DV-26](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác)) | — |
| G5-19 | HĐ | M11 | 3 cột có tiêu đề và danh sách ưu điểm | Chỉ có `aboutText` và `highlights[]` | Xem [DV-38](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác) | D5-03 |
| G5-20 | HĐ | M10 | Chip danh mục Resort, Pool, Dining… | Chỉ có ảnh theo loại phòng | Lưới giữ nguyên, chip theo **tên loại phòng**, hoặc bỏ chip ([DV-37](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác)) | D5-02 |
| G5-21 | NV | M13 | Form "Send Inquiry" | Không có operation, ngoài V2A, phát sinh xử lý PII | Xem [DV-40](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác) | D5-03 |
| G5-22 | NV | M13 | "Reply within 24 hours", "Help with reservations and changes" | Không có cam kết đã duyệt; V2A không sửa đặt phòng | Xem [DV-40](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác) | — |
| G5-23 | HĐ | M12 | Bản đồ nhúng, khoảng cách, đường đi, điểm tham quan | Chỉ có `address`, `mapUrl`; bản đồ nhúng là script bên thứ ba (ảnh hưởng CSP, FE-09) | Xem [DV-39](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác) | D5-03, D5-06 |
| G5-24 | NV | M11 | Trang About không thuộc danh sách trang hay Issue nào | client-specs 3.1; Issue #5, #6 | PO quyết giữ hay gộp vào trang chủ | D5-06 |

## 4. Đặt phòng

### 4.1 Instant (chưa có mockup)

Quy tắc áp dụng: chỉ nói "đã xác nhận" khi `outcome = CONFIRMED`. `deposit.required = true` ⇒ hiện số tiền, hạn và hết ân hạn **theo `timeZone` của khách sạn**, ngân hàng, số tài khoản, chủ tài khoản, chi nhánh (nếu có), mã nội dung chuyển khoản, hậu quả tự hủy. `deposit.required = false` ⇒ không yêu cầu cọc. **Thiếu khối `deposit` ⇒ "chưa rõ", không bao giờ là "không cần cọc"** (PO, GOV-04). Chuyển khoản do nhân viên xác minh; **không** cổng thanh toán, **không** nút "tôi đã chuyển", không tải chứng từ (BE-17). Báo giá thành công không bảo đảm gửi được: lý do `DEPOSIT_*` chỉ xuất hiện lúc gửi (FE-02).

### 4.2 Booking Request

`PENDING_APPROVAL` không phải xác nhận; **không giữ phòng**; không cọc; hạn xử lý là `expiresAt` (mặc định 24 giờ, cận loại trừ); khách **không** rút hay hủy (PO-Q8); giá đã báo được giữ nếu được duyệt (PO-02); trạng thái sau đó: `CONFIRMED`, `REJECTED`, `EXPIRED`, không nêu lý do.

| ID | Loại | Mockup | Quan sát | Căn cứ | Điều chỉnh đề xuất |
| --- | --- | --- | --- | --- | --- |
| G5-25 | TH | M04 | Chỉ có chế độ Request | `quote.bookingMode` | Một bố cục, hai biến thể: nhãn bước, hộp lưu ý, nút `Book now` / `Send request` |
| G5-26 | NV | M04 | Thanh bước có "Review" nhưng nút gửi nằm ở bước 1; không có ảnh Review | client-specs 7 bước 4; yêu cầu mockup | Bước 1 dẫn "Tiếp tục"; thêm màn Review có nút gửi ([DV-31](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác)) |
| G5-27 | NV | M04 | Sửa số người lớn, trẻ em ở bước khách | Báo giá gắn occupancy; đổi ⇒ `QUOTE_INVALID` | Hiển thị chỉ đọc, kèm "đổi tiêu chí" quay lại tìm phòng ([DV-31](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác)) |
| G5-28 | NV | M04 | "Taxes & service fee: Included" | Không có trường; client-specs 6 cấm giả định | Bỏ dòng ([DV-31](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác)) |
| G5-29 | NV | M04, M05 | "Total (estimated)", "Estimated Total" | PO-02: giá Request được bảo đảm; Instant: tổng của báo giá | Nhãn "Tổng tiền" (theo báo giá), kèm hiệu lực báo giá ([DV-31](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác)) |
| G5-30 | NV | M04 | "cancel or modify … 24 hours before check-in date" | Không có sửa đặt phòng; chính sách là văn bản `cancellationPolicy.text`, 24/48/72 giờ trước **giờ** nhận phòng | Hiện nguyên văn văn bản PMS (D-11) ([DV-31](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác)) |
| G5-31 | TH | M04 | Không có ô đồng ý | Bắt buộc `acceptedCancellationPolicyRevision`, `acceptedDepositPolicyRevision`; client-specs 7 bước 3 | Ô đồng ý chính sách hủy (và cọc ở Instant), liên kết quyền riêng tư (`privacyText`). Ở Request không trình bày cọc như khoản phải trả (`required = false`) ([DV-31](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác)) |
| G5-32 | NV | M04, M05, M06, M09 | "within 24 hours" cố định | Hạn chỉ có sau gửi (`expiresAt`) | Trước gửi: không nêu số giờ; sau gửi: hiện `expiresAt` theo giờ khách sạn ([DV-32](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác)) |
| G5-33 | TK | M04 | Giới hạn ghi chú 500 | Hợp đồng ≤ 1000 | Nâng 1000, hoặc giữ 500 làm giới hạn giao diện |
| G5-34 | TH | M04 | Không có hạn báo giá | `quote.expiresAt` | Chỉ báo hiệu lực; trạng thái hết hạn ⇒ báo giá lại |
| G5-35 | TH | — | Không có khối đặt cọc nào | BE-17; PAY-F1 | Thêm khối điều khoản (Review), khối hướng dẫn (kết quả Instant), trạng thái "chưa rõ cọc" |
| G5-36 | HĐ | M05…M09 | Mã `BK-20260920-001` | `reservationReference`: Crockford base32 10 ký tự, ví dụ `7K3M9Q2XDA` (D-12) | Đổi dữ liệu mẫu, placeholder; ô nhập tự đổi chữ hoa ([DV-32](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác)) |
| G5-37 | NV | M05 | "A final reservation code will be provided" | Một mã duy nhất | Bỏ câu đó ([DV-32](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác)) |
| G5-38 | NV | M05 | "View Booking Status" mở thẳng | Phải qua email và liên kết một lần | Đổi thành "Quản lý đặt phòng" dẫn tới trang tra cứu, ghi rõ sẽ gửi liên kết ([DV-32](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác)) |
| G5-39 | NV | M05 | Chưa nói phòng chưa được giữ | ADR 004 | Thêm "phòng chưa được giữ cho tới khi khách sạn xác nhận" và hướng dẫn liên hệ nếu cần đổi |
| G5-40 | HĐ | M05 | Tóm tắt phòng, ngày, tổng | Phản hồi chỉ có mã và hạn | Tóm tắt lấy từ ý định đã gửi (FE-07 lưu); phải có bố cục khi chỉ còn mã và hạn ([DV-32](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác)) |

### 4.3 Lỗi và kết quả chưa rõ (không ảnh nào thể hiện)

| Tình huống | Mã | Giao diện cần có |
| --- | --- | --- |
| Hết hạn báo giá, báo giá không khớp | `QUOTE_EXPIRED`, `QUOTE_INVALID` | Báo giá lại, giữ thông tin khách đã nhập |
| Giá đổi | `PRICE_CHANGED` (`newTotal`) | Hiện tổng mới, yêu cầu đồng ý lại |
| Chế độ đổi | `MODE_CHANGED` (`currentMode`) | Giải thích chế độ mới, xác nhận lại |
| Chính sách hủy hoặc cọc đổi | `POLICY_CHANGED`, `DEPOSIT_POLICY_CHANGED` | Hiện điều khoản mới, bỏ đánh dấu ô đồng ý |
| Hết phòng, sức chứa, phòng ngừng bán | `SOLD_OUT` (`roomTypeCode`), `CAPACITY_EXCEEDED`, `ROOM_TYPE_NOT_PUBLISHED` | Chỉ rõ loại phòng, dẫn chọn lại; không đặt một phần |
| Quy tắc đặt | `STAY_RULE_VIOLATION` (`rule`, `limit`) | Câu theo từng `rule` |
| Đặt trực tuyến không phục vụ | `BOOKING_UNAVAILABLE` (4 lý do) | Thông báo chung và liên hệ; không lộ cấu hình |
| Quá tần suất, đang xử lý | `RATE_LIMITED`, `REQUEST_IN_PROGRESS` | Chờ theo `Retry-After`; không bắt đầu ý định mới |
| Dữ liệu sai | `INVALID_INPUT` (`fields`) | Lỗi cạnh trường, chuyển focus |
| **Chưa rõ kết quả** | timeout, đối soát `PROCESSING` | Không nói thất bại; "đang kiểm tra", đối soát bằng **cùng khóa**; cảnh báo không gửi lại thủ công |
| Đối soát trả kết quả | `SUCCEEDED`, `REJECTED`, `FAILED_RETRYABLE`, `NOT_FOUND` | Chuyển sang màn kết quả hoặc lỗi tương ứng; `NOT_FOUND`, `FAILED_RETRYABLE`: thử lại an toàn cùng khóa |

## 5. Manage Booking

Luồng đã duyệt: nhập mã + email → **luôn cùng một thông báo trung tính** (`202`) → email chứa liên kết một lần (token ở fragment, ~15 phút) → website đổi lấy phiên 20 phút → chi tiết **một** đặt phòng. Hủy chỉ khi `cancellation.available`; không sửa đặt phòng; không định danh nội bộ.

| ID | Loại | Mockup | Quan sát | Căn cứ | Điều chỉnh đề xuất |
| --- | --- | --- | --- | --- | --- |
| G5-41 | NV | M06 | Danh sách nhiều đặt phòng, tab trạng thái | Không có operation liệt kê; không tài khoản khách | Ngừng dùng M06 làm nguồn (D5-04) ([DV-33](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác)) |
| G5-42 | NV | M06, M09 | Chi tiết hiện ngay sau nhập mã + email | BE-19 MB-01, 02 | Tách: tra cứu → "kiểm tra email" → đổi liên kết → chi tiết; bỏ form tra cứu khỏi trang chi tiết ([DV-36](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác)) |
| G5-43 | NV | M06 | "Add to Calendar" | Không có yêu cầu | Bỏ ([DV-33](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác)) |
| G5-44 | NV | M09 | "Change Request", "Cancel Request" cho yêu cầu chờ duyệt | PO-Q8; sửa đặt phòng là OUT | Xem [DV-36](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác) |
| G5-45 | HĐ | M09 | Điện thoại, email khách | `detail` không trả | Xem [DV-36](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác) |
| G5-46 | HĐ | M09 | Ảnh phòng | `detail` chỉ có `roomTypeName` | Xem [DV-36](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác) |
| G5-47 | TH | M07, M09, M06 | 5 hoặc 4 trạng thái; "Cancelled" khi xám khi đỏ | 8 trạng thái gồm `CHECKED_IN`, `CHECKED_OUT`, `NO_SHOW` | Một bảng nhãn trạng thái đủ 8, màu thống nhất; thẻ giải thích có thể giữ 5 trạng thái khách hay gặp ([DV-13](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác)) |
| G5-48 | NV | M07 | "Rejected (e.g. no availability)"; "Cancelled by you or by our team" | Không lộ lý do; còn hủy tự động do quá hạn cọc | Bỏ ví dụ; câu hủy trung tính ([DV-34](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác)) |
| G5-49 | TK | M08 | "See any updates"; lỗi "paeceful" | Không có tính năng cập nhật | Bỏ mục; sửa chữ ([DV-35](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác)) |
| G5-50 | TK | M05, M06 | Tiêu đề lặp (M06); hai số điện thoại khác nhau giữa các ảnh | Dữ liệu mẫu | Thống nhất dữ liệu mẫu, bỏ tiêu đề lặp |
| G5-52 | TH | — | Không có xác nhận và kết quả hủy | BE-20; yêu cầu PO Q-1 = A | Hộp xác nhận có chính sách, hạn, và câu: "Nếu quý khách đã chuyển khoản tiền đặt cọc nhưng khách sạn chưa xác nhận thanh toán, vui lòng liên hệ khách sạn trước khi hủy đặt phòng."; kết quả đã hủy; không hiện phí hay hoàn tiền |
| G5-53 | TK | M05, M07 | Giao diện tiếng Anh | Email PMS gửi bằng tiếng Việt (request không có trường ngôn ngữ; BE-20 C-1) | Giao diện tiếng Anh không hứa email tiếng Anh |
| G5-55 | TH | — | Chưa chốt đường dẫn trang quản lý trong email | BE-19 06 CF-5 | Website chọn đường dẫn (D5-04) |

**Trạng thái cọc trong chi tiết (chưa có mockup):** `AWAITING_DEPOSIT`, `GRACE`, `CANCEL_PENDING` (kèm hướng dẫn chuyển khoản), `DEPOSIT_PAID`, `CANCELLED_DEPOSIT_TIMEOUT` (kèm hoàn tiền `PENDING`/`COMPLETED` nếu có). `deposit = null` không có nghĩa là không cần cọc đối với đơn đã hủy hay đã đóng. **Hủy không được:** `RESERVATION_NOT_CANCELLABLE`, `CANCELLATION_NOT_AVAILABLE`, `CANCELLATION_WINDOW_PASSED` ⇒ liên hệ khách sạn; `410` ⇒ xin liên kết mới. Đơn không có snapshot chính sách (`freeUntil = null`) không tự hủy.

## 6. Lỗi ảnh và accessibility

| ID | Mockup | Quan sát | Đề xuất |
| --- | --- | --- | --- |
| G5-51 | M01 | Dãy ký tự vô nghĩa phía trên "MORE THAN A STAY" | Không dựng; nhà thiết kế sửa ở bản sau |
| G5-56 | M01, M07 và các ảnh dùng chữ phụ màu nhạt | Đo được: eyebrow 2,02:1 (M01), 2,81:1 (M07); mô tả thẻ phòng 3,41:1; bộ chọn ngôn ngữ trên ảnh sáng gần như không đọc được | Xem [DV-07](#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác) |

## 7. Sai lệch ở Issue và đặc tả (chỉ ghi, không sửa)

| ID | Nội dung |
| --- | --- |
| G5-54 | Issue #13 nói trang chính sách hiển thị chính sách thanh toán; PMS quyết định **không** thêm `site-config.depositPolicy` (G4-10), nên điều khoản cọc chỉ có trong báo giá |
| D-03, D-04 | Issue #13, #14 còn tên `payment`; hợp đồng dùng `deposit` |
| D-05 | client-specs chưa mô tả đặt cọc chuyển khoản |
| Mới | Issue #5 còn "favicon và logo từ branding" (không thuộc V2A); Issue #6 còn "giá tham khảo khi hợp lệ" (hợp đồng không có giá ở danh mục); `acceptance-criteria` WEB-01 còn nhắc logo, favicon |

## 8. Quyết định đề xuất

D5-02…D5-09 được PO chấp nhận 2026-11-27 (kèm điều kiện, [05 mục 3](05-approval-and-fe03-readiness.md#3-quyết-định-và-ảnh-hưởng-của-chính-sách)). Cách xử lý từng sai lệch nằm ở mục 9; sai khác trang vẫn chờ cổng.

## 9. Điều chỉnh bảo toàn thiết kế: sổ sai khác

Mỗi dòng: thành phần không được hỗ trợ hoặc mâu thuẫn, điều chỉnh **nhỏ nhất** giữ thiết kế xung quanh, lý do và nguồn. **Mức:** Lớn = đổi bố cục, thành phần hoặc diện mạo thấy rõ; Nhỏ = đổi chữ, màu nhẹ hoặc một phần tử. **Trạng thái:** `DV-01`…`DV-16` (vỏ) **được PO duyệt 2026-11-27**, chỉ trong phạm vi cần cho quy tắc nghiệp vụ và accessibility đã chấp nhận; `DV-20`…`DV-25` **được PO duyệt 2026-11-28** tại [Cổng 2](09-gate-2-acceptance-record.md) (bảng ghi bản đã duyệt); `DV-26`…`DV-40` **vẫn chờ** cổng 3–6. Không dòng nào thêm trường API hay chức năng.

### 9.1 Vỏ (Cổng 1)

| Mã | Thành phần (ảnh) | Không hỗ trợ hoặc mâu thuẫn | Điều chỉnh nhỏ nhất | Lý do, nguồn | Mức | Duyệt |
| --- | --- | --- | --- | --- | --- | --- |
| DV-01 | Lockup (cả 13) | PMS không có logo; chỉ có một chuỗi `hotelName` | Giữ bố cục và phông; biểu tượng cọ là trang trí template; `hotelName` thay hai dòng chữ, xuống tối đa hai dòng | BE-08; `site-config` (G5-01) | Nhỏ; Lớn nếu bỏ biểu tượng | **Duyệt 2026-11-27** |
| DV-02 | Icon mạng xã hội ở footer | Không có trường | Bỏ icon; "EN \| VI" giữ nguyên vị trí | G5-02 | Nhỏ | **Duyệt 2026-11-27** |
| DV-03 | Khẩu hiệu footer, chữ viết tay M01, câu hardcode | Nội dung khách sạn không được hardcode | Footer dùng `tagline` đúng vị trí; chữ không có nguồn thì ẩn | client-specs 3.2 (G5-09) | Nhỏ | **Duyệt 2026-11-27** |
| DV-04 | Footer thiếu liên kết chính sách | Bắt buộc có trang chính sách | Thêm một nhóm liên kết ở hàng dưới, cùng kiểu | client-specs 3.1 mục 8 (G5-03) | Nhỏ | **Duyệt 2026-11-27** |
| DV-05 | Menu "My Booking" | M07 có mục; M08 có nút; ảnh khác không | Theo M07: thêm một mục, giữ "Book Now" | G5-05; Manage Booking thuộc V2A | Lớn | **Duyệt 2026-11-27** |
| DV-06 | Footer 4 cột (M08) | Khác 10 ảnh còn lại | Dùng footer một hàng | G5-05 | Lớn với M08 | **Duyệt 2026-11-27** |
| DV-07 | Eyebrow nâu vàng | 2,0–3,9:1, dưới AA | Giữ sắc, tối hơn 20%: `#8C694E` | WCAG AA (G5-56) | Nhỏ | **Duyệt 2026-11-27** |
| DV-08 | Viền ô nhập | 1,4:1, dưới 3:1 | Tối hơn: `#8E9090` | WCAG 1.4.11 | Nhỏ, thấy được | **Duyệt 2026-11-27** |
| DV-09 | Dấu `*`, đỏ lỗi | 4,0:1 | `#E11A22` | WCAG AA | Rất nhỏ | **Duyệt 2026-11-27** |
| DV-10 | Chữ phụ thẻ phòng M01 | 3,4–3,6:1, nhạt hơn ảnh khác | `#676665` | WCAG AA; nhất quán | Nhỏ | **Duyệt 2026-11-27** |
| DV-11 | Nút xanh nhiều sắc | `#092C1C`…`#304828` | Một token `#17391F` (trung vị) | Thành phần chung | Nhỏ; thấy rõ ở M01, M04, M05 | **Duyệt 2026-11-27** |
| DV-12 | Footer nhiều sắc | `#092B1D`…`#172520` | `#102C21` | Thành phần chung | Nhỏ | **Duyệt 2026-11-27** |
| DV-13 | Màu và bộ trạng thái | "Cancelled" đỏ (M06) hoặc xám (M07, M09); thiếu `CHECKED_IN`, `CHECKED_OUT`, `NO_SHOW` | Hủy dùng xám; ba trạng thái thêm dùng cùng kiểu nhãn | `manage-detail-response` (G5-47) | Nhỏ | **Duyệt 2026-11-27** |
| DV-14 | Chữ và menu trên ảnh hero | Ảnh thật thay đổi; eyebrow 2,2:1 | Dựng gradient trái như ảnh; tăng độ đục hoặc thêm lớp sáng khi chữ nhỏ dưới 4,5:1 | WCAG AA | Nhỏ, tùy ảnh | **Duyệt 2026-11-27** |
| DV-15 | Nút đặt phòng khi đóng | Mockup không có trạng thái | Giữ vị trí và kiểu, đổi nhãn "Liên hệ đặt phòng" | `bookingEnabled` (G5-06) | Nhỏ | **Duyệt 2026-11-27** |
| DV-16 | Ảnh hero, ảnh khối nội dung | Hợp đồng không có ảnh cấp khách sạn | Ảnh tĩnh theo instance, đúng vị trí và tỉ lệ; không có thì banner không ảnh | G5-08; D5-02 | **Lớn nếu không có nguồn** | **Duyệt 2026-11-27** |

### 9.2 Trang (Cổng 2–6)

| Mã | Thành phần (ảnh) | Không hỗ trợ hoặc mâu thuẫn | Điều chỉnh nhỏ nhất | Lý do, nguồn | Mức | Duyệt |
| --- | --- | --- | --- | --- | --- | --- |
| DV-20 | "From … / night" (M01, M03) | `room-types` không có giá | Giữ hàng cuối thẻ, thay bằng "Xem chi tiết" (M01; M03 xét ở Cổng 3) | G5-10; Q4-02 | Nhỏ | **Duyệt 2026-11-28** (M01) |
| DV-21 | Mô tả ngắn trên thẻ (M01) | Danh sách không có mô tả | Dùng `description` của chi tiết, giới hạn một dòng bằng CSS | G5-11; Q4-03 | Nhỏ | **Duyệt 2026-11-28** |
| DV-22 | Dải 4 điểm nổi bật (M01) | `highlights[]` chỉ là chuỗi | Giữ dải 4 cột và icon (một icon chung); 4 chuỗi đầu làm tiêu đề, không dòng phụ | G5-15; Q4-04 | Nhỏ | **Duyệt 2026-11-28** |
| DV-23 | Lưới 6 tiện nghi (M01) | Không có tiện nghi cấp khách sạn | Giữ component lưới (số mục tùy ý); chưa có nguồn thì ẩn và dàn lại dải để không có khoảng trống. **Không** dùng `highlights` còn dư. Quản lý tiện nghi ở PMS: backlog | G5-14; Q4-04 | Lớn khi ẩn | **Duyệt 2026-11-28** |
| DV-24 | Dải "A Look Around" (M01) | Không có gallery khách sạn trong hợp đồng | Giữ dải 4 ảnh, dùng Hotel Gallery của instance ([ADR 020](../../decisions/020-hotel-gallery-from-instance-config.md)). Quản lý ở PMS: backlog | G5-08; Q4-05 | Nhỏ | **Duyệt 2026-11-28** |
| DV-25 | Câu mô tả vị trí (M01) | Không có trường | Giữ khối, địa chỉ và nút; ẩn câu; tiêu đề trung tính | `contact.address`, `mapUrl`; Q4-08 | Nhỏ | **Duyệt 2026-11-28** |
| DV-26 | Cột lọc, sắp xếp (M02) | Không có lọc hay sắp xếp; thiếu giỏ nhiều phòng | **Giữ cột trái**, thay nội dung bằng "Lựa chọn của bạn" (giỏ, số lượng, tiếp tục); bỏ ô sắp xếp | G5-16, G5-18; AC-05…07 | Lớn | Chờ |
| DV-27 | m² và tiện nghi ngoài danh mục (M02) | Không có diện tích; chỉ `WIFI`, `AIR_CONDITIONING` | Giữ hàng phòng; chỉ hiện meta và icon có dữ liệu | G5-12, G5-14 | Nhỏ | Chờ |
| DV-28 | "Giá / đêm" (M02, M03) | Giá theo từng đêm, không trung bình | Giữ cột giá: tổng cả kỳ và "chi tiết theo đêm"; thêm chọn số lượng cạnh nút | ADR 017 (G5-17) | Nhỏ | Chờ |
| DV-29 | Giường, diện tích, hướng nhìn (M03) | Không có trường | Giữ tab; "Room Information" gồm mô tả và sức chứa | G5-13 | Nhỏ | Chờ |
| DV-30 | Giá, m² ở "Explore More Rooms" (M03) | Không có dữ liệu | Giữ thẻ ngang; bỏ m², hàng giá theo DV-20 | G5-10, G5-12 | Nhỏ | Chờ |
| DV-31 | Màn thông tin khách (M04) | Thuế đã gồm, "estimated", "cancel or modify", "24 hours", sửa số khách, thiếu đồng ý, gửi ở bước 1 | Giữ bố cục hai cột: bỏ dòng thuế; "Tổng tiền"; chính sách nguyên văn; số khách chỉ đọc; ô đồng ý trong khối tóm tắt; nút "Tiếp tục" dẫn sang màn Review cùng bố cục | G5-26…G5-31; hợp đồng | Lớn (thêm màn Review) | Không còn áp dụng: thay bằng thiết kế [Cổng 5](12-gate-5-acceptance-record.md) (2026-12-01) |
| DV-32 | Kết quả Request (M05) | Mã sai định dạng, "final reservation code", "View Booking Status", "24 hours" | Giữ bố cục; mã 10 ký tự; bỏ câu mã cuối; nút "Quản lý đặt phòng"; hiện hạn từ `expiresAt` | G5-32, G5-36…G5-40 | Nhỏ | Không còn áp dụng: thay bằng thiết kế [Cổng 5](12-gate-5-acceptance-record.md) (2026-12-01) |
| DV-33 | Danh sách đặt phòng (M06) | Không có operation liệt kê; không "Add to Calendar" | Không dựng màn danh sách; dùng kiểu thẻ cho chi tiết | G5-41…G5-43; D5-04 | Lớn | Chờ |
| DV-34 | Tra cứu (M07) | Mã mẫu sai, lý do từ chối, thiếu thông báo sau gửi | Giữ bố cục; đổi mẫu và câu; thông báo trung tính thay thẻ form sau gửi | G5-48; BE-19 | Nhỏ | Chờ |
| DV-35 | "See any updates" (M08) | Không có tính năng | Bỏ mục, còn 3 cột | G5-49 | Nhỏ | Chờ |
| DV-36 | Chi tiết (M09) | Chi tiết hiện cùng form; điện thoại, email, ảnh phòng; Change và Cancel Request | Giữ banner, thẻ chi tiết, khối giải thích; bỏ form tra cứu; ô ảnh thành khối tên phòng; bỏ điện thoại, email; chỉ nút hủy khi được phép và nút liên hệ; thêm khối chính sách, cọc | G5-42…G5-46; BE-19, BE-20 | Lớn | Chờ |
| DV-37 | Chip danh mục Gallery (M10) | Không có danh mục | Giữ chip và lưới ghép; chip theo tên loại phòng | G5-20 | Nhỏ | Chờ |
| DV-38 | 3 cột, danh sách ưu điểm (M11) | Chỉ `aboutText`, `highlights[]`, `tagline` | Giữ mọi dải: câu chuyện = `aboutText`; 3 cột = ba `highlights` đầu; danh sách = phần còn lại; trích dẫn = `tagline` | G5-19 | Nhỏ; Lớn nếu dữ liệu trống | Chờ |
| DV-39 | Bản đồ, đường đi, điểm tham quan (M12) | Chỉ `address`, `mapUrl` | Giữ banner, hai cột và thẻ liên hệ; ô bản đồ thành ảnh tĩnh theo instance hoặc khung mở `mapUrl`; bỏ đường đi và điểm tham quan; giữ dải kêu gọi cuối | G5-23 | **Lớn** | Chờ |
| DV-40 | Form liên hệ, dải cam kết (M13) | Không có operation; "24 hours", "changes" không được hỗ trợ | Giữ hai cột: thẻ phải chứa nút gọi, email, chỉ đường, giờ lễ tân; giữ dải 4 cột với câu trung tính | G5-21, G5-22 | **Lớn** | Chờ |
