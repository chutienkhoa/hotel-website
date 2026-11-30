# FE-06 — Kế hoạch kiểm thử

**Ngày:** 2026-11-30 · **Trạng thái:** đề xuất M0, chưa có kết quả · [Đặc tả](01-business-spec.md)

## 1. Baseline

Lượt gần nhất (FE-05 Policies): 1415 unit test, typecheck, lint, format đạt. E2E chạy trên bản build ở bản sao ngoài repo (Node 24); không chạy `pnpm build` trong repo khi dev server của PO đang chạy.

## 2. Ca kiểm

### Thuần và server (Vitest)

| ID | Nội dung | AC |
| --- | --- | --- |
| TP6-01 | Tiêu chí URL: hợp lệ; thiếu, sai định dạng, ngày không tồn tại, đảo ngày, > 366 đêm, khách ngoài giới hạn; tham số lạ; sai thì không gọi PMS | 01, 02 |
| TP6-02 | Giỏ trên URL: đọc, ghi, trùng slug, vượt `maxSelectable`, slug lạ | 06 |
| TP6-03 | Ghép kết quả: thứ tự PMS, loại không ghép được, `soldOut`, `maxSelectable = 0`; không phép cộng nhân giá | 04, 05 |
| TP6-04 | Định dạng tiền từ chuỗi (số lớn, phần thập phân), ngày ở nhiều `TZ` | 03, 13 |
| TP6-05 | Ánh xạ mọi mã lỗi, `details`, `fields`, `Retry-After`; không lộ `message`, `requestId`, `roomTypeCode` | 10, 12 |
| TP6-06 | Route Handler: phương thức, `Origin`, cỡ thân, schema, hạn mức, slug → code, header `no-store` | 12, 14 |
| TP6-07 | Báo giá: `secondsLeft`, hết hạn, `REQUEST` không có cọc phải trả, cọc có và không; chữ EN theo revision và dự phòng | 08, 09 |
| TP6-08 | Log không có thân hay dữ liệu khách | 12 |

### Component

| ID | Nội dung | AC |
| --- | --- | --- |
| TP6-09 | Biểu mẫu tìm: nhãn, lỗi cạnh trường, focus, bộ chọn khách bằng bàn phím | 02, 13 |
| TP6-10 | Giỏ: tăng giảm tới giới hạn, bỏ dòng; đổi giỏ xóa báo giá | 06, 07 |
| TP6-11 | Báo giá: chặn bấm đúp; phản hồi cũ bị bỏ; đếm ngược; thông báo trạng thái | 07, 09 |
| TP6-12 | Khối chi tiết: còn, hết, vắng trong kết quả, lỗi | 05, 10 |

### E2E (build production, PMS giả lập)

| ID | Nội dung | AC |
| --- | --- | --- |
| TP6-13 | Tìm từ trang chủ, danh mục, chi tiết; đổi ngôn ngữ, Back, Forward, tải lại giữ tiêu chí và giỏ; 0 tải tài liệu, 0 tải trước | 01 |
| TP6-14 | Hai lượt tìm, lượt đầu trả chậm: chỉ hiện kết quả lượt sau; tương tự với báo giá | 07 |
| TP6-15 | Múi giờ trình duyệt `Pacific/Kiritimati`, `America/Los_Angeles`, giờ khách sạn: cùng ngày, cùng giá | 03 |
| TP6-16 | Hết phòng, rỗng, mọi mã ở mục 6 của đặc tả, PMS ngắt, `429`, sai schema | 05, 10 |
| TP6-17 | Đóng đặt phòng bằng `site-config` và bằng `BOOKING_UNAVAILABLE`: 0 lời gọi tìm, báo giá khi đã biết đóng | 11 |
| TP6-18 | Báo giá hết hạn (fixture thời hạn ngắn); không có lời gọi tự động | 09 |
| TP6-19 | Quét HTML, response, URL: không khóa, origin, `roomTypeCode`; header cache; `noindex`, sitemap | 12 |
| TP6-20 | 320–1440, tên dài, giá lớn, kỳ 366 đêm, 20 phòng; bàn phím; tương phản chữ mới | 13 |
| TP6-21 | Đếm lời gọi PMS mỗi thao tác | 14 |
| TP6-22 | Regression: trang chủ, danh mục, chi tiết, vỏ, điều hướng, chính sách, liên hệ | 16 |

PMS giả lập phải thêm: dữ liệu tìm phòng khớp bốn phòng trình diễn, giá khác đêm, một loại hết phòng, kịch bản lỗi và độ trễ. Fixture canonical không sửa.

## 3. Trực tiếp trên localhost (PMS thật)

| ID | Việc | Ghi dữ liệu |
| --- | --- | --- |
| TL6-01 | Tìm phòng ở `/` và `/en`, đối chiếu từng giá đêm và tồn với PMS Admin | không |
| TL6-02 | Giá khác đêm, loại hết phòng (dữ liệu theo [03 mục 7](03-api-integration.md#7-dữ-liệu-hiện-có)) | PO nhập qua PMS Admin |
| TL6-03 | Báo giá một và nhiều loại phòng, quá sức chứa, quy tắc lưu trú | **tạo bản ghi `public_booking_quote`** (Q6-18); đối chiếu bằng truy vấn chỉ đọc |
| TL6-04 | Chờ hết hạn thật (15 phút) | như trên |
| TL6-05 | Khối chi tiết; số lời gọi; không lỗi console hay API | không |

Giãn nhịp để không chạm 60 lời gọi/phút. **Không** gửi đặt phòng; không đổi công tắc đặt phòng, chính sách trên môi trường của PO nếu không được cho phép; không đụng Staging.

## 4. Lệnh khi bàn giao

`pnpm lint`, `typecheck`, `format:check`, `test`, `build`, `test:e2e`, `test:boundary`; `test:pms-live` chỉ khi PO cho phép. Ghi số ca, ca bỏ qua, phần không chạy.

## 5. Không kiểm được trong FE-06

Tạo reservation, giữ tồn và chống gửi trùng (FE-07, WEB-05, 06, 08); `PRICE_CHANGED`, `MODE_CHANGED`, `POLICY_CHANGED` trên PMS thật; hành vi dưới tải thật và qua proxy (FE-09, FE-11); Firefox, thiết bị thật, trình đọc màn hình (FE-10) nếu không được bổ sung.
