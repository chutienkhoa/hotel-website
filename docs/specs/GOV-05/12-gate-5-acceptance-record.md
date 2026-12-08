# GOV-05 — Bản ghi Cổng 5

**Cổng:** 5 (thông tin khách, xem lại, gửi, kết quả, đặt cọc, khôi phục, trạng thái lỗi; task FE-07, `hotel-website#8`) · **Người duyệt:** Product Owner (chủ repo), cùng ChatGPT thiết kế · **Ngày ghi:** 2026-12-01 · **Người ghi:** Claude Code, theo chỉ thị "FE-07 — Design Gate 5 Final Handover"

**Kết quả: DESIGN GATE 5 — ACCEPTED** (PO sign-off 2026-12-01, "FE-07 — Final Design Gate 5 Sign-off & M2 Implementation"). Gồm giao diện S1–S11 và các điều chỉnh nghiệp vụ đã thống nhất trong bản bàn giao Cổng 5.

**Hiệu lực:** đóng Cổng 5 và chỉ thị triển khai **M2**. M3–M5 cần chỉ thị riêng.

**Chưa phải:** nghiệm thu kết quả triển khai, xác nhận PO đã kiểm tra từng chuỗi VI/EN (mục 6), hay sẵn sàng production. Đây không phải chữ ký trên GitHub: bằng chứng là chỉ thị của PO trong phiên làm việc. Bản ghi và mockup mới chưa commit; Issue chưa cập nhật.

## 1. Chỉ thị (nguyên văn, trích)

"PO và ChatGPT đã hoàn thành việc thiết kế và duyệt giao diện cho toàn bộ 11 màn hình S1–S11 của FE-07." · "Các mockup mới được duyệt về UI/UX. Nội dung nghiệp vụ phải tuân thủ tài liệu FE-07 và các điều chỉnh dưới đây." · "Không sao chép máy móc dữ liệu minh họa trong ảnh." · "M04 và M05 cũ không còn là thiết kế triển khai chính của FE-07." · "Không yêu cầu thêm mockup cho các biến thể responsive đã được quyết định bằng chữ trong tài liệu này." · "Không tự đánh dấu Q7-4 Accepted khi PO chưa xác nhận bảng nội dung." · "Chưa triển khai M2 trong task này."

## 2. Chuẩn được duyệt

Tệp trong `docs/designs/mockups/`, SHA-256 đo ngày ghi.

