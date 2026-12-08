# WEB-I18N-01 — M3B: nội dung động đa ngôn ngữ

Ngày: 2026-12-08. Trạng thái: **triển khai local trên `develop`, chưa commit, chờ PO nghiệm thu**. Căn cứ: yêu cầu M3B của PO, [hợp đồng M2](03-m2-implementation-and-api-contract.md), [nền M3A](05-m3a-website-foundation.md).

## 1. Hành vi

| Phần | Nội dung |
| --- | --- |
| Chế độ hợp đồng | `PMS_LOCALIZATION_VERSION`: `1` (mặc định) hoặc `2`. Rollback hay môi trường PMS cũ dùng `1` |
| Nội dung (`2`) | `site-config`, `website-content`, `room-types`, `room-types/{slug}` hỏi đúng locale của trang kèm `localizationVersion=2`. Fallback locale → EN → VI do PMS làm; `fieldLocales` thành thuộc tính `lang` |
| Cách ly | Bản lưu, `ETag` và gộp lời gọi tách theo chế độ, locale, `include`, slug. Phản hồi khác locale đã hỏi bị coi là đọc lỗi |
| Pháp lý (`2`) | Bản dịch đã duyệt (`textLocale` bằng locale trang), không thì bản VI kèm cảnh báo. Thiếu `textLocale` hoặc ngôn ngữ thứ ba: coi là đọc lỗi, không hiện chữ |
| Pháp lý (`1`) | Mọi locale khác `vi`, kể cả `en`, hiện bản VI kèm cảnh báo |
| Pháp lý trong bước đặt phòng và Manage Booking | Bản VI kèm cảnh báo ở cả hai chế độ, tới M4 |
| Lời gọi PMS (`2`) | Mỗi lần đọc một lời gọi mỗi tài nguyên; báo giá còn 2 lời gọi ở mọi ngôn ngữ |
| SEO | `vi`, `en` như cũ. Locale mới chỉ được lập chỉ mục, vào `hreflang` và sitemap khi chế độ `2`, nằm trong `PUBLISHED_LOCALES` và `/localization-readiness` báo trang đó đủ. Trang `/rooms` cần mọi loại phòng đủ |
| `POLICY_CHANGED` | Lời chữ chung cho chính sách hủy, điều khoản và quyền riêng tư, ở năm ngôn ngữ. Request submit, khóa chống trùng và lượt đặt không đổi |

TTL, `ETag`, gộp lời gọi đồng thời, bản cũ khi `429` và các kiểm soát FE-09 không đổi.

## 2. Giới hạn và việc chuyển sang M4

- Báo giá phải gửi `locale` + `localizationVersion=2` để PMS lưu `guest_locale`, ghi đúng văn bản khách đã xem và trả bản dịch đã duyệt. Hiện nếu duyệt một bản dịch, trang chính sách và chi tiết phòng hiện bản dịch còn bước đặt phòng vẫn hiện bản VI.
- Cảnh báo pháp lý cạnh ô đồng ý (D10).
- Manage Booking đọc văn bản đã chấp thuận theo v2.
- `POLICY_CHANGED` của PMS không nói văn bản nào đã đổi. Khi chỉ điều khoản hay quyền riêng tư đổi, báo giá mới không có mục nào được đánh dấu khác; khách chỉ phải đồng ý lại.
- Contact inquiry từ trang locale mới vẫn gửi `locale=en`.
- Chữ dự phòng chưa được đánh dấu `lang` ở alt text ảnh phòng và tên phòng trong khối "phòng khác", danh sách đặt phòng.
- Email vẫn gửi tiếng Việt (M5).

## 3. PO kiểm trên LOCAL

Cần `.env.local` có `PUBLISHED_LOCALES=vi,en,ja,zh-CN,ko` và `PMS_LOCALIZATION_VERSION=2`, website build lại và khởi động lại.

