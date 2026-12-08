# WEB-I18N-01 — Rà soát bản EN pháp lý hiện có (Q2), trình PO duyệt

Ngày: 2026-12-07. Nguồn: **DB LOCAL** (đọc bằng `SELECT`, không ghi), publication website mới nhất (version 19; bản nháp trùng publication), các revision chính sách mới nhất. Không đọc STAGING/PRODUCTION; nội dung ở đó có thể khác và phải rà lại riêng.

**Không bản dịch nào được đánh dấu đã duyệt.** Bảng `legal_translation` đang trống. Rà soát này là đối chiếu nghĩa và tính đầy đủ, không phải tư vấn pháp lý.

## Kết luận

**Đề xuất: chưa duyệt bản nào.** Vấn đề nằm ở chính bản gốc VI, không chỉ ở bản EN.

| Văn bản | VI hiện có | EN hiện có | Đề xuất |
| --- | --- | --- | --- |
| Điều khoản đặt phòng | Nội dung DEMO | Có, bám sát VI | Không duyệt |
| Quyền riêng tư | Nội dung DEMO | Có, bám sát VI | Không duyệt |
| Chính sách hủy (revision 1 và 2) | Có | **Không có** | Soạn bản EN rồi duyệt |
| Điều kiện đặt cọc (revision 4) | "Đặt trước tiền cọc 10k" | **Không có** (không có trường EN) | Viết lại câu VI trước, rồi dịch |

## Vấn đề nghiêm trọng (cần sửa trước phát hành, mọi ngôn ngữ)

1. Cả bốn văn bản Điều khoản/Quyền riêng tư (VI và EN) mở đầu bằng "NỘI DUNG DEMO … không phải văn bản pháp lý chính thức".
2. Điều khoản mục 4 nói website **chưa có đặt phòng trực tuyến**. Hệ thống đã có đặt phòng trực tuyến, và ô đồng ý lúc đặt phòng nêu chính văn bản này.
3. Quyền riêng tư mục 5 nói website **chưa có đặt phòng hay thanh toán trực tuyến** nên không mô tả việc xử lý dữ liệu đó. Hiện website thu họ tên, email, điện thoại, ghi chú khi đặt phòng, hướng dẫn chuyển khoản đặt cọc và dùng kiểm tra chống bot (Turnstile). Văn bản chưa mô tả các việc này.

## Đối chiếu nghĩa VI ↔ EN

Cấu trúc sáu mục khớp nhau. Một khác biệt đáng sửa khi viết lại:

- Điều khoản mục 3: VI "lời nhắn đã được **tiếp nhận**"; EN "your message was accepted **for delivery**". EN hẹp hơn (chỉ nói được nhận để chuyển đi). Đề xuất thống nhất một nghĩa.

Câu chữ chính sách hủy revision 2 (đang cần bản EN) nêu ba mốc: miễn phí nếu hủy trước ít nhất 24 giờ, 50% nếu trước ít nhất 12 giờ, 75% nếu muộn hơn. Bản dịch phải giữ đúng cả ba mốc.

## Việc PO cần làm

1. Cung cấp văn bản VI chính thức cho Điều khoản và Quyền riêng tư, có mô tả đặt phòng, đặt cọc và dữ liệu cá nhân; publish.
2. Viết lại câu điều kiện đặt cọc cho đầy đủ.
3. Cung cấp hoặc đặt người soạn bản EN (và JA/ZH-CN/KO nếu muốn) dựa trên văn bản VI chính thức.
4. Duyệt từng bản tại PMS: Website Settings → Văn bản pháp lý.

Khi website chuyển sang v2, bản chưa duyệt hiện nguyên văn VI kèm cảnh báo; khách vẫn đặt được.