| Màn | Tệp | Kích thước | SHA-256 |
| --- | --- | --- | --- |
| S1 | quyết định bằng chữ ([FE-07/07, S1](../FE-07/07-design-gate5-requirements.md#s1--lối-vào-đặt-phòng)); nền [Cổng 4](11-gate-4-acceptance-record.md) | — | — |
| S2 desktop | `FE-07-S02-guest-information-desktop-approved.png` ¹ | 1536×1024 | `b8737ac580de63d79528ef1aaf87519082adff9a8a52d43fdeba2d17da85cc13` |
| S2 responsive | `FE-07-S02-guest-information-responsive-v01-approved.png` | 1536×1024 | `78e663e1e000c4f4bf6943bc772b0646db667b2809ee8ea68334b7fd5e2b4615` |
| S3 | `FE-07-S03-booking-review-desktop-v01-approved.png` | 1536×1024 | `55fe5fe98abdbfff5523568272cc7390da79eabceac5a772c12aa84dcec9f857` |
| S4 | `FE-07-S04-booking-processing-desktop-v01-approved.png` | 1536×1024 | `67cd8023e1656ee1d98928de4659846d0543c80b3ddb0e84a391d58ac69947b4` |
| S5 | `FE-07-S05-instant-booking-result-desktop-v01-approved.png` | 1536×1024 | `daa4688eba09a1b78833061dd0f1e3b5a3c6972216d46b9fe4b9aa5a97599ff2` |
| S6 | `FE-07-S06-request-booking-result-desktop-v01-approved.png` | 1536×1024 | `fe7d9fc044097980cb6f756e963628dc5dd33ff4544b215d37188c003a33586c` |
| S7 | `FE-07-S07-quote-expired-desktop-v01-approved.png` | 1536×1024 | `24a444ed91805c035d4471b06c154677a2e27b54f5a9d43e8a1a5a4a4247db74` |
| S8 | `FE-07-S08-price-policy-changed-desktop-v01-approved.png` | 1536×1024 | `9cb5dec4f2f8de3856bd2d14b7638d0b1cc91a33ff5a9d7b68180c90c713cc82` |
| S9 | `FE-07-S09-room-unavailable-desktop-v01-approved.png` | 1536×1024 | `78eb9ece3407674b3c9d2f711130b0cb811ac73c187852b80053ced04799ea79` |
| S10 | `FE-07-S10-booking-recovery-desktop-v01-approved.png` | 1536×1024 | `93ea8eab3a8f348601cd15542dddd708a3b3d79cccae9f43ce8ea3cd103274e7` |
| S11 | `FE-07-S11-error-empty-states-desktop-v01-approved.png` | 1536×1024 | `2baaee2ba755d2df2f72a2b535f0477e3278652eec7225d86b01ac9d53bb506c` |
| Yêu cầu | [FE-07/07](../FE-07/07-design-gate5-requirements.md) (quyết định bằng chữ, ưu tiên hơn ảnh) | — | `e2c945cede4d9afbd1f53f58e55e2ded81c15b1181ff5e593abf14de49e3c94b` |

¹ Chỉ thị ghi `…-desktop-v01-approved.png`; tệp thực tế không có `v01`. Không tệp nào bị sửa hay đổi tên.

M04, M05 (`PMS-0034-booking-…-approved.png`): thay thế cho triển khai FE-07, giữ làm lịch sử. `DV-31`, `DV-32` không còn áp dụng.

## 3. Duyệt bằng quyết định thiết kế

- S1 toàn bộ.
- Tablet và mobile của S3–S11 theo quy chuẩn bằng chữ; S2 có ảnh responsive; mọi màn không cuộn ngang ở 320.
- Biến thể không có ảnh liệt kê ở cột "Duyệt bằng chữ" của [FE-07/07 mục 1](../FE-07/07-design-gate5-requirements.md#1-mockup-và-danh-mục-màn-hình).

## 4. Sai khác

Sổ `V7-01…` ở [FE-07/06 mục 8](../FE-07/06-reconciliation-and-open-questions.md#8-cổng-5-sổ-sai-khác-giữa-mockup-và-nghiệp-vụ). Dòng ghi **Đề xuất** chờ PO xác nhận cùng chữ ký cuối.

## 5. Quyết định khi ký (nguyên văn, trích "FE-07 — Final Design Gate 5 Sign-off & M2 Implementation")

"PO xác nhận chấp nhận toàn bộ thiết kế UI/UX S1–S11 và các điều chỉnh nghiệp vụ đã thống nhất trong Design Gate 5 Handover."

| ID | Quyết định của PO | Mốc áp dụng |
| --- | --- | --- |
| G5-Q10 | Accepted: bấm vùng tổng tiền trên thanh dính đáy mở báo giá; có mũi tên và vùng chạm phù hợp | M2 |
| G5-Q2 | Accepted: lời đồng ý thêm điều kiện đặt cọc khi phải cọc | M3 |
| G5-Q9 | Accepted: chỉ hiện số phút còn lại của báo giá | M3 |
| G5-Q8 | Accepted: nút "Xem giá và điều kiện mới" / "View updated price and terms" | M4 |
| G5-Q11 | Accepted: ẩn liên kết quay lại chỉnh sửa ở S9 | M4 |
| G5-Q12 | **Điều chỉnh:** vô hiệu nút đặt phòng ở header tại S4 và S10 khi kết quả chưa xác định; không chỉ dựa vào chống trùng phía server; không mở rộng sửa PMS | M4, M5 |
| G5-Q13 | Accepted: giữ tên tệp S2 desktop | — |
| V7-05 | Accepted: bỏ "Xem chi tiết" của đặt cọc khi chưa có trang chính sách cọc | M2 |
| V7-10, 20, 21, 33, 38 | "Nếu chỉ là điều chỉnh trình bày để tuân thủ nghiệp vụ đã duyệt thì được phép áp dụng." Claude Code đã đọc lại: cả năm chỉ đổi chữ hoặc ẩn liên kết, không đổi nghiệp vụ, API hay phạm vi, nên **áp dụng** | M2–M5 |

## 6. Nội dung VI/EN (Q7-4)

"Chấp nhận các chuỗi VI/EN đã trình bày trong báo cáo Design Gate 5." · "Cho phép hoàn thiện các chuỗi còn lại theo tài liệu 08-content-vi-en.md, nghiệp vụ và nguyên tắc UI/UX đã thống nhất." · "PO sẽ nghiệm thu nội dung thực tế trên localhost theo từng milestone."

| Phạm vi | Trạng thái |
| --- | --- |
| Chuỗi đã trình bày trong báo cáo Cổng 5 (đánh dấu **A** ở [08](../FE-07/08-content-vi-en.md); chuỗi đồng ý khi có cọc được trình bày rút gọn) | chấp nhận |
| Các chuỗi còn lại | được phép hoàn thiện; **chưa** được PO duyệt từng chuỗi; nghiệm thu trên localhost theo mốc |

PO **không** được ghi nhận là đã rà thủ công toàn bộ chuỗi.

## 7. Ghi chú phiên bản

SHA-256 của FE-07/07 ở mục 2 là bản được trình ký. Sau khi ký, tài liệu đó chỉ cập nhật trạng thái và quyết định ở mục 5.
