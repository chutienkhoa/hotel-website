# FE-08 — Yêu cầu thiết kế Cổng 6 (UI/UX)

**Ngày:** 2026-12-01 · **Trạng thái:** **ACCEPTED** (PO 2026-12-01, [bản ghi Cổng 6](../GOV-05/13-gate-6-acceptance-record.md)). PO làm và duyệt mockup; không ảnh nào do Claude tạo hay sửa. [Điều chỉnh nghiệp vụ khi duyệt](../GOV-05/13-gate-6-acceptance-record.md#3-điều-chỉnh-nghiệp-vụ-khi-duyệt) ưu tiên hơn ảnh; chỗ bản triển khai khác ảnh hoặc khác tài liệu này ghi ở [06 mục 6](06-reconciliation-and-open-questions.md#6-cổng-6-sổ-sai-khác-giữa-mockup-và-bản-triển-khai).

Bộ tài liệu: [01](01-business-spec.md) · [02](02-technical-design.md) · [03](03-api-integration.md) · [04](04-test-plan.md) · [05](05-tasks-and-readiness.md) · [06](06-reconciliation-and-open-questions.md) · **07** · [08 nghiệm thu](08-po-acceptance.md).

## 1. Danh mục màn hình

| ID | Màn hình | Hình thức duyệt | Nguồn | Trạng thái |
| --- | --- | --- | --- | --- |
| S01 | Tra cứu đặt phòng | dùng lại mockup đã duyệt | `PMS-0034-my-booking-lookup-approved.png` (M07) kèm mục 4 | đã duyệt; V6-02 chờ xác nhận |
| S02 | Kiểm tra email | **mockup mới** | `FE-08-S02-check-email-desktop-v01-approved.png` | đã duyệt |
| S03 | Mở liên kết | **mockup mới** | `FE-08-S03-magic-link-entry-desktop-v01-approved.png` | đã duyệt |
| S04 | Chi tiết: đã xác nhận | **mockup mới** | `FE-08-S04-confirmed-booking-detail-desktop-v01-approved.png` | đã duyệt |
| S05 | Chi tiết: có đặt cọc | **mockup mới** | `FE-08-S05-deposit-booking-detail-desktop-v01-approved.png` | đã duyệt |
| S06 | Chi tiết: yêu cầu đặt phòng | **mockup mới** | `FE-08-S06-booking-request-detail-desktop-v01-approved.png` | đã duyệt |
| S07 | Trạng thái cuối | duyệt bằng chữ trên S04 | — | đã duyệt bằng chữ |
| S08 | Hộp xác nhận hủy | **mockup mới** | `FE-08-S08-cancellation-confirmation-desktop-v01-approved.png` | đã duyệt |
| S09 | Hủy thành công | duyệt bằng chữ trên S04 | — | đã duyệt bằng chữ |
| S10 | Lỗi và hết hạn | duyệt bằng chữ | kiểu `BookingState` (FE-07-S11) | đã duyệt bằng chữ |
| S11 | Bản mobile và responsive | **nhóm mockup mới** | `FE-08-S11-responsive-mobile-v01-approved.png` | đã duyệt |

Tra cứu dùng M07 (Q8-7). M08 (`PMS-0034-my-booking-empty-state-approved.png`) là ảnh đã duyệt theo ADR 019 nhưng FE-08 không dùng cho tra cứu. M09 (`…-my-booking-detail-draft.png`) là bản nháp, không dùng. M06 không dùng làm màn (D5-04).

Tên tệp và SHA-256 đúng như [bản ghi Cổng 6](../GOV-05/13-gate-6-acceptance-record.md#2-chuẩn-được-duyệt). Không có ảnh tablet.

## 2. Quy chuẩn chung

- Modern Tropical đã duyệt: xanh chính `#17391F`, nền `#FBF7F1`, footer `#102C21`; Reddit Sans; Oooh Baby chỉ ở banner (ADR 027) và vị trí đã duyệt; icon Lucide; token trong `theme.css`.
- Header, footer, menu di động **giữ nguyên**; "Đặt phòng của tôi" đã có và được đánh dấu khi ở trang này.
- Banner ảnh chỉ ở trang tra cứu (S01, S02, S03). **Trang chi tiết không có banner** (Q8-6): S04–S09 và lỗi của trang chi tiết dùng header nền kem.
- Màu trạng thái theo bảng đã duyệt (DV-13); luôn có chữ, không chỉ màu.
- Vùng chạm ≥ 44 px; focus rõ; thứ tự bàn phím theo thứ tự nhìn; lỗi gắn với ô; đổi trạng thái được đọc lên (`role="status"`), lỗi cần chú ý nhận focus.
- Chữ từ PMS (tên khách, tên phòng, điều khoản, ngân hàng) dài, không khoảng trắng phải ngắt dòng.

### Ràng buộc nghiệp vụ cho mọi màn

1. PMS quyết định trạng thái, số tiền, cọc và khả năng hủy; không tự tính.
2. **Không viết giờ không có múi giờ.** Từ PMS-WEB-08 (2026-12-02): hạn hủy, hạn xử lý yêu cầu, lúc xử lý được viết khi PMS nêu `booking.timeZone` dùng được, thành dòng thêm ở thẻ thông tin đặt phòng, kèm chú thích "giờ khách sạn" và tên múi giờ; PMS không nêu múi giờ thì không hiện. Mốc cọc vẫn theo `deposit.timeZone`. Không dùng giờ của trình duyệt, không đếm ngược.
3. Không bao giờ hiện: giá từng đêm, yêu cầu đặc biệt, email, điện thoại của khách, chế độ đặt, lý do từ chối, ai hủy, phí hủy, số phòng, mô tả phòng, mã nội bộ, mã lỗi, `requestId`, câu về thuế.
4. Không nút sửa đặt phòng, rút yêu cầu, "tôi đã chuyển khoản", tải chứng từ, "Add to Calendar", danh sách đặt phòng.
5. Không hứa email "đã gửi".

## 3. Trường dữ liệu có thể dùng

Đây là toàn bộ dữ liệu website trả cho trang chi tiết; thiết kế không thêm trường nào.

| Trường | Ghi chú |
| --- | --- |
| Mã đặt phòng | 10 ký tự, ví dụ `7K3M9Q2XDA` |
| Trạng thái | 8 trạng thái PMS; nhãn đã có (Chờ xác nhận … Không đến nhận phòng) |
| Tên liên hệ | **có thể vắng** |
| Ngày nhận, ngày trả, số đêm, người lớn, trẻ em | ngày dạng "Th 4, 30/09/2026" · "Wed, 30 Sep 2026" |
| Loại phòng × số lượng | tên có thể chỉ có một ngôn ngữ |
| Ảnh, sức chứa tối đa, diện tích, liên kết phòng | PO 2026-12-01 (PMS-WEB-05), theo mockup S04; **đều có thể vắng**; từ danh sách loại phòng đang công bố |
| Tổng tiền | đã định dạng theo ngôn ngữ |
| Khả năng hủy | có hoặc không |
| Điều khoản hủy đã chấp nhận | **có thể vắng**; chỉ tiếng Việt |
| Đi theo luồng yêu cầu | có hoặc không |
| Cọc | **có thể vắng**; tổng, phải cọc, đã nhận, còn thiếu, hạn, hết gia hạn, tài khoản và nội dung chuyển khoản, hoàn tiền (chỉ khi hủy do thiếu cọc) |

## 4. S01 — Tra cứu (M07)

| Mục | Yêu cầu |
| --- | --- |
| Bắt buộc | banner (vị trí ảnh `manage-booking`), tiêu đề; thẻ chồng đáy banner với **Mã đặt phòng**, **Email**, một nút; dải giải thích trạng thái; liên hệ khách sạn; câu chỉ nơi tìm mã |
| Điều chỉnh so với M07 (cần PO xác nhận) | mã mẫu `7K3M9Q2XDA`; nói rõ sẽ gửi liên kết qua email; nút "Gửi liên kết xem đặt phòng"; thẻ trạng thái bỏ "e.g. no availability" và "by you or by our team"; chữ Reddit Sans, chữ banner theo ADR 027; không icon mạng xã hội; footer đã duyệt (DV-02, DV-34) |
| Cấm | trường thứ ba (điện thoại, OTP, mật khẩu); dữ liệu đặt phòng; "tìm thấy / không tìm thấy" |
| Trạng thái | trống; lỗi ô (thiếu, sai dạng, quá dài); đang gửi (khóa nút, một lần gửi); quá giới hạn, gián đoạn, chưa rõ đã gửi (S10); còn phiên đang mở: lối "Xem đặt phòng đang mở" |

| Khóa | VI | EN |
| --- | --- | --- |
| Tiêu đề | Quản lý đặt phòng | Manage My Booking |
| Mô tả | Nhập mã đặt phòng và email để nhận liên kết xem đặt phòng. | Enter your booking reference and email to receive a secure link. |
| Mã | Mã đặt phòng | Booking reference |
| Gợi ý mã | 10 ký tự trong email xác nhận, ví dụ 7K3M9Q2XDA | 10 characters from your confirmation email, e.g. 7K3M9Q2XDA |
| Email | Email đặt phòng | Booking email |
| Nút · đang gửi | Gửi liên kết xem đặt phòng · Đang gửi… | Email me a secure link · Sending… |
| Lỗi mã | Nhập mã đặt phòng. · Mã gồm 10 ký tự chữ và số. | Enter your booking reference. · The reference has 10 letters and numbers. |
| Lỗi email | Nhập email. · Email chưa đúng dạng. · Email quá dài. | Enter your email. · Check the email format. · This email is too long. |

## 5. S02 — Kiểm tra email

Hiện sau **mọi** lần gửi đúng định dạng, khớp hay không.

| Mục | Yêu cầu |
| --- | --- |
| Bắt buộc | tiêu đề trung tính; câu điều kiện "Nếu … khớp"; liên kết dùng một lần, sớm hết hạn; gợi ý thư rác và chờ vài phút; (EN) email bằng tiếng Việt; "Gửi yêu cầu khác"; liên hệ khách sạn |
| Cấm | xác nhận đặt phòng hay email tồn tại; "chúng tôi đã gửi"; lặp lại email hay mã đã nhập; số phút hết hạn; dữ liệu đặt phòng; nút mở hộp thư |
| Trạng thái | một |

| Khóa | VI | EN |
| --- | --- | --- |
| Tiêu đề | Kiểm tra email của bạn | Check your email |
| Nội dung | Nếu mã đặt phòng và email khớp với một đặt phòng, liên kết xem đặt phòng sẽ được gửi tới email đó. | If the reference and email match a booking, a link will be sent to that address. |
| Liên kết | Liên kết chỉ dùng một lần và sớm hết hạn. | The link works once and expires soon. |
| Chưa nhận được | Hãy đợi vài phút và kiểm tra thư rác. Vẫn chưa có, vui lòng liên hệ khách sạn. | Wait a few minutes and check your spam folder. Still nothing? Please contact the hotel. |
| Ghi chú EN | — | The email is currently sent in Vietnamese. |
| Nút | Gửi yêu cầu khác | Send another request |

## 6. S03 — Mở liên kết

| Mục | Yêu cầu |
| --- | --- |
| Bắt buộc | tiêu đề; câu giải thích; **một nút chính khách phải bấm**; "Xin liên kết mới"; liên hệ |
| Cấm | tự đổi liên kết khi trang mở; hiện token, mã, email hay bất kỳ dữ liệu đặt phòng; đếm ngược |
| Trạng thái | sẵn sàng; đang mở (khóa nút); thành công (chuyển sang chi tiết); liên kết không dùng được, chưa rõ, quá giới hạn, gián đoạn (S10) |
| Ghi chú | tải lại trang thì liên kết không còn trên địa chỉ: hiện S01 kèm câu "mở lại liên kết trong email"; mở liên kết mới thay đặt phòng đang xem |

| Khóa | VI | EN |
| --- | --- | --- |
| Tiêu đề | Mở đặt phòng của bạn | Open your booking |
| Nội dung | Bấm nút bên dưới để xem đặt phòng. Liên kết chỉ dùng được một lần. | Select the button below to view your booking. This link works once. |
| Nút · đang mở | Xem đặt phòng của tôi · Đang mở… | View my booking · Opening… |
| Mở lại | Hãy mở lại liên kết trong email, hoặc xin liên kết mới. | Open the link in your email again, or request a new one. |

## 7. S04 — Chi tiết: đã xác nhận

Áp dụng `presentation = confirmed` (gồm yêu cầu đã duyệt).

| Mục | Yêu cầu |
| --- | --- |
| Bắt buộc | mã có nút sao chép; nhãn trạng thái; một câu; kỳ lưu trú; loại phòng; tên liên hệ khi có; tổng tiền; điều khoản hủy (vắng: câu mời liên hệ); "Cập nhật"; "Đóng phiên"; liên hệ; **"Hủy đặt phòng" chỉ khi PMS cho phép** (nút phụ) |
| Không hủy được | thay nút bằng câu chung, không nêu lý do |
| Cấm | mục 2 điều 2–5; mọi dữ liệu ngoài mục 3 |
| Trạng thái | đang tải; đầy đủ; thiếu tên hoặc điều khoản; điều khoản dài; nhiều loại phòng; đang cập nhật |

| Khóa | VI | EN |
| --- | --- | --- |
| Tiêu đề | Đặt phòng của bạn | Your booking |
| Đã xác nhận | Đặt phòng của bạn đã được xác nhận. | Your booking is confirmed. |
| Nhãn | Mã đặt phòng · Trạng thái · Nhận phòng · Trả phòng · Số đêm · Khách · Phòng · Người liên hệ · Tổng tiền · Chính sách hủy | Booking reference · Status · Check-in · Check-out · Nights · Guests · Rooms · Contact name · Total · Cancellation policy |
| Chỉ tiếng Việt | — | The policy you accepted is available in Vietnamese only. |
| Không có điều khoản | Vui lòng liên hệ khách sạn về điều kiện hủy của đặt phòng này. | Please contact the hotel about this booking’s cancellation terms. |
| Không tự hủy được | Đặt phòng này không hủy trực tuyến được. Vui lòng liên hệ khách sạn. | This booking can’t be cancelled online. Please contact the hotel. |
| Hành động | Hủy đặt phòng · Cập nhật · Đóng phiên | Cancel booking · Refresh · Close session |
| Ghi chú đóng | Đóng phiên trên trình duyệt này. | Ends your session on this browser. |

## 8. S05 — Chi tiết: có đặt cọc

S04 cộng khối cọc, lấy **trạng thái hiện tại** từ PMS (không lấy từ trang kết quả đặt phòng). Mobile: khối cọc còn mở đứng trước kỳ lưu trú.

| Biến thể | Bắt buộc | Cấm |
| --- | --- | --- |
| Chờ đặt cọc | phải cọc, đã nhận, còn thiếu; hạn kèm múi giờ; ngân hàng, số tài khoản (sao chép), chủ tài khoản, chi nhánh khi có, nội dung chuyển khoản (sao chép); mốc hết gia hạn; cảnh báo tự hủy | đếm ngược, "tôi đã chuyển", tải chứng từ |
| Đang gia hạn | như trên, cảnh báo đã quá hạn | như trên |
| Chờ hủy | cảnh báo, số tiền, mời liên hệ | **tài khoản, nội dung chuyển khoản**, lời mời chuyển tiền |
| Đã nhận cọc | số khách sạn đã xác nhận nhận được | tài khoản |
| Thiếu hướng dẫn | "liên hệ khách sạn để nhận hướng dẫn" | tài khoản trống |
| Thiếu múi giờ nhận ra được | ẩn dòng hạn, mời liên hệ | giờ UTC, giờ máy khách |

Không có khối cọc thì **không** hiện gì về cọc, kể cả "không cần đặt cọc". Nút hủy vẫn chỉ theo PMS.

| Khóa | VI | EN |
| --- | --- | --- |
| Tiêu đề khối | Đặt cọc | Deposit |
| Chờ | Vui lòng chuyển khoản tiền đặt cọc để giữ đặt phòng. | Please transfer the deposit to keep your booking. |
| Nhãn | Tiền cọc · Đã nhận · Còn thiếu · Hạn thanh toán · Hết gia hạn · Ngân hàng · Số tài khoản · Chủ tài khoản · Chi nhánh · Nội dung chuyển khoản | Deposit · Received · Outstanding · Pay by · Grace period ends · Bank · Account number · Account holder · Branch · Transfer message |
| Tự hủy | Nếu khách sạn chưa xác nhận đủ tiền cọc đúng hạn, đặt phòng có thể bị hủy tự động. | If the hotel hasn’t confirmed the full deposit in time, the booking may be cancelled automatically. |
| Gia hạn | Đã quá hạn thanh toán. Đang trong thời gian gia hạn. | The payment deadline has passed. You are in the grace period. |
| Chờ hủy | Đã hết thời gian nhận tiền cọc. Đừng chuyển khoản; vui lòng liên hệ khách sạn. | The deposit period has ended. Don’t transfer money; please contact the hotel. |
| Đã nhận | Khách sạn đã xác nhận nhận tiền cọc. | The hotel has confirmed your deposit. |
| Thiếu hướng dẫn | Vui lòng liên hệ khách sạn để nhận hướng dẫn chuyển khoản. | Please contact the hotel for transfer instructions. |

## 9. S06 — Chi tiết: yêu cầu đặt phòng

| Biến thể | Điều kiện | Câu chính |
| --- | --- | --- |
| Đang chờ (`request-waiting`) | chờ duyệt, chưa tới hạn | chưa xác nhận, chưa giữ phòng |
| Quá hạn chưa chốt (`request-overdue`) | vẫn chờ duyệt, đã tới hạn | đã quá thời hạn xử lý, liên hệ; **nhãn trạng thái vẫn "Chờ xác nhận"** |

| Mục | Yêu cầu |
| --- | --- |
| Bắt buộc | mã; nhãn; câu "phòng chưa được giữ"; kỳ lưu trú; phòng; tổng tiền (giá đã báo); điều khoản; "Cập nhật"; "Đóng phiên"; liên hệ |
| Cấm | **mọi nút hủy hay rút yêu cầu**; khối cọc; ngày giờ hết hạn (tới khi có P1); "đã giữ phòng"; "Đã hết hạn" khi PMS chưa chốt |

| Khóa | VI | EN |
| --- | --- | --- |
| Đang chờ | Khách sạn đã nhận yêu cầu của bạn và chưa xác nhận. Phòng chưa được giữ. | The hotel has received your request and hasn’t confirmed it. No room is held yet. |
| Quá hạn | Yêu cầu đã quá thời hạn xử lý. Vui lòng liên hệ khách sạn. | This request is past its response time. Please contact the hotel. |
| Muốn đổi | Cần thay đổi hoặc rút yêu cầu, vui lòng liên hệ khách sạn. | To change or withdraw your request, please contact the hotel. |

## 10. S07 — Trạng thái cuối (duyệt bằng chữ, bố cục S04)

Giữ mã, nhãn, kỳ lưu trú, phòng, tổng, "Đóng phiên", liên hệ; **không** nút hủy. `REJECTED`, `EXPIRED` thêm lối "Xem phòng".

| `presentation` | VI | EN |
| --- | --- | --- |
| `rejected` | Yêu cầu đặt phòng không được chấp nhận. | Your booking request wasn’t accepted. |
| `expired` | Yêu cầu đặt phòng đã hết hạn. | Your booking request has expired. |
| `cancelled` | Đặt phòng đã được hủy. | This booking has been cancelled. |
| `cancelled-deposit-timeout` | Đặt phòng đã bị hủy vì khách sạn chưa xác nhận đủ tiền cọc đúng hạn. | This booking was cancelled because the full deposit wasn’t confirmed in time. |
| — hoàn tiền đang xử lý | Khoản hoàn {số tiền} đang được xử lý. | A refund of {amount} is being processed. |
| — hoàn tiền đã xong | Khách sạn đã ghi nhận hoàn {số tiền}. | The hotel has recorded a refund of {amount}. |
| `checked-in` | Bạn đã nhận phòng. | You have checked in. |
| `checked-out` | Kỳ lưu trú đã kết thúc. | Your stay has ended. |
| `no-show` | Đặt phòng được ghi nhận là không đến nhận phòng. | This booking is recorded as a no-show. |

Trạng thái đã nhận phòng, trả phòng, không đến có thể kèm dòng "đã nhận cọc" của S05. Không hiện hoàn tiền ngoài trường hợp hủy do thiếu cọc.

## 11. S08 — Hộp xác nhận hủy

| Mục | Yêu cầu |
| --- | --- |
| Mở khi | chỉ từ nút "Hủy đặt phòng", tức chỉ khi PMS cho phép |
| Bắt buộc | tiêu đề; mã và ngày lưu trú; điều khoản đã chấp nhận (cuộn khi dài); câu cảnh báo chuyển khoản **luôn hiện** (PO duyệt, BE-20 Q-1); "Giữ đặt phòng" (focus mặc định) và "Xác nhận hủy" |
| Cấm | phí, hoàn tiền, hạn hủy dạng ngày giờ trong hộp xác nhận (hạn hủy hiện ở thẻ thông tin đặt phòng, PMS-WEB-08), ô lý do |
| Trạng thái | mở; đang hủy (khóa cả hai nút, không đóng được, đọc "Đang hủy"); xong (đóng, sang S09 hoặc S10) |
| Bàn phím | giữ focus trong hộp; Esc bằng "Giữ đặt phòng"; đóng thì trả focus về nút đã mở |

| Khóa | VI | EN |
| --- | --- | --- |
| Tiêu đề | Hủy đặt phòng này? | Cancel this booking? |
| Nội dung | Thao tác này không hoàn tác được. | This can’t be undone. |
| Cảnh báo | Nếu quý khách đã chuyển khoản tiền đặt cọc nhưng khách sạn chưa xác nhận thanh toán, vui lòng liên hệ khách sạn trước khi hủy đặt phòng. | If you have already transferred the deposit but the hotel has not confirmed it, please contact the hotel before cancelling. |
| Nút | Giữ đặt phòng · Xác nhận hủy · Đang hủy… | Keep booking · Confirm cancellation · Cancelling… |

## 12. S09 — Hủy thành công (duyệt bằng chữ, bố cục S04)

| Mục | Yêu cầu |
| --- | --- |
| Hiện khi | **chỉ** khi PMS xác nhận đã hủy. Chưa rõ thì là S10 |
| Bắt buộc | thông báo thành công; mã; trạng thái đọc lại từ PMS; "Đóng phiên"; liên hệ; "Xem phòng". Không đọc lại được chi tiết thì vẫn báo thành công với mã đang hiển thị, không dựng thêm dữ liệu |
| Cấm | phí, hoàn tiền, "email đã gửi" |

| Khóa | VI | EN |
| --- | --- | --- |
| Tiêu đề | Đã hủy đặt phòng | Booking cancelled |
| Nội dung | Khách sạn đã ghi nhận hủy đặt phòng của bạn. Hãy giữ mã đặt phòng nếu cần liên hệ. | Your booking has been cancelled. Keep your reference in case you need to contact the hotel. |

## 13. S10 — Lỗi và hết hạn (duyệt bằng chữ)

Mỗi lúc một trạng thái; có liên hệ khách sạn; **không** dữ liệu đặt phòng khi chưa xác minh hoặc đã hết phiên; không mã lỗi.

| Trạng thái | VI | EN | Hành động |
| --- | --- | --- | --- |
| Chưa xác minh (vào thẳng) | Hãy yêu cầu liên kết để xem đặt phòng. | Request a link to view your booking. | về tra cứu |
| Phiên hết hạn | Phiên xem đã hết. Hãy yêu cầu liên kết mới. | Your session has ended. Please request a new link. | về tra cứu |
| Đã đóng phiên | Đã đóng phiên trên trình duyệt này. | Your session on this browser is closed. | về tra cứu |
| Liên kết không dùng được (sai, hết hạn, đã dùng) | Liên kết này không dùng được. Hãy yêu cầu liên kết mới. | This link can’t be used. Please request a new one. | xin liên kết mới |
| Mở liên kết chưa rõ | Chưa mở được đặt phòng. Hãy mở lại liên kết trong email hoặc xin liên kết mới. | We couldn’t open your booking. Open the email link again or request a new one. | xin liên kết mới |
| Gửi yêu cầu chưa rõ | Chưa chắc yêu cầu đã được nhận. Hãy kiểm tra email trước khi gửi lại. | We’re not sure your request arrived. Check your email before trying again. | gửi lại |
| Quá giới hạn | Bạn thao tác quá nhanh. Thử lại sau {thời gian}. | Too many attempts. Try again in {time}. | nút mở lại khi hết giờ; không tự gửi |
| Gián đoạn (chắc chắn chưa thực hiện) | Chưa thực hiện được lúc này. Vui lòng thử lại sau. | That didn’t go through. Please try again later. | thử lại |
| Không đọc được chi tiết | Chưa xem được đặt phòng lúc này. | We can’t show your booking right now. | thử lại, đóng phiên |
| Hủy bị từ chối: trạng thái | Đặt phòng này không hủy trực tuyến được. Vui lòng liên hệ khách sạn. | This booking can’t be cancelled online. Please contact the hotel. | cập nhật |
| Hủy bị từ chối: không đủ điều kiện | như trên | as above | cập nhật |
| Hủy bị từ chối: quá hạn | Đã quá thời hạn hủy miễn phí. Vui lòng liên hệ khách sạn. | The free cancellation period has passed. Please contact the hotel. | cập nhật |
| Hủy đang xử lý | Yêu cầu hủy đang được xử lý. Hãy kiểm tra lại sau ít phút. | Your cancellation is being processed. Please check again shortly. | kiểm tra lại |
| Hủy chưa rõ | Chưa xác định được đặt phòng đã hủy hay chưa. Hãy kiểm tra lại. | We can’t confirm yet whether the booking was cancelled. Please check again. | kiểm tra lại; gửi lại yêu cầu hủy |
| Tab khác đã đổi đặt phòng | Trình duyệt đang mở một đặt phòng khác. Chưa hủy gì. | A different booking is now open in this browser. Nothing was cancelled. | tải đặt phòng đang mở |
| Không đọc được cấu hình khách sạn | khối gián đoạn chung đã có | existing outage block | thử lại |

## 14. S11 — Mobile và responsive

| Mục | Yêu cầu |
| --- | --- |
| Mockup | 390 cho S01, S02, S03, S04, S05, S06, S08; 768 cho S04 và S05 |
| Kiểm khi triển khai | 1440, 768, 390; không tràn ngang ở 320 |
| Thứ tự mobile của chi tiết | mã và trạng thái → cọc còn mở → kỳ lưu trú và phòng → tổng tiền → điều khoản → hành động → liên hệ |
| Desktop từ 1280 | cột trái: kỳ lưu trú, tổng, điều khoản; cột phải: cọc, hành động, liên hệ |
| Hộp xác nhận | hai nút đủ lớn, cảnh báo nhìn thấy mà không cần cuộn quá điều khoản (điều khoản cuộn trong khung riêng) |
| Chữ dài | tên phòng, điều khoản, số tài khoản, bản tiếng Việt và tiếng Anh dài |

## 15. Component tái dùng

| Thành phần | Dùng ở |
| --- | --- |
| `HeroBanner`, `BannerDock` | S01–S03 |
| `TextField`, `Button`, `ErrorSummary` | S01 |
| `BookingState`, `Support` | S02, S03, S10 |
| `BookingStatusBadge`, `CopyButton` | S04–S09 |
| Hàng và khối tài khoản của `DepositPanel` (tách dùng chung, không đổi giao diện FE-07) | S05 |
| Kiểu thẻ tóm tắt, `Notes`, `Medallion` | S04–S09 |
| `Dialog` | S08 |
| `LegalFallbackNotice` | điều khoản ở EN |

Liên kết phụ "Quản lý đặt phòng" ở trang kết quả FE-07 (S5, S6 của FE-07) làm ở M4 (Q8-11): liên kết thường tới `/manage-booking`, không điền sẵn mã hay thông tin khách; vị trí PO nêu khi duyệt Cổng 6.
