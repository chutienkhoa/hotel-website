# FE-08 — Quản lý đặt phòng (Manage My Booking): đặc tả nghiệp vụ

**Ngày:** 2026-12-01 · **Người soạn:** Claude Code · **Issue:** `hotel-website#9` (đang mở), cha `hotel-system#30` · **Phụ thuộc:** FE-07, BE-19, BE-20
**Trạng thái:** **M0 Accepted** và **M1 Accepted** (PO 2026-12-01, quyết định Q8-1…Q8-11 ở [06 mục 3](06-reconciliation-and-open-questions.md#3-quyết-định-của-product-owner-2026-12-01)). **Design Gate 6 — ACCEPTED** (PO 2026-12-01, [bản ghi](../GOV-05/13-gate-6-acceptance-record.md)). **M2 + M3 — READY FOR PO ACCEPTANCE** với PMS giả lập ([kết quả](04-test-plan.md#5-kết-quả-m2-và-m3-2026-12-01)). **Chưa nghiệm thu với PMS thật.** Bắt đầu song song với PMS theo chỉ thị PO; **không** đồng nghĩa FE-07 đã nghiệm thu toàn bộ.
**Căn cứ mã:** website `develop` `aa362a4` (cây sạch lúc khảo sát); PMS `develop-v2` `b86876f9` cùng thay đổi chưa commit của phiên PMS (chỉ đọc; các tệp Manage Booking đã nằm trong commit).

Bộ tài liệu: **01** · [02 thiết kế kỹ thuật](02-technical-design.md) · [03 hợp đồng API](03-api-integration.md) · [04 kiểm thử](04-test-plan.md) · [05 mốc và độ sẵn sàng](05-tasks-and-readiness.md) · [06 đối chiếu và câu hỏi](06-reconciliation-and-open-questions.md) · [07 yêu cầu thiết kế Cổng 6](07-design-gate6-requirements.md) · [08 nghiệm thu](08-po-acceptance.md).

Mã `Q8-x` là quyết định ở [06 mục 3](06-reconciliation-and-open-questions.md#3-quyết-định-của-product-owner-2026-12-01).

## 1. Yêu cầu FE-08 đã có

| Nguồn | Nội dung đã chốt |
| --- | --- |
| [client-specs](../client-specs.md) §3.1 mục 6, §8, AC-15…18, AC-21 | Trang `/manage-booking`; khách nhập mã + email; liên kết một lần qua email; xem chi tiết; **tự hủy** nếu PMS cho phép; không tiết lộ booking có tồn tại |
| [ADR 016](../../decisions/016-po04-legacy-booking-cancellation.md) (PO-04) | Đặt phòng không có chính sách hủy đã ghi nhận thì không tự hủy; liên hệ khách sạn |
| [ADR 018](../../decisions/018-po-decisions-round3-q3-q10.md) (PO-Q6…Q9) | Mã một mình không cấp quyền; Request chờ duyệt không tự rút; chính sách hủy là bản đã chấp nhận; `EXPIRED` khác `REJECTED` |
| [GOV-05/05](../GOV-05/05-approval-and-fe03-readiness.md) D5-04, U-4 | Không dựng màn danh sách nhiều đặt phòng; thêm "My Booking" vào menu, giữ "Book Now" |
| [ADR 019](../../decisions/019-website-visual-baseline-and-staged-mockup-gates.md) | Giao diện chờ **Cổng 6**; bản nháp chi tiết không được dùng |
| [ADR 027](../../decisions/027-photo-banner-standard.md) | "Đặt phòng của tôi" có banner ảnh, chữ banner Oooh Baby |
| Issue `#9` (đọc 2026-12-01) | Thông báo trung tính; trang trao đổi token và chi tiết; hủy có xác nhận, chính sách và **hạn theo giờ khách sạn**; `noindex`, `Referrer-Policy` chặt; mất mạng không hủy hai lần |
| BE-19, BE-20 (PMS, đã triển khai) | Bốn operation, DTO tối thiểu, quy tắc đủ điều kiện hủy; PO duyệt cảnh báo chuyển khoản trước khi hủy (BE-20 Q-1 = A) |
| FE-07 D9 | Không mở đặt phòng production trước khi FE-08 hoàn thành |

## 2. Mục tiêu và phạm vi

Khách đã đặt phòng qua website quay lại bất kỳ lúc nào, chứng minh quyền bằng email của đặt phòng, xem trạng thái hiện tại và hủy khi PMS cho phép. PMS quyết định mọi dữ liệu và kết quả; website không có hệ thống đặt phòng hay quy tắc thứ hai.

| Trong phạm vi | Ghi chú |
| --- | --- |
| Tra cứu bằng mã đặt phòng + email; xác minh bằng liên kết email | Đã duyệt |
| Chi tiết **một** đặt phòng: mã, trạng thái, kỳ lưu trú, số khách, tên liên hệ, loại phòng và số lượng, tổng tiền | Đúng trường PMS trả ([03 mục 4](03-api-integration.md#4-dữ-liệu-chi-tiết)) |
| Trạng thái Instant và Booking Request | 8 trạng thái |
| Trạng thái đặt cọc và hướng dẫn chuyển khoản (chỉ đọc), trạng thái **hiện tại** từ PMS | BE-17; gộp PAY-F2 (Q8-3) |
| Chính sách hủy khách đã chấp nhận | `policyText` chỉ có tiếng Việt |
| **Tự hủy** khi `cancellation.available` | Đã duyệt (Q8-1) |
| Sao chép mã, số tài khoản, nội dung chuyển khoản; liên hệ khách sạn; VI/EN; responsive | |

**Ngoài phạm vi:** tài khoản, đăng ký, đăng nhập mạng xã hội; danh sách hay lịch sử đặt phòng; đổi ngày, loại phòng, số lượng, thông tin khách; thêm yêu cầu đặc biệt; **rút Booking Request chờ duyệt** (PO-Q8); cổng thanh toán, nút "tôi đã chuyển", tải chứng từ, gia hạn cọc; xử lý hoàn tiền (chỉ **hiển thị** nghĩa vụ hoàn khi tự hủy do quá hạn cọc); phí hủy, xem trước phí; "Add to Calendar"; loyalty.

**Không có trong dữ liệu công khai, nên không hiển thị** ([06 K-2…K-6](06-reconciliation-and-open-questions.md#1-khác-biệt-giữa-chỉ-thị-m0-và-yêu-cầu-đã-duyệt)): giá từng đêm, yêu cầu đặc biệt, email, điện thoại, chế độ đặt dưới dạng trường riêng, lý do từ chối, lý do hủy (trừ quá hạn cọc), phí và hoàn tiền của hủy thường, số phòng.

**Loại phòng (PO 2026-12-01, PMS-WEB-05):** mỗi loại phòng hiện ảnh đại diện, tên đã công bố theo ngôn ngữ trang, số lượng, sức chứa tối đa, diện tích khi có và liên kết xem chi tiết phòng; không hiện mô tả. Thiếu mã, loại phòng ngừng công bố hoặc không đọc được danh sách: ảnh thay thế, tên và số lượng của đặt phòng, không liên kết.

## 3. Phương thức xác minh (PMS đang hỗ trợ đúng một cách)

```text
Mã đặt phòng + email ─▶ website ─▶ PMS (luôn trả "đã nhận")
                                     └─ khớp: gửi liên kết một lần tới email ĐÃ LƯU của đặt phòng
Khách mở liên kết ─▶ website đổi token lấy phiên (20 phút, không gia hạn) ─▶ xem / hủy đúng một đặt phòng
```

Không có OTP, số điện thoại, mật khẩu hay tra cứu trả chi tiết ngay. Email hiện chỉ tiếng Việt. Giữ nguyên; khách bấm nút mới đổi liên kết (Q8-4); có "Đóng phiên" (Q8-5).

## 4. Quy tắc nghiệp vụ

| ID | Quy tắc | Nguồn |
| --- | --- | --- |
| BR8-01 | Trạng thái, giá, hạn, cọc, khả năng hủy và kết quả hủy lấy nguyên từ PMS; website không tự tính | ADR 003 |
| BR8-02 | Sau khi gửi tra cứu, mọi đầu vào đúng định dạng nhận **cùng một thông báo trung tính**; không nói tìm thấy hay không | BE-19 MB-02 |
| BR8-03 | Chi tiết chỉ hiện sau khi đổi liên kết thành công; không bỏ qua bước xác minh, kể cả khi đi từ trang kết quả FE-07 | PO-Q6; chỉ thị M0 §9 |
| BR8-04 | Nút hủy chỉ khi `cancellation.available = true`. Không suy ra khả năng hủy từ `freeUntil` hay trạng thái | BE-19 CF-3; BE-20 |
| BR8-05 | Trước khi xác nhận hủy: hiện chính sách đã chấp nhận (hạn dạng ngày giờ chỉ sau khi có P1) và câu: "Nếu quý khách đã chuyển khoản tiền đặt cọc nhưng khách sạn chưa xác nhận thanh toán, vui lòng liên hệ khách sạn trước khi hủy đặt phòng." Không nói về phí hay hoàn tiền | BE-20 Q-1 = A; GOV-05 G5-52 |
| BR8-06 | Mất phản hồi khi hủy: không báo thành công hay thất bại; kiểm tra lại, gửi lại phải **cùng khóa** | BE-20; Issue #9 |
| BR8-07 | Không có khối cọc **không** được viết thành "không cần đặt cọc" | PO khi nghiệm thu GOV-04 |
| BR8-08 | Không đọc được hoặc không nhận ra dữ liệu: trạng thái "chưa xem được", không đoán trạng thái đặt phòng | AC-20 |
| BR8-09 | Quản lý đặt phòng dùng được cả khi khách sạn đóng đặt trực tuyến (`bookingEnabled = false`) | đặt phòng đã có vẫn phải xem được (M0 Accepted) |
| BR8-10 | Không hứa email "đã gửi" chắc chắn, không hứa email tiếng Anh | BE-19; G5-53 |

## 5. Vòng đời và trạng thái hiển thị

Chỉ dùng 8 trạng thái PMS. Cột "Biến thể" là **cách trình bày** suy từ trường PMS trả, không phải trạng thái mới.

| Trạng thái PMS | Biến thể | Điều kiện (dữ liệu PMS) | Khách thấy | Hành động |
| --- | --- | --- | --- | --- |
| `PENDING_APPROVAL` | Đang chờ | `request.expiresAt` chưa qua | Chưa xác nhận, chưa giữ phòng; hạn xử lý hiện theo giờ khách sạn khi PMS nêu múi giờ (PMS-WEB-08) | Liên hệ |
| `PENDING_APPROVAL` | Quá hạn, chưa chốt | `request.expiresAt` đã qua (job PMS chưa chạy; PMS không cho duyệt sau hạn) | "Đã quá thời hạn xử lý, vui lòng liên hệ khách sạn"; **giữ** nhãn trạng thái của PMS, không ghi "Đã hết hạn" | Liên hệ |
| `CONFIRMED` | Không có khối cọc | `deposit = null` | Đã xác nhận | Hủy nếu được; liên hệ |
| `CONFIRMED` | Từ Request đã duyệt | `request != null` | Như trên | như trên |
| `CONFIRMED` | Chờ đặt cọc | `AWAITING_DEPOSIT` | Số phải cọc, đã nhận, còn thiếu, hạn, tài khoản, nội dung chuyển khoản | Sao chép; hủy nếu được |
| `CONFIRMED` | Đang gia hạn cọc | `GRACE` | Như trên, cảnh báo quá hạn, mốc hết gia hạn | như trên |
| `CONFIRMED` | Chờ hủy do thiếu cọc | `CANCEL_PENDING` | Cảnh báo; **ẩn tài khoản** (theo quyết định FE-07 V7-M5-2) | Liên hệ |
| `CONFIRMED` | Đã nhận cọc | `DEPOSIT_PAID` | Số đã nhận được khách sạn xác minh | Liên hệ (còn tiền đã nhận thì PMS không cho tự hủy) |
| `CONFIRMED` | Còn cọc nhưng thiếu tài khoản | trạng thái cọc đang mở, `instruction = null` | "Liên hệ khách sạn để nhận hướng dẫn chuyển khoản" | Liên hệ |
| `CONFIRMED` | Không tự hủy được | `cancellation.available = false` | Câu chung: không hủy trực tuyến được, liên hệ khách sạn | Liên hệ |
| `REJECTED` | — | | Yêu cầu không được chấp nhận; **không** nêu lý do | Liên hệ; xem phòng |
| `EXPIRED` | — | | Yêu cầu đã hết hạn | Liên hệ; xem phòng |
| `CANCELLED` | Chung | `deposit = null` | Đã hủy; không nêu ai hủy, phí hay hoàn tiền | Liên hệ |
| `CANCELLED` | Do quá hạn cọc | `CANCELLED_DEPOSIT_TIMEOUT` | Lý do thiếu cọc; nếu có `refund`: số tiền, "đang xử lý" hoặc "đã hoàn tất" | Liên hệ |
| `CHECKED_IN`, `CHECKED_OUT`, `NO_SHOW` | — | có thể kèm `DEPOSIT_PAID` | Nhãn trạng thái | Liên hệ |
| (không xác định) | Chưa xem được | lỗi, quá giờ, dữ liệu sai hợp đồng | Không hiện trạng thái đặt phòng | Thử lại; liên hệ |

Trạng thái phiên và lỗi (không phải trạng thái đặt phòng): [07 mục 13](07-design-gate6-requirements.md#13-s10--lỗi-và-hết-hạn-duyệt-bằng-chữ).

## 6. Hủy đặt phòng

PMS cho khách hủy khi **tất cả** đúng: `CONFIRMED`; chưa nhận phòng; có chính sách hủy đã ghi nhận; đặt bằng VND; chưa quá mốc miễn phí hiệu lực; không còn tiền đặt trước đang giữ. Website không kiểm lại các điều kiện này, chỉ đọc `cancellation.available`; PMS kiểm lại dưới khóa khi hủy.

| Câu hỏi | Trả lời (đọc mã PMS) |
| --- | --- |
| Khách tự hủy được không | Có |
| Endpoint công khai | `POST /manage-booking/cancel`, không thân, phiên + `Idempotency-Key` |
| Điều kiện / xem trước | `cancellation{available, freeUntil, policyText}` trong chi tiết; **không** có thao tác xem trước |
| Phí, hoàn tiền | Không phí, không hoàn tiền; còn tiền đã nhận thì từ chối |
| Rút Request chờ duyệt | Không (`RESERVATION_NOT_CANCELLABLE`) |
| Chống lặp, đồng thời | Idempotency 48 giờ; khóa dòng Reservation; hủy lại sau khi chính khách đã hủy vẫn trả `200` |
| Email | Có, xếp hàng cùng transaction, tiếng Việt; chỉ gửi khi PMS bật mail và scheduler |

Không thiếu backend nào cho phạm vi hủy đã duyệt.

## 7. Tiêu chí nghiệm thu

| ID | Tiêu chí | Gắn với | Mốc |
| --- | --- | --- | --- |
| AC-F8-01 | Mã sai định dạng hoặc email sai: lỗi trên ô; mã tự đổi chữ hoa, bỏ khoảng trắng | AC-15 | M2 |
| AC-F8-02 | Đầu vào đúng định dạng (khớp hay không) cho cùng một màn và cùng phản hồi website | AC-15 | M1, M2 |
| AC-F8-03 | Liên kết hợp lệ mở đúng một đặt phòng; token bị gỡ khỏi địa chỉ ngay; liên kết dùng lại, hết hạn, sai cho cùng một thông báo | AC-15 | M1, M2 |
| AC-F8-04 | Không có phiên thì không có dữ liệu đặt phòng nào (kể cả vào thẳng URL chi tiết) | AC-15 | M1, M2 |
| AC-F8-05 | Tải lại, Back/Forward, đổi ngôn ngữ trong thời hạn phiên vẫn xem được; hết phiên thì mời xin liên kết mới | AC-F8-04 | M2 |
| AC-F8-06 | Đúng mọi biến thể mục 5, không nhãn hay số liệu do website tự tạo | AC-10, 11, 20 | M2 |
| AC-F8-07 | Cọc: đúng số, hạn theo múi giờ PMS nêu; không khối cọc thì không nói "không cần cọc" | PAY-F2 | M2 |
| AC-F8-08 | Nút hủy chỉ khi `available`; có xác nhận và cảnh báo BR8-05 | AC-16, 17 | M3 |
| AC-F8-09 | Thành công, quá hạn, không đủ điều kiện, phiên hết hạn, quá giới hạn, đang xử lý, chưa rõ: mỗi trường hợp một trạng thái đúng | AC-16, 17 | M3 |
| AC-F8-10 | Bấm lặp, gửi lại, mất phản hồi: không hủy hai lần, không báo sai | Issue #9 | M3 |
| AC-F8-11 | Mã, email, token, phiên, dữ liệu đặt phòng không ở URL (trừ token trong fragment của liên kết), bộ nhớ lưu bền đọc được bằng JavaScript, log hay cache; `no-store`, `noindex`, `Referrer-Policy: no-referrer` | WEB-10 | M1–M4 |
| AC-F8-12 | VI, EN; 320, 390, 768, 1440; bàn phím, nhãn, focus; chuỗi và điều khoản dài | AC-21 | M2–M4 |
| AC-F8-13 | Nghiệm thu với PMS Local thật theo [04 mục 3](04-test-plan.md#3-nghiệm-thu-với-pms-thật) | — | M4 |
