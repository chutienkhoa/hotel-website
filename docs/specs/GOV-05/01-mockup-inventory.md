# GOV-05 — Kiểm kê mockup website (T1)

**Ngày:** 2026-11-27 · **Người soạn:** Claude Code · **Issue:** `hotel-website#1` (GOV-05), cha `hotel-system#30` · **Trạng thái:** hồ sơ chuẩn bị duyệt. **Chưa mockup nào được ghi nhận là đã duyệt.**
**Căn cứ:** `hotel-website` `develop` `a58fc63` (cộng thay đổi chưa commit) · `hotel-system` `develop-v2` `32091c75`, chỉ đọc.

Bộ tài liệu: **01** (kiểm kê) · [02](02-business-and-contract-reconciliation.md) (đối chiếu nghiệp vụ và hợp đồng, mã `G5-xx`) · [03](03-design-system-baseline.md) (design system) · [04](04-screen-coverage-and-responsive-requirements.md) (độ phủ, responsive) · [05](05-approval-and-fe03-readiness.md) (cổng duyệt, quyết định đề xuất `D5-xx`, FE-03) · [06](06-gate-1-design-specification.md) (đặc tả Cổng 1).

**Cập nhật theo chỉ thị PO "Mandatory Mockup Fidelity Policy" (2026-11-27):** 13 ảnh khi đó được coi là **chuẩn hình thức có thẩm quyền** của website (đã thu hẹp còn 12, xem quyết định dưới). Điều này không phê duyệt màn hình nào: cột "Trạng thái" bên dưới vẫn là độ sẵn sàng để duyệt, và sai khác cần duyệt nằm ở [02 mục 9](02-business-and-contract-reconciliation.md#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác).

**Quyết định PO sau kiểm kê (2026-11-27):** thiết kế được duyệt là đúng **12 ảnh `-approved`** ([danh sách](../../designs/README.md#thiết-kế-được-duyệt)); **M09 là bản nháp, không dùng để triển khai màn hình** và không làm căn cứ cho token hay component. Thay mọi câu "13 ảnh là chuẩn hình thức" trong tài liệu này ([ADR 019](../../decisions/019-website-visual-baseline-and-staged-mockup-gates.md), quyết định 1 và 7).

## 1. Nguồn đã kiểm

| Mã | Nguồn |
| --- | --- |
| S1 | Issue `hotel-website#1`, `#4`…`#14` (đọc bằng `gh`, 2026-11-27; không sửa; #1 không có bình luận) |
| S2 | [designs/README](../../designs/README.md), [mockup-requirements-issue-30](../../designs/mockup-requirements-issue-30.md), [ADR 012](../../decisions/012-mockup-gate.md) |
| S3 | 13 tệp PNG trong [`docs/designs/mockups/`](../../designs/mockups/), mở và xem từng ảnh; phóng to hai vùng nghi lỗi ảnh |
| S4 | [client-specs](../client-specs.md), [kiến trúc client](../../coding-rules/client-architecture.md), [quy tắc frontend](../../coding-rules/frontend.md), [bảo mật](../../security/README.md), [ca nghiệm thu](../../requirements/acceptance-criteria.md), [implementation plan](../../development/issue-30-implementation-plan.md) |
| S5 | ADR [003](../../decisions/003-pms-booking-authority.md), [004](../../decisions/004-booking-request-lifecycle.md), [006](../../decisions/006-public-occupancy-capacity.md), [010](../../decisions/010-issue-30-governance-architecture.md), [014](../../decisions/014-po02-booking-request-price-guarantee.md), [016](../../decisions/016-po04-legacy-booking-cancellation.md), [018](../../decisions/018-po-decisions-round3-q3-q10.md) |
| S6 | [FE-01](../FE-01/01-business-spec.md) (quyết định công nghệ và i18n ở [06](../FE-01/06-reconciliation-and-open-questions.md)), [FE-02](../FE-02/01-business-spec.md), [GOV-04](../GOV-04/01-reconciliation-report.md), [baseline](../frontend/00-approved-baseline.md), [lộ trình](../frontend/01-implementation-roadmap.md) |
| S7 | Hợp đồng canonical [`public-api-v1`](../../development/contracts/public-api-v1/README.md): schema và fixture |
| S8 | `hotel-system`: `docs/specs/PMS-0034-public-api-contract.md` (mục 3, 4, 5.3, 6), BE-17/01, BE-18/01, BE-19/01 và 06, BE-20/01 và 05, `PMS-0034-manual-bank-transfer-payment-policy.md` (phần đầu, đã bị BE-17 thay một phần), `RoomTypeAmenity.java`, `GuestContactRules.java` |

## 2. Tổng quan

13 ảnh PNG RGB, đã được commit trong `89c421c` ("init front-end", chủ repo, 2026-11-27). **Tất cả là bố cục desktop**; không có mobile hay tablet. Bề rộng ảnh là kích thước tệp, không phải bề rộng viewport CSS.

| Mã | Tệp (tiền tố `PMS-0034-`) | Màn hình | Kích thước | Issue FE | Trạng thái |
| --- | --- | --- | --- | --- | --- |
| M01 | `homepage-approved.png` | Trang chủ | 1024×1536 | #5 | **NEEDS BUSINESS RECONCILIATION** |
| M02 | `room-search-approved.png` | Kết quả tìm phòng | 1374×1145 | #7, #6 | **NEEDS BUSINESS RECONCILIATION** |
| M03 | `room-detail-approved.png` | Chi tiết loại phòng | 1374×1145 | #6, #7 | **NEEDS BUSINESS RECONCILIATION** |
| M04 | `booking-information-approved.png` | Thông tin khách (Request) | 1374×1145 | #8, #13 | **NEEDS BUSINESS RECONCILIATION** |
| M05 | `booking-confirmation-approved.png` | Đã gửi yêu cầu đặt phòng | 1374×1145 | #8, #13 | **NEEDS MINOR ADJUSTMENT** |
| M06 | `booking-status-approved.png` | Danh sách trạng thái đặt phòng | 1199×1312 | #9 | **NEEDS BUSINESS RECONCILIATION** |
| M07 | `my-booking-lookup-approved.png` | Tra cứu đặt phòng | 1536×1024 | #9 | **NEEDS MINOR ADJUSTMENT** |
| M08 | `my-booking-empty-state-approved.png` | Tra cứu, trạng thái ban đầu (phương án khác) | 1536×1024 | #9 | **NEEDS MINOR ADJUSTMENT** |
| M09 | `my-booking-detail-draft.png` | Chi tiết đặt phòng | 1536×1024 | #9, #14 | **NEEDS BUSINESS RECONCILIATION** (bản nháp) |
| M10 | `gallery-approved.png` | Thư viện ảnh | 1024×1536 | #6 | **NEEDS BUSINESS RECONCILIATION** |
| M11 | `about-approved.png` | Giới thiệu | 1024×1536 | chưa Issue nào nhận | **NEEDS BUSINESS RECONCILIATION** |
| M12 | `location-approved.png` | Vị trí | 1024×1536 | #6 | **NEEDS BUSINESS RECONCILIATION** |
| M13 | `contact-approved.png` | Liên hệ | 1199×1312 | #6 | **NEEDS BUSINESS RECONCILIATION** |

**Đếm:** APPROVED 0 · READY FOR PO APPROVAL 0 · NEEDS MINOR ADJUSTMENT 3 · NEEDS BUSINESS RECONCILIATION 10. Không ảnh nào duyệt được nguyên trạng, vì cả 13 đều mang phần vỏ có chi tiết không có nguồn dữ liệu (G5-01, G5-02, G5-03). Màn hình chưa có ảnh nào (MISSING MOCKUP) ở [04](04-screen-coverage-and-responsive-requirements.md).

## 3. Bằng chứng phê duyệt (áp dụng cho từng ảnh)

| Bằng chứng | Đánh giá |
| --- | --- |
| Hậu tố tên tệp `-approved` (12 ảnh), `-draft` (1 ảnh) | **Không đủ** (chỉ thị GOV-05) |
| Commit `89c421c` của chủ repo chứa 13 ảnh | Không đủ: thông điệp không nói đã duyệt |
| Issue #1 | OPEN, không bình luận, các ô tiêu chí chưa đánh dấu |
| `mockup-requirements-issue-30.md`, implementation plan | Không có bản ghi duyệt; plan còn ghi GOV-05 "chưa thực hiện" |
| Issue #13, #14 và đặc tả thanh toán PMS (mục 13, 17): "không đổi Homepage hoặc mockup đã duyệt (GOV-05)" | **Bằng chứng gián tiếp** rằng đã có hiểu ngầm về mockup được duyệt (nêu đích danh Homepage), nhưng không nêu tệp, ngày duyệt hay phạm vi. PO cần xác nhận ([D5-01](05-approval-and-fe03-readiness.md#3-quyết-định-và-ảnh-hưởng-của-chính-sách)) |
| ADR 012, chỉ thị GOV-05 | Duyệt **định hướng** Modern Tropical – Bright & Fresh, không duyệt từng ảnh |
| Chỉ thị PO "Mandatory Mockup Fidelity Policy" (2026-11-27) | Cả 13 ảnh là **chuẩn hình thức có thẩm quyền**; chỉ thị ghi duyệt màn hình **vẫn áp dụng**, nên đây chưa phải phê duyệt màn hình |

## 4. Chi tiết từng mockup

Phần vỏ chung (header, footer) và các sai lệch chung không lặp lại ở từng mục; xem [02 mục 2](02-business-and-contract-reconciliation.md#2-sai-lệch-chung-của-vỏ-giao-diện). Thao tác API: `site-config` và `website-content` được mọi trang dùng cho vỏ.

### M01 — Trang chủ · `PMS-0034-homepage-approved.png`

| Mục | Nội dung |
| --- | --- |
| Nội dung nhìn thấy | Header trong suốt trên ảnh hero; hero "A PEACEFUL ESCAPE IN / Phu Quoc", câu phụ, chữ viết tay "Good Stays Brighter Days"; thanh tìm phòng nổi (check-in, check-out, khách, "Search Rooms"); dải 4 điểm nổi bật có icon; "Find Your Perfect Stay" với 3 thẻ phòng (nhãn số khách, tên, mô tả ngắn, "From … VND / night", nút tròn); dải "Simple Pleasures, Meaningful Moments" + nút "Explore Our Story" + 6 tiện nghi; "A Look Around" 4 ảnh; khối vị trí với địa chỉ và "Get Directions"; footer. Có **lỗi ảnh**: dãy ký tự vô nghĩa phía trên "MORE THAN A STAY" |
| Mục đích | Giới thiệu khách sạn, dẫn vào tìm phòng (AC-01, WEB-01) |
| Thao tác API | `GET /site-config`, `GET /website-content`, `GET /room-types`, ảnh phòng |
| Trường dữ liệu có nguồn | `hotelName`, `tagline`, `bookingEnabled`, `contact.address`; `heroTitle`, `heroCtaLabel`, `aboutText`, `highlights[]`, `mapUrl`; phòng: `name`, `slug`, `capacity`, `coverImage` |
| Hành động được hỗ trợ | Chọn ngày và khách rồi tìm; mở chi tiết phòng; xem tất cả phòng; mở bản đồ qua `mapUrl`; đổi ngôn ngữ; đi tới các trang |
| Trạng thái thiếu | Đặt phòng tạm đóng; thiếu ảnh; nội dung `null` (ẩn khối); chưa xuất bản hoặc PMS lỗi; lỗi nhập ngày; loading |
| Sai lệch | G5-08, G5-09, G5-10, G5-11, G5-14, G5-15, G5-51, G5-56 |

### M02 — Kết quả tìm phòng · `PMS-0034-room-search-approved.png`

| Mục | Nội dung |
| --- | --- |
| Nội dung nhìn thấy | Header kem; banner "Find Your Room"; thanh tìm phòng; cột lọc (loại phòng, thanh trượt giá, tiện nghi, "Clear All Filters"); "4 rooms found", "Sort by"; 4 hàng phòng (ảnh, tên, số khách, m², mô tả, Wi-Fi/Breakfast/AC, giá "/ night", nhãn "Available", "Select Room"). **Không có footer** |
| Mục đích | Chọn loại phòng theo ngày và số khách (AC-04, 06, 07; FE-06) |
| Thao tác API | `POST /availability/search`, `GET /room-types`, `GET /room-types/{slug}` (mô tả, tiện nghi), `POST /quotes` |
| Trường dữ liệu có nguồn | `currency`, `soldOut`, `availableQuantity`, `maxSelectable`, `nightlyBreakdown[]`, `subtotal` theo `roomTypeCode`; ghép `name`, `capacity`, `coverImage`; `description`, `amenities` từ chi tiết |
| Hành động được hỗ trợ | Đổi tiêu chí và tìm lại; chọn **số lượng** từng loại; tiếp tục lấy báo giá |
| Trạng thái thiếu | Loading; hết phòng (Sold Out); không có kết quả; lỗi tải; `STAY_RULE_VIOLATION`, `CAPACITY_EXCEEDED`; đặt phòng tạm đóng; chọn số lượng và tóm tắt giỏ |
| Sai lệch | G5-12, G5-14, G5-16, G5-17, G5-18 |

### M03 — Chi tiết loại phòng · `PMS-0034-room-detail-approved.png`

| Mục | Nội dung |
| --- | --- |
| Nội dung nhìn thấy | Breadcrumb; ảnh lớn có mũi tên, "1 / 6", 5 ảnh nhỏ; tên, số khách, 24 m², mô tả, 6 tiện nghi; khối "Check Your Stay" (ngày, khách, "Available", "800,000 VND x 3 nights", tổng, "Continue to Booking"); tab Room Information / Amenities / Policies (loại giường, diện tích, hướng nhìn, sức chứa) và ảnh; "Explore More Rooms" 3 thẻ có m² và giá; footer |
| Mục đích | Xem phòng và bắt đầu đặt (AC-02; FE-05, FE-06) |
| Thao tác API | `GET /room-types/{slug}`, ảnh `?variant=`, `GET /room-types`, `POST /availability/search`, `POST /quotes`, `GET /site-config` (chính sách) |
| Trường dữ liệu có nguồn | `name`, `description`, `capacity`, `amenities[]`, `gallery[]` (`altText`, thứ tự); kết quả tìm phòng; `cancellationPolicy.text` (có thể `null`) |
| Hành động được hỗ trợ | Xem gallery; chọn ngày và khách; chọn số lượng; tiếp tục; mở phòng khác |
| Trạng thái thiếu | Gallery một ảnh hoặc không ảnh; chưa chọn ngày; Sold Out; loading, lỗi; 404 khi không công bố |
| Sai lệch | G5-10, G5-12, G5-13, G5-14, G5-17, G5-18 |

### M04 — Thông tin khách · `PMS-0034-booking-information-approved.png`

| Mục | Nội dung |
| --- | --- |
| Nội dung nhìn thấy | Banner "Booking Information"; thanh 3 bước (Booking Information, Review Request, Request Submitted); form Full Name, Email, Phone, Adults, Children, Special Request (0/500); tóm tắt (ảnh, phòng, m², ngày, đêm, khách, "Room rate", "Taxes & service fee: Included", "Total (estimated)", chính sách hủy "cancel or modify… 24 hours", hộp "booking request, not an instant confirmation… within 24 hours"); nút "Submit Booking Request". **Không có footer** |
| Mục đích | Thu thông tin liên hệ tối thiểu và gửi (AC-10…12, 14, 22; FE-07) |
| Thao tác API | `POST /quotes`, `POST /bookings` |
| Trường dữ liệu có nguồn | Quote: `quoteId`, `total`, `currency`, `bookingMode`, `cancellationPolicy`, `deposit`, `rooms[].nightlyBreakdown`, `expiresAt`. Gửi: `guest.fullName` (≤200), `email`, `phone`, `notes` (≤1000), hai revision đã chấp nhận |
| Hành động được hỗ trợ | Nhập, quay lại sửa tiêu chí, đồng ý điều khoản, gửi (nút theo chế độ) |
| Trạng thái thiếu | Biến thể Instant; bước Review; lỗi trường; đang gửi; báo giá hết hạn; giá, chế độ, chính sách đổi; hết phòng; đặt phòng tạm đóng; khối đặt cọc; thông báo quyền riêng tư; nhiều loại phòng trong tóm tắt |
| Sai lệch | G5-12, G5-17, G5-25 … G5-35 |

### M05 — Đã gửi yêu cầu · `PMS-0034-booking-confirmation-approved.png`

| Mục | Nội dung |
| --- | --- |
| Nội dung nhìn thấy | Breadcrumb; icon đồng hồ cát; "Booking Request Submitted", nhãn "Awaiting Hotel Confirmation", "This is not a confirmed reservation yet."; thẻ có ảnh, mã `BK-20260920-001` có nút sao chép, trạng thái "Pending Confirmation", phòng, ngày, khách, "Estimated Total"; "What Happens Next?" 3 bước; "Need Help?"; "View Booking Status", "Return to Homepage"; footer |
| Mục đích | Báo đã tiếp nhận, chưa xác nhận (AC-11, WEB-06) |
| Thao tác API | `POST /bookings` (`PENDING_APPROVAL`), `GET /bookings/reconcile`, `GET /site-config` |
| Trường dữ liệu có nguồn | `reservationReference`, `expiresAt`; liên hệ từ `site-config`. Phòng, ngày, khách, tổng lấy từ ý định đã gửi, không có trong phản hồi |
| Hành động được hỗ trợ | Sao chép mã; tới trang quản lý đặt phòng (tra cứu); về trang chủ |
| Trạng thái thiếu | Hạn xử lý; phiên bản chỉ còn mã và hạn (sau đối soát) |
| Sai lệch | G5-29, G5-32, G5-36 … G5-40, G5-50 |

### M06 — Trạng thái đặt phòng · `PMS-0034-booking-status-approved.png`

| Mục | Nội dung |
| --- | --- |
| Nội dung nhìn thấy | Hero "Check Your Booking Status" và **lặp lại** đúng tiêu đề đó bên dưới; form mã + email; tab All (3) / Pending / Confirmed / Cancelled; 3 đặt phòng với "View Details", "Add to Calendar"; hộp "Need Help?"; menu đánh dấu "Home" |
| Mục đích | Xem danh sách đặt phòng ngay sau khi nhập mã và email. **Không có nghiệp vụ nào đã duyệt cho màn hình này** |
| Thao tác API | Không operation nào liệt kê đặt phòng |
| Trường dữ liệu có nguồn | Chỉ chi tiết của **một** đặt phòng sau xác thực |
| Hành động được hỗ trợ | Gửi yêu cầu liên kết (`lookup`) |
| Trạng thái thiếu | Không áp dụng |
| Sai lệch | G5-32, G5-36, G5-41, G5-42, G5-43, G5-50. Màn danh sách không được hỗ trợ ([DV-33](02-business-and-contract-reconciliation.md#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác)); ảnh vẫn là chuẩn hình thức cho thành phần |

### M07 — Tra cứu đặt phòng · `PMS-0034-my-booking-lookup-approved.png`

| Mục | Nội dung |
| --- | --- |
| Nội dung nhìn thấy | Menu có mục **"My Booking"** đang chọn, vẫn có "Book Now"; hero "Manage Your Booking"; thẻ "Find My Booking" (Booking Reference, Guest Email, nút); 5 thẻ giải thích trạng thái (Pending, Confirmed, Rejected, Cancelled, Expired); footer có "My Booking" |
| Mục đích | Yêu cầu liên kết quản lý (AC-15; FE-08) |
| Thao tác API | `POST /manage-booking/lookup` |
| Trường dữ liệu có nguồn | Gửi `reference` (10 ký tự), `email`; nhận `{status: ACCEPTED}` |
| Hành động được hỗ trợ | Nhập và gửi |
| Trạng thái thiếu | Thông báo trung tính sau gửi; lỗi định dạng; đang gửi; quá tần suất; liên kết sai hoặc hết hạn |
| Sai lệch | G5-36, G5-47, G5-48, G5-53 |

### M08 — Tra cứu, trạng thái ban đầu · `PMS-0034-my-booking-empty-state-approved.png`

| Mục | Nội dung |
| --- | --- |
| Nội dung nhìn thấy | Header đổi "Book Now" thành nút **"My Booking"**; hero căn giữa "My Booking"; thanh form; minh họa lịch, "Check Your Booking Status"; 4 gợi ý (View booking details, Check confirmation status, See any updates, Contact us); footer **4 cột** khác mọi ảnh còn lại, có TikTok và lỗi chính tả "paeceful" |
| Mục đích | Trạng thái trước khi tra cứu; trùng mục đích M07 |
| Thao tác API | `POST /manage-booking/lookup` |
| Trường dữ liệu có nguồn | Như M07 |
| Hành động được hỗ trợ | Nhập và gửi |
| Trạng thái thiếu | Như M07 |
| Sai lệch | G5-05, G5-36, G5-49. Cần chọn một nguồn cho trang tra cứu ([D5-04](05-approval-and-fe03-readiness.md#3-quyết-định-và-ảnh-hưởng-của-chính-sách)) |

### M09 — Chi tiết đặt phòng (nháp) · `PMS-0034-my-booking-detail-draft.png`

| Mục | Nội dung |
| --- | --- |
| Nội dung nhìn thấy | Hero "My Booking"; form tra cứu đã điền sẵn; "Booking Details", "Found 1 booking"; ảnh phòng, mã, nhãn "Pending Confirmation", "within 24 hours", tên, **điện thoại, email**, ngày, phòng, tổng; nút **"Change Request"**, **"Cancel Request"**, "View Booking Policies"; giải thích 4 trạng thái; footer |
| Mục đích | Xem chi tiết và hủy (AC-16, 17; FE-08, PAY-F2) |
| Thao tác API | `POST /manage-booking/exchange`, `GET /manage-booking/detail`, `POST /manage-booking/cancel` |
| Trường dữ liệu có nguồn | `reference`, `status` (8), ngày, `adults`, `children`, `guestName` (có thể `null`), `rooms[{roomTypeName, quantity}]`, `totalAmount`, `currency`, `cancellation{available, freeUntil, policyText}`, `request{expiresAt, decidedAt}`, `deposit{…}` |
| Hành động được hỗ trợ | Xem; hủy **chỉ khi** `cancellation.available`; liên hệ khách sạn |
| Trạng thái thiếu | Chính sách và hạn hủy; xác nhận và kết quả hủy; quá hạn; mọi trạng thái cọc; phiên hết hạn; 7 trạng thái còn lại |
| Sai lệch | G5-32, G5-36, G5-42, G5-44 … G5-47, G5-52. Tệp tự ghi **draft**; BE-19 06 (CF-4) đã ghi xung đột |

### M10 — Thư viện ảnh · `PMS-0034-gallery-approved.png`

| Mục | Nội dung |
| --- | --- |
| Nội dung nhìn thấy | Hero "Gallery"; "A Glimpse of Sunset House"; chip lọc All, Resort, Rooms, Pool, Dining, Garden, Phu Quoc; lưới ghép 12 ảnh; footer |
| Mục đích | Trưng bày ảnh (client-specs 3.1 mục 7; FE-05) |
| Thao tác API | Chỉ có `GET /room-types/{slug}` (ảnh theo loại phòng) |
| Trường dữ liệu có nguồn | `gallery[]` của từng loại phòng. **Không có** ảnh cấp khách sạn hay danh mục |
| Hành động được hỗ trợ | Xem ảnh |
| Trạng thái thiếu | Xem ảnh lớn; rỗng; ảnh lỗi; loading |
| Sai lệch | G5-08, G5-20 |

### M11 — Giới thiệu · `PMS-0034-about-approved.png`

| Mục | Nội dung |
| --- | --- |
| Nội dung nhìn thấy | Hero "About Sunset House"; "A Home in Phu Quoc" 2 đoạn + ảnh hồ bơi; 3 cột The House / The Design / The Experience; "A Stay to Remember" + 4 gạch đầu dòng + ảnh; câu trích dẫn trên ảnh; footer |
| Mục đích | Kể về khách sạn. Không có trong danh sách trang của client-specs 3.1 hay Issue FE nào |
| Thao tác API | `GET /website-content` |
| Trường dữ liệu có nguồn | `aboutText` (một chuỗi, có thể `null`), `tagline`, `highlights[]` |
| Hành động được hỗ trợ | Đọc |
| Trạng thái thiếu | `aboutText` rỗng |
| Sai lệch | G5-08, G5-19, G5-24 |

### M12 — Vị trí · `PMS-0034-location-approved.png`

| Mục | Nội dung |
| --- | --- |
| Nội dung nhìn thấy | Hero "Location"; breadcrumb; bản đồ kiểu Google có điểm lân cận và khoảng cách; thẻ địa chỉ, điện thoại, email, "Get Directions"; "How to Get to Sunset House" (sân bay, phà); 4 điểm tham quan có ảnh và km; dải "Plan Your Trip"; footer |
| Mục đích | Chỉ đường (client-specs 3.1 mục 7; FE-05) |
| Thao tác API | `GET /site-config`, `GET /website-content` |
| Trường dữ liệu có nguồn | `contact.address`, `phone`, `email`; `mapUrl` |
| Hành động được hỗ trợ | Mở `mapUrl`; gọi; gửi email |
| Trạng thái thiếu | `mapUrl` rỗng |
| Sai lệch | G5-08, G5-23 |

### M13 — Liên hệ · `PMS-0034-contact-approved.png`

| Mục | Nội dung |
| --- | --- |
| Nội dung nhìn thấy | Hero "Contact"; breadcrumb; địa chỉ, điện thoại, email, "Reception Hours" + ảnh; **form "Send Us an Inquiry"** (tên, email, chủ đề, nội dung); dải 4 cam kết ("reply within 24 hours", "reservations and changes"); footer |
| Mục đích | Liên hệ khách sạn (FE-05) |
| Thao tác API | `GET /site-config`, `GET /website-content`. **Không có** operation gửi yêu cầu liên hệ |
| Trường dữ liệu có nguồn | `contact`, `receptionHours` |
| Hành động được hỗ trợ | Gọi, gửi email bằng ứng dụng của khách, mở bản đồ |
| Trạng thái thiếu | Trường rỗng |
| Sai lệch | G5-08, G5-21, G5-22 |

## 5. Định danh tệp (để gắn phê duyệt với đúng phiên bản)

SHA-256 tại thời điểm kiểm (không đổi, không đổi tên, không xóa tệp nào).

| Mã | SHA-256 |
| --- | --- |
| M01 | `f5bfa7a63575e304c86a3f8c3ee0230b49d17c72b74fde9fe45589a76eab8f36` |
| M02 | `6398465246cedc91f786ac508925a275fa3d25e59a2f36c1f39bf23dbed5c842` |
| M03 | `7e8583492956fd86c0ddf89b82b8b12ce040f64f21ad6944c88cfc619de5645f` |
| M04 | `a9c7b305c46727e396c80afbd6e41115ea88360f4af7b1fc0d515067a8b9d5ba` |
| M05 | `2f5f835d058563d989d0581fd1e1dc27a0895399c60005457f97f1fd341ad6dc` |
| M06 | `0c7c69eae63fbe47ab7b83b35cacace705b4b5572c0dda9b7d701532ed31473d` |
| M07 | `651f5cf614e2c4e4bc835384a643f37e4dfaad92390fe0280b38b0787e1fc5b8` |
| M08 | `8091b98e681aebab740788f17d2a24a02524e0e283e2a9c6b20c53c1d3fc0514` |
| M09 | `4f96f27f29632982210b42e1c4251d16dd54155398555c871c6aaf9dd245618f` |
| M10 | `e3cb54fff7f6a053b4eb1b4cf461a06e8774c4704f871b15beee605cdd6d697e` |
| M11 | `4f2a4aee3bb78cfa045ebe2a2486c425384f11a1f2543ff07016a7577034b2bf` |
| M12 | `c56b27e0d62029aa6bdbc4d97848d64d2c02bfa7f88ee26f6144bd64cd7d78bd` |
| M13 | `3f54d57f3253dc397e1f78a46a31fb745f6ae46508755497a118f846b252bbb2` |

## 6. Chuẩn hình thức và cổng duyệt

12 ảnh `-approved` dưới đây là chuẩn hình thức đã duyệt; M09 là bản nháp, không phải chuẩn. Cột "Ghi chú nghiệp vụ" nêu phần không được hỗ trợ; cách xử lý giữ thiết kế **chờ duyệt**.

| Mã | Cổng của màn | Chuẩn cho vỏ (Cổng 1) | Ghi chú nghiệp vụ |
| --- | --- | --- | --- |
| M01 | 2 | Header trong suốt, nút, room card | `DV-20`…`DV-25` |
| M02 | 4 | Header đặc | `DV-26`…`DV-28` |
| M03 | 3 | Header đặc, footer, breadcrumb | `DV-29`, `DV-30` |
| M04 | 5 | Trường nhập, hộp thông báo | `DV-31` |
| M05 | 5 | Nhãn trạng thái, nút phụ | `DV-32` |
| M06 | 6 | Thành phần thẻ, tab | Màn danh sách không được hỗ trợ: `DV-33` |
| M07 | 6 | Header có "My Booking", nhãn trạng thái | `DV-34` |
| M08 | 6 | Minh họa trạng thái ban đầu | `DV-35`, `DV-06` |
| M09 | 6 | **Không dùng** (bản nháp) | Chi tiết đặt phòng cần mockup được duyệt; `DV-36` |
| M10 | 3 | Header đặc, banner, chip | `DV-37` |
| M11 | 3 | Header dải mờ, banner | `DV-38` |
| M12 | 3 | Header dải mờ, banner | `DV-39` |
| M13 | 3 | Header trong suốt, trường nhập, breadcrumb | `DV-40` |
