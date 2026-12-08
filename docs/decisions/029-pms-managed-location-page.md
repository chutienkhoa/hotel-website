# ADR 029 — Trang Vị trí quản lý ở PMS, bản đồ nhúng Google

**Trạng thái** — **Đã chốt** theo Product Owner ngày 2026-11-30 ("FE-05 Location – M0 Approval & Implementation": L1 A, L2 A, L3 A, L4 B, L5 A, L6 A, L7 A, L8 B, L9 A, L10 A, L11 B; câu hỏi ở [FE-05/07](../specs/FE-05/07-location-m0.md#9-câu-hỏi-cho-po)). **Đã triển khai; PO ACCEPTED / COMPLETED ngày 2026-11-30** (Location và Location Management, nghiệm thu trên Local; [đồng bộ Staging và việc còn mở](../specs/FE-05/05-tasks-and-readiness.md#14-nghiệm-thu-vị-trí-và-đồng-bộ-staging-2026-11-30)). Thay đề xuất Q5-11 (`DV-39`): không còn bỏ "How to Get" và "Nearby Attractions".

## Nội dung

1. Trang Vị trí có nội dung riêng trong Website Content của PMS: thẻ **"Vị trí"** ở Cài đặt website, sau "Giới thiệu", trước "Liên hệ và vị trí". VI/EN, đi theo Lưu nháp, Bỏ thay đổi và Xuất bản; website chỉ đọc bản đã xuất bản.

   | Nhóm | Trường | Giới hạn |
   | --- | --- | --- |
   | Giới thiệu vị trí | tiêu đề, mô tả | 80 · 300 |
   | Bản đồ | địa chỉ nhúng Google Maps | 2.048 |
   | Cách di chuyển (thêm, xóa, sắp xếp) | phương tiện (`AIRPORT`, `FERRY`, `BUS`, `TRAIN`, `OTHER`), tiêu đề, mô tả, điểm đi, km, phút từ–đến, ảnh, mô tả ảnh | ≤ 4 · 80 · 160 · 30 · 0,1–999,9 · 1–999 · 255 |
   | Địa điểm lân cận (thêm, xóa, sắp xếp) | tên, mô tả, km, ảnh, mô tả ảnh | ≤ 8 · 60 · 120 · 255 |
   | Lời kêu gọi cuối trang | tiêu đề, mô tả, ảnh, mô tả ảnh | 80 · 200 · 255 |

2. **Không trùng cấu hình:** địa chỉ, điện thoại, email lấy từ Hotel Settings (`site-config`); nút "Chỉ đường" dùng `mapUrl` của mục "Liên hệ và vị trí".
3. **Bản đồ:** `iframe` Google Maps Embed ("Chia sẻ → Nhúng bản đồ"), không API key, không Maps API trả phí. Chỉ lưu địa chỉ dạng `https://www.google.com/maps/embed?pb=…`; **không nhận HTML**. Kiểm ở ba lớp: PMS khi lưu, ràng buộc database, website trước khi đặt vào `src`.
4. `iframe` chỉ được dựng khi ô bản đồ tới gần màn hình (200 px), có `sandbox`, `referrerpolicy="strict-origin-when-cross-origin"` và `title`. Khung của `iframe` không báo lỗi tải, nên website gửi thêm một yêu cầu `no-cors`, không cookie tới cùng địa chỉ: bị chặn, mất mạng hoặc quá 15 giây thì thay bằng thông báo và nút "Mở bản đồ". Trang lỗi do chính Google trả về (ví dụ địa chỉ nhúng hỏng) **không phát hiện được**.
5. Khoảng cách và thời gian là số khách sạn nhập; website chỉ định dạng theo ngôn ngữ, không tự tính.
6. Phần chưa nhập thì website ẩn. Cách di chuyển, địa điểm chưa có ảnh giữ khung cùng tỉ lệ với hình trang trí. Hơn bốn địa điểm: nút "Xem tất cả địa điểm" mở phần còn lại tại chỗ.
7. Ảnh dùng chung kho, kiểm tra và vòng đời tệp của Thư viện ảnh ([ADR 026](026-pms-managed-hotel-gallery.md)); đọc qua `GET /gallery/images/{imageId}`.
8. Hợp đồng: `GET /website-content?locale=&include=location` thêm khối `location`; sitemap dùng `include=gallery,about,location`. `include` chỉ nhận thêm đúng hai giá trị đó.
9. Bố cục theo M12 ([`PMS-0034-location-approved.png`](../designs/mockups/PMS-0034-location-approved.png)). Ngoại lệ PO đã duyệt (L9): header, footer dùng chung; banner theo [ADR 027](027-photo-banner-standard.md) (cao 394 gồm header, mockup ≈ 352); chữ và icon theo [ADR 028](028-pms-managed-about-page.md), nhỏ hơn mockup; không icon mạng xã hội; bản đồ chỉ ghim khách sạn, không ghim địa điểm lân cận; dải cuối chuyển mềm sang nền kem như mockup.

## PO quyết sau M0 (2026-11-30)

- Môi trường demo giữ nguyên địa chỉ và `mapUrl`.
- Tạm chấp nhận nhãn "Panorama Nha Trang Condotel" trên bản đồ; **trước production phải thay `mapUrl` và địa chỉ nhúng bằng vị trí thực tế của khách sạn**.
- Tạm chấp nhận bản đồ hiển thị tiếng Việt ở `/en`.
- Dải cuối dùng ảnh ghềnh đá chung `destination/rocky-beach` làm ảnh minh họa, không đại diện địa danh nào.
- Tương phản còn chưa đạt và lỗi E2E Thư viện ảnh trên WebKit xử lý ở FE-10.

## Quyền riêng tư và CSP (chuyển FE-09)

- Khi ô bản đồ tới gần màn hình, trình duyệt của khách gọi `www.google.com`: Google nhận địa chỉ IP, thông tin trình duyệt và origin của website, và có thể đặt cookie trong khung bản đồ. Yêu cầu kiểm tra `no-cors` không gửi cookie.
- CSP (chưa cấu hình) phải cho `frame-src https://www.google.com` và `connect-src https://www.google.com`; bản đồ không cần `script-src` bên thứ ba.
- Trang quyền riêng tư của khách sạn cần nêu bản đồ Google. Có cần xin đồng ý trước khi tải hay không là quyết định của PO ở FE-09; hiện **không** xin đồng ý (L1 A).

## Hệ quả

- PMS thêm migration `V103` (chỉ thêm cột `location_page`).
- Website cũ không gửi giá trị `include` mới nên không đổi. PMS cũ **từ chối** `include=location`: **triển khai PMS trước, website sau; hoàn tác website trước**. Website mới gặp PMS cũ: trang Vị trí còn banner, thẻ liên hệ và thông báo; sitemap mất cả Thư viện ảnh, Giới thiệu, Vị trí.
- Xem trước bản nháp chưa gồm trang này.
