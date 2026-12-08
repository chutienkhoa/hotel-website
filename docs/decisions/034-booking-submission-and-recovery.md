# ADR 034 — Gửi đặt phòng, chống đặt trùng và khôi phục

**Trạng thái** — **Đã chốt** theo Product Owner (2026-12-01, "FE-07 M0 Decision & M1 Foundation"): D3 dùng cookie `HttpOnly` mã hóa kèm điều kiện chống đặt trùng; D13, D14. Các chi tiết thiết kế bên dưới do Claude Code đề xuất và triển khai ở M1; **PO chấp nhận hướng thiết kế** ngày 2026-12-01 ("FE-07 M1 – Acceptance & Design Gate 5 Preparation"), cùng: một instance website cho V2A (Q7-3) và giới hạn đặt trùng khi mất cookie rồi lấy báo giá mới được ghi nhận, phương án phía PMS vào backlog trước production (Q7-2). Giao diện gửi và khôi phục triển khai ở M4, M5; kiểm với PMS Local từ M4 ([FE-07/03 mục 8](../specs/FE-07/03-api-integration.md#8-đã-kiểm-với-pms-thật-local-m4-m5)). Không đổi quyết định.

## Bối cảnh

PMS bảo đảm tối đa một đặt phòng cho mỗi `Idempotency-Key`, nhưng không đánh dấu báo giá đã dùng và không phát hiện hai khóa khác nhau của cùng một khách. Đối soát trả `NOT_FOUND` cả khi khóa chưa từng được giữ lẫn khi bản ghi đã dọn. Khách có thể mở nhiều tab, tải lại khi đang gửi, mất phản hồi sau khi PMS đã ghi.

## Quyết định

1. **Khóa suy từ báo giá** ở server: HMAC-SHA256 của `quoteId`. Cùng báo giá luôn cùng khóa; khóa không lưu và không ra trình duyệt.
2. **Báo giá niêm phong:** cửa báo giá trả chuỗi mã hóa chứa đúng nội dung sẽ gửi; trình duyệt không đọc hay sửa được.
3. **Cookie lần đặt** `hb_attempt`: mã hóa AES-256-GCM, `HttpOnly`, `SameSite=Strict`, `Path=/api/booking`, `Secure` trên https; 24 giờ khi chưa kết thúc, 30 phút sau đó; không chứa thông tin khách. Mỗi trình duyệt một lần đặt.
4. **Một bí mật mới** `BOOKING_ATTEMPT_SECRET`, tách khóa cho từng mục đích (HKDF); bắt buộc ngoài loopback; không có thì đóng cửa đặt phòng.
5. **Ba cửa cùng origin** `attempt`, `submit`, `status`; mỗi thao tác tối đa một lời gọi PMS; không tự gửi lại lần đặt.
6. **Không tạo lần đặt mới khi lần trước chưa xác định.** Kết luận "không có đặt phòng" chỉ khi PMS từ chối, hoặc sổ lần gửi chứng minh chưa lần nào có thể đã đặt, hoặc `NOT_FOUND`/`FAILED_RETRYABLE` sau **hạn báo giá cộng 2 phút** và trong **47 giờ**.
7. **Sổ lần gửi trong bộ nhớ** của một tiến trình: chặn gửi chồng, tối đa 1 + 3 lần, tự coi là không đủ sau khi khởi động lại.
8. **Thông tin khách** chỉ ở bộ nhớ trang và thân request; trình duyệt tuần tự hóa các tab bằng Web Locks.

Chi tiết: [FE-07/02](../specs/FE-07/02-technical-design.md).

## Phương án không chọn

- Khóa ngẫu nhiên lưu trong cookie: mất hoặc ghi đè cookie sẽ sinh khóa thứ hai cho cùng báo giá.
- Lưu lần đặt ở database của website: thêm hạ tầng và nơi giữ dữ liệu khách, ngoài phạm vi V2A.
- Cho đặt lại sau khi đối soát "không thấy" vài phút: một request đang trên đường vẫn có thể tạo đặt phòng khi báo giá còn hạn.

## Hệ quả

- Giới hạn còn lại (đã được PO ghi nhận; [P3](../specs/FE-07/06-reconciliation-and-open-questions.md#p3--phát-hiện-đặt-trùng-ở-pms-trước-production) trước production): mất cookie rồi lấy báo giá mới không phát hiện được; hai tab gần như cùng lúc trên trình duyệt không có Web Locks; sổ chỉ đúng với một instance (**không chạy nhiều instance, không triển khai chồng khi đang mở đặt phòng**); dựa vào PMS giữ khóa ≥ 48 giờ ([FE-07/02 mục 11](../specs/FE-07/02-technical-design.md#11-giới-hạn-đã-biết-và-phương-án-tối-thiểu)).
- Khách có thể phải chờ tới khoảng 17 phút trước khi được đặt lại khi PMS chưa ghi nhận gì.
- Môi trường ngoài local phải có bí mật mới **trước khi** triển khai mã này, nếu không website không khởi động.
- Ràng buộc triển khai của một instance: [hướng dẫn triển khai mục 2.3](../deployment/deployment-guide.md#23-đặt-phòng-adr-034).
- PMS, hợp đồng và database không đổi.

## Sửa đổi 2026-12-01 (PMS-WEB-04)

Theo quyết định của PO ([FE-07/06 mục 16, 17](../specs/FE-07/06-reconciliation-and-open-questions.md#16-trạng-thái-booking-result-sau-khi-tải-lại-po-2026-12-01)):

- Quyết định 3: cookie giữ thêm mã đặt phòng công khai khi đã đặt được; vẫn không giữ thông tin khách, khóa hay trạng thái.
- Quyết định 5: cửa `status` đọc trạng thái hiện tại bằng `GET /bookings/status` với khóa suy từ báo giá (header, phía server). Lượt đã đặt: một lời gọi; lượt chưa rõ: đối soát rồi mới đọc, tối đa hai. Đối soát và phản hồi lưu lúc gửi không đổi, và không được trình bày như trạng thái hiện tại sau khi tải lại.
- Thời hạn cookie, quy tắc chống đặt trùng và khôi phục không đổi.
