# FE-06 — Đối chiếu, sai khác, quyết định và việc chờ duyệt

**Ngày:** 2026-11-30 · [Đặc tả](01-business-spec.md)

## 1. Đối chiếu mâu thuẫn

Chỉ ghi nhận; không sửa Issue, mockup, hợp đồng.

| ID | Mâu thuẫn hoặc điểm lệch | Cách xử lý |
| --- | --- | --- |
| F6-C01 | M02 có bộ lọc, sắp xếp; hợp đồng, đặc tả không có | bỏ (Q6-03) |
| F6-C02 | M02, M03 hiện "800,000 VND / night"; giá theo từng đêm, cấm trung bình (ADR 017) | giá cả kỳ và từng đêm (V6-03). **Thay ở thẻ phòng kết quả tìm** bởi V6-13 (PO 2026-12-01); ADR 017 về lưu và tính giá ở PMS không đổi |
| F6-C03 | M02, M03 không có số lượng, giỏ; cần nhiều loại phòng (AC-05…07) | V6-02 |
| F6-C04 | Không mockup nào vẽ báo giá, hết hạn, lỗi, tablet, mobile | bản nháp 07 (V6-05, 09, 12) |
| F6-C05 | `DV-27`, `DV-29` đề xuất bỏ m², giường, hướng nhìn vì thiếu trường; từ `V100` đã có nguồn | hiện diện tích ở kết quả |
| F6-C06 | `DV-26`, `DV-28`, `DV-31` chưa được duyệt | vào Cổng 4 (`DV-31` thuộc Cổng 5) |
| F6-C07 | Danh mục đã nghiệm thu là lưới thẻ; M02 là hàng ngang | lưới khi chưa tìm, hàng khi có kết quả |
| F6-C08 | client-specs 5.1: giới hạn khách "do PMS cấu hình"; hợp đồng cố định 20 | dùng 20 |
| F6-C09 | client-specs 7 bước 1: quy tắc đặt trước "do PMS cung cấp"; API không trả trước báo giá | R-4: giữ hợp đồng, B6-1 |
| F6-C10 | Issue #6 "giá tham khảo khi hợp lệ" | đóng: giá chỉ hiện sau khi chọn ngày |
| F6-C11 | Lộ trình mục 6 ghi FE-06 chờ D-01 | GOV-04 đã xử lý |
| F6-C12 | Nút "Đặt phòng" trỏ `/booking` chưa dựng khi đặt phòng đang mở | trỏ `/rooms` (Q6-16) |
| F6-C13 | [FE-05/02 mục 11.8](../FE-05/02-technical-design.md#118-hệ-quả-và-giới-hạn): trang giao dịch không dựa router cache | [02 mục 4](02-technical-design.md#4-tìm-tại-chỗ) |
| F6-C14 | Ưu tiên Server Components; tìm tại chỗ cần hàng phòng ở client | chấp nhận cùng R-3 |
| F6-C15 | PMS: quyết định "chỉ tin `/32` của Caddy" khác chỉ dẫn "tin máy chủ website" (BE-22 OPS-2) | [08](08-client-ip-and-rate-limit.md) P-2 |

## 2. Sổ sai khác đã duyệt ở Cổng 4

**Cả V6-01…V6-12 được PO duyệt 2026-12-01** cùng bản thiết kế ([bản chấp nhận](../GOV-05/11-gate-4-acceptance-record.md)). Sai khác đã duyệt trước (phông, banner, header, footer, không giá ở danh mục) không hỏi lại.

| ID | Mockup → màn | Sai khác | Mức | Khung |
| --- | --- | --- | --- | --- |
| V6-01 | M02 → S4 | Bỏ cột lọc, ô sắp xếp | Lớn | G1 |
| V6-02 | M02 → S4, S5 | Cột trái thành "Lựa chọn của bạn" (`DV-26`); bộ đếm số lượng thay "Select Room" | Lớn | G1, G3 |
| V6-03 | M02, M03 → S4, S7 | Giá cả kỳ một phòng và từng đêm thay "/ night" (`DV-28`) | Nhỏ | G1, G7 |
| V6-04 | M02 → S4 | Chỉ meta, tiện nghi có dữ liệu; "Hết phòng" cho loại hết | Nhỏ | G1 |
| V6-05 | — → S5 | Panel báo giá, hiệu lực, chính sách, đặt cọc và biến thể | Lớn | G2, G4 |
| V6-06 | M01–M03 → S2 | Bộ chọn khoảng ngày và số khách; định dạng ngày theo ngôn ngữ trang | Lớn | G6, M3 |
| V6-07 | M03 → S7 | Kết quả trong khối; "Chọn phòng này" thay "Continue to Booking"; giữ liên hệ | Nhỏ | G7 |
| V6-08 | M02 → S4 | Footer chung; không lá cọ góc trái | Nhỏ | G1 |
| V6-09 | — | Trạng thái chờ, rỗng, lỗi, đóng, quá nhiều yêu cầu, tiêu chí đã đổi | Nhỏ | G3, G5 |
| V6-10 | M02 → S4 | Dòng điều kiện (chế độ đặt, Chính sách hủy) trên danh sách | Nhỏ | G1 |
| V6-11 | M01, M02 → S1 | Thanh tìm hoạt động, lỗi dưới thanh | Nhỏ | G5 |
| V6-12 | — → S6 | Tablet một cột; thanh dính đáy; báo giá mobile trong tấm trượt | Lớn | T1, M1–M4 |

### V6-13 — thẻ phòng hiện giá trung bình đêm (PO 2026-12-01, "FE-06 — Room Search Results UI Improvement")

Thay phần S4 của V6-03: thẻ phòng ở kết quả `/rooms` hiện "Giá trung bình / đêm" cho một phòng và **bỏ** "Giá từng đêm". Giá từng đêm và tổng giữ ở báo giá và ở Chi tiết loại phòng. Quy tắc: [01, BR6-12](01-business-spec.md#4-quy-tắc-nghiệp-vụ). Bản nháp Cổng 4 không sửa.

### Điểm bổ sung khi triển khai

Không đổi nghiệp vụ, hợp đồng hay bố cục của bản thiết kế đã duyệt. **PO nghiệm thu FE-06 ngày 2026-12-01:** I6-07…I6-09 do PO yêu cầu; I6-01…I6-06 được chấp nhận cùng kết quả đã triển khai, không ký riêng từng dòng ([bản nghiệm thu](10-fe-06-acceptance-record.md)).

| ID | Chỗ | Triển khai |
| --- | --- | --- |
| I6-01 | M2, tấm trượt | thêm nút đóng ✕ ở góc phải (thiết kế không vẽ nút đóng); bấm vùng mờ và Escape cũng đóng, báo giá vẫn giữ |
| I6-02 | Lỗi nhập tiêu chí | thêm câu cho các lỗi ngoài bảng chuỗi: thiếu ngày, ngày đã qua, quá 366 đêm, số khách ngoài giới hạn |
| I6-03 | Bộ chọn ngày | mở ở tháng hiện tại (hoặc tháng của ngày nhận đã chọn), không mở ở tháng của ngày hôm qua |
| I6-04 | PMS lỗi khi tìm | tiêu đề dùng chuỗi có sẵn "Website tạm thời gián đoạn"; "Thử lại" tìm lại tại chỗ (2 lời gọi), không tải lại trang (8) |
| I6-05 | S4 trên tablet | thanh dính đáy từ 768 có thêm dòng ngày (T1); dưới 768 chỉ có số phòng (M1) |
| I6-06 | Báo giá, đặt cọc | khách sạn đã nhập văn bản cọc thì hiện văn bản đó, trang tiếng Anh kèm thông báo chưa có bản dịch |
| I6-07 | S5, G4, M2: nút chính của báo giá | **PO yêu cầu 2026-12-01** rút gọn: `Liên hệ khách sạn` · `Contact hotel` (thay "…để hoàn tất đặt phòng" của bản thiết kế); style, layout, hành vi giữ nguyên |
| I6-08 | S1, G5, S7: lỗi biểu mẫu tìm | **PO yêu cầu 2026-12-01** (Acceptance, Bug Fix 01): mỗi thông báo ngay dưới ô tương ứng, thay vì gom dưới cả thanh như khung G5; chữ, kiểu và nghiệp vụ giữ nguyên |
| I6-09 | S2, G6, M3: bộ chọn ngày | **PO yêu cầu 2026-12-01** (Bug Fix 02): hai đầu khoảng nền `note` thay nền `primary` của khung G6, M3; ngày giữa nền `note` 50%; Enter như "Xong" khi không còn gì để chọn. Phân biệt bằng nền khá nhẹ, **không ghi là đạt tương phản** (FE-10) |

## 3. Quyết định đã có

Từ "FE-05 Closure & FE-06 M0 Refinement" và "FE-05 Closure & FE-06 Final M0 Decisions" (2026-11-30). Không hỏi lại.

| Câu | Quyết định |
| --- | --- |
| Q6-01 | Điều chỉnh: bổ sung thiết kế chi tiết cho phần chưa có mockup, tái sử dụng M02 và design system, không sửa mockup → đã làm; xem R-1 |
| Q6-02 | Kết quả ở `/rooms` có tham số; không tham số là danh mục |
| Q6-03 | Hàng ngang theo M02, cột trái "Lựa chọn của bạn", không lọc, sắp xếp; danh mục không giá |
| Q6-04, Q6-05 | Điều chỉnh: phân tích request, cache, deduplication, đánh giá 60/phút, tách FE-06 và FE-09; không tăng hạn mức, không đổi hợp đồng → quyết ở R-3 |
| Q6-06 | Điều chỉnh: ưu tiên bộ chọn khoảng ngày đồng nhất, VI/EN, ngày vô hiệu, responsive, bàn phím, dùng chung bốn nơi; khảo sát trước khi thêm thư viện → quyết ở R-2 |
| Q6-07 | Website chặn lỏng ngày quá khứ, PMS quyết |
| Q6-08 | Không điền sẵn ngày; 2 người lớn, 0 trẻ em; tối đa 20 |
| Q6-09 | Điều chỉnh: báo quy tắc ngay khi nhập **nếu API hiện có cung cấp đủ**; không lặp nghiệp vụ PMS → API không cung cấp; quyết ở R-4 |
| Q6-10 | Hiện sức chứa; PMS quyết khi báo giá |
| Q6-11 | Giá cả kỳ một phòng và từng đêm; tổng chỉ từ báo giá; chỉ "Còn phòng"; không nói thuế phí |
| Q6-12 | Đếm ngược phút; hết hạn thì khách bấm lấy lại; nêu phòng chưa được giữ |
| Q6-13 | Chính sách hủy tiếng Anh của đúng phiên bản nếu trùng, không thì bản Việt kèm thông báo; điều khoản cọc bản Việt |
| Q6-14 | Kiểm tra ngay trong khối rồi "Chọn phòng này" |
| Q6-15 | Hiện tóm tắt và "Liên hệ khách sạn để hoàn tất"; production chỉ cùng FE-07, trước đó đóng đặt phòng |
| Q6-16 | Nút "Đặt phòng" trỏ `/rooms` |
| Q6-17 | Đóng: ô vô hiệu, thông báo, liên hệ |
| Q6-18 | Cho phép báo giá thử trên Local, không đặt phòng; PO thêm dữ liệu qua PMS Admin |
| Nghiệp vụ | Nhiều loại phòng; số lượng không vượt tồn; PMS quyết sức chứa, hợp lệ, giá, cọc, tổng; báo giá không giữ phòng; hết hạn lấy lại; FE-06 không tạo reservation, thanh toán, email |
| **R-1** | PO kiểm trực tiếp bản nháp 07 (2026-11-30) |
| **Cổng 4** | **PO APPROVED 2026-12-01**; đồng ý triển khai toàn bộ subtask còn lại, liên tục, không dừng sau từng nhóm ([bản chấp nhận](../GOV-05/11-gate-4-acceptance-record.md)) |
| **R-2** | Chấp nhận `react-day-picker` v10; xác minh tương thích, giấy phép, VI/EN, accessibility, responsive trước khi dùng (đã thử, [02 mục 6](02-technical-design.md#6-bộ-chọn-ngày)); không thêm dependency khác nếu không cần |
| **R-3** | Chấp nhận tìm tại chỗ, giữ đủ thông tin phòng. **Không** dùng 15 tìm và 6 báo giá/phút chung làm giải pháp chính. Khảo sát địa chỉ khách tin cậy và giới hạn đặt phòng làm subtask đầu ([08](08-client-ip-and-rate-limit.md)); không tăng hạn mức, không bỏ chống spam, không làm cả FE-09 |
| **R-4** | Giữ nguyên hợp đồng; PMS kiểm quy tắc khi báo giá; website báo lỗi rõ theo PMS; ghi backlog Public API |
| **P-1…P-4** | "FE-06 – Client IP & Rate Limit Approval": chấp thuận; chỉ tin địa chỉ proxy nội bộ xác định, không cả subnet; bắt buộc biến header khi triển khai; giữ hạn mức PMS; mức website là giá trị ban đầu; được sửa tài liệu, cấu hình triển khai repo PMS; không sửa Java nếu cơ chế sẵn có đủ; triển khai riêng 06.1 trước Cổng 4 |
| **Nghiệm thu 06.1** | 2026-12-01: PO ACCEPTED / COMPLETED ở Local; AC-F6-23 phần route chuyển 06.4, 06.6; spinner WebKit ở FE-10; F11-IP-1…6 bắt buộc trước production; sau khi duyệt Cổng 4 thì triển khai tiếp, không mở thêm vòng M0 ([bản nghiệm thu](09-fe-06-1-acceptance-record.md)) |
| **Nghiệm thu FE-06** | 2026-12-01: **PO ACCEPTED**, gồm điều chỉnh giao diện khi nghiệm thu; kiểm với PMS thật chuyển FE-07 (F7-F6-1…7); deferred giữ ở FE-09…FE-11 ([bản nghiệm thu](10-fe-06-acceptance-record.md)) |

## 4. Chờ PO duyệt

Không còn. FE-06 đã được nghiệm thu; việc chuyển tiếp ở [bản nghiệm thu mục 5](10-fe-06-acceptance-record.md#5-việc-chuyển-tiếp).

## 5. Backlog đề xuất

| ID | Việc | Chủ |
| --- | --- | --- |
| B6-1 | Public API trả quy tắc lưu trú và múi giờ khách sạn | PMS, hợp đồng |
| B6-2 | `locale` cho báo giá; bản dịch điều khoản cọc (gộp ML-B2, ML-B4) | PMS, hợp đồng |
| B6-3 | Lọc, sắp xếp kết quả nếu khách sạn nhiều loại phòng | PO |
| B6-4 | Phần hardening còn lại sau 06.1 ([08 mục 10](08-client-ip-and-rate-limit.md#10-rủi-ro-còn-lại-và-phần-thuộc-fe-09)) | FE-09 |

## 6. Rủi ro

| Rủi ro | Xử lý |
| --- | --- |
| Hạn mức chung làm khách thấy lỗi | đã xử lý ở 06.1; **phải kiểm Staging trước phát hành** |
| Nhiều khách sau cùng một địa chỉ; nhiều địa chỉ lạm dụng | [08 mục 10](08-client-ip-and-rate-limit.md#10-rủi-ro-còn-lại-và-phần-thuộc-fe-09) |
| Bot tạo hàng loạt báo giá | giới hạn theo khách và trần; PMS dọn sau 48 giờ; FE-09 |
| Khách tưởng báo giá giữ phòng | câu ở S5 |
| Giá lúc tìm khác báo giá | "Giá đã cập nhật" |
| Phát hành FE-06 khi đặt phòng mở mà chưa có FE-07 | Q6-15, F11-STG-1 |

## 7. Văn bản đề xuất cho Issue #7 (PO sửa, Claude không sửa)

Thêm: phụ thuộc Cổng 4; kết quả ở `/rooms`; không lọc, sắp xếp; bộ chọn khoảng ngày dùng chung; tổng chỉ từ báo giá; bật tìm phòng ở trang chủ, danh mục, chi tiết; không tạo reservation; địa chỉ khách tin cậy và giới hạn đặt phòng (06.1); bàn giao FE-07; AC-F6-01…27.
