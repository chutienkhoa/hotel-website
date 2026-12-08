# WEB-I18N-01 — M4: đa ngôn ngữ luồng đặt phòng, quản lý booking và liên hệ

Ngày: 2026-12-08. Trạng thái: **đã triển khai local, [chờ PO nghiệm thu](09-local-acceptance.md)**. Căn cứ: yêu cầu "Bắt đầu triển khai M4" của PO, [hợp đồng M2](03-m2-implementation-and-api-contract.md), [tiêu chí M4-L1…L8](02-milestone-plan-and-po-decisions.md). Không phải lệnh cho phép commit, push hay deploy.

## 1. Quyết định PO (2026-12-08)

| ID | Quyết định |
| --- | --- |
| M4-Q1 | Manage Booking hiện bản dịch đã duyệt theo locale đang dùng, đúng revision/snapshot của booking, không dùng revision mới nhất. Bằng chứng chấp thuận (nội dung, ngôn ngữ, thời điểm) giữ nguyên; đổi ngôn ngữ không yêu cầu chấp thuận lại. Không có bản duyệt cho revision đó thì VI gốc của revision đó kèm cảnh báo |
| M4-Q2 | ~~Booking Request: PMS trả điều kiện cọc đã duyệt theo locale để hiển thị~~ Thay bằng quyết định loại bỏ C2 (xem mục 2); nghiệp vụ Request không đổi |
| M4-Q3 | Manage Booking không thêm văn bản điều kiện cọc hay trường API mới; chỉ localize nhãn, thông báo, số tiền, thời gian |
| — | PMS nhận đủ 5 locale của Contact Form trước khi Website gửi; không dùng `en` thay cho `ja`, `zh-CN`, `ko` lâu dài |
| — | Không tự duyệt bản dịch pháp lý; không dùng SePay Sandbox nếu không thật cần |

Không đổi: giá, tồn phòng, phí hủy, số tiền cọc, deadline, grace, payment/SePay, hạn và dùng một lần của quote, idempotency, token, bảo mật, bằng chứng chấp thuận.

## 2. Hợp đồng PMS ↔ Website

Mọi thay đổi nằm sau `localizationVersion=2`; request cũ nhận phản hồi cũ.

| ID | Operation | Hợp đồng | PMS cần sửa |
| --- | --- | --- | --- |
| C1 | `POST /quotes` | Như M2 mục 2.3: gửi `locale` + `localizationVersion: 2`; nhận `cancellationPolicy.textLocale`, `deposit.textLocale`, `documents` | Không |
| C2 | `POST /quotes`, Booking Request | **Đã loại bỏ (PO, 2026-12-08).** Website không hiện văn bản cọc ở Booking Request, chỉ hiện câu cố định đã đủ năm ngôn ngữ (`booking.quote.request`), nên không có chữ nào của PMS cần dịch để hiển thị. Rà soát đầu tiên của Website ghi ngược là sai; M4-Q2 vì vậy không còn việc phải làm | Không |
| C3 | `GET /manage-booking/detail?localizationVersion=2&locale=…` | Hình dạng không đổi. `policyText` chọn theo thứ tự: (1) bản dịch khách đã chấp thuận, nếu đúng `locale` và đúng câu VI của revision booking đang giữ; (2) bản dịch đang được duyệt của đúng câu VI đó theo `locale`; (3) câu VI đó. `policyTextLocale` chỉ là `locale` hoặc `vi`. Chỉ đọc, không ghi bản chấp thuận | **Có** |
| C4 | `POST /bookings` | Không đổi request, response, fingerprint, key | Không |
| C5 | `POST /contact-inquiries` | `locale` nhận `vi`, `en`, `ja`, `zh-CN`, `ko`; giá trị khác vẫn 400. Thư nhân viên giữ tiếng Việt, nhãn ngôn ngữ trang đủ năm. Idempotency không đổi | **Có** |

Phía Website: văn bản có chữ phải kèm `textLocale`/`policyTextLocale` là locale trang hoặc `vi`, sai thì coi như đọc lỗi, không hiện chữ. Chế độ `PMS_LOCALIZATION_VERSION=1` (PMS cũ, rollback) giữ hành vi cũ.

**PO chốt phương án A (2026-12-08):** giữ phần Website đã làm; PMS chỉ làm C3 và C5; tái sử dụng M2/M3A/M3B, không thêm bảng, migration hay API. Bước đặt phòng không cần sửa PMS: một quote `ko` trên PMS LOCAL chưa sửa đã trả chính sách hủy trùng chữ ở `site-config`, cùng điều kiện cọc, điều khoản và quyền riêng tư `ko`.

## 3. Lưu booking locale (cho M5)

Giữ cơ chế M2: locale của quote → `reservation.guest_locale` trong giao dịch tạo booking (Instant và Request); không nêu locale thì NULL. Website gửi locale của trang ở `POST /quotes`; đổi ngôn ngữ trước khi gửi đặt phòng thì lấy quote mới và hỏi lại đồng ý. Xem hoặc đổi ngôn ngữ sau đó không đổi `guest_locale`. Không backfill.

## 4. Quyền sửa file

PO giao toàn bộ M4, M5 và kiểm thử LOCAL của M6 trên cả hai repository cho một session (2026-12-08), thay phân công hai session trước đó. Không commit, push, deploy hay tự khởi động lại ứng dụng PO đang chạy.

## 5. Thứ tự triển khai và rollback

PMS có C3, C5 chạy **trước** Website M4 ở mỗi môi trường: PMS cũ trả 400 cho contact `ja`, `zh-CN`, `ko`. Trước khi lùi PMS, xả cả thư liên hệ đang chờ có ngôn ngữ trang mới, ngoài truy vấn ở [M2 mục 3](03-m2-implementation-and-api-contract.md).

## 6. Nghiệm thu

M4-L1…L8, thêm các kịch bản PO nêu: đặt bằng `ko` không còn chính sách tiếng Việt khi có bản duyệt; đặt bằng `vi` mở Manage bằng `ko`; booking cũ giữ revision cũ; đổi ngôn ngữ không đổi bằng chứng; Booking Request hiện câu không đặt cọc khi gửi yêu cầu, đủ năm ngôn ngữ; fallback khi chưa duyệt; `guest_locale` đúng; Contact Form đủ 5 locale. Chỉ chạy test unit, integration, browser liên quan.
