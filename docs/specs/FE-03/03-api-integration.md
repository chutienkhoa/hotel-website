# FE-03 — Tích hợp dữ liệu PMS

**Ngày:** 2026-11-27 · [Đặc tả](01-business-spec.md) · Adapter: [FE-02/03](../FE-02/03-api-integration.md)

FE-03 **không thêm hay đổi** endpoint, schema, fixture hay adapter; không sửa `hotel-system`.

## 1. Operation dùng

Chỉ `GET /site-config` (`getSiteConfig`), phía server, qua `@/lib/pms`. Chính sách cache của FE-02 giữ nguyên: hỏi lại có điều kiện bằng `ETag`, không bản cũ.

| Trường | Dùng ở | Khi thiếu |
| --- | --- | --- |
| `hotelName` | Lockup, footer, tiêu đề trang, banner trang chủ | Trang tạm gián đoạn |
| `tagline` | Footer, mô tả banner trang chủ | `""` ⇒ ẩn |
| `template` | Registry | Mã lạ ⇒ Modern Tropical và cảnh báo |
| `bookingEnabled` | Nút đặt phòng | `false` ⇒ liên hệ |
| `contact.phone`, `contact.email` | Hành động liên hệ khi đóng đặt phòng | Giá trị không dùng được ⇒ bước kế; cuối cùng `/contact` |
| `bookingMode`, `contentVersion`, `contact.address`, `cancellationPolicy` | Chưa dùng (task sau) | — |

Giá trị liên hệ được kiểm trước khi đưa vào `tel:`/`mailto:` (không cho chèn tham số).

## 2. Lỗi

Mọi kết quả không thành công của adapter (lỗi PMS, `NOT_FOUND` khi chưa xuất bản, truyền tải, phản hồi sai schema) đều thành trạng thái `unavailable`. Không mã lỗi hay thông điệp nội bộ nào tới trình duyệt. HTTP status của trang vẫn 200 kèm `noindex` ([06 mục 5](06-reconciliation-and-open-questions.md#5-giới-hạn-và-việc-hoãn)).

## 3. Không có nguồn từ API

Logo, favicon, mạng xã hội, ảnh cấp khách sạn: không có trong hợp đồng; xử lý theo `DV-01`, `DV-02`, `DV-16`. Ảnh hero là tệp của instance, không phải trường API.

## 4. Bằng chứng

Kiểm bằng **mock** dựng từ fixture canonical (`e2e/support/mock-pms`) và dữ liệu tổng hợp. FE-03 **không** chạy lại với PMS thật.
