# FE-07 — Thông tin khách, xem lại, gửi đặt phòng và kết quả: đặc tả nghiệp vụ

**Ngày:** 2026-12-01 · **Người soạn:** Claude Code · **Issue:** `hotel-website#8` (đang mở), cha `hotel-system#30` · **Phụ thuộc:** FE-06 (PO nghiệm thu), BE-17, BE-18
**Trạng thái:** M0 **APPROVED WITH CONDITIONS** (PO 2026-12-01, quyết định D1–D14). **M1 Foundation: ACCEPTED FOR NEXT MILESTONE** (PO 2026-12-01), không có giao diện mới. **Cổng 5:** ACCEPTED ([07](07-design-gate5-requirements.md)). **M2, M3: Accepted with deferred integration checks** (PO 2026-12-01). **M4, M5: Accepted về phạm vi implementation** (PO 2026-12-01, [09](09-acceptance-record.md)); Instant có cọc và Request **Pending Real PMS Acceptance**. FE-07 chưa nghiệm thu: còn M6.
**Căn cứ mã:** website `develop` `3db2726`; PMS `develop-v2` `b86876f9` (chỉ đọc).

Bộ tài liệu: **01** · [02 thiết kế kỹ thuật](02-technical-design.md) · [03 API](03-api-integration.md) · [04 kiểm thử](04-test-plan.md) · [05 mốc và độ sẵn sàng](05-tasks-and-readiness.md) · [06 đối chiếu, quyết định, backlog](06-reconciliation-and-open-questions.md) · [07 yêu cầu thiết kế Gate 5](07-design-gate5-requirements.md) · [08](08-content-vi-en.md) · [09](09-acceptance-record.md) · [ADR 034](../../decisions/034-booking-submission-and-recovery.md).

## 1. Nguồn

