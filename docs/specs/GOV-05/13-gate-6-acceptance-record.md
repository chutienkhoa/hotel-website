# GOV-05 — Bản ghi Cổng 6

**Cổng:** 6 (quản lý đặt phòng và hủy; task FE-08, `hotel-website#9`; gồm phần hiển thị cọc của PAY-F2 `#14` theo Q8-3) · **Người duyệt:** Product Owner (chủ repo) · **Ngày ghi:** 2026-12-01 · **Người ghi:** Claude Code, theo chỉ thị "FE-08 — Design Gate 6 Acceptance & M2 + M3 Implementation"

**Kết quả: DESIGN GATE 6 — ACCEPTED** (PO 2026-12-01): mockup hình ảnh được duyệt về **bố cục và phong cách thiết kế**; S07, S09, S10 duyệt bằng chữ; kèm điều chỉnh nghiệp vụ ở mục 3.

**Hiệu lực:** đóng Cổng 6 và chỉ thị triển khai FE-08 **M2** và **M3** trong cùng một đợt. M4 và FE-09 cần chỉ thị riêng.

**Chưa phải:** nghiệm thu kết quả triển khai, xác nhận từng chuỗi VI/EN, nghiệm thu với PMS thật hay sẵn sàng production. Đây không phải chữ ký trên GitHub: bằng chứng là chỉ thị của PO trong phiên làm việc. Bản ghi và mockup chưa commit; Issue chưa cập nhật.

## 1. Chỉ thị (nguyên văn, trích)

"PO đã hoàn thành thiết kế và phê duyệt các mockup hình ảnh của Cổng 6." · "Mockup đã được PO duyệt về bố cục và phong cách thiết kế." · "Business specification và PMS API contract có độ ưu tiên cao hơn dữ liệu minh họa trong mockup." · "Nếu thiếu file hoặc tên file khác, báo PO trước khi triển khai phần giao diện tương ứng." · "Không tự generate lại mockup."

## 2. Chuẩn được duyệt

Tệp trong `docs/designs/mockups/`, SHA-256 đo ngày ghi. Kiểm kê ngày ghi: đủ 7 tệp chỉ thị nêu, đúng tên; S01 dùng M07 sẵn có. Không tệp nào bị tạo, sửa hay đổi tên.

| Màn | Tệp | Kích thước | SHA-256 | Ghi chú |
| --- | --- | --- | --- | --- |
| S01 | `PMS-0034-my-booking-lookup-approved.png` | 1536×1024 | `651f5cf614e2c4e4bc835384a643f37e4dfaad92390fe0280b38b0787e1fc5b8` | M07, dùng lại với điều chỉnh |
| S02 | `FE-08-S02-check-email-desktop-v01-approved.png` | 1536×1024 | `a4c77e72be697b88c844dd41212343134c2c4d0e5159f7172b8bb38fa5d4a13e` | — |
| S03 | `FE-08-S03-magic-link-entry-desktop-v01-approved.png` | 1536×1024 | `ef8d751edd63acecb75e227d65a5f9b6ede8ba3aa67f6c0367a817919b0972ea` | — |
| S04 | `FE-08-S04-confirmed-booking-detail-desktop-v01-approved.png` | 1536×1024 | `0f8b48dec80a28a97470b963218aff91a065b76e3c36c033a1fa1a6b389f849c` | bố cục dùng lại cho S07, S09 |
| S05 | `FE-08-S05-deposit-booking-detail-desktop-v01-approved.png` | 1536×1024 | `7be6f9ec92b042661aafa7f0f23069cd1dcb543008d75621a5987c5f3d5f28c9` | — |
| S06 | `FE-08-S06-booking-request-detail-desktop-v01-approved.png` | 1536×1024 | `5918703a38a0ec6620cf5964d9f2a80d3449d3906eab6b891c57dd9b18ea8445` | — |
| S08 | `FE-08-S08-cancellation-confirmation-desktop-v01-approved.png` | 1536×1024 | `ccf33fda82251c7ba7ea11f393f4658e611d4170505f9a145cc64f042f5d508f` | — |
| S11 | `FE-08-S11-responsive-mobile-v01-approved.png` | 1536×1024 | `39ad893fad3ba4677962656dad0be3ce28f1d4911bd479cb22dfab25901d248a` | một ảnh gồm mobile S03, S04, S05, S06, S08 |

