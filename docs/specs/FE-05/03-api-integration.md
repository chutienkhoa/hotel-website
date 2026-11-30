# FE-05 — API và dữ liệu PMS

**Ngày:** 2026-11-29 · **Trạng thái:** đề xuất M0 · [Đặc tả](01-business-spec.md) · Nguồn: [hợp đồng canonical](../../development/contracts/public-api-v1/README.md), [FE-02/03](../FE-02/03-api-integration.md), mã PMS `32091c75` (chỉ đọc)

**Cập nhật 2026-11-30:** trang Giới thiệu ([ADR 028](../../decisions/028-pms-managed-about-page.md)) và trang Vị trí ([ADR 029](../../decisions/029-pms-managed-location-page.md)) đã thêm khối `about`, `location` qua `include`; các dòng M12 ở mục 2, 3 là bản M0 cũ. Đoạn dưới đây là hiện trạng tại M0.

**Không thêm operation, trường hay thay đổi backend.** Mọi operation FE-05 cần đã có ở PMS, hợp đồng và adapter. Mọi lời gọi qua `@/lib/pms`, phía server.

## 1. Operation

| Operation | Adapter | Trang dùng | Đặc điểm |
| --- | --- | --- | --- |
| `GET /site-config` | `getSiteConfig` | mọi trang (layout); P2, P9 (chính sách) | một phần đọc sống: tên, liên hệ, `bookingEnabled`, chính sách hủy |
| `GET /website-content` | `getWebsiteContent` | P4, P5, P6, P7, P8, sitemap | bản đã công bố; chưa công bố ⇒ `404` |
| `GET /room-types` | `listRoomTypes` | P1, P2, P4, sitemap | **dữ liệu sống**, không thuộc bản công bố; đổi là thấy ngay |
| `GET /room-types/{slug}` | `getRoomType` | P1 (mỗi phòng), P2 | không đủ điều kiện, không tồn tại, slug sai ⇒ cùng một `404` |
| `GET /room-types/{slug}/images/{imageId}` | `getRoomTypeImage` | qua route ảnh | WebP; `card`, `detail`, `hero` |

PMS chỉ trả loại phòng: đang hoạt động, bật bán trên website, đã công bố, sức chứa ≥ 1, có slug và mã hợp lệ. Website không lọc thêm và không suy đoán. Không dùng preview, availability, quote, booking, manage.

## 2. Ánh xạ trường

"Giới hạn PMS" lấy từ mã; website **không** dựa vào đó để bảo đảm bố cục.

| Giao diện | Nguồn | Giới hạn PMS | Khi thiếu |
| --- | --- | --- | --- |
| Tên khách sạn, title | `site-config.hotelName` | đọc sống | gián đoạn |
| Địa chỉ, điện thoại, email | `site-config.contact.*` | `""` khi chưa nhập; công bố đòi tên và điện thoại hoặc email | bỏ dòng |
| Khẩu hiệu, trích dẫn About | `site-config.tagline` | ≤ 120 | bỏ |
| Chính sách hủy (P2, P9) | `site-config.cancellationPolicy.text` | ≤ 1 000; `null` khi chưa có bản chính sách | thông báo "chưa công bố" |
| Câu chuyện | `website-content.content.aboutText` | ≤ 600, nhiều dòng | ẩn dải |
| Điểm nổi bật About | `…highlights[0..5]` | ≤ 6, mỗi mục ≤ 60 | ẩn cột, dải |
| Liên kết bản đồ | `…mapUrl` | `https` ≤ 500; `null` | ẩn nút |
| Giờ lễ tân | `…receptionHours` | ≤ 100, một dòng | bỏ dòng |
| Riêng tư, điều khoản | `…privacyText`, `…termsText` | ≤ 20 000, không `<` `>`; `null` | thông báo rỗng |
| Danh mục, thứ tự | `room-types[]` | theo `websiteDisplayOrder` | rỗng |
| Tên, slug, sức chứa, cover | `…{name, slug, capacity, coverImage}` | `coverImage` `null` khi gallery rỗng | khung thay thế |
| Mô tả | `roomType.description` | ≤ 1 000, nhiều dòng; `""` | bỏ |
| Tiện nghi | `roomType.amenities[]` | chỉ `WIFI`, `AIR_CONDITIONING` | ẩn |
| Gallery phòng | `roomType.gallery[]` | ≤ 10 ảnh; thứ tự `displayOrder` | khung thay thế |
| `alt`, URL ảnh | `altText`, `imageId`, `contentVersion` | `altText` bắt buộc ≤ 255 | — |
| Ảnh cover | `isCover`; không phần tử nào ⇒ ảnh đầu | một cover mỗi gallery | — |

