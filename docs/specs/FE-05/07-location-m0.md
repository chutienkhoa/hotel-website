# FE-05 — Trang Vị trí: phân tích và thiết kế M0

**Ngày:** 2026-11-30 · **Trạng thái: PO ACCEPTED / COMPLETED cùng ngày** ([05 mục 14](05-tasks-and-readiness.md#14-nghiệm-thu-vị-trí-và-đồng-bộ-staging-2026-11-30); nội dung dưới là bản phân tích lúc M0) · **PO đã duyệt M0 cùng ngày** (L1 A, L2 A, L3 A, L4 **B**, L5 A, L6 A, L7 A, L8 **B**, L9 A, L10 A, L11 **B**); quyết định đã chốt ở [ADR 029](../../decisions/029-pms-managed-location-page.md), triển khai và kết quả ở [05 mục 13](05-tasks-and-readiness.md#13-vị-trí-quản-lý-ở-pms-2026-11-30). Khác đề xuất bên dưới: thẻ "Vị trí" riêng trong PMS (L4 B, thay mục 5), giữ Nha Trang làm dữ liệu demo (L8 B), không nhận đoạn `<iframe>`. Nguồn: chỉ thị PO "FE-05 – Location"; mockup M12 [`PMS-0034-location-approved.png`](../../designs/mockups/PMS-0034-location-approved.png) (SHA-256 `c56b27e0…bd78bd`, khớp [GOV-05/01](../GOV-05/01-mockup-inventory.md)); [ADR 026](../../decisions/026-pms-managed-hotel-gallery.md), [027](../../decisions/027-photo-banner-standard.md), [028](../../decisions/028-pms-managed-about-page.md); mã website `5fcc029`, mã PMS `70c234f2` (`develop-v2`).

Tài liệu này thay đề xuất P5 và Q5-11 trong [01](01-business-spec.md), [03](03-api-integration.md), [06](06-reconciliation-and-open-questions.md): không còn bỏ "How to Get" và "Nearby Attractions". Các tệp đó cập nhật sau khi PO duyệt (kèm ADR 029).

## 1. Hiện trạng

- `/location` trả 404 trên localhost; menu và footer đã trỏ tới.
- Banner đã có sẵn: slot `location` trong `hero.json` (`focusY` 17, `mobileFocusX` 90).
- PMS "Liên hệ và vị trí" chỉ soạn `mapUrl` và giờ lễ tân (VI/EN); địa chỉ, điện thoại, email lấy từ Hotel Settings (một ngôn ngữ). Không có trường nào cho bản đồ nhúng, đường đi, địa điểm lân cận hay dải cuối trang.
- Dữ liệu đang công bố cục bộ: địa chỉ `02 Nguyen Thi Minh Khai, Lộc Thọ, Nha Trang…`, `mapUrl` là liên kết rút gọn `maps.app.goo.gl` (chưa mở để đối chiếu). Mockup và ảnh assets là **Phú Quốc**.
- Assets đủ cho banner, 2 đường đi (`destination/airport`, `ferry`), 4 địa điểm (`night-market`, `long-beach`, `dinh-cau`, `cable-car`), dải cuối (`rocky-beach`). **Không có ảnh bản đồ.** PNG gốc 2,3–3,3 MB, trong giới hạn tải lên 5 MB.

## 2. Section theo mockup

Số đo quy từ ảnh 1024 × 1536 sang khung 1440 (× 1,406), sai số khoảng ±4 px.

| # | Section | Bố cục desktop (1440) | Tablet 768–1279 | Mobile |
| --- | --- | --- | --- | --- |
| S0 | Header | vỏ chung, mục Vị trí đang chọn | như hiện tại | như hiện tại |
| S1 | Banner | `HeroBanner size="page"`: 394 gồm header (ADR 027; mockup 352) | 304 | 256 |
| S2 | Breadcrumb | Trang chủ › Vị trí, một hàng ≈ 48 | như desktop | chỉ mục cha |
| S3 | Giới thiệu vị trí | eyebrow, tiêu đề, đoạn 2 dòng rộng ≈ 720 | một cột | một cột |
| S4 | Bản đồ + thẻ liên hệ | cột 840 : 425, khe 20, cao ≈ 424, bo góc; thẻ: 3 dòng icon, 2 vạch ngăn, nút "Chỉ đường" rộng hết thẻ | bản đồ trên (cao 360), thẻ dưới | bản đồ cao 280, thẻ dưới |
| S5 | Cách di chuyển | 2 thẻ ≈ 634 × 226, khe 18; ảnh ≈ 191 × 197 bên trái; icon + tiêu đề, mô tả, sơ đồ 3 nút (điểm đi → ô tô kèm thời gian, km → khách sạn) | một cột | ảnh trên chữ |
| S6 | Địa điểm lân cận | tiêu đề trái, "Xem tất cả" phải; 4 thẻ ≈ 314, khe 14; ảnh tỉ lệ 1,94 : 1, nhãn km ở góc dưới trái; tên, mô tả 2 dòng | 2 cột | 1 cột |
| S7 | Dải kêu gọi | cao ≈ 253, tràn ngang; ảnh trái ≈ 53% chuyển mềm sang nền kem; chữ và nút bên phải (gradient có trong mockup) | ảnh trên chữ | ảnh trên chữ |
| S8 | Footer | vỏ chung, không đổi (không icon mạng xã hội, `DV-02`) | | |

**Kiểu chữ và icon** (theo About đã nghiệm thu, nhỏ hơn mockup): banner Oooh Baby theo ADR 027; ngoài banner Reddit Sans. Tiêu đề mục 32 / 30 / 26; tiêu đề thẻ 22 (dưới 1280: 20); chữ thân 15, giãn 1,6; eyebrow 12; nhãn sơ đồ và nhãn km 13; icon chính 32, icon trong sơ đồ 24; nút dùng `buttonClass` sẵn có (cao 48; mockup ≈ 59).

## 3. Ánh xạ dữ liệu

| Thành phần | Nguồn | Trạng thái | Khi thiếu |
| --- | --- | --- | --- |
| Banner: eyebrow, tiêu đề, mô tả | i18n kèm `{hotel}` | mới (chuỗi) | — |
| Ảnh banner | slot instance `location` | **có** | banner nền sáng |
| S3 tiêu đề, mô tả | `location.intro.{title, body}` | **mới** | eyebrow làm tiêu đề mục |
| Bản đồ | `location.mapEmbedUrl` | **mới** | khung trung tính có ghim và nút "Mở bản đồ" (`mapUrl`); không có cả hai thì thẻ liên hệ chiếm cả hàng |
| Ghim địa điểm, km trên bản đồ | không (L1) | không hỗ trợ ở phương án đề xuất | — |
| Địa chỉ, điện thoại, email | `site-config.contact.*` (Hotel Settings) | **có** | bỏ dòng; rỗng cả ba thì bỏ thẻ |
| Nút "Chỉ đường" (S4, S7) | `website-content.content.mapUrl`, lọc bằng `safeMapUrl` | **có** | ẩn nút |
| S5 eyebrow, tiêu đề | i18n kèm `{hotel}` | mới (chuỗi) | — |
| S5 thẻ: loại, tiêu đề, mô tả, tên điểm đi, km, phút, ảnh, mô tả ảnh | `location.routes[]` | **mới** | không thẻ nào thì ẩn mục; sơ đồ cần tên điểm đi và km hoặc phút |
| S5 nút đích | `hotelName` | **có** | — |
| S6 eyebrow, tiêu đề, "Xem tất cả" | i18n kèm `{hotel}` | mới (chuỗi) | "Xem tất cả" chỉ hiện khi > 4 |
| S6 thẻ: ảnh, mô tả ảnh, tên, mô tả, km | `location.attractions[]` | **mới** | không thẻ nào thì ẩn mục; không km thì không nhãn |
| S7 eyebrow, nút | i18n | mới (chuỗi) | — |
| S7 tiêu đề, mô tả, ảnh, mô tả ảnh | `location.closing` | **mới** | ẩn dải khi không có tiêu đề lẫn mô tả; không ảnh thì chữ trên nền dải |

**Không dùng:** `highlights`, `aboutText` (trang chủ), `receptionHours` (M12 không có), ảnh loại phòng. Chữ riêng của khách sạn trong mockup ("Phu Quoc", "island", "resort") không vào mã.

### Chuỗi giao diện đề xuất

| Vị trí | `vi` | `en` |
| --- | --- | --- |
| Banner | Tìm chúng tôi · Vị trí · Dễ dàng tìm đến {hotel} và bắt đầu kỳ nghỉ của bạn. | Find Us · Location · Easily find {hotel} and start your getaway. |
| S3, S4 | Vị trí của chúng tôi · Địa chỉ · Điện thoại · Email · Chỉ đường · Mở bản đồ | Our Location · Address · Phone · Email · Get Directions · Open map |
| S5 | Cách di chuyển · Đường đến {hotel} | Getting Here · How to Get to {hotel} |
| S6 | Địa điểm lân cận · Khám phá quanh {hotel} · Xem tất cả địa điểm · Thu gọn | Nearby Attractions · Explore Around {hotel} · View All Attractions · Show Less |
| S7 | Sẵn sàng ghé thăm? · Chỉ đường | Ready to Visit? · Get Directions |

## 4. Trường PMS mới (đề xuất)

Một tài liệu `location` đi theo Lưu nháp, Bỏ thay đổi, Xuất bản. Chữ có VI và EN (thiếu EN thì dùng bản VI như hiện nay).

| Nhóm | Trường | Giới hạn |
| --- | --- | --- |
| Giới thiệu | tiêu đề · mô tả | 80 · 300 |
| Bản đồ | URL nhúng: chỉ `https://www.google.com/maps/embed?…`, không ngôn ngữ | 2.048 |
| Cách di chuyển (tối đa 4; thêm, xóa, sắp xếp) | loại (Máy bay, Phà, Xe buýt, Tàu hỏa, Khác) · tiêu đề · mô tả · tên điểm đi · khoảng cách km · thời gian từ–đến (phút) · ảnh · mô tả ảnh | 80 · 160 · 30 · 0,1–999,9 · 1–999, đến ≥ từ · 255 |
| Địa điểm lân cận (tối đa 8) | tên · mô tả · khoảng cách km · ảnh · mô tả ảnh | 60 · 120 · 0,1–999,9 · 255 |
| Dải cuối | tiêu đề · mô tả · ảnh · mô tả ảnh | 80 · 200 · 255 |

Mục trong danh sách bắt buộc có tiêu đề hoặc tên tiếng Việt; trường khác tùy chọn; ảnh có mô tả tiếng Việt. Khoảng cách và thời gian do khách sạn nhập; website chỉ định dạng theo locale (`8,6 km`, `≈ 15–20 phút`), không tự tính.

## 5. PMS Admin

Giữ thẻ **Liên hệ và vị trí** (`#ws-contact`), thêm theo thứ tự:

1. Hiện có: điện thoại, email, địa chỉ (chỉ đọc, sửa ở Hotel Settings), liên kết bản đồ, giờ lễ tân.
2. "URL nhúng bản đồ" ngay dưới liên kết bản đồ, kèm hướng dẫn Google Maps → Chia sẻ → Nhúng bản đồ. Chấp nhận dán cả đoạn `<iframe>`; máy chủ chỉ lấy và lưu `src` đã kiểm.
3. "Nội dung trang Vị trí": bốn nhóm thu gọn được (Giới thiệu, Cách di chuyển, Địa điểm lân cận, Lời kêu gọi cuối trang).

Dùng lại mẫu của thẻ Giới thiệu: tab VI/EN, thêm, xóa, sắp xếp ở tab VI, tải ảnh vào kho ảnh website, lỗi theo trường, quyền sửa và xuất bản hiện tại. Không thêm quyền, màn hình hay mục menu.

## 6. Bản đồ và chỉ đường

| Phương án | Giống mockup | Cần | Đánh đổi |
| --- | --- | --- | --- |
| **A (đề xuất)** iframe nhúng Google từ URL "Nhúng bản đồ" | bản đồ thật, phóng to thu nhỏ; chỉ ghim khách sạn | một trường PMS; không API key | trình duyệt khách gọi Google khi mở trang (cookie bên thứ ba); FE-09 thêm `frame-src` |
| B như A, chỉ tải khi khách bấm "Hiện bản đồ" | trước khi bấm là khung trống | như A | riêng tư tốt hơn, khác mockup |
| C ảnh bản đồ tĩnh tải lên PMS | khớp nếu ảnh vẽ đủ ghim | ảnh có quyền dùng (chưa có) | không phóng to; chữ trên ảnh một ngôn ngữ; phải vẽ lại khi đổi |
| D Google Maps JavaScript API, ghim tùy biến | gần nhất | API key, thanh toán, tọa độ từng điểm | script bên thứ ba, nhiều việc nhất |

Phương án A: `iframe` `loading="lazy"`, có `title`, giữ chỗ đúng kích thước. Liên kết chia sẻ trong `mapUrl` không dùng làm nguồn nhúng được (Google chỉ cho nhúng URL dạng `/maps/embed`; chưa thử trên liên kết hiện tại).

**Chỉ đường:** dùng `mapUrl` sẵn có, mở thẻ mới (`noopener noreferrer`, báo cho trình đọc màn hình), cùng nguồn với trang chủ. `tel:`, `mailto:` qua bộ lọc hiện có.

## 7. Hợp đồng, database, tương thích

- **Migration `V103`** (chỉ thêm): cột `location_page JSONB NOT NULL DEFAULT '{}'` và ràng buộc ở `website_content`, `website_publication`. Không sửa hàng, cột hay quyền hiện có.
- **API:** `GET /website-content?locale=&include=location` thêm khối `location`. `include` nhận thêm đúng hai giá trị `location` và `gallery,about,location` (sitemap). Ảnh đọc qua `GET /gallery/images/{imageId}` và route `/media/gallery` sẵn có.
- **Vòng đời ảnh:** ảnh của trang Vị trí phải vào cả danh sách ảnh công khai lẫn danh sách ảnh được giữ; thiếu thì ảnh bị 404 hoặc bị xóa.
- **Lời gọi PMS:** `site-config` + `website-content`; ảnh (tối đa 13) qua giới hạn ảnh 300/phút.
- **Tương thích:** website cũ không gửi giá trị mới nên không đổi. Website mới gặp PMS cũ nhận 400: Vị trí chỉ còn banner, thẻ liên hệ và thông báo gián đoạn; sitemap mất cả Gallery, About. Vì vậy **phát hành PMS trước; hoàn tác thì website trước**.
- Xem trước bản nháp chưa gồm trang này (như Gallery, About).

**Thứ tự triển khai:** (1) backup database PMS cục bộ, thử khôi phục; (2) PMS: migration, mã, test trên bản sao tách biệt; (3) PO khởi động lại PMS; (4) schema, fixture hợp đồng và trang website; (5) nhập, xuất bản dữ liệu demo qua PMS Admin; (6) kiểm `/location`, `/en/location` ở ba bề rộng. Không đụng Staging.

## 8. Trạng thái và SEO

- `site-config` lỗi: khối gián đoạn trong vỏ. `website-content` lỗi hoặc chưa xuất bản: banner, thẻ liên hệ, thông báo gián đoạn.
- Chưa nhập nội dung Vị trí: banner, breadcrumb, S3 (chỉ eyebrow), bản đồ hoặc khung thay thế, thẻ liên hệ. Không có nội dung thay thế.
- Lập chỉ mục và vào sitemap khi có địa chỉ hoặc `mapUrl` và đọc được nội dung công bố. Canonical, hreflang, Open Graph theo mẫu About.
- Điều hướng, khung chờ, `data-header` theo quy tắc AGENTS.

## 9. Câu hỏi cho PO

| ID | Câu hỏi | Đề xuất (A) | Khác |
| --- | --- | --- | --- |
| L1 | Cách hiển thị bản đồ | iframe nhúng, không ghim địa điểm lân cận | B, C, D ở mục 6 |
| L2 | Nguồn URL nhúng | nhân viên dán URL "Nhúng bản đồ" (trường mới) | B: tự dựng từ địa chỉ, không trường mới, dùng tham số Google không cam kết, ghim có thể lệch |
| L3 | Nút "Chỉ đường" | `mapUrl` sẵn có | B: liên kết chỉ đường tạo từ địa chỉ |
| L4 | Vị trí soạn trong PMS | trong thẻ Liên hệ và vị trí, bốn nhóm thu gọn | B: thẻ riêng "Trang Vị trí" sau Giới thiệu |
| L5 | Trường, giới hạn, số mục | theo mục 4 (4 đường đi, 8 địa điểm) | PO sửa số |
| L6 | "Xem tất cả địa điểm" | hiện 4, nhiều hơn thì nút mở rộng tại chỗ; ≤ 4 thì ẩn nút | B: trường liên kết ngoài · C: trang riêng (cần mockup) |
| L7 | Km và thời gian | nhập số, website định dạng | B: chữ tự do VI/EN |
| L8 | Địa chỉ Nha Trang đang công bố khác mockup và ảnh Phú Quốc | đổi địa chỉ và liên kết bản đồ **cục bộ** sang Phú Quốc (PO cung cấp), dùng số km, phút của mockup làm dữ liệu demo | B: giữ Nha Trang, PO cung cấp địa điểm và ảnh Nha Trang · C: giữ địa chỉ, nhập demo Phú Quốc (dữ liệu mâu thuẫn, không khuyến nghị) |
| L9 | Sai khác so với mockup | chấp nhận: banner theo ADR 027, chữ và icon theo About, vỏ chung, ẩn phần chưa nhập, bản đồ theo L1 | PO nêu mục cần giữ |
| L10 | Chuỗi giao diện (mục 3) | duyệt bảng | PO sửa |
| L11 | Cập nhật PMS đang chạy | Claude backup, kiểm khôi phục; PO khởi động lại | B: PO cho phép Claude khởi động lại |

Trước production vẫn cần PO xác nhận quyền dùng ảnh AI và việc ảnh đại diện đúng địa điểm thật.
