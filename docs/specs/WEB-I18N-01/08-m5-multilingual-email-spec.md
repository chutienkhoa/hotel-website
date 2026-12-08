# WEB-I18N-01 — M5: email đa ngôn ngữ (đặc tả bổ sung)

Ngày: 2026-12-08. Trạng thái: **PO đã cho triển khai (2026-12-08, gộp một task với M4); đã triển khai local, [chờ nghiệm thu](09-local-acceptance.md)**. Mục 2 là kế hoạch phối hợp cũ, không còn áp dụng. Căn cứ: yêu cầu PO "Multilingual Email Requirements" ngày 2026-12-08 (yêu cầu bổ sung chính thức cho M5), [đặc tả M1](01-m1-architecture-and-spec.md) mục 7, [kế hoạch milestone](02-milestone-plan-and-po-decisions.md), [hợp đồng M2](03-m2-implementation-and-api-contract.md). Không phải lệnh cho phép commit, push hay deploy.

## Yêu cầu nghiệp vụ đã thống nhất (PO, 2026-12-08)

1. Đủ năm locale `vi`, `en`, `ja`, `zh-CN`, `ko`.
2. Ngôn ngữ email lấy từ locale đã lưu trên booking; booking cũ không có locale tiếp tục dùng tiếng Việt.
3. Áp dụng cho **mọi** email gửi khách liên quan đến booking, không chỉ email xác nhận; loại email booking thêm sau này cũng theo quy tắc này.
4. Mẫu JA, ZH-CN, KO đi kèm mã nguồn; admin không phải nhập tay.
5. Màn Mẫu email chỉnh sửa và xem trước được cả năm ngôn ngữ.
6. Link Manage Booking mở đúng ngôn ngữ của email.
7. Xử lý dấu hai chấm toàn chiều rộng `：` trong nội dung email.
8. **Giữ nguyên:** thiết kế email hiện tại (bố cục, thẻ, hình, màu), thông tin tài chính, QR, deadline, token, outbox, retry và idempotency. M5 chỉ đổi ngôn ngữ của chữ và tiền tố ngôn ngữ của link.

## 1. Sự cố `5HE7JWQBRE`: hai nguyên nhân độc lập

Đọc DB LOCAL (chỉ đọc) và mã nguồn ngày 2026-12-08:

| # | Tầng | Bằng chứng | Sửa ở |
| --- | --- | --- | --- |
| 1 | Website không gửi ngôn ngữ khi tạo báo giá | `reservation.guest_locale` = NULL; `public_quote_presentation.requested_locale` = NULL (cả 5 dòng hiện có); bản `:3000` đang chạy là M3B, chưa có M4 | **M4** |
| 2 | PMS ghi cứng tiếng Việt cho mọi email khách | `OutboxEmailLanguage.VI` ở mọi nơi phát email; enum chỉ có `vi`, `en`; chưa có mẫu JA/ZH-CN/KO | **M5** |

Hệ quả:

- Chỉ làm M5 thì booking mới từ trang tiếng Nhật **vẫn nhận email tiếng Việt**. Nghiệm thu "đặt phòng từ Website" cần cả M4.
- `5HE7JWQBRE` giữ locale NULL, nên các email sau này của nó vẫn tiếng Việt (PO-6). Không backfill, không gửi lại.

## 2. Thứ tự thực hiện, dependency và phối hợp

### 2.1 Thứ tự bắt buộc (PO)

1. Hoàn thành và nghiệm thu M2, M3B.
2. PO commit các thay đổi hiện tại (cả hai repo).
3. Thống nhất API contract và trách nhiệm lưu booking locale với session phụ trách M4 (mục 2.3).
4. Phân quyền sửa file giữa hai session (mục 2.4).
5. Chỉ bắt đầu implementation khi PO cho phép.

### 2.2 Trạng thái ngày 2026-12-08

| Phần | Trạng thái | M5 cần gì |
| --- | --- | --- |
| M2 (PMS) | Triển khai local, chưa commit, chưa nghiệm thu | `guest_locale`, V116, thành phần tab 5 ngôn ngữ |
| M3 (Website) | M3A, M3B triển khai local, chờ nghiệm thu | Route 5 locale, kể cả `/manage-booking` |
| M4 (Website) | **Chưa bắt đầu**: chỉ làm sau khi nghiệm thu M3B | Báo giá gửi locale (mục 2.3) |
| M5 (PMS) | Chưa làm, chưa được phép | — |

