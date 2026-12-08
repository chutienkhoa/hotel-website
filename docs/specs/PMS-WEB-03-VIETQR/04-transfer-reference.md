# PMS-WEB-03: mã chuyển khoản bằng mã đặt phòng — tích hợp Website

**Ngày:** 2026-12-03 · **Quyết định PO:** phương án A (duyệt 2026-12-03) · **Trạng thái:** Website đã đồng bộ hợp đồng và kiểm có phạm vi; chưa commit, chưa deploy. Chờ PO kiểm LOCAL và cho phép commit.

Nguồn PMS: `hotel/docs/specs/PMS-WEB-03/07-transfer-reference-unification.md`, overlay `hotel/src/test/resources/contracts/public-api-v1/pms-web-03-transfer-reference/`. Chi tiết đồng bộ, giá trị băm và việc của PMS: [README hợp đồng](../../development/contracts/public-api-v1/README.md#mã-chuyển-khoản-bằng-mã-đặt-phòng-pms-web-03-phương-án-a-2026-12-03).

## 1. Quy tắc

- Đặt phòng mới: `transferReference` = `reservationReference`, 10 ký tự.
- Đặt phòng cũ: giữ mã 12 ký tự đã lưu.
- Website hỗ trợ cả hai. Website không sinh, không thay, không tính lại mã. Website cũng không lấy `reservationReference` thay cho `transferReference`: luôn dùng trường PMS trả.

## 2. Thay đổi

| Phần | Thay đổi |
| --- | --- |
| Hợp đồng | `common.schema.json`: mẫu `depositTransferReference` nhận 10 hoặc 12 ký tự (đúng delta PMS). Sáu fixture, sáu dòng manifest (136). Kiểu sinh lại: chỉ đổi chú thích |
| Manifest | Hai dòng `booking-submit` ghi `httpStatus` 201 (overlay PMS ghi 200; `POST /bookings` trả 201, kể cả khi phát lại) |
| Negative control | NC-59 đổi từ "10 ký tự bị từ chối" sang "11 ký tự bị từ chối" |
| Mã ứng dụng | **Không đổi.** Website không có regex hay giả định 12 ký tự cho mã chuyển khoản: adapter chuyển nguyên giá trị đã qua kiểm schema; Booking Result, Manage Booking, nút sao chép và VietQR (vẽ `payload` của PMS) chỉ hiển thị giá trị nhận được. Mẫu 10 ký tự ở `manage-booking/input.ts` là mã đặt phòng để tra cứu, không liên quan |
| Giao diện | Không đổi |

## 3. Kiểm thử (2026-12-03, có phạm vi)

| Kiểm | Kết quả |
| --- | --- |
| `transfer-reference.test.ts` (mới): schema đúng delta; fixture mới bằng mã đặt phòng, fixture cũ 12 ký tự; trường 62/08 của QR mang đúng mã; submit và reconcile nhận 10 và 12, từ chối 9, 11, 13 ký tự, chữ thường, `I L O U`, ký tự lạ, khoảng trắng, rỗng, `null`, số; `reservationReference` vẫn 10 | đạt |
| `operations/booking.test.ts`: submit, replay (`Idempotency-Replayed`) và reconcile với cả hai định dạng, giá trị đi qua nguyên văn | đạt |
| Vitest `lib/pms`, `features/booking`, `features/manage-booking`, `features/payment`, `templates` | 57 tệp, 2138 đạt |
| Playwright Chromium, bản build production, PMS giả lập: `result.spec` và `vietqr-manage.spec` (VietQR, cọc, chưa rõ kết quả) | 21 đạt |
| Trong đó, ca mới: mã 10 ký tự ở Booking Result (VI, EN) và Manage Booking (VI, EN) | hiển thị, sao chép đúng `7K3M9Q2XDA`, QR vẽ và lưu ảnh giải ra đúng payload PMS, logo VCB giữ nguyên |

`tsc`, `eslint` và `prettier` sạch. Chưa chạy: WebKit, PMS thật.

## 4. Còn mở

- PMS cần sửa `httpStatus` của hai dòng submit trong overlay, hoặc bỏ overlay khi đồng bộ canonical từ commit Website.
- Đồng bộ ngược về PMS chỉ từ commit Website do PO cho phép. Thứ tự phát hành: Website trước, PMS sau.
- Không khởi động lại PMS LOCAL bản mới trước khi Website LOCAL nạp schema mới (khởi động lại `next dev`).