Không dùng ở FE-05: `bookingMode`, `freeCancellationHours`, `revision`, `contentVersion` (nội dung), `publishedAt`, `heroTitle`, `heroCtaLabel`, `displayDomain`, `width`, `height`. `roomTypeCode` giữ ở server.

## 3. Mockup có, backend không hỗ trợ

| Nội dung | Ảnh | Hiện trạng | Đề xuất | Câu hỏi |
| --- | --- | --- | --- | --- |
| Giá "From …", giá/đêm | M02, M03 | danh mục không có giá; ADR 017 cấm giá trung bình | "Xem chi tiết" | Q5-05 |
| Diện tích, loại giường, hướng nhìn | M02, M03 | không có trường | bỏ | Q5-05 |
| Breakfast, Balcony, Private Bathroom, Garden/Sea View | M02, M03 | ngoài danh mục tiện nghi | bỏ | Q5-05 |
| Lọc, sắp xếp | M02 | không có | bỏ | Q5-02 |
| "Available", chi tiết giá, "Continue to Booking" hoạt động | M02, M03 | PMS có tìm phòng (BE-13) nhưng giao diện thuộc FE-06 | trình bày, vô hiệu | Q5-03 |
| Danh mục ảnh Resort, Pool… | M10 | hợp đồng không có ảnh khách sạn | khai ở cấu hình instance | Q5-07 |
| Ba cột "The House / Design / Experience", đoạn văn phụ | M11 | chỉ `aboutText`, `highlights[]`, `tagline` | ánh xạ ở P4 | Q5-09 |
| Bản đồ tương tác, khoảng cách | M12 | chỉ `address`, `mapUrl` | ảnh tĩnh instance | Q5-11 |
| Đường đi từ sân bay, phà; điểm tham quan | M12 | không có | bỏ | Q5-11 |
| Form "Send Us an Inquiry" | M13 | đã có `POST /contact-inquiries` (2026-11-30) | form gửi tới email khách sạn qua outbox PMS; PII không lưu ở website | [ADR 030](../../decisions/030-pms-managed-contact-page.md) |
| "Reply within 24 hours", "reservations and changes" | M13 | dải bốn mục là chữ khách sạn nhập (`include=contact`) | website không viết sẵn cam kết | [ADR 030](../../decisions/030-pms-managed-contact-page.md) |
| Logo, mạng xã hội | mọi ảnh | không thuộc V2A | đã xử lý (`DV-01`, `DV-02`) | — |
| Bản dịch nội dung khách sạn | — | PMS một ngôn ngữ | nguyên văn | — |
| Trang danh mục, trang chính sách | không có ảnh | dữ liệu đủ | đặc tả chữ | Q5-01, 02, 13 |

## 4. Ma trận lỗi

"Lỗi" = `pms-error` khác `NOT_FOUND`, `transport`, `invalid-response`. Log `pms_call` giữ như FE-04 (`invalidPaths`). Không hiển thị `code`, `message`, `requestId`.

| Operation, trang | Kết quả | Khách thấy | HTTP | Chỉ mục |
| --- | --- | --- | --- | --- |
| `site-config` | `NOT_FOUND` hoặc lỗi | gián đoạn toàn trang (FE-03) khi tải tài liệu; khi chuyển trang client-side: khối gián đoạn trong vỏ đã tải (BR5-15) | 200 | `noindex` |
| `room-types`, P1 | rỗng | trạng thái rỗng | 200 | `noindex` |
| `room-types`, P1 | lỗi | gián đoạn trong vỏ | 200 | `noindex` |
| `room-types/{slug}`, P1 | `NOT_FOUND` | bỏ hàng | 200 | `index` |
| `room-types/{slug}`, P1 | lỗi | hàng không mô tả, tiện nghi | 200 | `index` |
| `room-types/{slug}`, P2 | `NOT_FOUND`, slug sai mẫu | không tìm thấy | **404** | `noindex` |
| `room-types/{slug}`, P2 | lỗi | gián đoạn trong vỏ | 200 | `noindex` |
| `room-types`, P2, P4 | lỗi | ẩn phòng khác; About thiếu ảnh | 200 | không đổi |
| `website-content`, P4, P7, P8 | `NOT_FOUND` hoặc lỗi | gián đoạn trong vỏ | 200 | `noindex` |
| `website-content`, P5, P6 | `NOT_FOUND` hoặc lỗi | liên hệ từ `site-config`; ẩn bản đồ, giờ lễ tân | 200 | `noindex` |
| Ảnh | mọi lỗi | khung thay thế (route: `404`, `502`, `503`) | — | — |

