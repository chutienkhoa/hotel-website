# ADR 030 — Trang Liên hệ quản lý ở PMS, lời nhắn qua email outbox

**Trạng thái** — **Đã chốt** theo Product Owner ngày 2026-11-30 ("FE-05 Contact – M0 Decisions & Implementation": C1–C9 theo đề xuất; C10–C17 theo chỉ thị; câu hỏi ở [FE-05/08](../specs/FE-05/08-contact-m0.md#8-câu-hỏi-cho-po)). **PO ACCEPTED về giao diện, 2026-11-30** ([GOV-05/10](../specs/GOV-05/10-gate-3-acceptance-record.md)); gửi thư thật chưa kiểm (FE-10). Thay đề xuất Q5-12 (`DV-40`): không còn bỏ form và dải bốn mục. Sửa đổi [ADR 027](027-photo-banner-standard.md) (bỏ `headerWash` của `contact`).

## Nội dung trang

1. Trang Liên hệ có nội dung riêng trong Website Content của PMS: thẻ **"Liên hệ"** ở Cài đặt website, ngay sau "Vị trí". VI/EN, đi theo Lưu nháp, Bỏ thay đổi và Xuất bản; website chỉ đọc bản đã xuất bản.

   | Nhóm | Trường | Giới hạn |
   | --- | --- | --- |
   | Biểu mẫu | bật/tắt (mặc định tắt) | — |
   | Giới thiệu | tiêu đề, mô tả | 80 · 300 |
   | Ảnh | ảnh, mô tả ảnh | JPG/PNG ≤ 5 MB · 255 |
   | Hỗ trợ khách hàng | đúng bốn vị trí: icon, tiêu đề, mô tả | 40 · 80 |

2. **Không trùng cấu hình:** địa chỉ, điện thoại, email từ Hotel Settings; liên kết bản đồ và giờ lễ tân từ mục "Liên hệ và vị trí". Giờ lễ tân chưa nhập thì ẩn; không mặc định 24/7.
3. **Không bản đồ** (M13 không có). Có `mapUrl` thì địa chỉ là liên kết mở bản đồ, hình thức không đổi.
4. Cam kết với khách (thời hạn trả lời, hỗ trợ đổi đặt phòng) chỉ hiện khi khách sạn tự nhập; website không có chữ nào hứa thay.

## Lời nhắn

5. Trình duyệt → `POST /api/contact` (Next.js) → `POST /contact-inquiries` (PMS) → bảng email outbox sẵn có → SMTP → **email của Hotel Settings**, Reply-To là email khách, From là địa chỉ hệ thống. Client không chọn được người nhận. Không gửi email cho khách. **Không** CRM, hộp thư hay danh sách lời nhắn trong PMS.
6. Chỉ báo "đã nhận lời nhắn" khi PMS đã ghi vào outbox; không nói email đã gửi. Biểu mẫu chỉ hiện khi `inquiryAvailable` (khách sạn bật **và** PMS đang gửi email, có địa chỉ nhận); ngược lại là thẻ "Liên hệ trực tiếp" (gọi, email).
7. **Chống spam và gửi trùng:** nút khóa khi đang gửi; `submissionId` giữ nguyên khi gửi lại cùng nội dung; ô bẫy ẩn và thời gian điền tối thiểu 3 giây (bị chặn thì báo lỗi, không giả thành công); website tối đa 5 lời nhắn/phút cho cả instance; PMS tối đa 20/giờ cho cả khách sạn. Không CAPTCHA. **Cập nhật 2026-12-07 (F9-CON-1, PO duyệt):** thêm giới hạn theo từng khách 2 lời nhắn/phút và 5/giờ (cùng lõi `createRateLimiter` với đặt phòng, ADR 032); trần 5/phút cho cả instance và 20/giờ của PMS giữ nguyên.
8. Dữ liệu khách không vào URL, log, analytics hay bộ nhớ trình duyệt. PMS xóa nội dung dòng outbox đã kết thúc sau 30 ngày.

## Hợp đồng và giao diện

9. `GET /website-content?locale=&include=contact`, `POST /contact-inquiries`, mã lỗi `CONTACT_UNAVAILABLE` ([hợp đồng](../development/contracts/public-api-v1/README.md#trang-liên-hệ-và-lời-nhắn-fe-05-2026-11-30)).
10. Bố cục theo M13 ([`PMS-0034-contact-approved.png`](../designs/mockups/PMS-0034-contact-approved.png)). Ngoại lệ PO đã duyệt (C14): header, footer dùng chung, không icon mạng xã hội; banner theo ADR 027; chữ và icon theo [ADR 028](028-pms-managed-about-page.md), nhỏ hơn mockup; lề theo khung chung; trạng thái form, dòng quyền riêng tư, tablet và mobile theo đặc tả chữ.

## Giới hạn đã biết

- Chưa giới hạn theo từng khách (website chưa có địa chỉ khách tin cậy, OPS-2): người gửi rác có thể làm đầy hạn mức chung.
- Email thất bại sau mọi lần thử không có màn hình đọc lại; chỉ có log vận hành.
- Tắt mail sau khi đã nhận lời nhắn thì dòng chờ giữ nội dung tới khi bật lại (hành vi chung của outbox).
- Từ [ADR 031](031-policy-pages.md) dòng quyền riêng tư có liên kết khi văn bản đã công bố; yêu cầu pháp lý về đồng ý xử lý dữ liệu do PO và khách sạn xác nhận.

## Hệ quả

- PMS thêm migration `V104` (chỉ thêm cột `contact_page`); outbox thêm loại `CONTACT_INQUIRY`, không đổi bảng.
- Website thêm thao tác ghi đầu tiên từ trình duyệt (`/api/contact`); FE-09 bổ sung giới hạn theo IP, CSP và rà soát biên.
- Website cũ không đổi. PMS cũ từ chối `include=contact`: **triển khai PMS trước, website sau; hoàn tác website trước**.
- Xem trước bản nháp chưa gồm trang này.