### 2.3 Hợp đồng và trách nhiệm lưu locale (bản thảo, chờ thống nhất ở bước 3)

| Việc | Bên chịu trách nhiệm |
| --- | --- |
| `POST /quotes` gửi cặp `locale` (locale của trang) + `localizationVersion: 2`; đổi ngôn ngữ trước khi gửi đặt phòng thì lấy báo giá mới | Website (M4) |
| `POST /bookings` giữ nguyên: không gửi locale, không đổi fingerprint, cookie, khóa chống trùng | Cả hai: không đổi |
| Lưu locale theo báo giá và chép sang `reservation.guest_locale` trong giao dịch tạo booking (Instant và Request); không có locale thì NULL | PMS (đã có trong M2) |
| Chọn ngôn ngữ email từ `guest_locale`, dựng link theo locale | PMS (M5) |
| Đổi chữ `emailLanguage` "Email hiện được gửi bằng tiếng Việt." | Website, cùng lúc M5 chạy |
| Contact inquiry gửi đúng locale trang | Website (M4), **sau khi PMS nhận được 5 mã** |

Ràng buộc thứ tự của contact: API contact hiện chỉ nhận `vi`, `en` (`PublicContactInquiryService` kiểm theo `OutboxEmailLanguage`) và trả lỗi trường `locale` với `ja`, `zh-CN`, `ko`. Website tiếp tục gửi `en` cho ba locale này tới khi PMS M5 chạy ở môi trường đó. Phương án khác: tách riêng phần PMS nhận 5 mã contact và làm trước M4; cần PO chọn ở bước 3.

### 2.4 Quyền sửa file (đề xuất, chốt ở bước 4)

| Session | Được sửa |
| --- | --- |
| PMS (M5) | Toàn bộ thay đổi trong repo `hotel` của M5: mã email, mẫu và bộ chữ email, màn Mẫu email, `messages*.properties`, test, `technical-spec-v1.md` |
| Website (M4) | Toàn bộ repo `hotel-website`, gồm chữ `emailLanguage` |
| Dùng chung | Tài liệu `WEB-I18N-01`: mỗi session chỉ sửa tài liệu milestone của mình; sửa tài liệu chung thì báo trước |

M4 không nên cần sửa mã PMS. Nếu cần, session Website nêu yêu cầu để session PMS làm.

Phần backend M5 và `messages*.properties` phải làm cùng một lượt: màn Mẫu email liệt kê theo enum, nên thêm ba giá trị mà thiếu khóa `emailTemplate.language.*` sẽ hiện khóa thô.

## 3. Quy tắc ngôn ngữ

- Email khách lấy `reservation.guest_locale` (Booking Request dùng cùng bản ghi). NULL → `vi`.
- Không lấy theo ngôn ngữ nhân viên (`pms-lang`), ngôn ngữ máy chủ, trình duyệt, ngôn ngữ khách sạn hay trang khách mở lại. Yêu cầu link Manage Booking từ trang KO cho booking JA vẫn ra email JA.
- Ngôn ngữ và phiên bản mẫu được chốt vào outbox lúc xếp hàng. Retry đọc lại đúng dữ liệu đó, không đọc lại booking.
- Mẫu tùy biến lỗi hoặc bị thu hồi → mẫu mặc định **cùng ngôn ngữ**, không rơi về EN hay VI.
- `CONTACT_INQUIRY` là thư cho nhân viên: giữ tiếng Việt, thêm nhãn ngôn ngữ trang cho `ja`, `zh-CN`, `ko`.

## 4. Phạm vi thay đổi PMS

### 4.1 Nơi phát email (10 sự kiện)

