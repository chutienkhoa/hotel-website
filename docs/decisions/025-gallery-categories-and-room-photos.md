# ADR 025 — Trang Thư viện ảnh: danh mục lọc và ảnh phòng trong Hotel Gallery

> **Đã thay một phần ngày 2026-11-29 bởi [ADR 026](026-pms-managed-hotel-gallery.md):** danh mục, ảnh và thứ tự đến từ PMS, không còn khai trong `gallery.json`; bỏ danh sách `home` (quyết định 1–3). Vẫn giữ: chỉ hiện chip của danh mục có ảnh, và không có trình xem ảnh lớn (quyết định 4).

**Trạng thái** — **Đã chốt** theo quyết định Product Owner ngày 2026-11-29 (FE-05, trả lời Q5-07). **Bổ sung** [ADR 020](020-hotel-gallery-from-instance-config.md).

## Quyết định

1. **Chip lọc** theo danh mục khai trong `gallery.json` của instance (tên hai ngôn ngữ, theo thứ tự khai). Chỉ hiện danh mục đang có ảnh; không có danh mục thì không có hàng chip.
2. **Ảnh phòng trong Hotel Gallery:** instance được khai ảnh phòng như ảnh cấp khách sạn cho trang Thư viện ảnh (bản cục bộ dùng ba ảnh đã chuẩn bị cho M10). Danh mục phòng và trang chi tiết loại phòng **vẫn chỉ** dùng ảnh từ PMS.
3. **Dải ảnh trang chủ** có danh sách riêng `home` (tùy chọn); vắng thì dùng bốn ảnh đầu của `images` như trước.
4. Không có trình xem ảnh lớn (M10 không có).

## Hệ quả

- [Định dạng](../designs/README.md#cấu-hình-ảnh-của-instance) thêm `categories`, `home`, `images[].category`, đều tùy chọn; tệp cũ vẫn hợp lệ. Bản website cũ không đọc được tệp có khóa mới (schema chặt): triển khai mã trước hoặc cùng lúc với cấu hình (FE-11).
- Ảnh phòng khai ở instance không tự đổi theo PMS.