Không có mockup tablet 768; tablet theo quy chuẩn bằng chữ ([FE-08/07 mục 14](../FE-08/07-design-gate6-requirements.md#14-s11--mobile-và-responsive)). `PMS-0034-my-booking-detail-draft.png` vẫn là bản nháp, không dùng; M06 và M08 không dùng cho FE-08.

## 3. Điều chỉnh nghiệp vụ khi duyệt

Nguyên văn đầy đủ nằm ở chỉ thị; thể hiện trong [FE-08/01](../FE-08/01-business-spec.md) và [FE-08/07](../FE-08/07-design-gate6-requirements.md).

| Màn | Quyết định của PO |
| --- | --- |
| S01 | Dùng lại M07; chỉnh cho đúng luồng mã + email + liên kết. Thay đổi ở FE-08/07 mục 4 ngoài phạm vi đó phải báo PO xác nhận (mục 4) |
| S02 | Không khẳng định email đã gửi; không tiết lộ đặt phòng hay email tồn tại; giữ chống dò của M1 |
| S03 | Khách chủ động bấm xác nhận; không tự đổi token; 20 phút là hạn phiên, không phải hạn liên kết |
| S04 | Hai cột, không banner; chỉ trường PMS trả; không email, điện thoại, yêu cầu đặc biệt, giá từng đêm; có sao chép mã và đóng phiên; nút hủy chỉ khi `cancellation.available = true` |
| S05 | Đủ biến thể cọc theo hợp đồng; không tự tính tiền cọc, số còn lại hay hạn; không hướng dẫn chuyển khoản khi không còn phù hợp |
| S06 | "Tổng ước tính" thành "Tổng tiền"; mã 10 ký tự thật; không ghi chú hay lý do nội bộ; nói rõ chưa xác nhận, chưa giữ phòng; không rút hay hủy; không cam kết email |
| S07 | Bằng chữ, bố cục S04; sáu trạng thái cuối và ở; không nút hủy, không hướng dẫn thanh toán không còn phù hợp |
| S08 | Giữ hộp thoại và nút đỏ; thông tin đủ để tránh hủy nhầm; chính sách áp dụng; cảnh báo không hoàn tác; không tự tính phí, hoàn tiền; khóa khi xử lý; dùng nền M1 |
| S09 | Bằng chữ, bố cục S04; chỉ khi PMS xác nhận; giữ thông tin và mã; không nút hủy, không chuyển khoản; không khẳng định email hay hoàn tiền |
| S10 | Bằng chữ; đủ trạng thái lỗi; không dữ liệu khi chưa xác minh; chưa rõ thì không báo thành công; kiểm tra lại hoặc gửi lại cùng khóa (ADR 035); không tự gửi lại |
| S11 | Dùng ảnh responsive đã duyệt; 1440, 768, 390; không cuộn ngang ở 320; mobile một cột; hộp thoại cuộn được; vùng chạm ≥ 44 px; không bỏ nút đóng phiên |

## 4. Sai khác và việc còn chờ PO

Sổ `V6-01…` ở [FE-08/06 mục 6](../FE-08/06-reconciliation-and-open-questions.md#6-cổng-6-sổ-sai-khác-giữa-mockup-và-bản-triển-khai). Các dòng ghi **Chờ PO** được triển khai theo đề xuất và cần PO xác nhận khi nghiệm thu, gồm điều chỉnh chữ thẻ trạng thái của M07 (`DV-34`, V6-02) mà chỉ thị yêu cầu báo riêng.