| Sự kiện | Nơi phát |
| --- | --- |
| `BOOKING_CONFIRMED`, `BOOKING_DEPOSIT_REQUIRED`, `BOOKING_REQUEST_RECEIVED` | `PublicBookingService` |
| `BOOKING_REQUEST_APPROVED`, `_REJECTED`, `_EXPIRED` | `BookingRequestEmails` |
| `DEPOSIT_PAYMENT_CONFIRMED` | `ReservationDepositTermsService` |
| `BOOKING_DEPOSIT_TIMEOUT_CANCELLED` | `DepositTimeoutCancellationService` |
| `BOOKING_CANCELLED` | `ManageBookingCancellationService` |
| `MANAGE_BOOKING_LINK` | `ManageBookingLookupService` |

Tất cả dùng chung một hàm đổi `guest_locale` thành `OutboxEmailLanguage`. Khóa chống trùng, điều kiện gửi, thời hạn và giao dịch nghiệp vụ không đổi.

### 4.2 Nội dung và bộ dựng email

- `OutboxEmailLanguage`: thêm `ja`, `zh-CN`, `ko`.
- Thêm 30 mẫu `templates/booking/mail/{ja,zh-CN,ko}/*.txt` và 3 bộ `mail/booking-mail_{ja,zh_CN,ko}.properties`: tiêu đề, lời chào, chữ ký, nhãn thẻ đặt cọc/VietQR, thông báo thanh toán, trạng thái, nút Manage Booking, định dạng ngày. HTML và plain text cùng sinh từ các mẫu này.
- `EmailTemplateRenderer` chỉ vẽ thẻ chi tiết và thẻ đặt cọc cho dòng `nhãn: {{giá trị}}` với dấu `:` ASCII. Phải nhận thêm `：` (toàn chiều rộng), nếu không mẫu JA/ZH-CN do admin gõ sẽ mất thẻ và mất QR.
- Tiền giữ `VND` và số liệu như hiện nay; thời gian giữ múi giờ khách sạn. Tiêu đề giữ dạng `[tên khách sạn] … mã đặt phòng` bằng ngoặc ASCII.
- Không đổi: placeholder, mã đặt phòng, số tiền, tài khoản ngân hàng, nội dung chuyển khoản, QR, tên khách sạn.
- Email không chứa văn bản chính sách hủy/điều khoản; M5 không dịch hay duyệt văn bản pháp lý nào.

### 4.3 Dịch

- Bản gốc là mẫu mặc định VI (đối chiếu EN). Thuật ngữ cọc thống nhất với Website: 予約金 / 预付款 / 예약금.
- Bản dịch do Claude soạn, cần người bản ngữ xem trước khi công bố locale (mục 6.2 của kế hoạch giữ nguyên gate này).

## 5. Link Manage Booking

PMS giữ nguyên cấu hình `HOTEL_MAIL_MANAGE_LINK_TEMPLATE` và chèn tiền tố locale của email vào trước path:

| Locale | Ví dụ với cấu hình LOCAL hiện tại |
| --- | --- |
| `vi` | `http://localhost:3000/manage#token=…` (không đổi) |
| `en`, `ja`, `zh-CN`, `ko` | `http://localhost:3000/{locale}/manage#token=…` |

Hợp đồng đã đối chiếu với session Website ngày 2026-12-08:

- Đường dẫn chuẩn là `{origin}{tiền tố}/manage-booking#token=…`, tiền tố rỗng cho `vi`, còn lại `/en`, `/ja`, `/zh-CN`, `/ko`. Tham số fragment phải tên `token`.
- `/manage` và `/{locale}/manage` vẫn chuyển hướng về đúng trang và giữ fragment, nên cấu hình hiện tại dùng được. Đề xuất đổi cấu hình và `.env.example` sang `/manage-booking` để bỏ một bước chuyển hướng.
- **Gate triển khai:** trước 09:33 JST ngày 2026-12-08, Website không nhận token trên `/ja`, `/zh-CN`, `/ko` (lỗi từ M3A). Bản sửa chưa commit và chưa lên STAGING. PMS M5 không được lên môi trường nào mà Website ở đó chưa có bản sửa này.
- Áp dụng cả link trang không kèm token (email xác nhận cọc gửi muộn, thẻ thanh toán). Website không có trang đặt cọc riêng cho link email.
- Giả định Website nằm ở gốc origin. Origin, token, thời hạn, fragment, quy trình cấp link không đổi.
- Email lookup chọn ngôn ngữ theo `guest_locale` của booking (mục 3), Website không phải gửi thêm locale. Vì vậy chữ "Email hiện được gửi bằng tiếng Việt." (khóa `emailLanguage`, 5 file messages) phải đổi cùng M5 sang cách nói: email dùng ngôn ngữ đã chọn lúc đặt phòng. Đây là việc phía Website.

