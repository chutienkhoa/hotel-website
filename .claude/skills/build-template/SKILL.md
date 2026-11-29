---
name: build-template
description: >-
  Xây dựng hoặc chỉnh bố cục, theme và component trình bày của Modern Tropical từ tư liệu thiết kế Hotel Website. Dùng cho giao diện dùng chung Booking Engine.
---

# Xây dựng template

Đọc `AGENTS.md`, hướng dẫn trong `docs/designs/README.md` và các mục frontend liên quan. Xác định màn hình, trạng thái và mockup đã duyệt. Mockup đã phê duyệt (`*-approved.png`) là nguồn chuẩn duy nhất về thiết kế; không tự thiết kế lại giao diện. Phần chưa có mockup được duyệt, hoặc cần thay đổi đáng kể so với mockup, thì dừng phần đó và xin PO duyệt; tư liệu tham khảo không thay mockup.

Giữ nguyên mockup gốc và ảnh production (`public/images/`, `docs/designs/asset-originals/`): không sửa, ghi đè, đổi tên hay xóa khi chủ repo chưa chỉ thị.

Chữ theo [ADR 021](../../../docs/decisions/021-single-menu-font.md): một phông của thanh menu cho mọi màn hình, kể cả tiêu đề; không dùng serif dù mockup vẽ serif. Dùng token `--ds-font-*`, `--ds-heading-*` và class `font-heading`; không đặt phông ở từng component. Mép ảnh giữ nguyên bản: không tự thêm hiệu ứng làm mềm mép hay chuyển tiếp giữa các mục.

Banner trang chủ theo [ADR 022](../../../docs/decisions/022-homepage-banner-header-and-overlay.md): header trong suốt với gradient kem đậm nhất 14%, không tăng độ đậm; chữ trên ảnh dùng lớp tối cục bộ co theo khối chữ, ranh giới chuyển mềm, tiêu đề đạt 3:1 và mô tả 4,5:1; tiêu đề dài giảm cỡ theo bậc và giữ khoảng cách tới header. Không dùng blur, quầng sáng, `text-shadow` hay viền chữ, không làm tối cả ảnh. Tiêu chí chưa đạt thì ghi backlog, không ghi là đạt.

1. Ánh xạ mockup vào bố cục, typography và token ngữ nghĩa của Modern Tropical. Dùng view model công bố, component sẵn có và các khối Booking Engine được truyền vào. Giữ logic tìm phòng, báo giá và gửi booking ở feature chung.
2. Kiểm tra dữ liệu thiếu ảnh và nội dung dài. Giữ CTA đặt phòng dùng được trên màn hình hẹp, kể cả khi có bàn phím hoặc nút cố định. Kiểm tra ngữ nghĩa heading, alt, contrast, label và focus. Đối chiếu metadata và canonical nếu thay đổi tác động tới route công khai.
3. Mở bản render ở các kích thước phù hợp với trang, gồm mobile, tablet và desktop. So với mockup và kiểm tra các trạng thái liên quan. Screenshot và ảnh so sánh chỉ sinh tạm ngoài repo, dùng dữ liệu giả lập và dọn sạch sau khi kiểm; không lưu ảnh hay bằng chứng vào repo.
4. Dùng `/review-frontend` cho lượt tự rà soát. Khi bàn giao, ghi mockup, các khác biệt có chủ đích và viewport đã kiểm tra.
