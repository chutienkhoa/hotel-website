# ADR 028 — Trang Giới thiệu quản lý ở PMS

**Trạng thái** — Theo chỉ thị Product Owner ngày 2026-11-30 ("FE-05 Extension – Hoàn thiện About Page và About Management trong PMS" và "FE-05 About Page – Strict Design Fidelity Correction"). **PO đã nghiệm thu ngày 2026-11-30.** Thay phương án A của Q5-09, Q5-10 ([FE-05/06](../specs/FE-05/06-reconciliation-and-open-questions.md)) và bản About đầu tiên trong ngày. Sửa đổi [ADR 027](027-photo-banner-standard.md) (thêm một chỗ dùng phông viết tay).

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

## Sửa đổi 2026-12-01 — About Page UI/UX Enhancement

Chỉ thị PO ngày 2026-12-01; mockup đã duyệt: [`about-v2-approved.png`](../designs/mockups/about-v2-approved.png) (SHA-256 `19e554e5a509bc1cc9f045c41a85b54f1c824fe7f9cf92f6ef10340305277911`). Chờ PO nghiệm thu. Thay quyết định 5 (phần bố cục thân trang theo M11 và cỡ chữ "Refine About Page Typography & Icons"); nội dung PMS, hợp đồng, header, footer, banner và trích dẫn cuối trang không đổi.

1. **Phông.** Mọi chữ trong thân trang là Reddit Sans, đúng [ADR 021](021-single-menu-font.md); không có ngoại lệ phông mới. Bản đầu dùng Playfair Display cho tiêu đề mục; PO bỏ cùng ngày sau khi xem và phông đã được gỡ khỏi repo.
2. **Chữ.** Tiêu đề mục đậm 600, 42 px (tablet 36, mobile 30), giãn dòng 1,25, màu `#17391F` (cùng kiểu với phần mở đầu [Thư viện ảnh](026-pms-managed-hotel-gallery.md#sửa-đổi-2026-12-01--phần-mở-đầu-thư-viện-ảnh)); tiêu đề đặc trưng 22 px; thân 16 px giãn dòng 1,75, màu `#52574F`; eyebrow 13 px, giãn chữ 2 px.
3. **Câu chuyện.** Chữ : ảnh 40 : 60 từ 1280, căn giữa dọc, đoạn văn tối đa 480 px, vạch đồng dưới tiêu đề.
4. **Đặc trưng.** Dải bo góc nền `#F0F0E5`, eyebrow, tiêu đề và một câu dẫn căn giữa; icon trong nền tròn xanh nhạt, vạch ngăn, không đổ bóng. Eyebrow, tiêu đề và câu dẫn là chữ giao diện VI/EN của website (câu dẫn chèn tên khách sạn từ PMS): PMS chưa có trường cho ba chữ này; task [B5-9](../specs/FE-05/11-pms-section-intro-proposal.md) (PO 2026-12-01, sau FE-07) sẽ cho khách sạn sửa, các chữ hiện tại làm mặc định.
5. **Dịch vụ.** Ảnh và chữ chia đôi từ 1024, cam kết hai cột đọc theo cột, nút "Khám phá phòng nghỉ" / "Explore our rooms" sang danh mục phòng đúng ngôn ngữ.
6. **Dải số liệu trong mockup chưa làm** (PO: không hardcode số minh họa, không thêm API hay migration). PMS công khai không có số phòng; khoảng cách biển chỉ là một điểm tham quan chữ tự do của trang Vị trí; giờ lễ tân đang trống; Wi-Fi chỉ là chữ trong điểm nổi bật trang chủ.
