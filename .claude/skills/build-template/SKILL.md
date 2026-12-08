---
name: build-template
description: >-
  Xây dựng hoặc chỉnh bố cục, theme và component trình bày của Modern Tropical từ tư liệu thiết kế Hotel Website. Dùng cho giao diện dùng chung Booking Engine.
---

# Xây dựng template

Đọc `AGENTS.md`, hướng dẫn trong `docs/designs/README.md` và các mục frontend liên quan. Xác định màn hình, trạng thái và mockup đã duyệt. Mockup đã phê duyệt (`*-approved.png`) là nguồn chuẩn duy nhất về thiết kế; không tự thiết kế lại giao diện. Phần chưa có mockup được duyệt, hoặc cần thay đổi đáng kể so với mockup, thì dừng phần đó và xin PO duyệt; tư liệu tham khảo không thay mockup.

Giữ nguyên mockup gốc và ảnh production (`public/images/`, `docs/designs/asset-originals/`): không sửa, ghi đè, đổi tên hay xóa khi chủ repo chưa chỉ thị.

Chữ theo [ADR 021](../../../docs/decisions/021-single-menu-font.md): một phông của thanh menu cho mọi màn hình, kể cả tiêu đề; không dùng serif dù mockup vẽ serif. Dùng token `--ds-font-*`, `--ds-heading-*` và class `font-heading`; không đặt phông ở từng component. Ngoại lệ duy nhất là chữ giới thiệu trên banner ảnh ([ADR 027](../../../docs/decisions/027-photo-banner-standard.md)) và trích dẫn cuối trang Giới thiệu ([ADR 028](../../../docs/decisions/028-pms-managed-about-page.md)). Nội dung khách sạn đọc theo locale ([ADR 023](../../../docs/decisions/023-bilingual-published-content.md)): chữ đang là bản gốc mang `lang="vi"` qua `features/localization`; văn bản pháp lý dùng bản gốc kèm `LegalFallbackNotice`. Mép ảnh giữ nguyên bản: không tự thêm hiệu ứng làm mềm mép hay chuyển tiếp giữa các mục.

Mọi banner ảnh theo [ADR 027](../../../docs/decisions/027-photo-banner-standard.md): dùng `HeroBanner` (`size="page"` cho trang con); chữ, cỡ, header trên ảnh và chiều cao đặt ở `theme.css`, không khai ở trang.

Header trên banner theo [ADR 027](../../../docs/decisions/027-photo-banner-standard.md) (PO 2026-11-30): một lớp trắng 15% làm mờ ảnh 1px đúng trong khung header, giống nhau ở mọi trang; không gradient, bóng, quầng sáng hay đường viền. Banner trang chủ: một lớp tối nhẹ đậm nhất 0,38, không lớp hình hộp sau chữ, không ranh giới rõ. Ngoài lớp mờ của header, không dùng blur, `text-shadow` hay viền chữ. Đổi lớp tối hay lớp phủ header phải được PO duyệt; tương phản chưa đạt thì ghi rõ, không ghi là đạt.

Điều hướng theo [nguyên tắc trong AGENTS.md](../../../AGENTS.md#điều-hướng-giữa-các-trang-bắt-buộc): liên kết nội bộ dùng `Link` của `src/i18n/navigation.ts` và không bật tải trước; chỉ bộ đổi ngôn ngữ dùng `next/link`; `tel:`, `mailto:`, liên kết ngoài, neo và "Thử lại" là `<a>`. Template không tự dựng Header, Footer cho từng trang. Mỗi trang mới có trạng thái gián đoạn trong vỏ và không có `loading.tsx`: chuyển trang giữ trang đang mở và hiện spinner.

1. Ánh xạ mockup vào bố cục, typography và token ngữ nghĩa của Modern Tropical. Dùng view model công bố, component sẵn có và các khối Booking Engine được truyền vào. Giữ logic tìm phòng, báo giá và gửi booking ở feature chung.
2. Kiểm tra dữ liệu thiếu ảnh và nội dung dài. Giữ CTA đặt phòng dùng được trên màn hình hẹp, kể cả khi có bàn phím hoặc nút cố định. Kiểm tra ngữ nghĩa heading, alt, contrast, label và focus. Đối chiếu metadata và canonical nếu thay đổi tác động tới route công khai.
3. Mở bản render ở các kích thước phù hợp với trang, gồm mobile, tablet và desktop. So với mockup và kiểm tra các trạng thái liên quan, gồm chuyển trang client-side vào và ra khỏi trang (không tải tài liệu, không tải trước, PMS lỗi giữa chừng, Back/Forward, VI và EN). Screenshot và ảnh so sánh chỉ sinh tạm ngoài repo, dùng dữ liệu giả lập và dọn sạch sau khi kiểm; không lưu ảnh hay bằng chứng vào repo.
4. Dùng `/review-frontend` cho lượt tự rà soát. Khi bàn giao, ghi mockup, các khác biệt có chủ đích và viewport đã kiểm tra.
5. Nghiệm thu thực tế theo [AGENTS.md](../../../AGENTS.md#kết-quả-thực-tế-cho-task-ui-bắt-buộc): nạp dữ liệu nghiệm thu qua PMS Admin trên máy của PO, mở `/` và `/en` ở localhost của PO, so từng khối với mockup (kể cả icon, mô tả, khối còn trống vì thiếu dữ liệu), kiểm console và lời gọi API. Chỉ khi mọi chức năng yêu cầu đã hiển thị mới báo **READY FOR PO ACCEPTANCE**; PMS giả lập và test tự động không thay bước này. Nếu cần PO thao tác (khởi động lại PMS, đăng nhập, duyệt migration), nêu đúng một lần việc cần làm.

Mức tài liệu và kiểm thử tương xứng thay đổi: chỉnh UI nhỏ thì không tạo bộ đặc tả mới, không chia mốc M0–M4, chạy test của phần bị ảnh hưởng.
