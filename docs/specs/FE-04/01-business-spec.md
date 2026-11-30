# FE-04 — Đặc tả nghiệp vụ: Trang chủ và hạ tầng SEO

**Ngày:** 2026-11-28 · **Người soạn:** Claude Code · **Issue:** `hotel-website#5` (FE-04), cha `hotel-system#30` · **Phụ thuộc:** FE-02, FE-03 (đã nghiệm thu), Cổng 2 của GOV-05 ([chấp nhận 2026-11-28](../GOV-05/09-gate-2-acceptance-record.md))
**Trạng thái:** M0 và Cổng 2 **được PO chấp nhận 2026-11-28** kèm quyết định Q4-01…Q4-12 ([06 mục 1](06-reconciliation-and-open-questions.md#1-quyết-định-po-2026-11-28)). Đã triển khai cục bộ, chờ PO nghiệm thu ([05](05-tasks-and-readiness.md)).
**Căn cứ mã:** `hotel-website` `develop` `3e9cf9c` cộng 3 tệp FE-03 chưa commit · PMS (`hotel`, chỉ đọc) `develop-v2` `32091c75`.

Bộ tài liệu: **01** (đặc tả, section) · [02](02-technical-design.md) (thiết kế kỹ thuật) · [03](03-api-integration.md) (API và dữ liệu) · [04](04-test-plan.md) (kiểm thử và kết quả) · [05](05-tasks-and-readiness.md) (task, bàn giao) · [06](06-reconciliation-and-open-questions.md) (quyết định, backlog, giới hạn).

## 1. Nguồn

| Mã | Nguồn |
| --- | --- |
| M01 | [`PMS-0034-homepage-approved.png`](../../designs/mockups/PMS-0034-homepage-approved.png), 1024×1536, SHA-256 `f5bfa7a63575e304c86a3f8c3ee0230b49d17c72b74fde9fe45589a76eab8f36`; đã mở và so trực tiếp |
| S1 | Issue `hotel-website#5` (đọc 2026-11-28, không bình luận, không sửa) |
| S2 | [client-specs](../client-specs.md) mục 1.1, 3, 9; [ADR 019](../../decisions/019-website-visual-baseline-and-staged-mockup-gates.md), [ADR 020](../../decisions/020-hotel-gallery-from-instance-config.md); ADR 001, 002, 003, 017 |
| S3 | [GOV-05/02 mục 9](../GOV-05/02-business-and-contract-reconciliation.md#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác), [GOV-05/06](../GOV-05/06-gate-1-design-specification.md) |
| S4 | [Baseline frontend](../frontend/00-approved-baseline.md), [lộ trình](../frontend/01-implementation-roadmap.md), [FE-02](../FE-02/01-business-spec.md), [FE-03](../FE-03/01-business-spec.md) |
| S5 | [Hợp đồng canonical](../../development/contracts/public-api-v1/README.md); mã PMS `WebsiteSettingsRules`, `PublicSiteConfig*`, `PublicRoomType*` |

## 2. Mục tiêu và phạm vi

Trang chủ giới thiệu khách sạn bằng nội dung đã công bố, dẫn khách tới phòng và liên hệ (AC-01, AC-20, WEB-01), cộng hạ tầng SEO đúng canonical origin của instance.

| Trong phạm vi FE-04 | Ngoài phạm vi (task chủ) |
| --- | --- |
| Các khối nội dung của M01 giữa header và footer | Danh mục, chi tiết phòng, trang Gallery, About, Location, Contact, chính sách (FE-05) |
| Thanh tìm phòng **chỉ phần trình bày** (Q4-06) | Tìm phòng, phòng trống, báo giá (FE-06); đặt phòng (FE-07); Manage Booking (FE-08) |
| Metadata, canonical, hreflang, Open Graph, sitemap, robots, noindex | Trang xem trước nội dung nháp (chưa có chủ, FE-02 PO-5) |
| Route ảnh phòng cùng origin (Q4-11, chuyển từ FE-05) | IP khách tin cậy, CSP, kiểm origin, gia cố route ảnh (FE-09); triển khai và ảnh instance (FE-11) |
| Trạng thái loading, thiếu dữ liệu, PMS lỗi, ảnh lỗi | Thay đổi PMS, hợp đồng, mockup, ảnh gốc; header và footer của FE-03; JSON-LD, analytics |

## 3. Phân loại dữ liệu

| Loại | Nội dung dùng ở trang chủ |
| --- | --- |
| **PMS, động** | `site-config`: `hotelName`, `tagline`, `template`, `bookingEnabled`, `contact.{phone,email,address}` · `website-content.content`: `heroTitle`, `aboutText`, `highlights[]`, `mapUrl` · `room-types`: `slug`, `name`, `capacity`, `coverImage` · `room-types/{slug}`: `description` · byte ảnh phòng |
| **Cấu hình instance** (không qua REST) | `CANONICAL_ORIGIN`; `public/instance/hero/` (banner `home`, ảnh khối vị trí `home-location`, `DV-16`); `public/instance/gallery/` (Hotel Gallery, ADR 020) |
| **Ảnh tĩnh của template** | `public/images/modern-tropical/decoration/palms-home.webp`; biểu tượng cọ, favicon `src/app/icon.svg` |
| **i18n `vi`/`en`** | Eyebrow, tiêu đề mục, nhãn CTA và ô tìm phòng, thông báo trạng thái. Không tên, địa danh, giá hay lời quảng cáo riêng |
| **Không được backend hỗ trợ** | Giá "From …", tiêu đề phụ và icon riêng của điểm nổi bật, tiện nghi cấp khách sạn, trải nghiệm, địa điểm tham quan, câu mô tả vị trí, chữ viết tay, logo, favicon từ PMS, mạng xã hội, bản dịch nội dung PMS ([06 mục 3](06-reconciliation-and-open-questions.md#3-nội-dung-mockup-chưa-được-hỗ-trợ)) |

Nội dung PMS chỉ có một bộ ngôn ngữ: `/` và `/en` hiển thị nguyên văn, chỉ chuỗi giao diện đổi.

## 4. Quy tắc nghiệp vụ

| ID | Quy tắc | Nguồn |
| --- | --- | --- |
| BR-01 | Không hardcode tên khách sạn, giá, địa chỉ, liên hệ, chính sách, dữ liệu mockup hay đường dẫn ảnh riêng của khách sạn. Ảnh phòng chỉ từ PMS; Hotel Gallery từ cấu hình instance | client-specs 3.2; ADR 020 |
| BR-02 | Phần tùy chọn không có dữ liệu hợp lệ thì **ẩn**, không chèn nội dung mẫu | client-specs 3.1 mục 7 |
| BR-03 | PMS lỗi: bản đã lưu chỉ dùng khi PMS xác nhận `304`; không phục vụ bản cũ; ngược lại tạm gián đoạn. Không hiển thị mã hay thông điệp nội bộ | PO-4 (FE-02) |
| BR-04 | Không tính, ước hay suy giá, tồn phòng, tiện nghi từ dữ liệu khác (kể cả không dùng `highlights` còn dư làm tiện nghi) | ADR 003, 017; Q4-04 |
| BR-05 | Trình duyệt không gọi PMS; ảnh phòng đi qua route cùng origin | ADR 008; hợp đồng PMS 3.2 |
| BR-06 | Không chức năng giả: thanh tìm phòng bị vô hiệu và nói rõ chưa khả dụng | Q4-06 |
| BR-07 | Thứ tự phòng theo PMS; thứ tự ảnh gallery theo tệp mô tả | AC-03; ADR 020 |
| BR-08 | Mọi trang `noindex` mặc định; chỉ trang công khai có dữ liệu hợp lệ được lập chỉ mục | AC-01, 20 |
| BR-09 | Đặt phòng trực tuyến chưa được kích hoạt trước khi các chức năng cần thiết hoàn thành; không phát hành khi trang đích bắt buộc chưa có | Q4-07 |

## 5. Từng section

Số đo quy về khung 1440. Dãy ký tự vô nghĩa phía trên "More Than a Stay" trong M01 là lỗi ảnh, không dựng.

### S1 — Hero banner

- Dữ liệu: H1 = `heroTitle`; mô tả = `tagline` (trống ⇒ ẩn). Eyebrow "A peaceful escape in" và chữ viết tay ẩn (`DV-03`, Q4-09). `heroCtaLabel` chưa dùng.
- Ảnh: slot instance `home`; không có thì banner nền sáng, chữ tối.
- Cỡ tiêu đề theo số ký tự ở 1440 / 768 / 390: đến 18: 84 / 56 / 40; 19–24: 64 / 56 / 40; 25–48: 56 / 44 / 32; trên 48: 44 / 36 / 28. Từ 1280, khối chữ cách header ít nhất 80 px, chữ dài làm banner cao thêm ([ADR 022](../../decisions/022-homepage-banner-header-and-overlay.md)).
- Chữ: một phông của thanh menu cho toàn trang, không serif ([ADR 021](../../decisions/021-single-menu-font.md)).
- Tương phản (2026-11-29): tiêu đề ≥ 3:1, mô tả ≥ 4,5:1, bằng lớp tối cục bộ co theo khối chữ ([02 mục 4](02-technical-design.md#4-trình-bày)); không viền chữ hay quầng sáng. Giới hạn còn lại ở [06 mục 6](06-reconciliation-and-open-questions.md#6-giới-hạn-và-rủi-ro-khác).
- Header trên banner (phương án B, PO quyết định giữ 2026-11-29): gradient kem đậm nhất 14% ở mép trên, trong suốt hẳn ở 16 px dưới header; không nhòe, `text-shadow` hay quầng sáng. Tương phản chữ header chưa đạt ở một số mục: backlog B-9.
- Mép ảnh giữ nguyên bản (ADR 021).
- AC: một H1; không chữ nào của mockup xuất hiện nếu PMS không trả.

### S2 — Thanh tìm phòng (trình bày)

- Đúng vị trí và bố cục M01: Check-in, Check-out, Guests, nút "Search Rooms"; rộng 1093, đỉnh ≈ 448.
- Mọi ô và nút `disabled` (kiểu vô hiệu của design system); ô hiện chữ gợi ý trung tính, không ngày hay số khách mẫu; không `<form>`, không điều hướng, không gọi PMS.
- Dòng trạng thái trong panel: "Đặt phòng trực tuyến chưa khả dụng." / "Online booking is not available yet.", gắn `aria-describedby`.
- Luôn hiển thị khi trang chủ có dữ liệu. FE-06 thay bằng thanh hoạt động.
- Responsive: ≥ 1280 một hàng; 768–1279 ba ô một hàng, nút một hàng; < 768 hai ô ngày một hàng, khách và nút mỗi thứ một hàng; luôn nằm dưới chữ, không che chữ.

### S3 — Điểm nổi bật

- `highlights[]`, tối đa **4 mục đầu** (`DV-22`); chuỗi làm tiêu đề, không dòng phụ, một icon lá trang trí. Mục thứ 5, 6 không hiển thị ở trang chủ.
- 0 mục ⇒ ẩn dải; 1–3 mục chia đều, căn giữa. Dưới 1280: 2 cột (3 mục: 3 cột từ 768).
- Các mục cùng hàng căn theo mép trên: icon và dòng chữ đầu thẳng hàng dù mục khác dài nhiều dòng (PO, 2026-11-29).

### S4 — Phòng nổi bật

- 3 loại phòng đầu theo thứ tự PMS: ảnh cover, sức chứa, tên, một dòng `description` (`DV-21`; trống ⇒ bỏ dòng), hàng cuối "Xem chi tiết" thay giá (`DV-20`).
- Thẻ → `/rooms/{slug}`; "Xem tất cả phòng" → `/rooms` (trang FE-05, Q4-07; không tải trước).
- Rê chuột bất kỳ đâu trên thẻ (gồm nút tròn): con trỏ tay, thân đổi nền kem, nút tròn đổi xanh, mũi tên nhích 2px; không phóng to, không thêm bóng, không xê dịch bố cục; focus bàn phím giữ nguyên (PO, 2026-11-29).
- Responsive 3 / 2 / 1 cột. Rỗng ⇒ ẩn mục; lỗi danh sách ⇒ tiêu đề và thông báo ngắn; chi tiết một phòng lỗi ⇒ thẻ không mô tả; phòng vừa ngừng công bố ⇒ bỏ thẻ; thiếu hoặc lỗi ảnh ⇒ khung thay thế.

### S5 — Giới thiệu và tiện nghi

- Eyebrow, H2 từ i18n; đoạn văn = `aboutText` nguyên văn, giữ xuống dòng; nút → `/about`; nền cọ `palms-home` trang trí.
- Lưới tiện nghi: component nhận số mục tùy ý, **chưa có nguồn dữ liệu nên không dựng** (`DV-23`, Q4-04; backlog PMS Hotel Amenities).
- Bố cục khi không có tiện nghi (điều chỉnh theo Q4-04): cột tiêu đề ở ≈ 395, đoạn văn và nút ở cột phải ≈ 830 (chỗ của lưới), căn giữa theo chiều dọc. Khi có tiện nghi: tiêu đề, đoạn văn, nút ở cột giữa, lưới ở cột phải như M01.
- Dưới 1280: dải ảnh phía trên, chữ dưới. Không `aboutText` và không tiện nghi ⇒ ẩn cả dải.

### S6 — Dải ảnh "A Look Around"

- 4 ảnh đầu của Hotel Gallery instance (`DV-24`, ADR 020); `alt` theo ngôn ngữ từ tệp mô tả.
- Không ảnh ⇒ ẩn mục; 1–3 ảnh giữ bề rộng ô, căn trái. 4 cột chia đều từ 1280, dưới đó 2 × 2.
- "Xem thêm ảnh" → `/gallery` (FE-05). Ảnh không bấm được.

### S7 — Vị trí

- Địa chỉ = `contact.address`; "Chỉ đường" = `mapUrl` chỉ khi là `https` không kèm thông tin đăng nhập, mở tab mới (`noopener noreferrer`, báo cho trình đọc màn hình).
- Tiêu đề trung tính "Tìm đến chúng tôi" / "Find Your Way to Us"; không câu mô tả (`DV-25`); không điện thoại, email (đúng M01).
- Ảnh: slot instance `home-location`; không có thì khối chữ chiếm cả hàng. Không địa chỉ và không `mapUrl` ⇒ ẩn khối.

### S0, S8 — Header và footer

Giữ nguyên FE-03. Menu tới trang chưa dựng hiện trang "không tìm thấy". "Đặt phòng" theo `bookingEnabled` của PMS; vận hành đặt `false` cho tới khi có FE-07 (BR-09).

## 6. Responsive và trạng thái (đặc tả chữ được duyệt, Q4-01)

Theo [GOV-05/06 mục 11](../GOV-05/06-gate-1-design-specification.md#11-responsive-thích-ứng-từ-desktop-không-thiết-kế-mới): giữ màu, phông, bo góc, thứ tự mục; chỉ đổi sắp xếp. Lề 72 / 32 / 16; không cuộn ngang 320–1440. Hành vi từng khối ở mục 5.

Trạng thái trang: đang tải (khung chờ đúng hình); phần phòng stream sau banner; không đọc được `site-config` ⇒ trang tạm gián đoạn (FE-03); không đọc được `website-content` ⇒ tạm gián đoạn **trong vỏ**, `noindex`, nút "Thử lại"; cả hai vẫn HTTP 200 (Q4-10, backlog 503).

## 7. Tiêu chí nghiệm thu

| ID | Tiêu chí | Truy vết |
| --- | --- | --- |
| AC-F4-01 | Trang chủ đủ S1–S7 đúng thứ tự, khớp M01 ở 1440; sai khác là `DV` đã duyệt hoặc được nêu để PO nghiệm thu | ADR 019 |
| AC-F4-02 | Nội dung khách sạn chỉ từ PMS hoặc cấu hình instance; không chuỗi mockup trong mã sản phẩm | BR-01 |
| AC-F4-03 | Trạng thái thiếu dữ liệu ở mục 5 đúng, gồm `website-content.sparse` | AC-20 |
| AC-F4-04 | PMS lỗi, quá hạn, sai schema, `429`, chưa công bố: đúng [ma trận lỗi](03-api-integration.md#4-ma-trận-lỗi); không lộ nội bộ; không bản cũ | AC-20, PO-4 |
| AC-F4-05 | Ảnh phòng chỉ qua route cùng origin; ảnh lỗi hiện khung thay thế; khóa dịch vụ không tới trình duyệt | BR-05 |
| AC-F4-06 | CTA đúng đích đã duyệt; thanh tìm phòng bị vô hiệu, có thông báo, không điều hướng | BR-06, Q4-06, Q4-07 |
| AC-F4-07 | `<head>` có title, description, canonical, hreflang `vi`/`en`/`x-default`, Open Graph; URL theo `CANONICAL_ORIGIN` | AC-01 |
| AC-F4-08 | `sitemap.xml` chỉ URL công khai đang tồn tại; `robots.txt` trỏ sitemap đúng origin | AC-01, 20 |
| AC-F4-09 | `noindex`: tạm gián đoạn, không tìm thấy, tiền tố giao dịch; trang chủ có dữ liệu được lập chỉ mục | client-specs 9 |
| AC-F4-10 | `vi`, `en` đủ khóa, `lang` đúng; nội dung PMS nguyên văn | FE-01 |
| AC-F4-11 | 320, 390, 768, 1440: không cuộn ngang, không chồng chữ, kể cả chuỗi dài tối đa và không khoảng trắng | AC-21 |
| AC-F4-12 | Bàn phím theo thứ tự nhìn thấy; focus rõ; một H1; `alt` đúng; chữ ≥ AA. **Chưa đạt** phần chữ header trên ảnh ([06, B-9](06-reconciliation-and-open-questions.md#4-backlog)) | AC-21 |
| AC-F4-13 | Đã so M01 trên bản build chạy thật; ảnh tạm đã xóa; tóm tắt chữ | Quy tắc frontend |
| AC-F4-14 | Kiểm tra FE-01…FE-03 đạt; không thêm dependency | Regression |
| AC-F4-15 | Có localhost với dữ liệu giả lập để PO xem | Chỉ thị FE-04 |
