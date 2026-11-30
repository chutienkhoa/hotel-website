# ADR 026 — Thư viện ảnh khách sạn quản lý ở PMS và xuất bản cùng nội dung website

**Trạng thái** — **Đã chốt** theo chỉ thị Product Owner ngày 2026-11-29 ("FE-05 Extension – Hotel Gallery Management via PMS Admin") và ba câu trả lời cùng ngày. **Thay** quyết định 1, 3, 4 của [ADR 020](020-hotel-gallery-from-instance-config.md) và quyết định 1–3 của [ADR 025](025-gallery-categories-and-room-photos.md). **Triển khai và dữ liệu demo cục bộ: chờ PO nghiệm thu.**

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
