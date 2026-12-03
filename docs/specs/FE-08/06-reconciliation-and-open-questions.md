# FE-08 — Đối chiếu, khoảng trống và câu hỏi cho Product Owner

**Ngày:** 2026-12-01.

Bộ tài liệu: [01](01-business-spec.md) · [02](02-technical-design.md) · [03](03-api-integration.md) · [04](04-test-plan.md) · [05](05-tasks-and-readiness.md) · **06** · [07](07-design-gate6-requirements.md) · [08 nghiệm thu](08-po-acceptance.md).

## 1. Khác biệt giữa chỉ thị M0 và yêu cầu đã duyệt

Không mục nào được tự ghi đè; cột cuối là đề xuất.

| ID | Chỉ thị "FE-08 M0" | Yêu cầu đã duyệt hoặc thực tế | Đề xuất |
| --- | --- | --- | --- |
| K-1 | Hủy trực tuyến là phạm vi "có điều kiện" | client-specs §2, §8.2, AC-16, 17: trong V2A; BE-20 đã triển khai | Giữ **trong phạm vi** (Q8-1) |
| K-2 | Chi tiết có giá từng đêm | `detail` chỉ trả tổng; BE-19 loại giá từng đêm | Không hiển thị (Q8-9) |
| K-3 | Chi tiết có yêu cầu đặc biệt | không trả | Không hiển thị (Q8-9) |
| K-4 | "Thông tin khách" | chỉ tên; không email, điện thoại (BE-19 Q-1, PO 2026-11-26) | Giữ quyết định cũ |
| K-5 | "Booking mode" | không có trường | Không thêm; câu chữ theo trạng thái và `request` |
| K-6 | "Phí hủy hoặc hoàn tiền" (khảo sát) | không có; hủy thường không hiện số tiền (BE-19 Q-2) | Không hiển thị |
| K-7 | "Awaiting deposit, grace period…" là trạng thái | là trạng thái **cọc** dẫn xuất, không phải trạng thái đặt phòng | Trình bày như biến thể |

## 2. Khoảng trống và phụ thuộc

