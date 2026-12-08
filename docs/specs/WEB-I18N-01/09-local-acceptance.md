# WEB-I18N-01 — Kết quả LOCAL và hướng dẫn nghiệm thu (M4, M5, M6 LOCAL)

Ngày: 2026-12-08. Trạng thái: **mã đã xong và kiểm trên bộ LOCAL riêng; chưa kiểm trên `:8080` và `:3000` của PO** (chờ khởi động lại). Chưa commit, push, deploy; chưa chạm STAGING hay PRODUCTION.

## 1. Chức năng

- Đặt phòng: gửi ngôn ngữ khi báo giá; chính sách hủy, điều kiện cọc, điều khoản, quyền riêng tư theo bản dịch đã duyệt; chưa duyệt thì tiếng Việt kèm cảnh báo, có cảnh báo cạnh ô đồng ý.
- Quản lý đặt phòng: chính sách hủy theo ngôn ngữ đang xem, đúng revision của booking; bằng chứng chấp thuận không đổi.
- Form liên hệ nhận năm ngôn ngữ; thư nhân viên tiếng Việt ghi ngôn ngữ trang.
- Email khách: 10 loại × 5 ngôn ngữ theo ngôn ngữ đã lưu của booking (chưa lưu thì tiếng Việt); liên kết mở đúng ngôn ngữ.
- Mẫu email trên PMS: 5 tab không tải lại trang, hỏi khi chưa lưu, khung tiếng Việt cạnh ô soạn, xem trước theo ngôn ngữ, danh sách hiện trạng thái từng ngôn ngữ.

Không có migration, bảng hay API mới. Booking Request không đổi (C2 loại bỏ).

## 2. Kết quả kiểm thử

Bộ LOCAL riêng: PMS bản mới, Website bản mới, database sao từ LOCAL, máy chủ email giả (không thư nào rời máy), chống bot giả lập. Tiền cọc do nhân viên ghi nhận bằng tiền mặt trên PMS Admin; không dùng SePay.

| Kiểm tra | Kết quả |
| --- | --- |
| Hành trình 5 ngôn ngữ: chọn phòng, đặt, email yêu cầu cọc, gửi lại liên kết, quản lý, đổi ngôn ngữ, hủy, email hủy, ghi nhận cọc, email xác nhận cọc, liên hệ; không cuộn ngang 390/768/1440, không lỗi console | PASS 85/85 |
| Booking Request: đã nhận (5), chấp nhận (vi, en, ja), từ chối (ko), hết hạn (zh-CN) | PASS |
| Hủy tự động do quá hạn cọc (5); xác nhận đặt phòng không cọc (5) | PASS |
| Booking cũ không có ngôn ngữ: email tiếng Việt; xem bằng tiếng Hàn ra bản đã duyệt đúng revision | PASS |
| Booking giữ revision cũ khi có revision mới | PASS (integration test PMS) |
| PMS: nhóm test email 47 lớp, C3, C5, ba ngôn ngữ mới | PASS sau khi cập nhật kỳ vọng "hai ngôn ngữ" và liên kết có tiền tố |
| PMS: test trình duyệt dựng email (78) và thẻ đặt cọc (4) | PASS |
| PMS: test trình duyệt màn Mẫu email | 36/46 PASS; **10 FAIL có sẵn trên mã chưa sửa** (viền focus 2, khung xem trước phóng to 8) |
| Website: typecheck, lint, unit; trình duyệt hợp đồng v2 (16) và cũ (439) | PASS |
| `:8080` + `:3000` của PO | NOT VERIFIED |
| Thư thật qua máy chủ SMTP và hiển thị trong Gmail/Outlook/điện thoại | NOT VERIFIED |
| SePay chuyển khoản thật hoặc Sandbox | NOT VERIFIED (không đổi mã thanh toán) |
| Bản dịch `ja`, `zh-CN`, `ko` do người bản ngữ xem | NOT VERIFIED |

Lỗi có sẵn khác, ngoài phạm vi: `ModuleIconsTest` với `room/room-type-translations.html`; 7 tệp Website chưa đúng định dạng Prettier.

## 3. Hướng dẫn nghiệm thu LOCAL

1. Khởi động lại PMS từ IDE. Website: `pnpm build && pnpm start --port 3000`.
2. `/ko/rooms`: chọn ngày và phòng, xem tổng giá: chính sách hủy và điều kiện cọc tiếng Hàn. `/en`: tiếng Việt kèm cảnh báo (bản tiếng Anh chưa được duyệt).
3. Đặt một phòng ở `/ja`: email nhận ở địa chỉ chuyển hướng LOCAL bằng tiếng Nhật; liên kết quản lý mở `/ja`.
4. Ở trang quản lý, đổi sang tiếng Hàn: chính sách đổi theo.
5. `/zh-CN/contact`: gửi lời nhắn; thư khách sạn ghi "Tiếng Trung giản thể".
6. PMS Admin → Mẫu email: đổi giữa năm tab, sửa thử rồi đổi tab để thấy câu hỏi.

## 4. Trước STAGING

Chưa sẵn sàng cho tới khi PO nghiệm thu LOCAL và cho phép commit. Khi triển khai:

- PMS trước, Website sau (PMS cũ từ chối contact `ja`, `zh-CN`, `ko`).
- Website: `PMS_LOCALIZATION_VERSION=2`, `PUBLISHED_LOCALES=vi,en,ja,zh-CN,ko`.
- Bản dịch pháp lý phải được duyệt trên PMS của môi trường đó; `en` chưa được duyệt ([rà soát](04-en-legal-review.md)).
- Trước khi lùi PMS: xả hết outbox `ja`, `zh-CN`, `ko` và thư liên hệ đang chờ có ngôn ngữ trang mới.
