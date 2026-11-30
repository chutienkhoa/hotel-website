# ADR 020 — Hotel Gallery lấy từ cấu hình instance

> **Đã thay một phần ngày 2026-11-29 bởi [ADR 026](026-pms-managed-hotel-gallery.md):** Hotel Gallery nay quản lý và xuất bản ở PMS; website không còn đọc `gallery.json` (quyết định 1, 3, 4). Quyết định 2 (ảnh phòng chỉ từ PMS loại phòng cho trang phòng) vẫn giữ.

**Trạng thái** — **Đã chốt** theo quyết định Product Owner ngày 2026-11-28 (chỉ thị "FE-04 — M0 Decisions & Implementation Authorization", Q4-05). **Thay** quy tắc "Gallery chỉ từ PMS, dùng ảnh loại phòng" ở [client-specs](../specs/client-specs.md) 1.1 và 3.1, quyết định D5-02 và phần Gallery của `DV-24` bản trước. Phần ảnh phòng của các quy tắc đó **không đổi**. Bổ sung cho trang Thư viện ảnh: [ADR 025](025-gallery-categories-and-room-photos.md).

## Bối cảnh

Hợp đồng công khai không có ảnh cấp khách sạn; ảnh chỉ gắn với loại phòng. Dải "A Look Around" của trang chủ (M01) cho thấy hồ bơi, khu ăn uống, bãi biển. Dùng gallery loại phòng cho các ảnh đó buộc nhân viên đưa ảnh không phải phòng vào gallery loại phòng.

## Quyết định

1. **Hotel Gallery** là tài sản triển khai của từng instance, khai ở `public/instance/gallery/gallery.json` ([định dạng](../designs/README.md#cấu-hình-ảnh-của-instance)). Không qua REST.
2. **Ảnh phòng** chỉ lấy từ PMS. Không đưa ảnh hồ bơi, nhà hàng, bãi biển vào gallery loại phòng chỉ để phục vụ website.
3. Component không gắn cứng đường dẫn ảnh riêng của khách sạn; không có tệp mô tả thì mục Gallery ẩn.
4. Quản lý Hotel Gallery trong PMS là **backlog riêng**; khi có, cần ADR thay thế và thay đổi hợp đồng.

## Hệ quả

- FE-04 dùng 4 ảnh đầu cho trang chủ. Trang Gallery (FE-05) dùng cùng nguồn; trang đó có trộn thêm ảnh loại phòng hay không và cách xử lý chip danh mục (`DV-37`) quyết định ở Cổng 3.
- Đổi ảnh gallery cần triển khai lại instance; cách đưa tệp vào instance thuộc FE-11.
- Quyền sử dụng ảnh và việc ảnh đại diện đúng khách sạn phải được xác nhận trước production.
