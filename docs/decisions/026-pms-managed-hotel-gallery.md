# ADR 026 — Thư viện ảnh khách sạn quản lý ở PMS và xuất bản cùng nội dung website

**Trạng thái** — **Đã chốt** theo chỉ thị Product Owner ngày 2026-11-29 ("FE-05 Extension – Hotel Gallery Management via PMS Admin") và ba câu trả lời cùng ngày. **Thay** quyết định 1, 3, 4 của [ADR 020](020-hotel-gallery-from-instance-config.md) và quyết định 1–3 của [ADR 025](025-gallery-categories-and-room-photos.md). **PO ACCEPTED về giao diện, 2026-11-30** ([GOV-05/10](../specs/GOV-05/10-gate-3-acceptance-record.md)).

## Bối cảnh

Đổi ảnh gallery phải sửa `public/instance/gallery/gallery.json` và triển khai lại. Khách sạn cần tự cập nhật ảnh trong PMS Admin.

## Quyết định

1. **Một nguồn.** Hotel Gallery là nội dung website của PMS: soạn ở Cài đặt website → Thư viện ảnh, đi theo Lưu nháp, Bỏ thay đổi và Xuất bản. Dải ảnh trang chủ (4 ảnh đầu) và trang Thư viện ảnh dùng cùng danh sách, cùng thứ tự. Không còn danh sách `home` riêng và không có ảnh dự phòng ở website.
2. **Ảnh phòng** vẫn quản lý ở từng loại phòng; Rooms Catalog và Room Detail không đổi nguồn. Nhân viên được đưa ảnh bất kỳ, kể cả ảnh phòng, vào Hotel Gallery.
3. **Giới hạn** (PO): 48 ảnh, 8 danh mục; JPG/PNG ≤ 5 MB, ≤ 6000 px mỗi cạnh, ≤ 24 megapixel; tên danh mục ≤ 30; mô tả ≤ 255, bắt buộc tiếng Việt, tiếng Anh tùy chọn; ảnh được phép chưa phân loại. Xóa danh mục còn ảnh phải chọn danh mục nhận ảnh.
4. **Bỏ thay đổi** giữ nguyên nghĩa (quay về bản nháp đã lưu). Thẻ Thư viện ảnh có thêm **Khôi phục bản đã xuất bản**: chép ảnh và danh mục đang công khai vào biểu mẫu, hỏi xác nhận, rồi người dùng Lưu nháp (PO).
5. **Dữ liệu.** Danh mục, thứ tự, mô tả là một tài liệu JSON trong bản nháp và trong mỗi bản xuất bản. Mỗi tệp tải lên là một hàng bất biến (`website_gallery_image`, migration `V101`); thay ảnh là ảnh mới với `imageId` mới, nên URL công khai đổi và cache không phục vụ ảnh cũ. Tệp lưu theo kho ảnh hiện có (bản gốc và WebP), dưới thư mục con của thư mục ảnh phòng.
6. **Xóa tệp.** Chỉ xóa ảnh mà bản nháp đã lưu **và** bản đang công bố đều không dùng, và đã tải lên quá 24 giờ; chạy khi Lưu nháp hoặc Xuất bản.
7. **Hợp đồng.** `GET /website-content?locale=&include=gallery` thêm khối `gallery`; `GET /gallery/images/{imageId}?variant=` phục vụ ảnh của bản đang công bố. Không có `include` thì phản hồi như trước. Website không thêm lời gọi đọc dữ liệu ở trang chủ.
8. **Giới hạn tần suất** (PO): PMS đếm riêng lượt đọc ảnh công khai (ảnh phòng và ảnh thư viện), 300/phút cho mỗi địa chỉ khách; đọc dữ liệu và giao dịch giữ 60/phút; trần 600/phút toàn dịch vụ không đổi và tính cả ảnh.

## Hệ quả

- **Thứ tự phát hành:** hai chiều đều không gián đoạn. Website cũ không gửi `include` nên không thấy trường mới; website mới gặp PMS cũ thì `include` bị bỏ qua, trang chủ ẩn dải ảnh và trang Thư viện ảnh ở trạng thái rỗng. Để không có lúc trống ảnh: phát hành PMS, tải ảnh và xuất bản, rồi mới phát hành website.
- `public/instance/gallery/` không còn được đọc; ảnh banner (`public/instance/hero/`) không đổi.
- Sao lưu và khôi phục PMS phải gồm thư mục ảnh thư viện (mặc định nằm trong thư mục ảnh phòng đã được sao lưu).
- Còn mở: trần 600/phút và bộ đếm chung do website chưa chuyển tiếp IP khách (FE-09) vẫn chặn phát hành; xem trước bản nháp (`/website-content/preview`) chưa gồm thư viện; quyền dùng ảnh phải được xác nhận trước production.

## Sửa đổi 2026-12-01 — phần mở đầu Thư viện ảnh

Chỉ thị PO ngày 2026-12-01 ("Gallery Page – UI/UX Enhancement", phương án C). Chờ PO nghiệm thu. Chỉ đổi phần mở đầu; banner, chip lọc, lưới ảnh, header, footer và hợp đồng không đổi.

- Eyebrow, tiêu đề và mô tả căn giữa; tiêu đề Reddit Sans 600 (PO đổi từ Playfair Display 500 cùng ngày, sau khi xem), 42 px (tablet 36, mobile 30), giãn dòng 1,25, màu `#17391F`; mô tả 16 px giãn dòng 1,7, màu `#62665C`, tối đa 600 px; vạch đồng `#AC8B65` rộng 48 px, dày 2 px.
- Chữ mới (VI "Một thoáng bình yên", EN "A Moment of Serenity") là chữ giao diện trong `messages/`, dùng chung cho mọi khách sạn và không chứa tên khách sạn. PMS chưa có trường cho phần mở đầu nên hiện giữ cơ chế này. PO chốt (2026-12-01) mở task riêng gồm PMS và website, **sau FE-07**, không cần migration; chữ này khi đó là mặc định: [B5-9](../specs/FE-05/11-pms-section-intro-proposal.md).
