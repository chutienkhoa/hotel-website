# FE-07 — Nội dung VI/EN (Q7-4)

**Ngày:** 2026-12-01 · **Trạng thái (PO sign-off Cổng 5):** chấp nhận các chuỗi đã trình bày trong báo cáo Design Gate 5 (cột **Gate 5** = **A**, 21 chuỗi; chuỗi đồng ý khi có cọc được trình bày rút gọn). Các chuỗi còn lại **được phép hoàn thiện, chưa được PO duyệt từng chuỗi**; PO nghiệm thu nội dung thực tế trên localhost theo từng mốc ([bản ghi mục 6](../GOV-05/12-gate-5-acceptance-record.md#6-nội-dung-vien-q7-4)). Không ghi nhận PO đã rà thủ công toàn bộ.

Bảng sinh từ `messages/vi.json` và `messages/en.json` (mục `booking.checkout`, 215 chuỗi mỗi ngôn ngữ). M2…M5 dùng các chuỗi này. Component đọc từ đây, không viết chữ trực tiếp.

Bộ tài liệu: [01](01-business-spec.md) · [05](05-tasks-and-readiness.md) · [06](06-reconciliation-and-open-questions.md) · [07](07-design-gate5-requirements.md) · **08** · [09](09-acceptance-record.md).

**Nguồn:** **PO** = nêu trong chỉ thị "FE-07 — Design Gate 5 Final Handover" · **M** = theo chữ trên mockup được duyệt · **Đ** = Claude đề xuất (chuỗi mới hoặc sửa chữ mockup vì trái nghiệp vụ, [06 mục 8](06-reconciliation-and-open-questions.md#8-cổng-5-sổ-sai-khác-giữa-mockup-và-nghiệp-vụ)). `[…]` là liên kết; `{…}` là chỗ website điền dữ liệu.

**Chuỗi M2, M3 mới thêm so với bản trình ký (chờ nghiệm thu trên localhost):** `summary.validityTitle`, `expired.needTitle`, `expired.needDescription`, `expired.newTitle`, `expired.newTotal`, `expired.oldTotal`, `expired.changed`. M3 bỏ `guest.reviewPending.*`. `actions.newTerms` (EN) đổi theo G5-Q8.

**M4, M5 (chờ nghiệm thu trên localhost):** thêm `actions.viewResult`, `processing.checkingDescription`, `processing.checkingKeep`, `result.deposit.timeZoneLabel`, `changes.newTotal`, `changes.previousMode`, `changes.currentMode`, `changes.same`, `unavailable.suggestionTitle`, `recovery.doNotRebookLost`, `states.outage.resultNote`, `refused.badge`, `concluded.usedTitle`, `concluded.notBookedTitle`, `concluded.stayPastTitle`. Bỏ `review.notOpen.*` (thông báo tạm của M3), `result.deposit.remainingMinutes`, `remainingHours` (website không tự tính thời hạn), `changes.nightly`, `refused.stayRule` (không dùng).

## Chung: tiêu đề, bước (S2–S10)

| Khóa | Tiếng Việt | English | Nguồn | Gate 5 |
| --- | --- | --- | --- | --- |
| `pageTitle.booking` | Đặt phòng | Book your stay | M |  |
| `pageTitle.review` | Xem lại thông tin đặt phòng | Review your booking | M |  |
| `pageTitle.result` | Kết quả đặt phòng | Booking result | M |  |
| `breadcrumb` | Đặt phòng | Booking | Đ |  |
| `stepsLabel` | Các bước đặt phòng | Booking steps | Đ |  |
| `steps.guest` | Thông tin khách | Guest details | M |  |
| `steps.review` | Xem lại | Review | M |  |
| `steps.result` | Kết quả | Result | M |  |
| `stepDone` | Đã xong | Completed | Đ |  |

## Nút và liên kết (S1–S11)

| Khóa | Tiếng Việt | English | Nguồn | Gate 5 |
| --- | --- | --- | --- | --- |
| `actions.start` | Tiếp tục đặt phòng | Continue booking | PO | **A** |
| `actions.continue` | Tiếp tục xem lại | Continue to review | PO | **A** |
| `actions.backToRooms` | Quay lại chọn phòng | Return to room selection | PO |  |
| `actions.backToEdit` | Quay lại chỉnh sửa | Back to edit | M |  |
| `actions.edit` | Chỉnh sửa | Edit | M |  |
| `actions.submitInstant` | Đặt phòng | Book now | PO |  |
| `actions.submitRequest` | Gửi yêu cầu | Send request | PO |  |
| `actions.newQuote` | Lấy báo giá mới | Get a new quote | PO | **A** |
| `actions.newTerms` | Xem giá và điều kiện mới | View updated price and terms | Đ |  |
| `actions.check` | Kiểm tra lại | Check again | PO |  |
| `actions.resend` | Gửi lại | Send again | Đ |  |
| `actions.retry` | Thử lại | Try again | Đ |  |
| `actions.retryAfter` | Thử lại sau {seconds} giây | {seconds, plural, one {Try again in # second} other {Try again in # seconds}} | Đ |  |
| `actions.bookAnother` | Đặt thêm | Make another booking | Đ |  |
| `actions.viewResult` | Xem kết quả đặt phòng | View booking result | Đ |  |
| `actions.contact` | Liên hệ khách sạn | Contact hotel | PO | **A** |
| `actions.home` | Về trang chủ | Return to homepage | PO |  |
| `actions.viewRooms` | Xem phòng khác | View other rooms | M |  |
| `actions.selectRooms` | Chọn phòng | Select rooms | PO |  |
| `actions.copy` | Sao chép {label} | Copy {label} | Đ |  |
| `actions.copied` | Đã sao chép | Copied | Đ |  |

## S2 — Thông tin khách

| Khóa | Tiếng Việt | English | Nguồn | Gate 5 |
| --- | --- | --- | --- | --- |
| `guest.title` | Thông tin người đặt phòng | Your details | M | **A** |
| `guest.description` | Vui lòng nhập thông tin để khách sạn liên hệ với bạn. | Enter your details so the hotel can contact you. | M |  |
| `guest.fullName` | Họ và tên | Full name | M |  |
| `guest.email` | Email | Email | M |  |
| `guest.phone` | Số điện thoại | Phone number | M |  |
| `guest.notes` | Yêu cầu đặc biệt | Special requests | M |  |
| `guest.optional` | không bắt buộc | optional | M |  |
| `guest.counter` | {count, number} / {max, number} | {count, number} / {max, number} | Đ |  |
| `guest.errors.fullName.required` | Nhập họ và tên. | Enter your full name. | Đ |  |
| `guest.errors.fullName.tooLong` | Họ và tên tối đa {max, number} ký tự. | Full name can be up to {max, number} characters. | Đ |  |
| `guest.errors.fullName.invalid` | Họ và tên có ký tự không hợp lệ. | Full name contains characters that are not allowed. | Đ |  |
| `guest.errors.email.required` | Nhập email. | Enter your email. | Đ |  |
| `guest.errors.email.tooLong` | Email tối đa {max, number} ký tự. | Email can be up to {max, number} characters. | Đ |  |
| `guest.errors.email.invalid` | Email chưa đúng định dạng. | Enter a valid email address. | Đ |  |
| `guest.errors.phone.required` | Nhập số điện thoại. | Enter your phone number. | Đ |  |
| `guest.errors.phone.tooLong` | Số điện thoại quá dài. | The phone number is too long. | Đ |  |
| `guest.errors.phone.invalid` | Số điện thoại gồm 9 đến 14 chữ số, có thể bắt đầu bằng +. | Use 9 to 14 digits, optionally starting with +. | Đ | **A** |
| `guest.errors.notes.required` | Nhập yêu cầu đặc biệt. | Enter your special requests. | Đ |  |
| `guest.errors.notes.tooLong` | Yêu cầu đặc biệt tối đa {max, number} ký tự. | Special requests can be up to {max, number} characters. | Đ |  |
| `guest.errors.notes.invalid` | Yêu cầu đặc biệt có ký tự không hợp lệ. | Special requests contain characters that are not allowed. | Đ |  |

## S2, S3 — Tóm tắt đặt phòng

| Khóa | Tiếng Việt | English | Nguồn | Gate 5 |
| --- | --- | --- | --- | --- |
| `summary.title` | Thông tin đặt phòng | Booking summary | M |  |
| `summary.selectedTitle` | Phòng đã chọn | Selected rooms | Đ |  |
| `summary.checkIn` | Nhận phòng | Check-in | M |  |
| `summary.checkOut` | Trả phòng | Check-out | M |  |
| `summary.nights` | Số đêm | Nights | M |  |
| `summary.guests` | Số khách | Guests | M |  |
| `summary.priceDetails` | Chi tiết giá | Price details | M |  |
| `summary.total` | Tổng cộng | Total | M |  |
| `summary.previousTotal` | Giá theo báo giá trước đó | Price from the previous quote | PO | **A** |
| `summary.cancellation` | Chính sách hủy | Cancellation policy | M |  |
| `summary.deposit` | Đặt cọc | Deposit | M |  |
| `summary.viewDetails` | Xem chi tiết | View details | M |  |
| `summary.depositAmount` | Số tiền đặt cọc: {amount} | Deposit amount: {amount} | Đ |  |
| `summary.expand` | Mở thông tin đặt phòng | Show booking summary | Đ |  |
| `summary.collapse` | Thu gọn thông tin đặt phòng | Hide booking summary | Đ |  |
| `summary.validityTitle` | Thời hạn báo giá | Quote validity | M |  |

## S3, S8 — Xem lại và đồng ý

| Khóa | Tiếng Việt | English | Nguồn | Gate 5 |
| --- | --- | --- | --- | --- |
| `review.importantTitle` | Lưu ý quan trọng | Please note | M |  |
| `review.instantNotice` | Đặt phòng này được xác nhận ngay khi gửi thành công. | This booking is confirmed as soon as it is successfully sent. | Đ |  |
| `review.notHeld` | Phòng chưa được giữ cho tới khi đặt phòng được xác nhận. | Rooms are not held until the booking is confirmed. | Đ |  |
| `review.checkDetails` | Vui lòng kiểm tra kỹ thông tin trước khi đặt. | Please check your details carefully before booking. | Đ |  |
| `review.requestNotice` | Đây là yêu cầu đặt phòng. Phòng chưa được giữ cho tới khi khách sạn xác nhận. | This is a booking request. Rooms are not held until the hotel confirms. | Đ |  |
| `review.consent` | Tôi đã đọc và đồng ý với [Chính sách hủy], [Điều khoản đặt phòng] và [Quyền riêng tư] của khách sạn. | I have read and agree to the hotel's [Cancellation Policy], [Booking Terms] and [Privacy Policy]. | Đ | **A** |
| `review.consentWithDeposit` | Tôi đã đọc và đồng ý với điều kiện đặt cọc ở trên, cùng [Chính sách hủy], [Điều khoản đặt phòng] và [Quyền riêng tư] của khách sạn. | I have read and agree to the deposit terms above and the hotel's [Cancellation Policy], [Booking Terms] and [Privacy Policy]. | Đ | **A** |
| `review.consentChanged` | Tôi đã đọc và đồng ý với giá và điều kiện mới, cùng [Chính sách hủy], [Điều khoản đặt phòng] và [Quyền riêng tư] của khách sạn. | I have read and agree to the new price and terms and the hotel's [Cancellation Policy], [Booking Terms] and [Privacy Policy]. | Đ |  |
| `review.consentChangedWithDeposit` | Tôi đã đọc và đồng ý với giá, điều kiện đặt cọc và các điều kiện mới, cùng [Chính sách hủy], [Điều khoản đặt phòng] và [Quyền riêng tư] của khách sạn. | I have read and agree to the new price, deposit terms and conditions and the hotel's [Cancellation Policy], [Booking Terms] and [Privacy Policy]. | Đ |  |
| `review.consentRequired` | Chọn ô đồng ý để tiếp tục. | Tick the agreement box to continue. | Đ |  |

## S4 — Đang gửi, đang kiểm tra

| Khóa | Tiếng Việt | English | Nguồn | Gate 5 |
| --- | --- | --- | --- | --- |
| `processing.sendingTitle` | Đang gửi đặt phòng… | Sending your booking… | Đ |  |
| `processing.sendingRequestTitle` | Đang gửi yêu cầu… | Sending your request… | Đ |  |
| `processing.checkingTitle` | Đang kiểm tra kết quả… | Checking the result… | Đ |  |
| `processing.description` | Chúng tôi đang gửi thông tin đặt phòng của bạn tới khách sạn. | We are sending your booking details to the hotel. | Đ |  |
| `processing.checkingDescription` | Chúng tôi đang hỏi khách sạn về kết quả đặt phòng. | We are asking the hotel about the booking result. | Đ |  |
| `processing.keepOpen` | Vui lòng không đóng trang, không bấm Quay lại và không gửi lại, để tránh đặt trùng. | Please keep this page open, don't go back and don't send again, to avoid a duplicate booking. | Đ | **A** |
| `processing.checkingKeep` | Vui lòng chờ trong giây lát. | Please wait a moment. | Đ |  |
| `processing.note` | Trang sẽ hiện kết quả ngay khi có. | The result will appear here as soon as it is available. | Đ |  |

## S5, S6 — Kết quả

| Khóa | Tiếng Việt | English | Nguồn | Gate 5 |
| --- | --- | --- | --- | --- |
| `result.confirmedTitle` | Đặt phòng thành công! | Booking confirmed! | M | **A** |
| `result.confirmedThanks` | Cảm ơn bạn đã đặt phòng tại {hotel}. | Thank you for booking with {hotel}. | Đ |  |
| `result.confirmedText` | Đặt phòng của bạn đã được xác nhận. | Your booking is confirmed. | Đ |  |
| `result.confirmedDepositText` | Đặt phòng của bạn đã được xác nhận. Vui lòng chuyển khoản đặt cọc theo thông tin bên dưới. | Your booking is confirmed. Please transfer the deposit using the details below. | Đ |  |
| `result.cancelPendingTitle` | Đặt phòng đang chờ hủy | Booking awaiting cancellation | Đ |  |
| `result.requestTitle` | Đã tiếp nhận yêu cầu đặt phòng | Booking request received | PO | **A** |
| `result.requestBadge` | Chờ khách sạn xác nhận | Awaiting hotel confirmation | PO |  |
| `result.requestThanks` | Cảm ơn bạn đã gửi yêu cầu đặt phòng tại {hotel}. | Thank you for your booking request at {hotel}. | Đ |  |
| `result.requestNotice` | Yêu cầu chưa được xác nhận và phòng chưa được giữ. | Your request is not confirmed yet and rooms are not held. | Đ | **A** |
| `result.nextTitle` | Các bước tiếp theo | What happens next | M |  |
| `result.nextReview` | Khách sạn xem xét yêu cầu và tình trạng phòng. | The hotel reviews your request and room availability. | Đ |  |
| `result.nextConfirm` | Bạn chỉ có đặt phòng khi khách sạn đã xác nhận. | You have a booking only once the hotel confirms it. | Đ |  |
| `result.nextKeep` | Hãy lưu mã đặt phòng và liên hệ khách sạn nếu cần hỗ trợ. | Keep your booking reference and contact the hotel if you need help. | Đ |  |
| `result.reference` | Mã đặt phòng | Booking reference | M |  |
| `result.status` | Trạng thái | Status | M |  |
| `result.statusConfirmed` | Đã xác nhận | Confirmed | M |  |
| `result.statusAwaitingDeposit` | Chờ đặt cọc | Deposit due | M |  |
| `result.statusDepositOverdue` | Quá hạn đặt cọc | Deposit overdue | Đ |  |
| `result.statusCancelPending` | Chờ hủy | Awaiting cancellation | Đ |  |
| `result.statusPendingApproval` | Chờ xác nhận | Pending confirmation | M |  |
| `result.keepReference` | Hãy lưu lại mã đặt phòng của bạn. | Please keep your booking reference. | Đ |  |
| `result.help` | Nếu cần hỗ trợ, vui lòng liên hệ khách sạn. | If you need help, please contact the hotel. | Đ |  |
| `result.deposit.title` | Thông tin đặt cọc | Deposit details | Đ |  |
| `result.deposit.none` | Không yêu cầu đặt cọc. | No deposit required. | PO |  |
| `result.deposit.unknown` | Chưa có thông tin đặt cọc. Vui lòng liên hệ khách sạn để xác nhận. | Deposit information is not available. Please contact the hotel to confirm. | Đ |  |
| `result.deposit.amount` | Số tiền đặt cọc | Deposit amount | Đ |  |
| `result.deposit.deadlineLabel` | Hạn chuyển khoản | Transfer deadline | Đ |  |
| `result.deposit.deadline` | Trước {deadline} (giờ khách sạn) | Before {deadline} (hotel time) | Đ |  |
| `result.deposit.timeZoneLabel` | Múi giờ khách sạn | Hotel time zone | Đ |  |
| `result.deposit.graceEnds` | Thời gian gia hạn đến {deadline} (giờ khách sạn) | Grace period ends {deadline} (hotel time) | Đ |  |
| `result.deposit.overdue` | Đã quá hạn chuyển khoản. Khách sạn còn nhận tiền cọc đến {deadline} (giờ khách sạn). | The transfer deadline has passed. The hotel still accepts the deposit until {deadline} (hotel time). | Đ |  |
| `result.deposit.cancelPending` | Đã quá thời gian nhận tiền cọc. Đặt phòng đang chờ hủy, vui lòng liên hệ khách sạn. | The time to pay the deposit has passed. The booking is awaiting cancellation; please contact the hotel. | Đ |  |
| `result.deposit.autoCancel` | Nếu khách sạn chưa nhận được tiền cọc trước khi hết thời gian gia hạn, đặt phòng sẽ tự hủy. | If the hotel has not received the deposit before the grace period ends, the booking is cancelled automatically. | Đ |  |
| `result.deposit.transferTitle` | Thông tin chuyển khoản | Bank transfer details | M |  |
| `result.deposit.bank` | Ngân hàng | Bank | M |  |
| `result.deposit.accountNumber` | Số tài khoản | Account number | M |  |
| `result.deposit.accountHolder` | Chủ tài khoản | Account holder | M |  |
| `result.deposit.branch` | Chi nhánh | Branch | Đ |  |
| `result.deposit.transferReference` | Nội dung chuyển khoản | Transfer reference | Đ |  |
| `result.deposit.exactReference` | Vui lòng ghi đúng nội dung chuyển khoản: {reference} | Please enter this exact transfer reference: {reference} | Đ |  |

## S7 — Báo giá hết hạn

| Khóa | Tiếng Việt | English | Nguồn | Gate 5 |
| --- | --- | --- | --- | --- |
| `expired.title` | Báo giá đã hết hạn | This quote has expired | M | **A** |
| `expired.description` | Báo giá này không còn hiệu lực. Vui lòng lấy báo giá mới để tiếp tục. | This quote is no longer valid. Please get a new quote to continue. | Đ |  |
| `expired.note` | Giá, chính sách và tình trạng phòng có thể đã thay đổi. | Prices, policies and availability may have changed. | Đ |  |
| `expired.needTitle` | Cần lấy báo giá mới | A new quote is needed | Đ |  |
| `expired.needDescription` | Thông tin bạn đã nhập vẫn được giữ trên trang này. | The details you entered are still on this page. | Đ |  |
| `expired.newTitle` | Đã có báo giá mới | Your new quote is ready | Đ |  |
| `expired.newTotal` | Tổng mới: {total} | New total: {total} | Đ |  |
| `expired.oldTotal` | Giá theo báo giá trước đó: {total} | Price from the previous quote: {total} | Đ |  |
| `expired.changed` | Giá hoặc điều kiện đã khác báo giá trước. Vui lòng xem lại. | The price or terms differ from the previous quote. Please review them. | Đ |  |

## S8 — Giá và điều kiện đã đổi

| Khóa | Tiếng Việt | English | Nguồn | Gate 5 |
| --- | --- | --- | --- | --- |
| `changes.titlePrice` | Giá đã thay đổi | The price has changed | Đ |  |
| `changes.titleMode` | Cách xác nhận đặt phòng đã thay đổi | How bookings are confirmed has changed | Đ |  |
| `changes.titleCancellation` | Chính sách hủy đã thay đổi | The cancellation policy has changed | Đ |  |
| `changes.titleDeposit` | Điều kiện đặt cọc đã thay đổi | The deposit terms have changed | Đ |  |
| `changes.titleMany` | Giá và chính sách đã thay đổi | Price and policies have changed | M |  |
| `changes.description` | Giá hoặc điều kiện đặt phòng đã được cập nhật. Vui lòng xem thông tin mới và đồng ý lại trước khi đặt. | The price or booking terms have been updated. Please review the new information and agree again before booking. | Đ |  |
| `changes.compareTitle` | So sánh thông tin | What changed | M |  |
| `changes.previous` | Thông tin trước đó | Previously | M |  |
| `changes.current` | Thông tin mới | Now | M |  |
| `changes.newTotal` | Tổng mới | New total | Đ |  |
| `changes.mode` | Cách xác nhận | Confirmation | Đ |  |
| `changes.previousMode` | Cách xác nhận trước đó | Previous confirmation | Đ |  |
| `changes.currentMode` | Cách xác nhận mới | New confirmation | Đ |  |
| `changes.unchanged` | Phòng, ngày lưu trú và số khách không thay đổi. | Your rooms, dates and guests are unchanged. | Đ |  |
| `changes.same` | Không thay đổi | Unchanged | Đ |  |

## S8, S9 — Lý do PMS từ chối

| Khóa | Tiếng Việt | English | Nguồn | Gate 5 |
| --- | --- | --- | --- | --- |
| `refused.quoteExpired` | Báo giá đã hết hạn. | The quote has expired. | Đ |  |
| `refused.quoteInvalid` | Báo giá không còn dùng được. | The quote can no longer be used. | Đ |  |
| `refused.priceChanged` | Giá đã thay đổi. | The price has changed. | Đ |  |
| `refused.priceChangedTotal` | Giá đã thay đổi. Tổng mới là {total}. | The price has changed. The new total is {total}. | Đ |  |
| `refused.modeChanged` | Cách xác nhận đặt phòng đã thay đổi. | The way bookings are confirmed has changed. | Đ |  |
| `refused.policyChanged` | Chính sách hủy đã thay đổi. Vui lòng xem lại điều khoản mới. | The cancellation policy has changed. Please review the new terms. | Đ |  |
| `refused.depositChanged` | Điều kiện đặt cọc đã thay đổi. Vui lòng xem lại điều kiện mới. | The deposit terms have changed. Please review the new terms. | Đ |  |
| `refused.soldOut` | Một loại phòng đã chọn không còn đủ phòng. | A selected room type no longer has enough rooms. | Đ |  |
| `refused.soldOutRoom` | {room} không còn đủ phòng. | Not enough {room} rooms left. | Đ |  |
| `refused.notPublished` | Một loại phòng đã chọn không còn nhận đặt trực tuyến. | A selected room type can no longer be booked online. | Đ |  |
| `refused.capacity` | Các phòng đã chọn không đủ chỗ cho số khách. | The selected rooms cannot accommodate your guests. | Đ |  |
| `refused.other` | Chưa đặt được phòng theo báo giá này. | This quote could not be booked. | Đ |  |
| `refused.nothingBooked` | Chưa có đặt phòng nào được tạo. | No booking was created. | Đ |  |
| `refused.badge` | Chưa đặt được | Not booked | Đ |  |
| `concluded.usedTitle` | Báo giá đã được dùng | This quote has been used | Đ |  |
| `concluded.notBookedTitle` | Chưa có đặt phòng nào được tạo | No booking was created | Đ |  |
| `concluded.stayPastTitle` | Ngày nhận phòng đã qua | The check-in date has passed | Đ |  |

## S9 — Không đặt được

| Khóa | Tiếng Việt | English | Nguồn | Gate 5 |
| --- | --- | --- | --- | --- |
| `unavailable.titleSoldOut` | Loại phòng không còn đủ | Not enough rooms left | Đ |  |
| `unavailable.titleNotPublished` | Loại phòng không còn nhận đặt | Room type no longer bookable | Đ |  |
| `unavailable.titleCapacity` | Không đủ chỗ cho số khách | Not enough space for your guests | Đ |  |
| `unavailable.titleStayRule` | Chưa đáp ứng quy định lưu trú | Stay rules not met | Đ |  |
| `unavailable.titleOther` | Chưa đặt được phòng | This booking could not be made | Đ |  |
| `unavailable.suggestionTitle` | Gợi ý tiếp theo | What you can do next | Đ |  |
| `unavailable.suggestion` | Vui lòng quay lại chọn phòng. Nếu cần hỗ trợ, hãy liên hệ khách sạn. | Please return to room selection. Contact the hotel if you need help. | Đ |  |

## S10 — Chưa rõ và khôi phục

| Khóa | Tiếng Việt | English | Nguồn | Gate 5 |
| --- | --- | --- | --- | --- |
| `recovery.title` | Chưa xác định được kết quả đặt phòng | We can't confirm your booking result yet | PO | **A** |
| `recovery.badgeChecking` | Đang kiểm tra | Checking | Đ |  |
| `recovery.doNotRebookTitle` | Vui lòng không đặt phòng mới | Please don't make a new booking | M | **A** |
| `recovery.doNotRebook` | Để tránh đặt trùng, hãy bấm “Kiểm tra lại” hoặc liên hệ khách sạn. | To avoid a duplicate booking, press “Check again” or contact the hotel. | Đ |  |
| `recovery.doNotRebookLost` | Để tránh đặt trùng, vui lòng liên hệ khách sạn. | To avoid a duplicate booking, please contact the hotel. | Đ |  |
| `recovery.nextTitle` | Bạn có thể làm gì? | What you can do | Đ |  |
| `recovery.nextCheck` | Bấm “Kiểm tra lại” để cập nhật kết quả. | Press “Check again” to update the result. | Đ |  |
| `recovery.nextContact` | Nếu vẫn chưa có kết quả, vui lòng liên hệ khách sạn. | If there is still no result, please contact the hotel. | Đ |  |
| `recovery.nextNew` | Chỉ đặt phòng mới khi đã xác định lượt đặt này không được tạo. | Only make a new booking once it is certain this one was not created. | Đ |  |
| `recovery.reasons.pending` | Một lượt đặt trước đó chưa có kết quả. | An earlier booking attempt has no result yet. | Đ |  |
| `recovery.reasons.unknown` | Kết nối có thể đã gián đoạn khi gửi. Chưa biết đặt phòng đã được tạo hay chưa. | The connection may have dropped while sending. We don't know whether the booking was created. | Đ |  |
| `recovery.reasons.retryable` | Chưa ghi nhận được kết quả. Bạn có thể gửi lại đúng thông tin vừa gửi; thao tác này không tạo thêm đặt phòng khác. | No result has been recorded. You can send the same details again; this will not create a second booking. | Đ |  |
| `recovery.reasons.retryableAfterReload` | Chưa ghi nhận được kết quả và trang không còn thông tin bạn đã gửi. Vui lòng chờ ít phút rồi kiểm tra lại, hoặc liên hệ khách sạn. | No result has been recorded and this page no longer has the details you sent. Please wait a few minutes and check again, or contact the hotel. | Đ |  |
| `recovery.reasons.exhausted` | Không thể gửi lại thêm. Vui lòng liên hệ khách sạn trước khi đặt phòng mới. | This can't be sent again. Please contact the hotel before making a new booking. | Đ |  |
| `recovery.reasons.lost` | Trang này không còn kiểm tra được lượt đặt. Vui lòng liên hệ khách sạn trước khi đặt phòng mới. | This page can no longer check the booking. Please contact the hotel before making a new booking. | Đ |  |
| `notices.previousBooked` | Bạn vừa đặt phòng trên trình duyệt này. Chỉ đặt thêm nếu bạn muốn có thêm một đặt phòng. | You have just booked in this browser. Continue only if you want an additional booking. | Đ |  |
| `notices.newQuoteExpired` | Báo giá đã hết hạn. Lấy báo giá mới để tiếp tục. | The quote has expired. Get a new quote to continue. | Đ |  |
| `notices.newQuoteUsed` | Báo giá này đã được dùng. Lấy báo giá mới để đặt tiếp. | This quote has already been used. Get a new quote to book again. | Đ |  |
| `notices.notBooked` | Lượt đặt trước không tạo đặt phòng nào. Lấy báo giá mới để đặt lại. | Your previous attempt did not create a booking. Get a new quote to try again. | Đ |  |
| `notices.stayPast` | Ngày nhận phòng đã qua. Chọn ngày khác và tìm lại. | The check-in date has passed. Choose other dates and search again. | Đ |  |
| `notices.superseded` | Lượt đặt này đã được thay bằng một lượt khác. Vui lòng kiểm tra thông tin trước khi gửi. | This attempt was replaced by another one. Please check your details before sending. | Đ |  |

## S11 — Đóng, gián đoạn, giới hạn, trống

| Khóa | Tiếng Việt | English | Nguồn | Gate 5 |
| --- | --- | --- | --- | --- |
| `states.closed.badge` | Tạm ngừng đặt phòng | Booking paused | M |  |
| `states.closed.title` | Tạm ngừng nhận đặt phòng trực tuyến | Online booking is paused | M | **A** |
| `states.closed.description` | Khách sạn đang tạm ngừng nhận đặt phòng trực tuyến. Vui lòng quay lại sau hoặc liên hệ khách sạn. | The hotel is not taking online bookings right now. Please come back later or contact the hotel. | Đ |  |
| `states.outage.badge` | Gián đoạn | Interruption | Đ |  |
| `states.outage.title` | Tạm thời gián đoạn | Temporarily unavailable | Đ | **A** |
| `states.outage.description` | Chưa thực hiện được thao tác. Vui lòng thử lại sau ít phút. | We couldn't complete that. Please try again in a few minutes. | Đ |  |
| `states.outage.dataKept` | Thông tin bạn đã nhập vẫn được giữ trên trang này. | The details you entered are still on this page. | Đ |  |
| `states.outage.resultNote` | Nếu bạn vừa gửi đặt phòng, đừng đặt lại. Hãy thử lại hoặc liên hệ khách sạn. | If you have just sent a booking, don't book again. Try again or contact the hotel. | Đ |  |
| `states.limited.badge` | Giới hạn thao tác | Too many requests | M |  |
| `states.limited.title` | Bạn đã thao tác quá nhiều | You've tried too many times | M | **A** |
| `states.limited.description` | Vui lòng chờ hết thời gian đếm rồi thử lại. | Please wait for the countdown to finish, then try again. | Đ |  |
| `states.noSelection.badge` | Chưa chọn phòng | No rooms selected | Đ |  |
| `states.noSelection.title` | Vui lòng chọn phòng trước | Choose your rooms first | M | **A** |
| `states.noSelection.description` | Chọn phòng và xem giá để tiếp tục đặt phòng. | Choose rooms and see the price to continue booking. | Đ |  |
| `states.noResult.badge` | Chưa có dữ liệu | Nothing to show | Đ |  |
| `states.noResult.title` | Không có kết quả để hiển thị | No booking result to show | Đ | **A** |
| `states.noResult.description` | Chưa có lượt đặt phòng nào để hiển thị. | There is no booking to show. | Đ |  |
| `states.support.title` | Thông tin hỗ trợ | Need help? | M |  |
| `states.support.description` | Nếu cần hỗ trợ đặt phòng, vui lòng liên hệ khách sạn. | If you need help with your booking, please contact the hotel. | Đ |  |
| `states.support.phone` | Điện thoại | Phone | Đ |  |
| `states.support.email` | Email | Email | Đ |  |
| `states.support.hours` | Giờ hỗ trợ | Support hours | Đ |  |

## Chuỗi FE-06 dùng lại (đã nghiệm thu, không đổi)

| Màn | Khóa | Tiếng Việt | English |
| --- | --- | --- | --- |
| S1 | `booking.quote.title` | Báo giá của bạn | Your quote |
| S1, S2, S3 | `booking.quote.valid` | Báo giá còn hiệu lực [{minutes} phút]. Phòng chưa được giữ. | {minutes, plural, one {This quote is valid for [# more minute]. Rooms are not held.} other {This quote is valid for [# more minutes]. Rooms are not held.}} |
| S1 | `booking.quote.total` | Tổng tiền | Total |
| S1 | `booking.quote.change` | Đổi lựa chọn | Change selection |
| S2, S3, S5, S6 | `booking.selection.line` | {room} × {quantity} | {room} × {quantity} |
| S2, S3, S5, S6 | `booking.results.capacity` | Tối đa {count} khách | {count, plural, one {Up to # guest} other {Up to # guests}} |
| S2, S3, S5, S6 | `rooms.area` | {area, number} m² | {area, number} m² |
| S2, S3, S5, S6 | `search.nights` | {count, plural, other {# đêm}} | {count, plural, one {# night} other {# nights}} |
| S2, S3, S5, S6 | `search.guestsValue` | {adults} người lớn, {children} trẻ em | {adults, plural, one {# adult} other {# adults}}, {children, plural, one {# child} other {# children}} |
| S2, S3 | `booking.quote.perRoom` | Giá cho một phòng | Price per room |
| S1, S2, S3 | `booking.results.modeInstant` | Xác nhận ngay khi đặt | Confirmed when you book |
| S1, S2, S3 | `booking.results.modeRequest` | Yêu cầu chờ khách sạn duyệt | The hotel reviews your request |
| S3 | `booking.quote.depositDue` | Cần đặt cọc trong {hours} giờ sau khi đặt | {hours, plural, one {Deposit due within # hour of booking} other {Deposit due within # hours of booking}} |
| S3 | `booking.quote.transfer` | Thông tin chuyển khoản chỉ có sau khi đặt. | Transfer details are provided after booking. |
| S3 | `booking.quote.request` | Yêu cầu đặt phòng chưa phải trả cọc. Phòng chưa được giữ cho tới khi khách sạn xác nhận. | No deposit is due with a booking request. Rooms are not held until the hotel confirms. |
| S9 | `booking.problems.minStay` | Khách sạn yêu cầu ở tối thiểu {limit} đêm | {limit, plural, one {The hotel requires a minimum stay of # night} other {The hotel requires a minimum stay of # nights}} |
| S9 | `booking.problems.maxStay` | Khách sạn nhận tối đa {limit} đêm cho một lần đặt | {limit, plural, one {The hotel accepts at most # night per booking} other {The hotel accepts at most # nights per booking}} |
| S9 | `booking.problems.minLeadTime` | Cần đặt trước giờ nhận phòng ít nhất {limit} giờ | {limit, plural, one {Bookings must be made at least # hour before check-in} other {Bookings must be made at least # hours before check-in}} |
| S9 | `booking.problems.maxRooms` | Mỗi lần đặt tối đa {limit} phòng | {limit, plural, one {At most # room per booking} other {At most # rooms per booking}} |

## Trạng thái hiện tại (PMS-WEB-04)

Chuỗi mới, Claude Code đề xuất, **chờ PO xem**. Các trạng thái khác dùng lại `booking.status`, `manageBooking.status`, `manageBooking.deposit` (FE-08).

| Khóa | Tiếng Việt | English |
| --- | --- | --- |
| `result.unverified.title` | Chưa xác minh được trạng thái hiện tại | Current status not verified |
| `result.unverified.text` | Chúng tôi chưa lấy được trạng thái mới nhất của đặt phòng từ khách sạn. | We couldn’t get the latest status of this booking from the hotel. |
| `result.unverified.badge` | Chưa xác minh | Not verified |
| `result.unverified.doNotRebook` | Vui lòng không đặt lại. Hãy kiểm tra lại hoặc liên hệ khách sạn. | Please don’t book again. Check again or contact the hotel. |

## Trang kết quả v02

Chuỗi mới (PO nêu chữ nút trong chỉ thị).

| Khóa | Tiếng Việt | English |
| --- | --- | --- |
| `result.hotel` | Khách sạn | Hotel |
| `actions.manageBooking` | Xem đặt phòng của tôi | Manage my booking |
