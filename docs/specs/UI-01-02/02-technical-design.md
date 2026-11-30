# UI-01, UI-02, UI-03 — Thiết kế kỹ thuật

**Ngày:** 2026-11-29 · **Trạng thái:** đã triển khai theo phương án A, chờ PO nghiệm thu · [Đặc tả](01-business-spec.md) · [API](03-api-integration.md)

Đường dẫn PMS tính từ gốc repo `hotel`; đường dẫn website từ gốc repo này.

## 1. Lựa chọn mô hình dữ liệu

| Phương án | Đánh giá |
| --- | --- |
| **Cột `_en` bên cạnh cột hiện có** (đề xuất) | Đúng kiểu bảng hiện tại, có CHECK, snapshot tự đủ, không cần join, không đụng dữ liệu cũ. Thêm ngôn ngữ thứ ba cần migration mới (chấp nhận: yêu cầu chỉ VI/EN) |
| Cột JSONB `translations` | Ít cột hơn nhưng mất ràng buộc theo trường, validation lặp ở mã |
| Bảng dịch chung (thực thể, trường, locale) | Là translation framework PO yêu cầu tránh; publication phải sao chép nhiều dòng |

Cột hiện có giữ nguyên nghĩa "bản gốc (tiếng Việt)".

## 2. Migration

`V98__website_multilingual_content.sql` (V97 là phiên bản cao nhất trong repo; V59–V61 đã dành riêng; kiểm lại `flyway_schema_history` trước khi tạo tệp). Chỉ thêm cột và CHECK, không `UPDATE`, không đổi cột, trigger hay quyền hiện có. `ALTER TABLE … ADD COLUMN` không kích hoạt trigger append-only.

| Bảng | Cột mới | Giới hạn DB (rộng hơn ứng dụng, theo quy ước V72) |
| --- | --- | --- |
| `website_content`, `website_publication` | `hero_eyebrow`, `hero_eyebrow_en`, `hero_slogan`, `hero_slogan_en` | `VARCHAR(255)`; không `<>`; eyebrow không ký tự điều khiển; slogan cho `\n` |
| | `tagline_en` `VARCHAR(255)`, `about_text_en` `VARCHAR(4000)`, `hero_title_en` `VARCHAR(255)`, `hero_cta_label_en` `VARCHAR(100)`, `reception_hours_en` `VARCHAR(255)`, `privacy_text_en`, `terms_text_en` `TEXT` (≤ 50000) | Như cột gốc |
| | `highlights_en JSONB NOT NULL DEFAULT '[]'` | Mảng; độ dài 0 hoặc bằng `highlights` |
| `website_content`, `website_publication` (UI-03) | `hotel_amenities JSONB NOT NULL DEFAULT '[]'` | Mảng, ≤ 24 |
| `room_type` | `website_name`, `website_name_en` `VARCHAR(128)`; `description_en` (cùng kiểu cột `description`) | Đã trim, không rỗng |
| `cancellation_policy_revision` | `policy_text_en TEXT` | Như `policy_text`, cho `NULL` |

Mã cũ chạy được trên schema mới (cột mới có mặc định hoặc cho `NULL`). Rollback ứng dụng không cần rollback schema.

## 3. Backend PMS

### 3.1 Mô hình và validation

- `WebsiteContent.Draft` thêm `heroEyebrow`, `heroSlogan` và một record `Translation` cho tiếng Anh. `WebsitePublication` sao chép toàn bộ, nên so sánh "có thay đổi chưa xuất bản", fingerprint chống trùng và audit phủ cả trường mới.
- `WebsiteSettingsRules`: hằng `HERO_EYEBROW_MAX = 50`, `HERO_SLOGAN_MAX = 60`, `HERO_SLOGAN_LINES = 2`; mỗi trường EN dùng đúng giới hạn và quy tắc của trường gốc.
- Điểm nổi bật là **cặp theo vị trí**: cả hai trống thì bỏ cặp; EN có mà VI trống thì lỗi; tối đa 6 cặp; `highlights_en` lưu `""` cho mục thiếu và `[]` khi thiếu tất cả.
- `RoomTypeWebsiteRules`: tên website ≤ 128, một dòng; `description_en` dùng quy tắc mô tả (1000). Tên website không cần duy nhất và không tham gia điều kiện xuất bản.
- `CancellationPolicyRules`: `policyTextEn` tùy chọn, ≤ 1000. "Không đổi" (`UNCHANGED`) so cả bản tiếng Anh. `reservation`, quote, tiers, kích hoạt, eligibility: không đổi.
- `requirePublishable` kiểm cả trường mới. `WebsitePublishReadiness` không đổi.
- Audit: thêm tên trường mới vào giá trị cũ/mới và `changed=`; quyền không đổi.
- Form cũ không gửi trường mới (`POST /website-settings/cancellation-policy` của BE-04) lưu `NULL`.