| ID | Nội dung | Ảnh hưởng | Xử lý đề xuất |
| --- | --- | --- | --- |
| G8-1 (**P1**) | Không có múi giờ khách sạn ngoài khối cọc | Issue #9 đòi hiện hạn hủy theo giờ khách sạn; hạn Request cũng vậy | **Đóng ở hợp đồng và mã website (2026-12-02):** PMS-WEB-08 thêm `booking.timeZone`; còn tích hợp LOCAL với PMS thật |
| G8-2 | Email chỉ tiếng Việt (P2) | khách EN nhận thư Việt; liên kết mở bản `vi` | trang EN ghi rõ email tiếng Việt; P2 trước production |
| G8-3 | `policyText` chỉ tiếng Việt (F8-POL-1, ML-B4) | trang EN hiện chính sách tiếng Việt | giữ nguyên văn, `lang="vi"`, thông báo bản gốc |
| G8-4 | Mail, scheduler PMS mặc định tắt; đường dẫn mẫu liên kết từng lệch (BE-19 CF-5): PMS Local đặt `/manage` | email 2026-12-01 mở trang 404 | website chốt `/manage-booking`, nhận thêm `/manage` ([02 mục 5](02-technical-design.md#5-liên-kết-từ-email)); đổi cấu hình ở [05 mục 7](05-tasks-and-readiness.md#7-việc-cho-phiên-pms-mẫu-liên-kết-trong-email) |
| G8-5 | Quá trần 5 liên kết/ngày: PMS im lặng | khách chờ mail không tới | câu "chưa nhận được thì liên hệ khách sạn" |
| G8-6 | Đặt phòng do nhân viên, OTA tạo không có mã trực tuyến | không tra cứu được | câu hướng dẫn trên trang |
| G8-7 | Request quá hạn khi job tắt | vẫn `PENDING_APPROVAL` | biến thể "quá hạn, liên hệ" |
| G8-8 | Chưa có fixture `GRACE`, `CANCEL_PENDING`, `CHECKED_*`, `NO_SHOW`, refund `COMPLETED` | test phải dựng biến thể | dựng trong test; thêm fixture canonical là việc của chủ hợp đồng, không bắt buộc |
| G8-9 | Tên loại phòng một ngôn ngữ | EN có thể thấy tên Việt | chấp nhận; ML-B4 |
| G8-10 | E2E hiện coi `/manage-booking` là trang chưa có | test sẽ đổi ở M2 | cập nhật cùng M2 |

## 3. Quyết định của Product Owner (2026-12-01)

Chỉ thị "FE-08 — M0 Acceptance & M1 Implementation": M0 được chấp nhận; giữ phạm vi V2A đã duyệt; không dựng lại nghiệp vụ PMS; FE-07 M6 không đổi điều kiện nghiệm thu.

| Q | Quyết định | Nội dung | Thực hiện |
| --- | --- | --- | --- |
| Q8-1 | Accepted | Tự hủy trong V2A; chỉ khi `cancellation.available = true`; không tự tính; Request chờ duyệt không tự rút | nền ở M1, giao diện M3 |
| Q8-2 | Accepted | P1 (múi giờ khách sạn) là phụ thuộc PMS, xong **trước nghiệm thu cuối FE-08**; **PMS-WEB-08 đã cung cấp `booking.timeZone` (2026-12-02), website đã nhận**. Khi chưa có: không suy đoán, không tự tính hạn, không dùng múi giờ trình duyệt, chỉ hiện thời gian đủ ngữ nghĩa theo hợp đồng | M1: chỉ mốc cọc đi ra trình duyệt; task ở [05 mục 6](05-tasks-and-readiness.md#6-task-p1-cho-phiên-pms) |
| Q8-3 | Accepted | Gộp PAY-F2 vào FE-08; hiện trạng thái cọc **hiện tại** từ PMS | view model M1, giao diện M2; Issue `#14` chưa cập nhật |
| Q8-4 | Accepted | Khách bấm nút mới đổi token; `GET`, xem trước, quét thư, tải trước không dùng liên kết; không tự đổi khi mount; gỡ token khỏi địa chỉ | M1 |
| Q8-5 | Accepted | Có "Đóng phiên"; xóa cookie và dữ liệu phía website; không tuyên bố thu hồi ở PMS | cửa `close` M1; nút M2 |
| Q8-6 | Accepted | Trang chi tiết không banner; giữ header, footer | M2 |
| Q8-7 | Accepted | Tra cứu dùng M07; M09 (nháp) không là nguồn thiết kế. M08 là ảnh đã duyệt theo ADR 019 (đính chính khi nghiệm thu M1) nhưng FE-08 không dùng cho tra cứu | Cổng 6 |
| Q8-8 | Accepted | `BOOKING_ATTEMPT_SECRET` làm bí mật gốc, khóa dẫn xuất riêng, cookie, mục đích, schema, vòng đời riêng | M1, ADR 035 |
| Q8-9 | Accepted | Không thêm giá từng đêm, yêu cầu đặc biệt, email, điện thoại, chế độ đặt, lý do từ chối, phí hủy; không mở rộng API vì các trường này | M1 |
| Q8-10 | Accepted with changes | Giữ Cổng 6; danh mục S01–S11 ([07 mục 1](07-design-gate6-requirements.md#1-danh-mục-màn-hình)); PO làm mockup song song M1; không làm giao diện trước khi Cổng 6 ACCEPT | 07 viết lại |
| Q8-11 | Accepted | Liên kết phụ ở trang kết quả FE-07 ở M4; không bỏ xác minh, không điền sẵn | M4 |

### Còn cần PO

| Việc | Ghi chú |
| --- | --- |
| Duyệt điều chỉnh chữ thẻ trạng thái của M07 (V6-02) và các dòng "Chờ PO" khác | [mục 6](#6-cổng-6-sổ-sai-khác-giữa-mockup-và-bản-triển-khai) |
| Nghiệm thu M2, M3 | [08](08-po-acceptance.md) |

### Nghiệm thu M1 (PO 2026-12-01)

Chỉ thị "FE-08 M1 — Acceptance": **M1 Accepted** về phạm vi implementation và test mục tiêu; không yêu cầu audit hay chạy lại test.

| # | Quyết định |
| --- | --- |
| A1 | Chấp nhận gửi lại hủy với cùng khóa khi lần trước chưa xác định, kể cả khi `cancellation.available` không còn `true`; chỉ cho đúng thao tác, đặt phòng và phiên ban đầu; không tự động ([02 mục 8](02-technical-design.md#8-hủy)) |
| A2 | M08 đã được phê duyệt theo ADR 019; FE-08 vẫn dùng M07 cho tra cứu |
| A3 | Chấp nhận kiểm phiên (`viewId`) chống hủy nhầm giữa nhiều tab |
| A4 | Chấp nhận giới hạn đọc chi tiết 30 lượt/phút cho cả website |
| A5 | Chấp nhận trạng thái hủy lỗi và chưa rõ thuộc S10 |
| A6 | Ghi nhận rủi ro còn lại, phân bổ M2–M4, FE-09, FE-11 ([02 mục 9](02-technical-design.md#rủi-ro-còn-lại-và-phân-bổ)) |

FE-08 **chưa** nghiệm thu với PMS thật. Điều kiện nghiệm thu FE-07 M6 giữ nguyên. M2 chờ Design Gate 6.

## 4. Sai khác mockup (đề xuất cho Cổng 6)

`DV-33…DV-36` của [GOV-05/02](../GOV-05/02-business-and-contract-reconciliation.md#92-trang-cổng-26) vẫn chờ cổng 6; FE-08 đề xuất nhận cả bốn, kèm:

| ID | Thành phần | Điều chỉnh đề xuất |
| --- | --- | --- |
| V8-1 | M07: mã mẫu `BK-20260920-001` | mã 10 ký tự, ví dụ `7K3M9Q2XDA` |
| V8-2 | M07: "Find My Booking … check your reservation status" | nói rõ sẽ gửi liên kết xác thực qua email; nút "Gửi liên kết xem đặt phòng" |
| V8-3 | M07: thẻ trạng thái "e.g. no availability", "by you or by our team" | bỏ ví dụ; câu trung tính; thẻ 5 trạng thái hay gặp (DV-13, DV-34) |
| V8-4 | M07: tiêu đề serif | Reddit Sans (ADR 021); chữ banner Oooh Baby (ADR 027) |
| V8-5 | M09 (nháp) | **không dùng**; vẽ mới |
| V8-6 | M06 | không dùng làm màn (D5-04) |
| V8-7 | Mạng xã hội, footer M08 | giữ footer đã duyệt (DV-02, DV-06) |

## 5. Ghi chú tài liệu lỗi thời (chỉ ghi, không sửa)

| ID | Nội dung |
| --- | --- |
| N8-1 | Lộ trình và tài liệu FE-07 ghi "chưa commit"; mã FE-07 nay ở commit `aa362a4` |
| N8-2 | Lộ trình mục 2–6 (lập 2026-11-27) còn ghi Manage Booking "NEEDS RECONCILIATION" và BE-19/20 OPEN; mã BE-19, BE-20 đã có ở PMS. Trạng thái Issue GitHub của backend không được kiểm ở lượt này |
| N8-3 | Issue `#9` chưa nêu `X-Manage-Session`, `410`, khối cọc, `guestName`, `request.expiresAt`; chưa cập nhật GitHub |
| N8-4 | Q-04, D-08 của baseline (mockup My Booking) đóng khi Cổng 6 được duyệt |

## 5. Khác biệt so với M0

| ID | M0 | Nay | Lý do |
| --- | --- | --- | --- |
| D-1 | S01–S10 theo danh mục của Claude | S01–S11 của PO; S09 chỉ là hủy thành công, hủy bị từ chối và chưa rõ chuyển sang S10 | Q8-10 |
| D-2 | M07 hoặc M08 | M07 cho tra cứu. Chỉ thị M1 ghi M08 chưa duyệt; **đính chính khi nghiệm thu M1**: M08 đã duyệt theo ADR 019 ([designs README](../../designs/README.md#thiết-kế-được-duyệt)), FE-08 vẫn không dùng | Q8-7, A2; không đổi ADR hay tệp mockup |
| D-3 | Cửa hủy gửi thẳng lệnh hủy | Đọc chi tiết mới và chỉ gửi khi `available`, trừ lần đang chưa rõ | Q8-1; thêm một lời gọi PMS mỗi lần hủy |
| D-4 | — | `viewId` và câu trả lời `superseded` | chống hủy nhầm khi tab khác đổi phiên |
| D-5 | Cửa hủy nhận `locale` | không nhận (phản hồi không có chữ) | không trường thừa |
| D-6 | `detail` cả website 60/phút, đề xuất đo lại | 30/phút | giữ ngân sách dưới trần khóa dịch vụ |
| D-7 | Trang đón liên kết gỡ fragment | gỡ ở `instrumentation-client`, trước React và bộ định tuyến | không phụ thuộc thứ tự mount; đúng cả khi chưa có trang |
| D-8 | Hạn phiên theo PMS | thêm trần 20 phút tính từ lúc website gọi | đồng hồ lệch không kéo dài phiên |
| D-9 | `unknown` của `exchange` | giữ như M0: bỏ token; khách mở lại liên kết trong email hoặc xin mới | — |
| D-10 | Tách lõi giới hạn và biên request (T1.1) | tách lõi giới hạn; dùng nguyên `lib/request/guard.ts` | biên đã dùng chung sẵn |

## 6. Cổng 6: sổ sai khác giữa mockup và bản triển khai

Ảnh duyệt về bố cục và phong cách; nghiệp vụ và dữ liệu theo đặc tả và hợp đồng ([bản ghi Cổng 6](../GOV-05/13-gate-6-acceptance-record.md)). "Theo chỉ thị": chỉ thị Cổng 6 nêu rõ. "Chờ PO": đã triển khai theo đề xuất, cần PO xác nhận khi nghiệm thu.

| ID | Màn | Mockup | Bản triển khai | Căn cứ | Trạng thái |
| --- | --- | --- | --- | --- | --- |
| V6-01 | chung | thương hiệu minh họa, menu "Ưu đãi", "Trải nghiệm", footer bốn cột có mạng xã hội | header, footer hiện hành; tên, logo, liên hệ từ PMS | DV-02, DV-06 | Theo chỉ thị |
| V6-02 | S01 | thẻ trạng thái "e.g. no availability", "by you or by our team" | câu trung tính | DV-34 (đang chờ), BR8; ngoài phạm vi luồng liên kết | **Chờ PO** |
| V6-03 | S01 | mã mẫu `BK-…`, nút "Find My Booking", chữ serif | mã 10 ký tự, "Gửi liên kết xem đặt phòng", Reddit Sans, chữ banner viết tay | luồng đã duyệt; ADR 021, 027 | Theo chỉ thị |
| V6-04 | S01 | — | câu chỉ nơi tìm mã và liên kết, "Xem đặt phòng đang mở", hàng liên hệ; chữ mô tả banner | [07 mục 4](07-design-gate6-requirements.md#4-s01--tra-cứu-m07) | Theo yêu cầu |
| V6-05 | S02–S06 | lá, hoa dâm bụt, nền lượn sóng | chỉ lá từ ảnh trang trí sẵn có (`palm-frond`, `green-leaves`); không hoa, không sóng; trang chi tiết chỉ lá trên trái, từ 1280 | không tạo ảnh mới | **Chờ PO** |
| V6-06 | S02, S03 | không banner | theo ảnh; thay câu "banner ở S01–S03" của 07 mục 2 | mockup đã duyệt | Theo mockup |
| V6-07 | S02 | "chúng tôi sẽ gửi…", hai lưu ý | "liên kết … sẽ được gửi"; thêm dùng một lần, có thể mất vài phút; EN báo email tiếng Việt | S02 của chỉ thị | Theo chỉ thị |
| V6-08 | S03 | "trong 20 phút" | "trong tối đa 20 phút"; nêu dùng một lần; thêm "Xin liên kết mới", liên hệ | 07 mục 6 | Theo yêu cầu |
| V6-09 | S04–S06, S11 | ảnh phòng, sức chứa, diện tích, mô tả, giờ nhận và trả phòng | ảnh 240 × 180 (mobile ảnh trên), tên, số lượng, sức chứa tối đa, diện tích, liên kết phòng; ngày, số đêm, số khách. Không mô tả, không giờ nhận và trả phòng | mục 4 của chỉ thị; PO 2026-12-01 (PMS-WEB-05) | Theo chỉ thị |
| V6-10 | S04 | email, điện thoại, yêu cầu đặc biệt, "Giá phòng (7 đêm)" | người liên hệ, nhãn trạng thái; chỉ "Tổng tiền" | S04 của chỉ thị; Q8-9 | Theo chỉ thị |
| V6-11 | S04, S05, S08 | "chính sách hiện tại của khách sạn" | chính sách đã chấp nhận, của đặt phòng này | ADR 018 | Theo nghiệp vụ |
| V6-12 | S04–S06 | — | "Cập nhật", "Đóng phiên" kèm câu chú, khối liên hệ; "Xem chi tiết chính sách" mở tại chỗ | 07 mục 7; Q8-5 | Theo yêu cầu |
| V6-13 | S05 | "Thời gian thanh toán", "Đã thanh toán (−)", "Số tiền còn lại" | tổng đặt phòng, tiền cọc, đã nhận, còn thiếu (khi còn mở); không tự trừ | S05 của chỉ thị | Theo chỉ thị |
| V6-14 | S05 | khối thanh toán sau kỳ lưu trú; có nút hủy khi đã cọc | cọc còn mở đứng trước kỳ lưu trú, đã nhận cọc đứng sau; nút hủy chỉ theo PMS (còn tiền đã nhận thì PMS không cho) | 07 mục 8, 14; BE-20 | Theo nghiệp vụ |
| V6-15 | S06 | `REQ-…`, "Ước tính chi phí", "Tổng ước tính", "giá tham khảo", ngày gửi, ghi chú, "sẽ gửi email" | mã 10 ký tự (nhãn "Mã yêu cầu"), "Chi phí", "Tổng tiền"; bỏ các dòng còn lại; thêm khối chính sách và lời mời liên hệ | S06 của chỉ thị; 07 mục 9 | Theo chỉ thị; chữ "Chi phí" **Chờ PO** |
| V6-16 | S08 | hai lưu ý; đỏ trầm | ba lưu ý (thêm cảnh báo chuyển khoản BE-20 Q-1 và không hoàn tác), khung chính sách cuộn; nút "Quay lại" theo ảnh (07 ghi "Giữ đặt phòng"); đỏ dùng token `danger` của design system, tươi hơn ảnh | S08 của chỉ thị | Theo chỉ thị; màu đỏ **Chờ PO** |
| V6-17 | S08, S11 | hộp thoại mobile vừa một màn | nội dung cuộn, hai nút luôn ở đáy hộp | S11 của chỉ thị | Theo chỉ thị |
| V6-18 | S11 | mobile không có mã (S04) và "Đóng phiên" | có mã và đóng phiên; kỳ lưu trú gập được chỉ ở đặt phòng có khối cọc (như S05) | S11 của chỉ thị; 07 mục 14 | Theo chỉ thị |
| V6-19 | S04–S06, S11 | nút "Quay lại" cạnh tiêu đề | breadcrumb (Trang chủ > Đặt phòng của tôi > Thông tin đặt phòng; EN Home > My Booking > Booking Details), canh theo khung 1440; lá góc trên chỉ hiện từ 1440 | PO 2026-12-01, theo báo cáo của phiên `hotel-website-42` | Theo chỉ thị |

## 7. Giới hạn đã biết sau M2 và M3

| ID | Giới hạn | Xử lý |
| --- | --- | --- |
| L8-1 | Chưa nghiệm thu với PMS thật. Muốn xem S04–S09 bằng liên kết thật cần mail và scheduler PMS bật; không bật thì dùng [dữ liệu giả](08-po-acceptance.md) | M4 |
| L8-2 | ~~Không hiện hạn hủy, hạn xử lý yêu cầu~~ Đã hiện theo giờ khách sạn khi PMS nêu `booking.timeZone` (PMS-WEB-08); PMS cũ vẫn ẩn | tích hợp LOCAL |
| L8-3 | Server không thấy phần `#token`: mở liên kết thì biểu mẫu tra cứu hiện thoáng qua trước S03 | chấp nhận; xem lại ở FE-10 nếu cần |
| L8-4 | Đóng phiên ở một tab, tab khác còn hiện dữ liệu tới lần gọi kế tiếp hoặc hết hạn | đúng thiết kế (02 mục 6) |
| L8-5 | Mất phản hồi giữa website và trình duyệt khi hủy rồi tải lại: nếu cookie chưa kịp ghi, trang hiện lại nút hủy; bấm lại vẫn dùng cùng khóa | đúng ADR 035 |
| L8-6 | Mở trang tra cứu khi còn phiên tốn một lời gọi đọc chi tiết | ngân sách ở 02 mục 10 |
| L8-7 | Tắt JavaScript: chỉ có biểu mẫu và câu báo; chưa có ca test | FE-10 |
| L8-8 | Chính sách hủy, email chỉ tiếng Việt; tên loại phòng một ngôn ngữ | G8-2, G8-3, G8-9 |
| L8-9 | Chưa kiểm thiết bị thật, trình đọc màn hình, cookie `Secure` trên HTTPS | M4, FE-10, FE-11 |
