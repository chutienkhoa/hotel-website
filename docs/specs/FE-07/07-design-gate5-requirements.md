# FE-07 — Design Gate 5: thiết kế đã duyệt và yêu cầu triển khai

**Ngày:** 2026-12-01 · **Trạng thái: DESIGN GATE 5 ACCEPTED** (PO sign-off 2026-12-01, [bản ghi Cổng 5](../GOV-05/12-gate-5-acceptance-record.md)). M2…M5 đã được chỉ thị và triển khai, nghiệm thu implementation tới M5 ([09](09-acceptance-record.md)); khác biệt ở [06 mục 9, 10, 14](06-reconciliation-and-open-questions.md#14-m4-m5-khác-biệt-khi-triển-khai-so-với-mockup).

Bộ tài liệu: [01](01-business-spec.md) · [02](02-technical-design.md) · [03](03-api-integration.md) · [04](04-test-plan.md) · [05](05-tasks-and-readiness.md) · [06](06-reconciliation-and-open-questions.md) · **07** · [08 nội dung VI/EN](08-content-vi-en.md) · [09](09-acceptance-record.md).

**Thứ tự ưu tiên khi khác nhau:** (1) quyết định bằng chữ của PO ở chỉ thị Cổng 5; (2) nghiệp vụ đã chốt (01–03, [ADR 034](../../decisions/034-booking-submission-and-recovery.md)); (3) chi tiết trên ảnh mockup. Dữ liệu trong ảnh là minh họa, không sao chép. Mọi khác biệt đã ghi ở [06 mục 8](06-reconciliation-and-open-questions.md#8-cổng-5-sổ-sai-khác-giữa-mockup-và-nghiệp-vụ) (`V7-…`).

## 1. Mockup và danh mục màn hình

Thư mục [`docs/designs/mockups/`](../../designs/mockups/). Không sửa, ghi đè hay đổi tên.

| ID | Màn (đường dẫn dự kiến) | Tệp | Khung trong ảnh | Duyệt bằng chữ (không có ảnh) | Mốc |
| --- | --- | --- | --- | --- | --- |
| S1 | Nút tiếp tục trong báo giá (`/rooms`) | — (nền: [Cổng 4](../FE-06/07-gate4-design-draft.html)) | — | toàn bộ | M2 |
| S2 | Thông tin khách (`/booking`) | `FE-07-S02-guest-information-desktop-approved.png` ¹ · `FE-07-S02-guest-information-responsive-v01-approved.png` | desktop · 768, 390 | trống, lỗi, Request, nhiều phòng, 320 | M2 |
| S3 | Xem lại (`/booking/review`) | `FE-07-S03-booking-review-desktop-v01-approved.png` | desktop, Instant có cọc | Instant không cọc, Request, tablet, mobile | M3 |
| S4 | Đang gửi, đang kiểm tra | `FE-07-S04-booking-processing-desktop-v01-approved.png` | desktop | đang kiểm tra, tablet, mobile | M4 |
| S5 | Đã xác nhận (`/booking/result`) | `FE-07-S05-instant-booking-result-desktop-v01-approved.png` | S5-A không cọc, S5-B có cọc | quá hạn còn gia hạn, chờ hủy, cọc chưa rõ, rút gọn, tablet, mobile | M5 |
| S6 | Đã tiếp nhận yêu cầu (`/booking/result`) | `FE-07-S06-request-booking-result-desktop-v01-approved.png` | desktop | chỉ có mã, tablet, mobile | M5 |
| S7 | Báo giá hết hạn (S2, S3) | `FE-07-S07-quote-expired-desktop-v01-approved.png` | desktop, ở S3 | ở S2, tablet, mobile | M2 (S2), M3 (S3) |
| S8 | Giá, điều kiện đã đổi | `FE-07-S08-price-policy-changed-desktop-v01-approved.png` | desktop | đổi chế độ, tablet, mobile | M4 |
| S9 | Không đặt được theo lựa chọn | `FE-07-S09-room-unavailable-desktop-v01-approved.png` | desktop | từng nguyên nhân, tablet, mobile | M4 |
| S10 | Chưa rõ và khôi phục | `FE-07-S10-booking-recovery-desktop-v01-approved.png` | desktop | các biến thể ở mục 3, tablet, mobile | M5 |
| S11 | Trạng thái lỗi và trống | `FE-07-S11-error-empty-states-desktop-v01-approved.png` | bảng tổng hợp 5 trạng thái | từng trạng thái riêng, tablet, mobile | M2–M5 |

¹ Chỉ thị ghi tên `…-desktop-v01-approved.png`; tệp trên đĩa **không có `v01`**. PO chấp nhận giữ tên này (G5-Q13).

M04 (`PMS-0034-booking-information-approved.png`) và M05 (`PMS-0034-booking-confirmation-approved.png`) **không còn là thiết kế triển khai** của FE-07; giữ để tham chiếu lịch sử.

## 2. Quy chuẩn chung

| Mục | Quy định |
| --- | --- |
| Template, màu | Modern Tropical; `primary` `#17391F`, nền `#FBF7F1`, footer `#102C21`; token và component FE-06 |
| Chữ | Reddit Sans, không chân; không Playfair Display |
| Banner | **không** dùng banner ảnh trong luồng đặt phòng; header nền kem |
| Vỏ | Header, Footer hiện hành (giữ menu "Đặt phòng của tôi", liên kết chính sách, nhãn menu hiện có) |
| Icon | Lucide, thay mọi hình minh họa |
| Bố cục | desktop: S2, S3 (và S7–S9) hai cột, tóm tắt dính; tablet, mobile một cột, tóm tắt thu gọn được; màn trạng thái đơn giản căn giữa |
| Đầu trang | đường dẫn "Trang chủ › Phòng › Đặt phòng", tiêu đề, thanh 3 bước (mobile ẩn nhãn bước 2, 3) |
| Khung | 1440, 768, 390; không cuộn ngang ở 320 |
| Truy cập | đích chạm ≥ 44; focus ô lỗi đầu tiên; thông báo trạng thái đọc được; không chỉ dựa vào màu |
| Định dạng | ngày và tiền theo website (`Th 6, 04/12/2026`, `2.400.000 ₫`; `Fri, 4 Dec 2026`, `₫2,400,000`) |
| Nội dung | VI, EN từ `booking.checkout` ([08](08-content-vi-en.md)); không viết chữ trong component; không thuật ngữ kỹ thuật |
| Cỡ chữ tóm tắt đặt phòng (PO 2026-12-01, khi làm M3) | tiêu đề 22; tên loại phòng 18 semibold; nội dung 16; thông tin phụ 15; giãn dòng khoảng 1,5; cỡ tổng tiền, màu, phông, bố cục giữ nguyên |
| Cỡ chữ ở FE-06 (PO 2026-12-01) | báo giá `/rooms` và bảng giá đêm ở chi tiết phòng theo cùng thang trên; vùng chi tiết báo giá desktop không hiện thanh cuộn |
| Tóm tắt đặt phòng | nhiều loại phòng × số lượng; ảnh, sức chứa, diện tích khi có dữ liệu; mô tả phòng ở S2 desktop khi có; giá từng đêm mở và thu gọn; **hiệu lực báo giá vẫn thấy khi thu gọn** |

## 3. Quyết định theo màn

### S1 — Lối vào đặt phòng

- Giữ nguyên `/rooms` của FE-06; không thiết kế lại danh mục hay chi tiết phòng.
- Chính: "Tiếp tục đặt phòng". Phụ: "Liên hệ khách sạn". "Đổi lựa chọn" giữ như hiện tại.
- Tablet, mobile: thanh dính đáy gồm tổng tiền và nút tiếp tục; **bấm vùng tổng tiền (có mũi tên, đích chạm đủ lớn) mở báo giá** (G5-Q10).
- Từ 1280: tổng tiền và nút chính **luôn nhìn thấy** (ghim cuối khối báo giá), chi tiết được cuộn (PO 2026-12-01, M2 follow-up).
- Hết hạn: không tiếp tục được. Đóng đặt phòng: như FE-06.
- Giữ nhiều loại phòng, giá từng đêm, chính sách hủy, đặt cọc, hiệu lực và "Phòng chưa được giữ". D4: quay lại mà không đổi và còn hạn thì giữ báo giá.

### S2 — Thông tin khách

- Bắt buộc họ tên, email, điện thoại; yêu cầu đặc biệt tùy chọn, ≤ 1.000, có bộ đếm. Ngày, số khách chỉ đọc.
- Quy tắc ở [01 mục 4.1](01-business-spec.md#41-kiểm-thông-tin-khách-stg-web-bug-01-po-2026-12-02) (`guest.ts`); kiểm khi rời ô và khi bấm tiếp tục; lỗi dưới từng ô; focus ô lỗi đầu tiên. Họ tên và email không có bộ đếm.
- Nút "Tiếp tục xem lại"; liên kết "Quay lại chọn phòng". **Không gửi gì tới PMS ở bước này.**

### S3 — Xem lại

- Thông tin khách và "Chỉnh sửa"; đủ báo giá và chính sách.
- Ba biến thể: Instant không cọc ("Không yêu cầu đặt cọc."); Instant có cọc (số tiền, hạn, điều kiện của PMS, **không** ngân hàng); Request (chưa xác nhận, chưa giữ phòng).
- Không viết "phòng được giữ tạm thời".
- Ô đồng ý **chưa chọn sẵn**, trong cột tóm tắt trên nút gửi, liên kết Chính sách hủy, Điều khoản, Quyền riêng tư; khi phải cọc, lời đồng ý gồm điều kiện đặt cọc (G5-Q2).
- Ô đồng ý: chữ 16, dòng 24; ô vuông cạnh dòng chữ đầu, không co; liên kết trong câu không làm giãn dòng, bấm và dùng bàn phím được (PO 2026-12-01).
- Hiệu lực báo giá chỉ hiện **số phút còn lại** (G5-Q9).
- Không gửi được khi chưa đồng ý hoặc báo giá hết hiệu lực. Nút "Đặt phòng" / "Gửi yêu cầu".

### S4 — Đang xử lý

- Phân biệt đang gửi và đang kiểm tra; khóa biểu mẫu, không gửi lại; vòng quay không phần trăm; không cam kết thời gian.
- **Vô hiệu nút đặt phòng ở header** (gồm menu di động) khi kết quả chưa xác định, ở S4 và S10 (G5-Q12).
- Chưa rõ thì sang S10. Không tự gửi lại.

### S5 — Đã xác nhận (Instant)

- Hai biến thể ảnh: S5-A không cọc, S5-B có cọc.
- Mã đặt phòng 10 ký tự có nút sao chép; nội dung chuyển khoản 12 ký tự có sao chép; số tài khoản có sao chép.
- Tổng, tiền cọc, ngân hàng, tài khoản, chủ tài khoản, hạn, **múi giờ** từ PMS; chi nhánh chỉ khi có; thời gian gia hạn và cảnh báo tự hủy theo trạng thái PMS.
- Trạng thái cọc: không yêu cầu · chờ cọc · quá hạn còn gia hạn · chờ hủy · **chưa rõ** (không bao giờ là "không cần cọc").
- Không nói đã thanh toán hay đã gửi email; không nút "Tôi đã chuyển khoản", không quản lý đặt phòng.
- Khi trang không còn dữ liệu kỳ nghỉ: bản rút gọn (mã, tổng, cọc).
- Nút: "Về trang chủ", "Xem phòng khác".

### S6 — Đã tiếp nhận yêu cầu

- "Đã tiếp nhận yêu cầu đặt phòng"; nhãn "Chờ khách sạn xác nhận"; biểu tượng đồng hồ cát.
- Mã 10 ký tự; "Yêu cầu chưa được xác nhận và phòng chưa được giữ."
- Không hạn phản hồi cụ thể khi chưa có P1, không cam kết 24 giờ, không chuyển khoản, không hủy hay quản lý.
- Biến thể chỉ có mã. Liên hệ từ PMS.

### S5, S6 — Trang kết quả v02 (PO 2026-12-01)

Mockup [`FE-07-S05-booking-result-desktop-v02-approved.png`](../../designs/mockups/FE-07-S05-booking-result-desktop-v02-approved.png), **PO APPROVED 2026-12-01** (chỉ thị "FE-07 — Booking Result UI Redesign V2"). SHA-256 `2caef5e996a71e95f7e512c072a460b2bc96b7eb241aac968b7ed65bf3817013`. Thay bố cục của S5, S6 ở trên; quy tắc nghiệp vụ giữ nguyên. Khác biệt khi triển khai: [06 mục 18](06-reconciliation-and-open-questions.md#18-trang-kết-quả-v02-po-2026-12-01).

- Giữ tiêu đề trang, thanh bước, header, footer.
- Card kết quả: dấu trạng thái, tiêu đề, lời giải thích, trang trí SVG/CSS (đồi, khách sạn, cọ); tia chúc mừng chỉ cho đặt phòng đã xác nhận không có việc quá hạn hay chờ hủy.
- Summary card: mã (có sao chép), trạng thái, tổng tiền, tên khách sạn, mỗi ô một icon Lucide. Desktop ngang, tablet 2 × 2, mobile dọc; không cuộn ngang ở 320.
- Không card tổng tiền riêng; không card "Thông tin đặt phòng" (PO chọn khi triển khai). Khối đặt cọc, hướng dẫn chuyển khoản và cảnh báo giữ đủ.
- Card "Lưu ý quan trọng" (hoặc "Các bước tiếp theo") và "Thông tin hỗ trợ" hai cột từ 1024.
- Nút: "Về trang chủ", "Xem phòng khác"; thêm "Xem đặt phòng của tôi" tới `/manage-booking` (PO chọn làm ngay), không ở màn chưa xác minh. Liên kết thường: không điền sẵn, không tải trước, khách vẫn xác minh qua email.

### S7 — Báo giá hết hạn (S2, S3)

- Cảnh báo **vàng nhạt**; "Lấy báo giá mới"; khóa tiếp tục và đặt phòng; không tự làm mới.
- Giữ thông tin khách trong bộ nhớ trang (mất khi tải lại). Giá cũ ghi "Giá theo báo giá trước đó".

### S8 — Giá và điều kiện đã đổi

- Thanh bước ở **bước 2**. So sánh cũ và mới: giá từng đêm, tổng, chế độ, chính sách hủy, đặt cọc; chỉ giá trị của PMS, **không tính chênh lệch**.
- Hiệu lực báo giá mới; giữ thông tin khách; ô đồng ý bỏ chọn; liên kết chính sách; không nút "Hủy đặt phòng"; không tự gửi lại.
- Báo giá mới chỉ tạo khi khách bấm **"Xem giá và điều kiện mới"** (G5-Q8); sau S7 mà báo giá mới khác cũ thì cũng so sánh như S8.

### S9 — Không đặt được

- Cảnh báo vàng nhạt, bước 2. **Chỉ nêu nguyên nhân PMS trả:** hết phòng, ngừng nhận đặt, quá sức chứa, quy tắc lưu trú (kèm giới hạn), và trường hợp khác.
- "Quay lại chọn phòng"; **không** liên kết quay lại chỉnh sửa (G5-Q11); không tự thay phòng; giữ thông tin khách trong phạm vi hiện có; liên hệ từ PMS.

### S10 — Chưa rõ kết quả

- Tiêu đề "Chưa xác định được kết quả đặt phòng"; cảnh báo không đặt mới; không khẳng định thành công, thất bại hay khách sạn đã nhận.
- Chính "Kiểm tra lại", phụ "Liên hệ khách sạn". Không mã giả; sau tải lại không hiện thông tin khách hay kỳ nghỉ; giá cũ (nếu còn) ghi "Giá theo báo giá trước đó".
- Không có hành động bắt đầu lượt mới khi chưa rõ, kể cả nút đặt phòng ở header (G5-Q12). Cơ chế chống đặt trùng của M1 giữ nguyên.

| Biến thể (trạng thái của máy trạng thái) | Hành động |
| --- | --- |
| `pending` | Kiểm tra lại · Liên hệ |
| `unknown` | Kiểm tra lại · Liên hệ |
| `retryable`, trang còn nội dung đã gửi | Kiểm tra lại · **Gửi lại** (đúng nội dung cũ, được phép cả khi báo giá vừa hết hạn; PMS quyết) · Liên hệ |
| `retryable` sau khi tải lại | Kiểm tra lại · Liên hệ (không gửi lại) |
| `exhausted` | Kiểm tra lại · Liên hệ |
| `lost` | Liên hệ |
| kết luận không đặt được | Lấy báo giá mới |
| vừa đặt xong, muốn đặt nữa (`previous-booked`) | Đặt thêm (xác nhận chủ động) |
| lượt bị thay ở tab khác | xem lại rồi gửi |

### S11 — Lỗi và trống (component dùng chung, mỗi lúc một trạng thái)

| Trạng thái | Hành động |
| --- | --- |
| Đóng đặt phòng trực tuyến | Liên hệ khách sạn · Về trang chủ |
| Gián đoạn | Thử lại · Về trang chủ (không tự gửi lại; kết quả gửi chưa rõ thì là S10) |
| Quá giới hạn | đếm giây theo dữ liệu thật rồi mới cho thử lại |
| Vào thẳng khi chưa chọn phòng, hoặc không có báo giá | Chọn phòng |
| Trang kết quả không có dữ liệu | Về trang chủ |

Điện thoại, email, giờ hỗ trợ chỉ hiện khi PMS cung cấp.

## 4. Không được bổ sung

Thuế hoặc phí "đã gồm" khi PMS không cung cấp · tổng tiền ước tính · giá hay chênh lệch do website tính · mã giả `BK-…`, `RQ-…` · cam kết gửi email hay phản hồi trong thời gian cố định · quản lý, sửa, hủy đặt phòng · thanh toán trực tuyến · quốc gia, địa chỉ, giấy tờ, tài khoản khách · thông tin ngân hàng trước bước kết quả · dữ liệu khách trong URL hoặc log.

## 5. Câu hỏi Cổng 5: đã quyết

| ID | Kết quả | Mốc |
| --- | --- | --- |
| G5-Q1 | ô đồng ý ở cột tóm tắt của bước Xem lại (mockup S3) | M3 |
| G5-Q2 | lời đồng ý gồm điều kiện đặt cọc khi phải cọc | M3 |
| G5-Q3 | không có nút quản lý đặt phòng trước FE-08 | M5 |
| G5-Q4 | không hiện hạn của Request khi chưa có P1 | M5 |
| G5-Q5 | tóm tắt khi còn dữ liệu, bản rút gọn khi không còn | M5 |
| G5-Q6 | ảnh, sức chứa, diện tích theo mockup khi có dữ liệu | M2 |
| G5-Q7 | không banner trong luồng đặt phòng | M2 |
| G5-Q8 | báo giá mới theo nút "Xem giá và điều kiện mới" | M4 |
| G5-Q9 | chỉ số phút còn lại | M3 |
| G5-Q10 | bấm vùng tổng tiền mở báo giá | M2 |
| G5-Q11 | ẩn liên kết chỉnh sửa ở S9 | M4 |
| G5-Q12 | vô hiệu nút đặt phòng ở header tại S4, S10 khi chưa xác định | M4, M5 |
| G5-Q13 | giữ tên tệp S2 desktop | — |
| Q7-4 | chấp nhận chuỗi đã trình bày ở báo cáo Cổng 5; chuỗi còn lại hoàn thiện theo [08](08-content-vi-en.md), nghiệm thu trên localhost theo mốc | từng mốc |

## 6. Điều kiện bắt đầu M2

Đã đạt (2026-12-01): PO ký Cổng 5, trả lời G5-Q10, chấp nhận phạm vi Q7-4 và ra chỉ thị triển khai M2.

Giữ nguyên các giới hạn M1 đã chấp nhận: đặt trùng khi mất cookie (P3, trước production), một instance website, `BOOKING_ATTEMPT_SECRET` ở mọi môi trường ngoài local trước khi triển khai, kiểm PMS thật từ M4, không mở đặt phòng production trước FE-08. PMS không mở rộng phạm vi.
