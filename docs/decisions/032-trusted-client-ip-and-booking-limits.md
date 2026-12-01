# ADR 032 — Địa chỉ khách tin cậy và giới hạn đặt phòng

**Trạng thái** — **Đã chốt** theo Product Owner ngày 2026-11-30 ("FE-06 – Client IP & Rate Limit Approval": P-1…P-4). Triển khai ở FE-06.1, **PO nghiệm thu ở phạm vi Local ngày 2026-12-01** ([bản nghiệm thu](../specs/FE-06/09-fe-06-1-acceptance-record.md)). Phân tích: [FE-06/08](../specs/FE-06/08-client-ip-and-rate-limit.md). Chưa áp dụng cho Staging hay production.

**Thay** quyết định ngày 25/10/2026 "PMS chỉ tin đúng `/32` của Caddy" (repo PMS, hướng dẫn triển khai mục 5.1 và 14.5), **chỉ cho môi trường chạy website công khai cùng VPS**.

## Bối cảnh

PMS giới hạn 60 lời gọi dữ liệu và 300 ảnh mỗi phút cho mỗi địa chỉ khách, 600 cho cả khóa dịch vụ. Website chưa gửi địa chỉ khách nên mọi khách chung một bộ đếm (OPS-2).

## Quyết định

1. **Chuỗi:** website và PMS cùng VPS, giao tiếp qua Caddy. Caddy **ghi đè** `X-Client-IP` bằng địa chỉ kết nối; website gọi `https://<tên-miền-PMS>` (trong mạng nội bộ trỏ về Caddy) kèm `X-Forwarded-For`; Caddy chỉ giữ header đó khi nguồn là máy chủ website.
2. **Tin cậy tối thiểu:** PMS tin đúng hai địa chỉ `/32`, của Caddy và của máy chủ website; Caddy tin đúng `/32` của website. Không dải mạng, không `0.0.0.0/0`.
3. **Cô lập website:** không publish port, nằm trên mạng chỉ có Caddy; không tới thẳng được `app` hay `postgres`. Đây là điểm chi tiết hơn phương án đã duyệt (trước ghi chung mạng `backend`), để thực hiện yêu cầu không cho vượt qua proxy.
4. **Website chỉ đọc một header** do biến `TRUSTED_CLIENT_IP_HEADER` nêu; nhận đúng một địa chỉ IPv4 hoặc IPv6; không đọc `X-Forwarded-For`, `Forwarded` hay header khác và không nhận chúng làm tên cấu hình. Chưa cấu hình thì không đọc, không gửi.
5. **Bắt buộc khi triển khai:** `CANONICAL_ORIGIN` không phải loopback mà thiếu biến thì website không khởi động.
6. **Giới hạn PMS giữ nguyên.** Website thêm giới hạn cho hai cửa đặt phòng (gắn vào route ở FE-06.4, 06.6): theo khách tìm 20/phút, báo giá 6/phút và 30/giờ; cả website 100 và 30/phút. IPv6 gộp theo `/64`. Giá trị ban đầu, chỉnh sau khi đo.
7. **Riêng tư:** địa chỉ khách chỉ nằm trong bộ nhớ (bộ đếm) và header gửi PMS; website không ghi log, phản hồi, URL, cache.
8. **Log của Caddy bỏ header và địa chỉ.** Kiểm cô lập cho thấy khi upstream lỗi Caddy ghi cả `X-PMS-Service-Key`, header phiên và địa chỉ khách; tệp mẫu lọc các trường này khỏi mọi dòng log.

Không đổi mã Java, hợp đồng, hạn mức hay mặc định của PMS. Không thêm Redis, API Gateway hay dependency.

## Hệ quả và giới hạn

- **Một instance website** trong phạm vi V1 (PO, 2026-12-01). Bộ đếm của website nằm trong bộ nhớ: nhiều instance thì mỗi instance đếm riêng (mức thật nhân theo số instance) và khởi động lại thì xóa. Cần chạy nhiều instance phải quyết lại trước.
- Cấu hình sai một mắt xích thì mọi khách chung một bộ đếm mà không có lỗi khởi động (trừ thiếu biến header); phải kiểm theo [hướng dẫn triển khai mục 2.2](../deployment/deployment-guide.md#22-địa-chỉ-khách-và-giới-hạn-tần-suất-adr-032).
- Ảnh qua bộ tối ưu của Next.js không mang địa chỉ khách, dùng chung bộ đếm ảnh của website.
- Nhiều khách sau một địa chỉ công khai chung một mức.
- Website là thành phần được tin: bị chiếm thì chọn được địa chỉ khách, gồm khóa giới hạn đăng nhập của PMS.
- **Kiểm trên Staging bằng hai mạng thật là điều kiện bắt buộc trước production** (FE-11, RL-09). Chống bot, giới hạn nhiều instance và hardening còn lại thuộc FE-09.

## Bổ sung 2026-12-01 (STG-WEB, PO chấp thuận)

Chuỗi proxy và quy tắc tin cậy ở trên giữ nguyên. Cách đặt hạ tầng đổi: website là **Compose project riêng**, nối PMS qua network ngoài `hotel-web` (chỉ Caddy và website), để vòng đời triển khai của hai bên độc lập; mục 8 bổ sung che `idempotencyKey` trong URL của log Caddy. Chi tiết: [STG-WEB/02](../specs/STG-WEB/02-decisions-and-deployment-sequence.md).
