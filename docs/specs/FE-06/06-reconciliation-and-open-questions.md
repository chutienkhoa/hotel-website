# FE-06 — Đối chiếu, sai khác và câu hỏi cho PO

**Ngày:** 2026-11-30 · [Đặc tả](01-business-spec.md)

## 1. Đối chiếu mâu thuẫn

Chỉ ghi nhận; không sửa Issue, mockup, hợp đồng.

| ID | Mâu thuẫn hoặc điểm lệch | Cách xử lý |
| --- | --- | --- |
| F6-C01 | M02 có bộ lọc và sắp xếp; hợp đồng, đặc tả không có | Q6-03 |
| F6-C02 | M02, M03 hiện "800,000 VND / night" và "× 3 nights"; giá theo từng đêm, cấm trung bình (ADR 017) | giá cả kỳ và từng đêm (V6-03) |
| F6-C03 | M02, M03 không có số lượng, giỏ; cần nhiều loại phòng (AC-05…07) | giỏ (V6-02) |
| F6-C04 | Không mockup nào vẽ báo giá, hiệu lực, hết hạn, lỗi | thiết kế mới (V6-05) |
| F6-C05 | `DV-27`, `DV-29` đề xuất bỏ m², giường, hướng nhìn vì thiếu trường; từ `V100` đã có nguồn | hiện diện tích ở kết quả; hai đề xuất hết hiệu lực phần đó |
| F6-C06 | `DV-26`, `DV-28`, `DV-31` chưa được duyệt | đưa vào Cổng 4 (`DV-31` thuộc Cổng 5) |
| F6-C07 | Rooms đã nghiệm thu dùng lưới thẻ; M02 dùng hàng ngang | lưới khi chưa tìm, hàng khi có kết quả (Q6-02, 03) |
| F6-C08 | client-specs 5.1: giới hạn khách "do PMS cấu hình"; PMS cố định 20 theo hợp đồng | dùng 20 |
| F6-C09 | client-specs 7 bước 1: quy tắc đặt trước "do PMS cung cấp"; hợp đồng không trả trước báo giá | Q6-09 |
| F6-C10 | Issue #6 "giá tham khảo khi hợp lệ" chưa làm | Q6-03 đóng B5-2 |
| F6-C11 | Lộ trình mục 6 ghi FE-06 chờ D-01 (cọc của quote); GOV-04 đã xử lý | không còn chặn |
| F6-C12 | Nút "Đặt phòng" trỏ `/booking` chưa dựng trong khi Local, Staging đang mở đặt phòng | Q6-16, Q6-15 |
| F6-C13 | [FE-05/02 mục 11.8](../FE-05/02-technical-design.md#118-hệ-quả-và-giới-hạn): trang giao dịch không dựa router cache | [02 mục 5](02-technical-design.md#5-phản-hồi-cũ-và-cache) |

## 2. Sổ sai khác chờ duyệt

**Chưa dòng nào được duyệt.** Sai khác đã duyệt trước (phông, banner, header, footer, không giá ở danh mục) không hỏi lại.

| ID | Mockup → màn | Sai khác | Mức | Câu hỏi |
| --- | --- | --- | --- | --- |
| V6-01 | M02 → S3 | Bỏ cột lọc, ô sắp xếp | Lớn | Q6-03 |
| V6-02 | M02 → S3 | Cột trái thành "Lựa chọn của bạn" (`DV-26`); thêm bộ số lượng; nút "Select Room" thành tăng giảm | Lớn | Q6-03 |
| V6-03 | M02, M03 → S3, S5 | Cột giá: tổng cả kỳ một phòng và giá từng đêm thay "/ night" (`DV-28`) | Nhỏ | Q6-11 |
| V6-04 | M02, M03 → S3 | Chỉ meta, tiện nghi có dữ liệu; không mô tả bịa; "Hết phòng" cho loại hết | Nhỏ | Q6-04 |
| V6-05 | — → S4 | Khối báo giá, hiệu lực, chính sách, đặt cọc | Lớn | Q6-01, 12, 13 |
| V6-06 | M01, M02, M03 → S1, S5 | Ô ngày của trình duyệt (chữ ngày khác mockup); bộ chọn khách hai ô | Nhỏ | Q6-06, 08 |
| V6-07 | M03 → S5 | Nút "Chọn phòng này" thay "Continue to Booking"; giữ liên hệ khách sạn | Nhỏ | Q6-14, 15 |
| V6-08 | M02 → S3 | Có footer chung; không lá cọ góc trái | Nhỏ | Q6-01 |
| V6-09 | — | Trạng thái rỗng, lỗi, đóng đặt phòng; tablet, mobile bằng chữ | Nhỏ | Q6-01 |

## 3. Câu hỏi cần PO quyết định

Bảng duy nhất cho lượt này. "A" là đề xuất và đã viết vào đặc tả.

### 3.1 Đóng FE-05 và Staging

| ID | Câu hỏi | Đề xuất (A) | Phương án khác |
| --- | --- | --- | --- |
| **C-1** | Thư viện ảnh và Liên hệ chưa có dòng nghiệm thu riêng; Cổng 3 chưa có bản chấp nhận ([FE-05/10](../FE-05/10-final-report.md#9-điều-kiện-đóng-issue-6)) | **PO xác nhận nghiệm thu cả hai và coi nghiệm thu từng trang là bản chấp nhận Cổng 3**; Claude ghi bản ghi ở GOV-05 khi được chỉ thị | B: nghiệm thu lại trên localhost trước · C: giữ Issue mở |
| **S-1** | Staging chưa có Quyền riêng tư, Điều khoản; chính sách hủy chưa có tiếng Anh | **Giữ nguyên tới khi có văn bản chính thức**; khi đó PO nhập hoặc giao riêng | B: cho phép xuất bản văn bản demo lên Staging (ghi rõ demo) |
| **S-2** | Staging đang mở đặt phòng; website chưa triển khai | **Tạm dừng đặt phòng trước khi triển khai website, tới khi có FE-07** (PO tự thao tác) | B: để mở |

### 3.2 FE-06

| ID | Câu hỏi | Đề xuất (A) | Phương án khác | Chặn |
| --- | --- | --- | --- | --- |
| **Q6-01** | Chuẩn thiết kế cho phần không có mockup (giỏ, báo giá, trạng thái, tablet, mobile) | **Duyệt đặc tả chữ và sơ đồ** ở [01 mục 5–7](01-business-spec.md#5-màn-hình) làm Cổng 4 | B: yêu cầu mockup trước | 06.0 |
| **Q6-02** | Trang kết quả ở đâu | **`/rooms` có tham số ngày, khách**; không tham số vẫn là danh mục đã nghiệm thu | B: route riêng `/booking/search` | 06.2, 06.3 |
| **Q6-03** | Bố cục kết quả | **Hàng ngang theo M02, cột trái là "Lựa chọn của bạn", bỏ lọc và sắp xếp**; danh mục không ngày vẫn không giá (đóng B5-2) | B: lưới thẻ như danh mục kèm giỏ · C: thêm lọc phía website | 06.3, 06.4 |
| **Q6-04** | Thông tin mỗi phòng ở kết quả | **Đủ như M02** (ảnh, sức chứa, diện tích, mô tả ngắn, tiện nghi): 3 + N lời gọi | B: bỏ mô tả, tiện nghi: 3 lời gọi, nhẹ hạn mức hơn nhiều | 06.3 |
| **Q6-05** | Giới hạn 60 lời gọi/phút dùng chung | **FE-06 giới hạn báo giá phía website; chuyển tiếp IP khách vẫn ở FE-09 và chặn phát hành** | B: kéo việc IP khách tin cậy vào FE-06 (cần cấu hình PMS và proxy) | 06.5, phát hành |
| **Q6-06** | Ô chọn ngày | **Ô ngày của trình duyệt**: không thư viện, dùng tốt trên điện thoại | B: lịch tự dựng giống mockup (thêm công, rủi ro accessibility) | 06.2 |
| **Q6-07** | "Hôm nay" theo giờ khách sạn | **Website chặn lỏng, PMS quyết** | B: PMS thêm múi giờ vào `site-config` (đổi hợp đồng) · C: cấu hình instance | 06.1 |
| **Q6-08** | Giá trị mặc định | **Không điền sẵn ngày; 2 người lớn, 0 trẻ em; tối đa 20 mỗi loại** | B: điền sẵn ngày mai và ngày kia | 06.2 |
| **Q6-09** | Quy tắc lưu trú (tối thiểu đêm…) | **Chỉ báo khi lấy báo giá**, kèm giới hạn | B: PMS trả ở tìm phòng (đổi hợp đồng) | 06.5 |
| **Q6-10** | Sức chứa | **Hiện sức chứa từng loại; PMS quyết khi báo giá** | B: website chặn trước khi không đủ chỗ | 06.4 |
| **Q6-11** | Giá và tồn | **Giá cả kỳ một phòng + từng đêm; tổng giỏ chỉ từ báo giá khi bấm "Xem tổng giá"; chỉ nhãn "Còn phòng", không nêu số; không nói thuế phí** | B: nêu số phòng còn · C: tự lấy báo giá mỗi lần đổi giỏ (tốn lời gọi, tạo nhiều bản ghi) | 06.3, 06.5 |
| **Q6-12** | Hiệu lực báo giá | **Đếm ngược phút; hết hạn thì khách bấm lấy lại; ghi rõ phòng chưa được giữ** | B: hiện giờ hết hạn · C: tự lấy lại | 06.5 |
| **Q6-13** | Điều khoản trong báo giá ở `/en` | **Chính sách hủy: bản tiếng Anh của đúng phiên bản (từ `site-config`) nếu trùng; không thì bản Việt kèm thông báo. Điều khoản cọc: bản Việt kèm thông báo** | B: luôn bản Việt | 06.5 |
| **Q6-14** | Khối "Check Your Stay" | **Xem phòng trống và giá ngay trong khối, rồi "Chọn phòng này" sang kết quả** | B: chỉ chuyển sang `/rooms` | 06.6 |
| **Q6-15** | Điểm cuối khi chưa có FE-07 và phát hành | **Hiện tóm tắt báo giá và "Liên hệ khách sạn để hoàn tất"; chỉ phát hành production cùng FE-07, trước đó đóng đặt phòng** | B: phát hành tìm phòng sớm, giữ liên hệ làm bước cuối (đặt phòng phải mở) · C: không hiện bước cuối | 06.5, FE-11 |
| **Q6-16** | Nút "Đặt phòng" ở header | **Trỏ `/rooms`** | B: giữ `/booking`, FE-07 dựng trang | 06.2 |
| **Q6-17** | Đặt phòng đóng | **Giữ ô tìm vô hiệu, thông báo và liên hệ** | B: ẩn ô tìm | 06.2 |
| **Q6-18** | Kiểm thử thật trên Local | **Cho phép tạo báo giá thử (không đặt phòng); PO thêm giá theo đêm và dữ liệu hết phòng qua PMS Admin** | B: chỉ tìm phòng thật, báo giá kiểm bằng mock (chưa đủ để nghiệm thu) | 06.7 |

## 4. Backlog mới đề xuất

| ID | Việc | Chủ |
| --- | --- | --- |
| B6-1 | Trả múi giờ khách sạn và quy tắc lưu trú cho website trước khi báo giá | PMS, hợp đồng |
| B6-2 | `locale` cho báo giá; bản dịch điều khoản cọc (gộp ML-B2, ML-B4) | PMS, hợp đồng |
| B6-3 | Lọc, sắp xếp kết quả nếu khách sạn nhiều loại phòng | PO |

## 5. Rủi ro

| Rủi ro | Xử lý |
| --- | --- |
| Hạn mức chung làm khách thấy lỗi khi lưu lượng nhỏ | Q6-04, Q6-05; đo; ghi chặn phát hành |
| Bot tạo hàng loạt báo giá | hạn mức website; PMS dọn sau 48 giờ; FE-09 |
| Khách tưởng báo giá giữ phòng | câu ở S4 |
| Giá tham khảo khác báo giá | thông báo "Giá đã cập nhật" |
| Phát hành FE-06 khi đặt phòng mở mà chưa có FE-07 | Q6-15 |

## 6. Văn bản đề xuất cho Issue #7 (PO sửa, Claude không sửa)

Thêm: phụ thuộc Cổng 4; kết quả ở `/rooms`; bỏ lọc, sắp xếp; tổng giỏ chỉ từ báo giá; bật tìm phòng ở trang chủ, danh mục, chi tiết; bàn giao FE-07; AC-F6-01…16.
