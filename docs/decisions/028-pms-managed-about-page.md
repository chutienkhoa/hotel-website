# ADR 028 — Trang Giới thiệu quản lý ở PMS

**Trạng thái** — Theo chỉ thị Product Owner ngày 2026-11-30 ("FE-05 Extension – Hoàn thiện About Page và About Management trong PMS" và "FE-05 About Page – Strict Design Fidelity Correction"). Đã triển khai, **chờ PO nghiệm thu**. Thay phương án A của Q5-09, Q5-10 ([FE-05/06](../specs/FE-05/06-reconciliation-and-open-questions.md)) và bản About đầu tiên trong ngày. Sửa đổi [ADR 027](027-photo-banner-standard.md) (thêm một chỗ dùng phông viết tay).

## Nội dung

1. Trang Giới thiệu có nội dung riêng trong Website Content của PMS (mục "Giới thiệu", sau Thư viện ảnh, trước Liên hệ và vị trí), VI/EN, đi theo Lưu nháp, Bỏ thay đổi và Xuất bản; website chỉ đọc bản đã xuất bản.

   | Nhóm | Trường | Giới hạn |
   | --- | --- | --- |
   | Câu chuyện | tiêu đề, nội dung nhiều đoạn (dòng trống tách đoạn), ảnh, mô tả ảnh | 80 · 2.000 · 255 |
   | Đặc trưng khách sạn | đúng ba vị trí: icon, tiêu đề, mô tả | 40 · 160 |
   | Dịch vụ và trải nghiệm | tiêu đề, đoạn giới thiệu, ảnh, mô tả ảnh, danh sách cam kết (thêm, xóa, sắp xếp) | 80 · 600 · 255 · tối đa 8 mục, mỗi mục 80 |

2. Độc lập với trang chủ: không dùng giới thiệu ngắn (`aboutText`), điểm nổi bật, tiện ích hay ảnh loại phòng. Phần chưa nhập thì website ẩn; không có nội dung thay thế. Trích dẫn cuối trang là khẩu hiệu (`tagline`) sẵn có.
3. Ảnh dùng chung kho, kiểm tra và vòng đời tệp của Thư viện ảnh ([ADR 026](026-pms-managed-hotel-gallery.md)): JPG/PNG ≤ 5 MB; ảnh có mô tả tiếng Việt; tệp chỉ bị xóa khi bản nháp đã lưu và bản đang công bố đều không dùng. Đọc công khai qua `GET /gallery/images/{imageId}` như ảnh thư viện.
4. Hợp đồng: `GET /website-content?locale=&include=about` (hoặc `gallery,about`) thêm khối `about`. Website cũ không đổi. PMS cũ từ chối giá trị `include` mới: **triển khai PMS trước, website sau**.
5. Bố cục theo M11 ([`PMS-0034-about-approved.png`](../designs/mockups/PMS-0034-about-approved.png)), đo ở khung 1440, co theo bề rộng tới 1280; dưới đó một cột, ảnh trước chữ. Ngoại lệ PO đã duyệt: header, footer dùng chung; banner theo ADR 027; chữ thường Reddit Sans; **trích dẫn cuối trang dùng Oooh Baby**; nội dung từ PMS.
   **Sửa đổi 2026-11-30 (PO, "Refine About Page Typography & Icons"):** chữ và icon trong thân trang nhỏ hơn M11 cho đồng nhất với website (chuẩn tham chiếu: chi tiết loại phòng). Tiêu đề mục 32 px (tablet 30, mobile 26); tiêu đề đặc trưng 22 px (dưới 1280: 20); chữ thân và cam kết 15 px giãn dòng 1,6; eyebrow 12 px; icon đặc trưng 32 px, dấu tích 18 px. Khung ảnh, cột, banner và trích dẫn không đổi.
6. Trích dẫn cuối trang: ảnh cọ bên trái chuyển mềm sang nền kem (gradient PO yêu cầu, ngoại lệ của quy tắc không thêm gradient ở mép ảnh), chữ tối căn giữa vùng phải, vạch ngang xanh đậm.

## Hệ quả

- PMS thêm migration `V102` (chỉ thêm cột `about_page`), khóa icon `HOUSE`, `DESIGN`, `HEART`.
- Slot ảnh instance `about-story` thêm ở bản đầu trong ngày đã bỏ: ảnh trong thân trang đến từ PMS.