1. **Publish trong PMS Admin** sau khi xem bản nháp (nút Xuất bản ở `/website-settings`; màn Nội dung đa ngôn ngữ chỉ lưu nháp). Bản dịch nội dung website JA/ZH-CN/KO đang nằm ở bản nháp; trước khi Publish, các trang đó hiện nội dung tiếng Anh. Tên, mô tả và alt text phòng đã hiện đúng ngôn ngữ vì không có bước nháp. Website đọc lại sau tối đa 60 giây.
2. `/`, `/en`, `/ja`, `/zh-CN`, `/ko`: khẩu hiệu, banner, trang chủ, tiện ích, giới thiệu, thư viện ảnh, vị trí, liên hệ theo ngôn ngữ.
3. `/{locale}/rooms` và một trang chi tiết phòng.
4. `/en/privacy`, `/ja/terms`, `/ko/cancellation-policy`: bản tiếng Việt kèm cảnh báo (chưa duyệt bản dịch nào).
5. Đổi qua lại giữa các ngôn ngữ: không lẫn nội dung.

English còn thiếu 33 mô tả ảnh ở PMS (xem tài liệu M2), nên các chỗ đó hiện tiếng Việt.

## 4. Rollback

Đặt `PMS_LOCALIZATION_VERSION=1` (hoặc bỏ biến) và khởi động lại website. Làm việc này **trước** khi lùi PMS.

## 5. Kiểm thử (2026-12-08)

| Kiểm tra | Kết quả |
| --- | --- |
| Lint, typecheck, build | Đạt |
| Vitest (các thư mục bị đụng và cả bộ) | Đạt |
| E2E hợp đồng cũ, Chromium, các spec liên quan | Đạt, trừ hai ca có sẵn bên dưới |
| E2E hợp đồng v2 (`E2E_LOCALIZATION_VERSION=2`), Chromium và WebKit | 12/12 |
| Kiểm FE-09 (`node-checks`) | 55/56 |
| Website `:3000` với PMS LOCAL (publication v19): 10 trang × 5 ngôn ngữ, 1440/768/390 | 200, đúng `lang`, không lẫn ngôn ngữ, không tràn ngang; log không có phản hồi sai hay `429` |
| Đổi ngôn ngữ liên tục; báo giá EN, JA (không gửi đặt phòng) | Đạt |

Hai ca lỗi cũng lỗi trên `HEAD`: `home.spec` "ảnh phòng đi qua route cùng origin" khi chạy sau các spec `about`, `booking`, `checkout`, `contact` (chạy riêng thì đạt); `client-ip.spec` gửi lời nhắn không kèm token Turnstile nên nhận 403.

Chưa kiểm được trên PMS thật: nội dung website đã dịch của JA/ZH-CN/KO (chờ Publish) và bản dịch pháp lý đã duyệt (chưa có bản nào).

## 6. PO báo nội dung còn tiếng Anh (2026-12-08)

- **Nội dung website JA/ZH-CN/KO hiện tiếng Anh:** bản dịch mới nằm ở bản nháp (draft v35), bản công bố v19 chưa có bản dịch nào, nên PMS trả tiếng Anh đúng quy tắc fallback. Không phải lỗi website. Sau khi Publish v20 (09:15 giờ Nhật), website hiện đúng ngôn ngữ mà không cần sửa mã.
- **Sửa ở website:** bản đồ nhúng đóng cứng `vi` theo địa chỉ đã sao chép, nay theo ngôn ngữ trang; liên kết `/ja|/zh-CN|/ko/manage-booking#token=…` trước đó không được nhận (sót từ M3A).
- **Kiểm trên `:3000` với v20:** 16 trang × 5 ngôn ngữ, đổi ngôn ngữ liên tục, 1440/768/390, kết quả tìm phòng. Trang JA/ZH-CN/KO chỉ còn văn bản pháp lý tiếng Việt và tên riêng, địa chỉ. Test của `content`, `seo`, `manage-booking`, lint và typecheck đạt.
- **Còn lại ở dữ liệu PMS:** alt text ảnh phòng chưa có bản tiếng Anh nên `/en` đọc bản tiếng Việt (chưa gắn `lang="vi"`).