## 5. Ngân sách lời gọi và giới hạn tần suất

PMS: **60 lời gọi/phút mỗi địa chỉ khách**, **600/phút toàn website** (`304` vẫn tính). Website chưa chuyển tiếp IP khách, nên mọi khách chung bộ đếm 60 (OPS-2, FE-04 B-4: **đang chặn phát hành**).

Ước tính phía server cho một lượt render, **chưa đo**, chưa gồm tải trước liên kết và ảnh; `N` = số loại phòng công bố:

| Trang | Lời gọi | N = 5 |
| --- | --- | --- |
| P1 | 2 + N | 7 |
| P2 | 3 | 3 |
| P3 | 1 | 1 |
| P4 | 3 | 3 |
| P5, P6, P7, P8 | 2 | 2 |
| P9 | 1 | 1 |
| `sitemap.xml` | 3 | 3 |
| Ảnh chưa cache | +1 mỗi ảnh và bề rộng | P2 với 10 ảnh có thể thêm hơn 10 |

**Tải trước, đo 2026-11-29 trên `734abea`** (production, mock trình diễn; [02 mục 11](02-technical-design.md#11-điều-hướng-client-side-bổ-sung-theo-yêu-cầu-po-2026-11-29)): mở `/` dùng 18 lời gọi, mỗi click menu từ trang chủ thêm 5–6, mở menu di động rồi sang "Phòng" 12. Bản thử tắt tải trước: mở `/` 6 (chưa gồm ảnh chưa cache), click menu 1, về trang chủ 6. Các trang đích khi đó còn là 404, nên số của P1…P9 vẫn phải đo ở G7. **Sau khi triển khai GN** (cùng ngày): mở `/` 9 gồm 3 ảnh chưa cache, `/en` 6, click menu 1, về trang chủ 6, không request tải trước ([02 mục 11.9](02-technical-design.md#119-triển-khai-nhóm-gn-2026-11-29)).

P1 và P2 làm tình trạng chung nặng thêm. FE-05 không xử lý được gốc rễ (IP khách tin cậy thuộc FE-09); giảm nhẹ bằng Q5-17 và phải ghi số đo thật (AC-F5-15). Phương án tắt lời gọi chi tiết ở P1 sẽ mất mô tả và tiện nghi mà Issue #6 yêu cầu.

## 6. Đối chiếu đã thực hiện ở M0

| Kiểm | Kết quả |
| --- | --- |
| Hợp đồng canonical và bản sao ở **cây làm việc** `hotel-system` (so từng byte) | `common`, `site-config`, `room-type-list`, `room-type-detail`, `error-envelope` và fixture đọc tương ứng: **khớp**. `website-content*` không có bản sao phía PMS |
| `website-content` so mã PMS | Trường của `WebsiteContentFields`, `PublicWebsiteContentResponse` khớp schema (GOV-04 đã kiểm với phản hồi thật) |
| Mã PMS đã đọc | `PublicRoomType{,Image}Controller`, `PublicRoomTypeCatalogService`, `PublicRoomTypeImageService`, `PublicRoomTypeMapper`, `RoomTypeWebsiteRules`, `RoomTypeAmenity`, `ImageVariant`, `RoomTypeGalleryService.MAX_IMAGES`, `PublicSiteConfig{Controller,Service,Mapper}`, `PublicWebsiteContent{Controller,Mapper}`, `WebsiteSettingsRules`, `WebsitePublishReadiness`, hai bộ lọc giới hạn tần suất, `application.yml` |
| Sai lệch hợp đồng cho FE-05 | Không thấy |
| Ghi nhận | Cây làm việc `hotel-system` còn thay đổi chưa commit ở tài liệu hợp đồng và bản sao hợp đồng dùng cho test (gồm `common`, `error-envelope`, quote, booking). Mã `src/main` không đổi so `32091c75`. Không đụng tới |
| PMS chạy thật | **Chưa chạy ở M0.** Không gọi API, không đọc cơ sở dữ liệu, không đọc khóa dịch vụ |

## 7. Dữ liệu cần có để kiểm tích hợp

Do nhân viên nhập qua PMS Admin; Claude không ghi dữ liệu. Theo ghi nhận FE-04 (bản công bố cục bộ v3): đã có khẩu hiệu, điểm nổi bật, `aboutText`, `mapUrl`, mô tả 5 loại phòng. **Chưa xác minh:** ảnh gallery từng loại phòng (cover, ≥ 2 ảnh), `privacyText`, `termsText`, `receptionHours`, chính sách hủy, một loại phòng không công bố để kiểm 404. Thiếu mục nào thì ca đó chỉ kiểm bằng mock và được ghi rõ.