[client-specs](../client-specs.md) mục 7, 8; AC-10, 11, 12, 14, 22; [WEB-05…08](../../requirements/acceptance-criteria.md); ADR [003](../../decisions/003-pms-booking-authority.md), [004](../../decisions/004-booking-request-lifecycle.md), [008](../../decisions/008-public-api-security.md), [012](../../decisions/012-mockup-gate.md), [031](../../decisions/031-policy-pages.md), [032](../../decisions/032-trusted-client-ip-and-booking-limits.md), [033](../../decisions/033-booking-search-and-quote.md); [FE-06/02 mục 9](../FE-06/02-technical-design.md#9-bàn-giao-sang-fe-07); Issue #8 (đọc 2026-12-01); [hợp đồng canonical](../../development/contracts/public-api-v1/README.md). Báo cáo M0 do phiên phân tích FE-07 lập, PO duyệt kèm điều kiện; nội dung còn hiệu lực được ghi vào bộ tài liệu này.

Thiết kế triển khai: mockup `FE-07-S02`…`S11` và quyết định bằng chữ của Cổng 5 ([07](07-design-gate5-requirements.md), [bản ghi](../GOV-05/12-gate-5-acceptance-record.md)). M04 (`PMS-0034-booking-information-approved.png`) và M05 (`PMS-0034-booking-confirmation-approved.png`) chỉ còn là tham chiếu lịch sử. Không tệp nào bị sửa.

## 2. Mục tiêu và phạm vi

Khách đã có báo giá (FE-06) nhập thông tin liên hệ, xem lại, đồng ý chính sách, gửi **một lần** và biết đúng kết quả: đã xác nhận, đã tiếp nhận yêu cầu, bị từ chối, hay chưa rõ.

| Trong FE-07 | Ngoài FE-07 |
| --- | --- |
| Thông tin khách, xem lại, đồng ý | Xem, tra cứu, hủy đặt phòng (**FE-08**) |
| Gửi đặt phòng, chống đặt trùng, đối soát, khôi phục | Thanh toán trực tuyến, nút "tôi đã chuyển" |
| Kết quả Instant, Request, cọc (gộp phần hiển thị của PAY-F1, D10) | Hướng dẫn sau xác minh cọc (PAY-F2) |
| VI và EN, responsive, accessibility | Ngôn ngữ email (P2), múi giờ khách sạn (P1) |
| Bảo vệ cơ bản: cùng origin, giới hạn tần suất (D13) | Chống bot, anti-abuse (`hotel-system#154`, trước production) |

Không mở đặt phòng production trước khi FE-08 hoàn thành (D9).

## 3. Luồng

```text
Báo giá (FE-06) ─▶ Thông tin khách ─▶ Xem lại ─▶ Đang gửi ─┬─▶ Đã xác nhận (Instant)
 "Tiếp tục đặt phòng"                                        ├─▶ Đã tiếp nhận yêu cầu (Request)
 (khi đặt phòng mở, báo giá còn hạn)                         ├─▶ Từ chối ─▶ báo giá mới ─▶ Xem lại
                                                             ├─▶ Lỗi ô nhập ─▶ Thông tin khách
                                                             ├─▶ Chưa xử lý ─▶ Xem lại, gửi lại
                                                             └─▶ Chưa rõ ─▶ Kiểm tra ─▶ một trong các nhánh trên,
                                                                              gửi lại cùng lần đặt, hoặc liên hệ khách sạn
```

Luồng dừng ở màn hình kết quả (FE-08 làm quản lý đặt phòng).

## 4. Quy tắc nghiệp vụ

| ID | Quy tắc | Nguồn |
| --- | --- | --- |
| BR7-01 | Giá, tổng, tiền cọc, hạn, chế độ và **kết quả** đặt phòng lấy nguyên từ PMS; website không tự tính hay tự quyết | ADR 003 |
| BR7-02 | Một lượt đặt chỉ được tạo **tối đa một** đặt phòng dù bấm lặp, mở nhiều tab, tải lại hay mất phản hồi ([giới hạn đã biết](02-technical-design.md#11-giới-hạn-đã-biết-và-phương-án-tối-thiểu)) | AC-F7-09 |
| BR7-03 | Chưa biết lượt trước có tạo đặt phòng hay không thì **không được tạo lượt mới**. "Không thấy" của PMS sau vài phút không đủ để kết luận | PO, M1 mục 2 |
| BR7-04 | Chỉ nói "đã xác nhận" khi PMS trả `CONFIRMED`. `PENDING_APPROVAL` là đã tiếp nhận: chưa xác nhận, chưa giữ phòng, không nút hủy | ADR 004; PO-Q8 |
| BR7-05 | Cọc có ba trạng thái: không yêu cầu · phải đặt cọc · **chưa rõ** (PMS không gửi khối cọc). Thiếu thông tin không bao giờ là "không cần cọc" | PO khi nghiệm thu GOV-04 |
| BR7-06 | Thông tin khách: họ tên, email, điện thoại bắt buộc; yêu cầu đặc biệt tùy chọn, ≤ 1000 ký tự (D2). Quy tắc từng ô ở [mục 4.1](#41-kiểm-thông-tin-khách-stg-web-bug-01-po-2026-12-02) (D1). Số khách chỉ đọc theo báo giá. Không quốc gia, địa chỉ, giấy tờ, tài khoản, thẻ | PMS; D1, D2 |
| BR7-07 | Một ô đồng ý bắt buộc, kèm liên kết Điều khoản và Quyền riêng tư (D6); submit gửi hai phiên bản chính sách của báo giá. Báo giá, giá, chế độ hoặc chính sách đổi thì phải đồng ý lại | D6 |
| BR7-08 | Báo giá hết hạn ở bất kỳ bước nào: khóa gửi, giữ thông tin khách, "Lấy báo giá mới" | M0 |
| BR7-09 | Quay lại trang kết quả với tiêu chí và lựa chọn không đổi, báo giá còn hạn thì **giữ báo giá** (D4, triển khai ở M2) | D4 |
| BR7-10 | Đổi ngôn ngữ giữ thông tin khách, yêu cầu lấy báo giá mới (D5). Tải lại thì mất thông tin khách | D5 |
| BR7-11 | Thông tin khách không nằm trong URL, cookie, bộ nhớ lưu bền của trình duyệt, cache hay log. Mọi phản hồi giao dịch `no-store` | AC-F7-16 |
| BR7-12 | Không hứa email "đã gửi"; email do PMS gửi qua hàng đợi, hiện chỉ tiếng Việt (P2) | M0 G3 |

### 4.1 Kiểm thông tin khách (STG-WEB-BUG-01, PO 2026-12-02)

Một bộ quy tắc ở `features/booking/guest.ts`, dùng cho biểu mẫu và cho server website trước khi gọi PMS. Mọi ô cắt khoảng trắng đầu cuối rồi mới kiểm; server không cắt bớt dữ liệu quá dài.

| Ô | Quy tắc |
| --- | --- |
| Họ và tên | bắt buộc; tối đa 100 ký tự (ô nhập `maxlength=100`); mọi chữ Unicode; không ký tự điều khiển |
| Email | bắt buộc; tối đa 100 ký tự (`maxlength=100`); đúng dạng PMS chấp nhận (có `+`, không khoảng trắng bên trong, chỉ ASCII); không kiểm MX |
| Điện thoại | bắt buộc; chữ số, một `+` ở đầu, khoảng trắng, gạch ngang, ngoặc quanh một nhóm số; không gạch đầu, cuối hoặc hai gạch liền. Sau khi bỏ dấu ngăn: **9–14 chữ số** (giới hạn PMS; PO nêu tối đa 15, xem [06 mục 19](06-reconciliation-and-open-questions.md#19-stg-web-bug-01-việc-cho-pms-và-câu-hỏi-còn-mở)). Dấu chấm không còn được nhận |
| Yêu cầu đặc biệt | không đổi (D2) |

- Kiểm khi rời ô và khi bấm "Tiếp tục xem lại"; lỗi mất khi giá trị đã hợp lệ; bấm tiếp tục thì focus ô lỗi đầu tiên; còn lỗi thì không sang bước xem lại.
- Bấm vào vùng nút ("Tiếp tục", "Lấy báo giá mới", "Quay lại chọn phòng") không làm ô đang nhập mất focus, để dòng lỗi vừa hiện không đẩy nút đi giữa lượt bấm.
- Tra cứu đặt phòng (FE-08) vẫn nhận email tới 254 ký tự theo PMS, vì địa chỉ lưu trong PMS có thể dài hơn giới hạn lúc đặt.

## 5. Quyết định của PO (2026-12-01)

| ID | Quyết định | Ở đâu |
| --- | --- | --- |
| D1 | Chuẩn hóa số điện thoại, validate theo PMS | M1 (`guest.ts`); siết dạng nhập ở [mục 4.1](#41-kiểm-thông-tin-khách-stg-web-bug-01-po-2026-12-02) |
| D2 | Yêu cầu đặc biệt tối đa 1000 ký tự | M1 |
| D3 | Cookie `HttpOnly` mã hóa, kèm điều kiện chống đặt trùng bổ sung | M1, [ADR 034](../../decisions/034-booking-submission-and-recovery.md) |
| D4 | Giữ báo giá khi Back về kết quả nếu không đổi và còn hạn | M2 |
| D5 | Giữ thông tin khách khi đổi ngôn ngữ, lấy báo giá mới | M1 (trạng thái), M2 (giao diện) |
| D6 | Một ô đồng ý bắt buộc kèm liên kết. **Lưu bằng chứng đồng ý cần xác nhận riêng trước production** | M3; [06 mục 4](06-reconciliation-and-open-questions.md#4-câu-hỏi-còn-mở) |
| D7 | P1 – múi giờ khách sạn: task PMS riêng | [06 mục 5](06-reconciliation-and-open-questions.md#5-backlog-riêng-p1-p2-và-đề-xuất) |
| D8 | P2 – ngôn ngữ đặt phòng và email: sau FE-07, trước production | như trên |
| D9 | FE-08 quản lý đặt phòng; không mở production trước khi FE-08 xong | điều kiện phát hành |
| D10 | Gộp phần hiển thị cọc của PAY-F1 vào FE-07 | [06 mục 6](06-reconciliation-and-open-questions.md#6-nội-dung-đề-xuất-cho-issue-chưa-cập-nhật-github) |
| D11 | Chấp nhận giới hạn chính sách hủy hiện tại (24/48/72) cho V2A | — |
| D12 | Chuẩn bị phương án PMS tách riêng và database tạm; M1 không khởi động hay đổi môi trường | [06 mục 7](06-reconciliation-and-open-questions.md#7-d12-pms-tách-riêng-và-database-tạm-chưa-thực-hiện) |
| D13 | Bảo vệ cơ bản trong FE-07; giữ task anti-abuse trước production | M1 |
| D14 | M1 chạy song song Gate 5; không triển khai giao diện chưa duyệt | — |

## 6. Màn hình, tải lại và quay lại

Danh sách màn hình và trạng thái: [07](07-design-gate5-requirements.md). Đường dẫn dự kiến (M2+): `/booking?checkIn&checkOut&adults&children&room=slug:n`, `/booking/review?…`, `/booking/result`; không đưa thông tin khách hay mã báo giá lên URL.

| Tình huống | Khách thấy |
| --- | --- |
| Back/Forward trước khi gửi | giữ thông tin khách và báo giá |
| Tải lại trước khi gửi | giữ tiêu chí trên URL; lấy báo giá mới, nhập lại thông tin |
| Vào thẳng `/booking` không có tiêu chí | trạng thái trống, dẫn về danh mục phòng |
| Tải lại khi đang gửi hoặc sau khi có kết quả | website đọc cookie và kiểm tra với PMS |
| Back sau khi thành công | hiện lại kết quả, không gửi lại được |
| Mở lại khi kết quả chưa rõ | kiểm tra trước, không cho đặt mới |
| Chưa rõ, sau khi tải lại, PMS chưa ghi nhận gì | chờ kết luận (hạn báo giá cộng 2 phút) rồi lấy báo giá mới; **không** gửi lại vì trang không còn nội dung đã gửi |
| `/booking/result` không có cookie | trạng thái trống kèm liên hệ khách sạn |

## 7. Lỗi và bước tiếp theo

| PMS hoặc website | Khách thấy | Bước tiếp |
| --- | --- | --- |
| `QUOTE_EXPIRED`, `QUOTE_INVALID` | báo giá không còn dùng được | báo giá mới, giữ thông tin |
| `PRICE_CHANGED` | tổng mới | báo giá mới, đồng ý lại |
| `MODE_CHANGED` | cách xác nhận đã đổi, nút đổi tên | báo giá mới, đồng ý lại |
| `POLICY_CHANGED`, `DEPOSIT_POLICY_CHANGED` | điều khoản mới | báo giá mới, bỏ dấu đồng ý |
| `SOLD_OUT`, `ROOM_TYPE_NOT_PUBLISHED` | nêu loại phòng | về kết quả (không đặt một phần) |
| `CAPACITY_EXCEEDED`, `STAY_RULE_VIOLATION` | lý do và giới hạn | đổi lựa chọn hoặc ngày |
| `INVALID_INPUT` | lỗi trên ô; ngày đã qua thì tìm lại | sửa |
| `RATE_LIMITED`, website `429` | đếm giờ chờ | khách tự bấm; không tự gửi |
| `BOOKING_UNAVAILABLE` | tạm không nhận đặt, liên hệ | giữ lượt đặt |
| `REQUEST_IN_PROGRESS` | đang xử lý | chờ và kiểm tra |
| Quá hạn, `500`, dữ liệu sai | chưa rõ kết quả | kiểm tra; không đặt lại |
| `IDEMPOTENCY_KEY_REUSED` | chưa rõ kết quả | kiểm tra; website không đổi khóa |
| Chưa gửi được tới PMS | chưa thực hiện được | gửi lại |
| Hết lượt gửi lại (1 + 3), mất khả năng kiểm tra | liên hệ khách sạn | — |

Không hiện mã lỗi, `message`, `requestId`, `roomTypeCode` hay lý do cấu hình của PMS.

## 8. Tiêu chí nghiệm thu

| ID | Tiêu chí | Mốc | M1 đã có |
| --- | --- | --- | --- |
| AC-F7-01 | Nút "Tiếp tục đặt phòng" chỉ khi đặt phòng mở và báo giá còn hạn; "Liên hệ khách sạn" còn là nút phụ | M2 | — |
| AC-F7-02 | Vào thẳng, tải lại, quay lại đúng bảng mục 6 | M2 | trạng thái |
| AC-F7-03 | Mở trang chính sách rồi quay lại giữ báo giá và thông tin | M2 | trạng thái |
| AC-F7-04 | Kiểm thông tin khớp PMS, lỗi trên từng ô, không cần tài khoản | M2 | quy tắc và cửa gửi |
| AC-F7-05 | Số khách chỉ đọc | M2 | lấy từ báo giá |
| AC-F7-06 | Xem lại đúng dữ liệu báo giá, không nói về thuế | M3 | M3 đã làm |
| AC-F7-07 | Bắt buộc đồng ý, gửi đúng hai phiên bản | M3 | M3, M4 đã làm |
| AC-F7-08 | Hết hạn khóa gửi, giữ dữ liệu | M3 | M2, M3 đã làm |
| AC-F7-09 | Bấm lặp, gửi lại, mất phản hồi: tối đa một đặt phòng | M4 | PMS giả lập |
| AC-F7-10 | Mỗi lỗi từ chối có trạng thái riêng, đồng ý lại | M4 | ánh xạ |
| AC-F7-11 | "Đã xác nhận" chỉ khi `CONFIRMED` | M5 | view model |
| AC-F7-12 | Ba trạng thái cọc | M5 | view model |
| AC-F7-13 | Chưa rõ thì đối soát cùng khóa; tải lại không tạo lượt thứ hai | M5 | PMS giả lập |
| AC-F7-14 | Đóng đặt phòng, `429`, PMS lỗi: không xác nhận giả, không lộ cấu hình | M4 | ánh xạ |
| AC-F7-15 | Back sau khi thành công không gửi lại được | M5 | trạng thái |
| AC-F7-16 | Không thông tin khách trong URL, log, bộ nhớ, cache; khóa không ra JavaScript | M1–M5 | đạt ở phần máy chủ và trạng thái |
| AC-F7-17 | VI, EN, 320…1440, bàn phím | M2–M6 | chuỗi nháp |
| AC-F7-18 | F7-F6-1…7 với PMS thật | M6 | — |
| AC-F7-19 | Nhân viên PMS tìm được đặt phòng từ website bằng `public_reference` và quản lý được nó, gồm Booking Request ([06 mục 12, 13](06-reconciliation-and-open-questions.md#12-điều-tra-tích-hợp-đặt-phòng-website-không-tìm-thấy-ở-pms-2026-12-01); bổ sung theo PO 2026-12-01; phụ thuộc PMS-WEB-01…03, [09 mục 5](09-acceptance-record.md#5-phụ-thuộc-pms)) | M6 | chưa đạt |