### 3.2 Đọc công khai

Một lớp thuần `common/localization` (hoặc đặt cạnh mapper công khai, theo `architecture.md`) giải fallback: `resolve(base, en, locale)` trả giá trị và cờ fallback. Mapper công khai dùng nó; service đọc không đổi nguồn (snapshot đã xuất bản, đọc sống loại phòng, preview theo token). Không `locale` thì đi đúng đường cũ và DTO cũ. Chi tiết trường và `ETag`: [03](03-api-integration.md).

### 3.3 Tiện ích khách sạn (UI-03)

| Phương án lưu | Đánh giá |
| --- | --- |
| **JSON `hotel_amenities` trong bản nháp và snapshot** (chọn) | Cùng cách với `highlights`: một transaction, một phiên bản, snapshot tự đủ, so sánh "chưa xuất bản" và audit có sẵn |
| Hai bảng con cho nháp và snapshot | Thêm khóa, sao chép dòng, trigger; không có nhu cầu truy vấn riêng từng mục |
| Dùng `room_type_amenity` | Khác nghiệp vụ: chỉ khóa, thuộc loại phòng, đọc sống |

Phần tử: `{icon, title, titleEn, description, descriptionEn, visible}`; thứ tự mảng là thứ tự hiển thị. Danh mục `HotelAmenityIcon` ở `common`, thêm khóa là đổi mã, không migration (như `RoomTypeAmenity`, không dùng chung enum): `BEACH`, `MOTORBIKE`, `BICYCLE`, `CAR`, `WIFI`, `BREAKFAST`, `RESTAURANT`, `BAR`, `GARDEN`, `POOL`, `SPA`, `GYM`, `PARKING`, `AIRPORT_TRANSFER`, `SHUTTLE`, `LAUNDRY`, `RECEPTION`, `FAMILY`, `PET`, `LOCATION`. Public mapper bỏ mục tắt, giải locale. Icon SVG lấy từ Lucide (ISC), cùng bộ website đang dùng.

## 4. Giao diện PMS Admin (ML-Q04)

Thành phần dùng chung: bộ chuyển **Tiếng Việt | English** (tablist, bàn phím, `aria-selected`), huy hiệu "Thiếu N" trên tab English, theo kiểu tab đã có ở màn Email Templates. Cả hai ngôn ngữ cùng nằm trong một form; không có JavaScript thì hiện cả hai, có nhãn.

```text
Website Settings → Nội dung
┌ [ Tiếng Việt ] [ English · Thiếu 4 ]                 [Lưu bản nháp] [Xuất bản] ┐
├ Thông tin chung · Giao diện                (trường không dịch, luôn hiện)      ┤
├ Trang chủ      Eyebrow ____            ← tab English: ô tiếng Anh,            ┤
│                Tiêu đề ____               dưới mỗi ô: "Tiếng Việt: …"         │
│                Slogan  ____ (2 dòng)      và "Chưa có bản tiếng Anh"          │
│                CTA, Điểm nổi bật (thêm/xóa chỉ ở tab Tiếng Việt)              │
├ Liên hệ & vị trí   Giờ lễ tân (dịch) · Bản đồ (không dịch)                    ┤
└ Chính sách     Privacy, Terms (thiếu EN: nói rõ website sẽ báo cho khách)     ┘

Loại phòng → Website                    Chính sách hủy → Bản mới
┌ [Tiếng Việt] [English · Thiếu 1] ┐    ┌ [Điền từ bản đang áp dụng]               ┐
│ Tên hiển thị trên website ____   │    │ 1. Loại   2. Điều kiện   (không dịch)    │
│   (trống = tên PMS)              │    │ 3. Điều khoản [Tiếng Việt] [English]     │
│ Mô tả công khai ____             │    │    Điều khoản * / Terms (không bắt buộc) │
│ Slug, tiện nghi, ảnh: như cũ     │    └ Lịch sử: hiện cả hai bản                ┘
└ Khung xem trước theo tab         ┘
```