## 6. Màn Mẫu email

- 5 tab: Tiếng Việt | English | 日本語 | 简体中文 | 한국어, cùng kiểu với màn Nội dung đa ngôn ngữ. Giao diện quản trị vẫn VI/EN.
- Đổi tab không tải lại trang; URL vẫn là `/email-templates/{event}/{language}` (mở thẳng được, Back/Forward đúng). Có cảnh báo thay đổi chưa lưu.
- Nháp, xem trước, xuất bản, lịch sử, khôi phục, thu hồi hoạt động riêng cho từng ngôn ngữ; quyền không đổi.
- Tab khác VI hiện tiêu đề và nội dung VI đang có hiệu lực, chỉ đọc, cạnh ô đang sửa, hai khung cùng chiều cao. Không hiện khối tham chiếu EN.
- Xem trước dùng đúng bộ dựng email thật, theo locale của tab; link và QR vẫn là mẫu. Dữ liệu mẫu có tên khách CJK.
- Trang danh sách hiện trạng thái đủ 5 ngôn ngữ.

## 7. Dữ liệu, migration, rollback

- **Không cần migration** (V116 đã mở cột và CHECK cho `zh-CN`). Không sửa V114–V116.
- **Không phải nhập tay và không chèn dữ liệu:** mẫu JA/ZH-CN/KO là mẫu mặc định đi kèm mã, nên trình soạn có sẵn nội dung và email gửi được ngay ở mọi môi trường. Chỉ sinh dòng DB khi admin lưu nháp hoặc xuất bản.
- Mẫu VI/EN đã xuất bản không đổi. Ghi nhận trên LOCAL: mẫu đặt cọc VI đã tùy biến, thiếu dòng `{{paymentNotice}}` ở plain text; M5 không tự sửa.
- Rollback PMS: trước khi lùi phải xả hết outbox `ja`/`zh-CN`/`ko` đang chờ, nếu không bản cũ đánh lỗi vĩnh viễn (truy vấn kiểm ở M1 mục 9.3). Website giữ route 5 locale.

## 8. Nghiệm thu và kiểm thử

Chỉ chạy test có trọng tâm, trong bản copy riêng; dùng LOCAL với `HOTEL_MAIL_RECIPIENT_OVERRIDE` (đã có cấu hình), không gửi khách thật, không giao dịch tiền thật.

| Kiểm tra | Tiêu chí | Cần |
| --- | --- | --- |
| Ma trận mẫu | 10 sự kiện × 5 locale: đủ tiêu đề, HTML, text; không còn placeholder/khóa thô; thẻ chi tiết và đặt cọc được vẽ | M5 |
| Producer | Mỗi sự kiện lấy đúng locale đã lưu; NULL → VI; thao tác của nhân viên EN không đổi ngôn ngữ | M5 |
| Retry/pin | Cùng ngôn ngữ và phiên bản mẫu khi gửi lại | M5 |
| Link | Đúng tiền tố 5 locale, token giữ ở fragment | M5, Website |
| Màn Mẫu email | 5 tab không tải lại, cảnh báo chưa lưu, preview khớp email gửi | M5 |
| Hành trình thật | Đặt phòng `/`, `/en`, `/ja`, `/zh-CN`, `/ko` → `guest_locale` đúng → email đúng ngôn ngữ → link mở đúng trang | **M4 + M5** |

## 9. Việc cần cập nhật khi triển khai

- `technical-spec-v1.md` của PMS đang mâu thuẫn với yêu cầu mới: mục 91.1/91.6/91.13 ghi bảy sự kiện × hai ngôn ngữ, và quyết định D4 ghi email gửi tiếng Việt do chưa lưu ngôn ngữ. Sửa cùng lượt triển khai M5.
