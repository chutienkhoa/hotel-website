# ADR 035 — Liên kết một lần, phiên và hủy của quản lý đặt phòng

**Trạng thái** — Hướng thiết kế theo quyết định Product Owner ngày 2026-12-01 ("FE-08 — M0 Acceptance & M1 Implementation", Q8-1…Q8-11). Triển khai ở FE-08 M1 (nền, không giao diện), **PO nghiệm thu M1 ngày 2026-12-01** (chấp nhận quy tắc gửi lại, kiểm `viewId`, giới hạn 30 lượt/phút). Giao diện M2, M3 triển khai cùng ngày, chờ PO nghiệm thu. Chưa nghiệm thu với PMS thật.

## Bối cảnh

PMS (BE-19, BE-20) xác minh khách bằng mã đặt phòng và email, gửi liên kết dùng một lần (15 phút), đổi lấy phiên 20 phút không gia hạn, và không có thao tác thu hồi phiên. Website phải giữ token và phiên mà không đưa vào URL, log, bộ nhớ lưu bền hay JavaScript; trình quét thư không được dùng mất liên kết; hủy không được chạy hai lần hay hủy nhầm đặt phòng.

## Quyết định

1. **Liên kết.** `/manage-booking#token=…` là đường dẫn chuẩn; đường dẫn cũ `/manage` được chuyển hướng tạm thời ở `proxy`, trình duyệt giữ nguyên phần `#` (PO 2026-12-01). Trình duyệt gỡ fragment ở `instrumentation-client` (trước khi React và bộ định tuyến chạy) và khi `hashchange`, giữ token chỉ trong bộ nhớ của trang. Chỉ đổi token khi khách chủ động bấm (`openLink` → `POST /api/manage-booking/exchange`); mở trang, `GET`, `HEAD`, tải trước không dùng liên kết. Một lời gọi, không tự gửi lại. Chắc chắn chưa dùng (`limited`, `unavailable`) thì giữ token; còn lại bỏ.
2. **Phiên.** Cookie `hb_manage`: mã hóa AES-256-GCM, `HttpOnly`, `SameSite=Strict`, `Path=/api/manage-booking`, `Secure` trên HTTPS. Chứa phiên PMS, hạn, `viewId` và trạng thái lần hủy; không chứa dữ liệu khách. Hạn là mốc sớm hơn giữa hạn PMS nêu và 20 phút kể từ lúc website bắt đầu đổi liên kết; server tự kiểm hạn; ghi lại cookie không gia hạn. `SameSite=Strict` dùng được với liên kết email vì cookie chỉ cần cho lời gọi cùng origin từ trang.
3. **Khóa.** Dùng `BOOKING_ATTEMPT_SECRET` làm bí mật gốc (Q8-8), khóa dẫn xuất HKDF riêng: `manage-booking:session:v1`, `manage-booking:cancel-key:v1`. Nhãn và định dạng của FE-07 giữ nguyên (có test vector). Khác tên cookie, đường dẫn và schema nên cookie bên này không dùng được cho bên kia.
4. **Cửa API.** Chỉ `POST`: `lookup`, `exchange`, `detail`, `cancel`, `close`. Cùng origin, JSON, ≤ 4 KB, schema chặt, kiểm bí mật và giới hạn trước khi gọi PMS; `no-store`, `noindex`, `no-referrer`. Thiếu bí mật thì đóng cửa trước khi gọi PMS.
5. **Không có dữ liệu đặt phòng trong HTML.** Chi tiết chỉ đi trong phản hồi của `detail`, đọc mới mỗi lần. Phản hồi đó kèm `cancelUnresolved` (phiên còn lần hủy chưa rõ), để trang tải lại hoặc tab khác vẫn cho kiểm tra hay gửi lại; không lộ khóa.
6. **Hủy.** Đòi `confirm`, `viewId` đúng phiên đang xem, và đọc chi tiết mới: chỉ gửi khi PMS trả `cancellation.available = true`. Khóa chống lặp = HMAC(`nonce`, phiên). Chưa rõ kết quả: giữ `nonce`, cho khách gửi lại cùng khóa kể cả khi chi tiết không còn báo hủy được (PMS trả lại câu trả lời cũ), chỉ cho đúng thao tác hủy, đặt phòng và phiên ban đầu, không bao giờ tự động. Bị từ chối xác định: đổi `nonce`. Không tự gửi lại. Chỉ báo đã hủy khi PMS xác nhận.
7. **Đóng phiên** (Q8-5): xóa cookie ở trình duyệt; không tuyên bố thu hồi ở PMS.
8. **Giới hạn** riêng của quản lý đặt phòng ([FE-08/02 mục 10](../specs/FE-08/02-technical-design.md#10-giới-hạn-tần-suất-và-ngân-sách)), dùng chung lõi `lib/request/rate-limit.ts`.

## Hệ quả và giới hạn

- Cần JavaScript để dùng liên kết.
- Lịch sử trình duyệt có thể đã ghi địa chỉ kèm token trước khi trang gỡ nó; token dùng một lần và hết hạn ngắn.
- Mất phản hồi của `exchange` sau khi PMS đã xử lý: khách phải xin liên kết mới (tính vào trần 5 liên kết mỗi ngày).
- Một trình duyệt một phiên. Phản hồi muộn của phiên cũ có thể ghi đè hoặc xóa cookie của phiên mới; kiểm `viewId` bảo đảm không hủy nhầm, khách mở lại liên kết.
- Đổi `BOOKING_ATTEMPT_SECRET` làm mất cả phiên quản lý đang mở.
- Một instance website (Q7-3). Log của reverse proxy phải lọc header phiên (FE-11); CSP, chống bot, giới hạn nhiều instance thuộc FE-09.