- UI-03: card mới **Tiện ích khách sạn** sau card Trang chủ, có mục trong menu trang. Mỗi dòng: icon (danh sách chọn kèm hình), tên, mô tả, công tắc hiển thị, lên, xuống, xóa. Thêm, xóa, sắp xếp, icon và công tắc ở tab Tiếng Việt; tab English chỉ nhập bản dịch, hiện bản gốc bên dưới.
- Triển khai (M2): ở Website Settings bộ chuyển nằm **dưới menu trang** trong cột bám theo khi cuộn (màn rộng); màn hẹp lặp bộ chuyển ở đầu mỗi card có trường dịch, cùng một trạng thái. Không đặt thanh riêng phía trên vì làm card đầu lệch khỏi menu (bố cục đã duyệt).
- Tiêu đề trang, bố cục card, nút Lưu/Xuất bản, cảnh báo "chưa lưu" giữ nguyên; đổi tab không mất dữ liệu đang gõ.
- Lỗi server ở tab đang ẩn: mở tab đó, đưa focus vào ô lỗi, đánh dấu tab.
- "Điền từ bản đang áp dụng": chỉ điền form phía trình duyệt từ revision đang hiện, vẫn phải Lưu và Kích hoạt. Nút "Add the conditions to the text" chỉ tác động ô tiếng Việt.
- Xem [mockup tương tác](#7-tệp-xem-trước-tạm).
- Tệp: `templates/website-settings/content.html`, `templates/room/room-type-website.html`, `templates/common/cancellation-policy.html`, JS và CSS cùng miền, `messages.properties`, `messages_vi.properties`; phần chuyển tab đặt ở `static/js/common/`. Theo `responsive-design.md`, không đổi CSS dùng chung ngoài thành phần mới.

## 5. Website

### 5.1 Xử lý đa ngôn ngữ dùng chung

- Adapter `lib/pms`: năm thao tác đọc nội dung nhận `locale: AppLocale` **bắt buộc**; khóa kho `ETag` và `cache()` của React gồm locale.
- `loadSite(locale)`, `loadHome(site, locale)`, `loadRoomHighlights(locale)`; layout và metadata truyền locale của segment. Chuyển ngôn ngữ vẫn là `next/link` của nhóm GN: segment đổi, server dựng lại, không tải lại tài liệu.
- Mô-đun mới `features/localization/`: kiểu `Localization`, hàm `fallbackLang(localization, field, pageLocale)` trả `'vi'` khi cần, và khối `LegalFallbackNotice` (chữ ở `messages/{vi,en}.json`). FE-05 dùng cho ba trang chính sách; task này chưa dựng trang đó.
- View model mang `lang?` bên cạnh chữ; template chỉ gắn `lang`, không tự quyết fallback. Footer (`tagline`) và thẻ phòng cũng vậy.
- Website không giữ bản dịch nội dung khách sạn.

### 5.2 Hero

- `HeroContent` thêm `eyebrow?`, `slogan?`; `HomeView` truyền vào `HeroBanner` (đã có `eyebrow`, thêm `slogan`). Không truyền thì không có phần tử, DOM và CSS như hiện nay.
- Vị trí trong khối chữ: eyebrow → H1 → mô tả → slogan; thanh tìm phòng ở dưới như cũ. Slogan giữ xuống dòng của người nhập.
- Giữ [ADR 022](../../decisions/022-homepage-banner-header-and-overlay.md): khối chữ cách header ít nhất 80 px từ 1280, chữ dài làm banner cao thêm; lớp tối cục bộ co theo khối chữ mở rộng cho slogan theo cùng cơ chế với mô tả. Không đổi gradient header, đường cong chuyển hay mép ảnh. Eyebrow vì vậy nằm thấp hơn mockup (ML-D3: ước tính khoảng 24 px, đo thực tế khoảng 25–31 px ở 1440).

Điều chỉnh khi triển khai (chỉ có tác dụng khi có Eyebrow hoặc Slogan):

- Từ 1280: tiêu đề cách eyebrow 6 px, đệm đáy khối 8 px; có slogan thì khối chữ nằm sát trên thanh tìm phòng. Đủ cả hai với chữ ngắn, banner vẫn cao 572 px, thanh tìm phòng ở y = 448 như M01.
- Chữ Slogan xoay 5° có đầu phải nhô lên 8,7% chiều rộng chữ, nên phần chữ chừa lề trên theo tỷ lệ chiều rộng (8,8%) thay cho đệm cố định.
- Dưới 1280: có eyebrow thì khối chữ đệm trên 16 px để lớp tối riêng của eyebrow bắt đầu sau đoạn chuyển dưới header.
- Lớp tối riêng sau hai đoạn chữ trắng kem dùng token `--ds-hero-scrim-cream` (0,26); lớp sau mô tả giữ 0,22. Mức 0,22 chỉ cho 4,28–4,34:1 trên ảnh trắng giả lập.

Số đo lấy từ mockup 1024 px, quy về 1440 (hệ số 1,406); là mốc khởi đầu, chỉnh khi so trên trình duyệt:

| Thành phần | Mockup quy về 1440 |
| --- | --- |
| Eyebrow | cỡ 14, giãn 0,42em (đã có ở FE-03), rộng khoảng 264 cho 20 ký tự, màu `--ds-on-image-eyebrow` |
| Slogan | cỡ khoảng 28–30 desktop, 26 tablet, 24 mobile; hai dòng cách nhau khoảng 31; nghiêng khoảng −5°; màu kem `--ds-on-image-eyebrow` |
| Gạch chân | rộng khoảng 80, dày 2, nghiêng cùng chữ, lệch trái, cách dòng dưới khoảng 8 |

### 5.3 Phông Slogan (ML-D2)

**Đề xuất: Oooh Baby 400** (Robert Leuschke, SIL OFL 1.1, Google Fonts; subset `vietnamese`, `latin-ext`, `latin`; ba tệp woff2 khoảng 6, 18 và 20 KB). So trực quan khoảng 28 phông có bộ chữ Việt với vùng Slogan cắt từ mockup: Oooh Baby trùng nhất về nét mảnh đều, độ nghiêng, dạng chữ G, S, B, D và mức nối chữ. Dancing Script và Birthstone đứng sau (nét đậm hơn, nối liền hơn). **Caveat không có subset tiếng Việt** nên loại. Allura mảnh và trang trọng hơn mockup.

- Đặt ở `templates/modern-tropical/fonts/` kèm `OFL-ooohbaby.txt`, ghi nguồn và SHA-256 vào `README.md`; `next/font/local`, `preload: false` (chỉ tải khi có Slogan).
- Token mới `--ds-font-script`, chỉ class của Slogan dùng; test hiện hành "mọi phần tử dùng phông menu" thêm đúng một ngoại lệ này.
- Không thêm dependency.

### 5.4 Khối About (UI-03)

`Amenity` thành `{icon, title, titleLang?, description?, descriptionLang?}`; `toHomeContent` lấy `content.amenities` 6 mục đầu. `StorySection` luôn đặt eyebrow, heading, đoạn, CTA trong một khối ở cột giữa; `AmenityGrid` ở cột phải, icon theo khóa (`lucide-react` 1.81.0 đã cài: waves, motorbike, bike, car, wifi, coffee, utensils, martini, leaf, waves-ladder, flower-2, dumbbell, square-parking, plane, bus, washing-machine, concierge-bell, baby, paw-print, map-pin), khóa lạ dùng `sparkles`. Số đo quy từ mockup về 1440: cột lưới khoảng 204, hai hàng cách khoảng 143, icon khoảng 40, nét 1,4. Ảnh cọ, gradient, token màu và phông không đổi.

### 5.5 Icon và mô tả của Highlight (bổ sung khi nghiệm thu, 2026-11-29)

PO yêu cầu mỗi điểm nổi bật có icon, tiêu đề và mô tả ngắn VI/EN như mockup (thay phần `DV-22` "một icon chung"). PMS: V99 thêm cột `highlight_details` (JSON, chỉ thêm) ở bản nháp và bản công bố, một mục `{icon, description, descriptionEn}` cho mỗi highlight; dữ liệu cũ giữ nguyên. Admin nhập ngay trên từng dòng highlight; icon dùng chung danh sách tiện ích (thêm `BED`); mô tả tối đa 80 ký tự. API bản địa hóa thêm `highlightDetails[]`. Website: chưa chọn icon thì dùng chiếc lá, chưa có mô tả thì chỉ có tiêu đề.

## 6. Tài liệu sau khi PO nghiệm thu

ADR mới cho nội dung đa ngôn ngữ và fallback; ADR sửa đổi ADR 021 (ngoại lệ phông Slogan); `00-approved-baseline.md` (Q-01 "nội dung PMS nguyên văn" được thay); `build-template`; `client-specs.md`; quy tắc frontend; hợp đồng PMS-0034 (đi cùng lượt sửa schema ở M1).

## 7. Tệp xem trước tạm

Ngoài repo, thư mục tạm của phiên (có thể bị dọn khi khởi động lại), dữ liệu giả lập:

- `/private/tmp/claude-501/-Users-khoact-Documents-code-AI-hotel-website/35c47ed1-3b04-4e67-8030-22b052f99aaa/scratchpad/m0/admin-multilingual-mockup.html`
- `/private/tmp/claude-501/-Users-khoact-Documents-code-AI-hotel-website/35c47ed1-3b04-4e67-8030-22b052f99aaa/scratchpad/m0/slogan-font-compare.html` (cần mạng để tải ba phông so sánh)
