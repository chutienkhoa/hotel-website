# ADR 033 — Tìm phòng và báo giá trên website

**Trạng thái** — **Đã chốt** theo Product Owner: R-2, R-3, R-4 (2026-11-30, "FE-05 Closure & FE-06 Final M0 Decisions"); Design Gate 4 (2026-12-01, "FE-06 – PO APPROVED & Implementation", [bản chấp nhận](../specs/GOV-05/11-gate-4-acceptance-record.md)). FE-06 được PO nghiệm thu cùng ngày ([bản nghiệm thu](../specs/FE-06/10-fe-06-acceptance-record.md)). Địa chỉ khách và giới hạn tần suất: [ADR 032](032-trusted-client-ip-and-booking-limits.md).

## Bối cảnh

Website cần cho khách tìm phòng, chọn một hay nhiều loại phòng và nhận báo giá bằng Public API hiện có. PMS giới hạn 60 lời gọi/phút mỗi khách và không trả quy tắc lưu trú trước khi báo giá.

## Quyết định

1. **Giao diện** theo bản thiết kế Cổng 4 ([FE-06/07](../specs/FE-06/07-gate4-design-draft.html)) và [đặc tả](../specs/FE-06/01-business-spec.md#5-màn-hình). Kết quả nằm ở `/rooms` khi URL có tiêu chí; chưa có tiêu chí thì giữ danh mục đã nghiệm thu.
2. **Bộ chọn ngày:** `react-day-picker` v10, dependency trực tiếp mới duy nhất của FE-06; không dùng CSS mặc định của thư viện, không nhập `date-fns` trực tiếp.
3. **Tìm tại chỗ:** lần mở trang dựng ở server; đổi tiêu chí thì trình duyệt gọi Route Handler của website (2 lời gọi PMS) và cập nhật URL. Vì vậy hàng phòng là Client Component; `roomTypeCode` chỉ ở server.
4. **Giữ nguyên hợp đồng PMS.** PMS quyết giá, tồn, sức chứa, quy tắc lưu trú, chế độ và điều khoản; website không cộng, nhân giá hay lặp quy tắc. Vi phạm quy tắc được báo theo kết quả của PMS khi báo giá.
5. **Không cache** phòng trống, giá theo ngày, báo giá. Chọn số lượng không gọi PMS; báo giá chỉ tạo khi khách bấm; không tự gọi lại.
6. **Giữ trạng thái:** tiêu chí và lựa chọn ở URL; báo giá chỉ ở bộ nhớ trang (bàn giao FE-07), không vào URL, cookie hay bộ nhớ lưu bền.

## Hệ quả

- Tải lại hoặc đổi ngôn ngữ làm mất báo giá; PMS không có thao tác đọc lại.
- Mỗi lần lấy báo giá ghi một bản ghi ở PMS.
- Trang đặt phòng tiếp theo thuộc FE-07; trước đó khách được hướng tới liên hệ khách sạn, production chỉ phát hành cùng FE-07.
- Backlog hợp đồng: quy tắc lưu trú và múi giờ khách sạn (B6-1), `locale` cho báo giá (B6-2).
