# FE-05 — Trang Liên hệ: phân tích và thiết kế M0

**Ngày:** 2026-11-30 · **Trạng thái: PO đã quyết C1…C17 cùng ngày** ("FE-05 Contact – M0 Decisions & Implementation"); quyết định cuối ở [ADR 030](../../decisions/030-pms-managed-contact-page.md). Khác đề xuất dưới đây: thẻ PMS tên **"Liên hệ"** và có **công tắc bật/tắt biểu mẫu** (mặc định tắt); bốn mục hỗ trợ khách do khách sạn nhập (không viết sẵn cam kết); C12 ẩn giờ lễ tân khi chưa nhập; C13 dùng bản cắt của ảnh hồ bơi; C15 Claude được khởi động lại PMS Local; C16 chỉ gửi thử vào SMTP giả hoặc môi trường email test; C17 giữ nguyên Staging. Phần còn lại là bản phân tích lúc M0 (chưa có mã, chưa đổi dữ liệu). Nguồn: chỉ thị PO "FE-05 – Close Location & Start Contact M0"; mockup M13 [`PMS-0034-contact-approved.png`](../../designs/mockups/PMS-0034-contact-approved.png) (1199 × 1312, SHA-256 `3f54d57f…2bbb2`, khớp [FE-05/05 mục 4](05-tasks-and-readiness.md#4-hồ-sơ-design-gate-3)); [ADR 011](../../decisions/011-transactional-email-outbox.md), [027](../../decisions/027-photo-banner-standard.md), [028](../../decisions/028-pms-managed-about-page.md), [029](../../decisions/029-pms-managed-location-page.md); [bảo mật](../../security/README.md); mã website `develop` `f67d890`, PMS `develop-v2` `09da7026` (chỉ đọc).

Tài liệu này thay đề xuất P6, Q5-12 và sai khác V5-09 trong [01](01-business-spec.md), [03](03-api-integration.md), [06](06-reconciliation-and-open-questions.md): theo chỉ thị mới, **không bỏ** form và dải bốn mục. Các tệp đó cập nhật sau khi PO duyệt (kèm ADR mới).

## Tóm tắt

- Mockup có **form liên hệ** và **dải bốn mục**; **không có bản đồ, không có nút chỉ đường**.
- Đủ ảnh theo mockup. Ảnh hồ bơi sẵn có bị bo góc trắng nằm trong tệp (mục 3).
- Dùng lại được: liên hệ từ Hotel Settings, giờ lễ tân, `mapUrl`, kho ảnh website, VI/EN, Lưu nháp/Xuất bản, outbox email của PMS.
- Chưa có: nội dung riêng của trang Liên hệ và thao tác nhận lời nhắn. Đề xuất một migration (`V104`), một khối đọc `include=contact` và một thao tác `POST /contact-inquiries` gửi email tới khách sạn; **không** bảng lời nhắn, không CRM.
- Hiện tại `/contact`, `/en/contact` trả 404; menu và footer đã trỏ tới.

## 1. Section theo mockup

Số đo quy từ ảnh 1199 px sang khung 1440 (× 1,201), sai số khoảng ±4 px.

| # | Section | Desktop ≥ 1280 (số ở 1440) | Tablet 768–1279 | Mobile |
| --- | --- | --- | --- | --- |
| S0 | Header | vỏ chung, mục Liên hệ đang chọn | như hiện tại | như hiện tại |
| S1 | Banner | `HeroBanner size="page"`: 394 gồm header (ADR 027; mockup ≈ 380); eyebrow, tiêu đề, mô tả hai dòng bên trái | 304 | 256 |
| S2 | Breadcrumb | Trang chủ › Liên hệ, hàng ≈ 59 | như desktop | chỉ mục cha |
| S3a | Cột trái: giới thiệu | rộng ≈ 526; eyebrow, tiêu đề, đoạn 2 dòng | một cột | một cột |
| S3b | Cột trái: bốn dòng liên hệ | icon ≈ 32 (địa chỉ, điện thoại, email, giờ lễ tân), tiêu đề trên giá trị, bước dòng ≈ 64, không đường kẻ | một cột | một cột |
| S3c | Cột trái: ảnh hồ bơi | 526 × 241 (2,19 : 1), bo ≈ 12 | dưới form, rộng hết cột | dưới form |
| S4 | Thẻ form (cột phải) | cách cột trái ≈ 52; ≈ 690 × 670, đệm 50, bo 12, viền mảnh, bóng nhẹ. Tiêu đề, mô tả; Họ tên và Email một hàng (khe ≈ 29, ô cao ≈ 46); Chủ đề (danh sách chọn); Nội dung (≈ 166, kéo cao được); nút rộng hết thẻ cao ≈ 55, icon máy bay giấy | dưới S3b; Họ tên và Email một hàng | các ô xếp dọc |
| S5 | Dải bốn mục | nền sáng hơn, tràn ngang, cao ≈ 201; bốn cột căn giữa, ba vạch dọc ≈ 77; icon ≈ 44 (tai nghe, tia sét, lịch, chữ i), tiêu đề đậm, một dòng mô tả | 2 × 2 | 1 cột |
| S6 | Footer | vỏ chung, không đổi (mockup có icon mạng xã hội: không dùng, `DV-02`) | | |

Thứ tự dưới 1280: S3a → S3b → form → ảnh → dải. Mockup không có tablet, mobile; đây là đề xuất (C14).

**Kiểu chữ và icon** (theo About, Location đã nghiệm thu; nhỏ hơn mockup): banner Oooh Baby theo ADR 027, ngoài banner Reddit Sans. Eyebrow 12; tiêu đề cột trái 32 / 30 / 26 (mockup ≈ 50); tiêu đề form 26 / 24 / 22 (mockup ≈ 42); tiêu đề dòng liên hệ và mục dải 22 (dưới 1280: 20) như thẻ liên hệ Location; chữ thân 15, giãn 1,6; nhãn trường 15 đậm, chữ trong ô 16; icon dòng liên hệ và dải 32; nút `buttonClass` cỡ `lg` (48).

**Thành phần dùng lại:** `HeroBanner`, `PageBannerSkeleton`, `Breadcrumb`, `SectionHeading` (`about`), `TextField`, `SelectField`, `TextareaField`, `ErrorSummary`, `Button`, `Notice`, `phoneHref`/`mailHref`, `ExternalLink` và khung ảnh của Location (chuyển lên dùng chung, hình thức Location không đổi). Mới: view Liên hệ, form (Client Component đầu tiên gửi dữ liệu), dải bốn mục. Không thêm thư viện.

## 2. Ánh xạ dữ liệu

| Thành phần | Nguồn | Trạng thái | Khi thiếu |
| --- | --- | --- | --- |
| Chữ banner | i18n kèm `{hotel}` | chuỗi mới | — |
| Ảnh banner | slot instance `contact` | **có** (cần bỏ `headerWash`, ADR 027) | banner nền sáng |
| S3a eyebrow | i18n | chuỗi mới | — |
| S3a tiêu đề, đoạn | `contact.intro.{title, body}` | **mới** | eyebrow làm tiêu đề mục |
| Địa chỉ, điện thoại, email | `site-config.contact.*` (Hotel Settings, một ngôn ngữ) | **có**; local đã nhập đủ | bỏ dòng |
| Liên kết của địa chỉ | `website-content.content.mapUrl`, lọc `safeMapUrl` | **có** (C11) | địa chỉ là chữ thường |
| Giờ lễ tân | `content.receptionHours` (PMS "Liên hệ và vị trí", VI/EN, ≤ 100) | **có trường, local chưa nhập** (bản công bố v14) | bỏ dòng |
| Ảnh cột trái, mô tả ảnh | `contact.image` | **mới** | bỏ ảnh |
| Chữ của form, lựa chọn chủ đề, thông báo | i18n | chuỗi mới | — |
| Trạng thái nhận lời nhắn | `contact.inquiryAvailable` (PMS tính khi đọc, không nhập) | **mới** | thẻ thay thế (C7) |
| Dải bốn mục | `contact.features[]` | **mới** | mục trống bị ẩn; không mục nào thì ẩn dải |
| Footer | như hiện tại | **có** | — |
| URL nhúng bản đồ của Location | **không dùng**: M13 không có bản đồ | — | — |

Không dùng `aboutText`, `highlights`, dữ liệu Giới thiệu hay Vị trí khác. Chữ riêng của khách sạn trong mockup không vào mã.

## 3. Image assets

| Ảnh | Tệp sẵn có | Kết quả |
| --- | --- | --- |
| Banner | [`hero/contact.webp`](../../../public/images/modern-tropical/hero/contact.webp) 2170 × 725; slot `contact` đã khai (`mobileFocusX` 85); PNG gốc 2,4 MB | khớp mockup. Tỉ lệ 2,99, khung 1440 là 3,65: cắt dọc, chỉnh `focusY` khi triển khai |
| Ảnh cột trái | [`resort/pool-contact.webp`](../../../public/images/modern-tropical/resort/pool-contact.webp) 1858 × 846 (2,196, đúng khung); PNG gốc 3,4 MB (dưới mức tải lên 5 MB) | khớp mockup, **có góc bo trắng nằm trong ảnh** ở hai góc dưới (≈ 40 px, cả PNG gốc). CSS bo 12 chỉ che được khi ảnh rộng ≤ ≈ 550 px; rộng hơn (tablet) sẽ lộ. Nếu dùng: xuất bản sao đã cắt, không sửa ảnh gốc |
| Logo cọ | thành phần template | có |
| Icon (ghim, điện thoại, phong bì, đồng hồ, máy bay giấy, mũi tên chọn, tai nghe, tia sét, lịch, chữ i) | `lucide-react` đã cài | đủ, không cần tệp |

**Không thiếu ảnh theo mockup.** Ảnh đều do AI tạo theo cảnh mẫu; nếu muốn ảnh thật của khách sạn cho cột trái thì PO cần cung cấp (C13).

## 4. Quản lý nội dung trên PMS (đề xuất)

Thẻ mới **"Trang Liên hệ"** ở Cài đặt website, sau "Vị trí", trước "Liên hệ và vị trí". VI/EN, đi theo Lưu nháp, Bỏ thay đổi, Xuất bản; quyền sửa và xuất bản hiện tại; không thêm quyền hay mục menu.

| Nhóm | Trường | Giới hạn |
| --- | --- | --- |
| Giới thiệu | tiêu đề · mô tả | 80 · 300 |
| Ảnh | ảnh · mô tả ảnh | JPG/PNG ≤ 5 MB · 255; ảnh đã chọn cần mô tả tiếng Việt |
| Dải bốn mục | đúng bốn vị trí: icon (danh sách cố định: tai nghe, tia sét, lịch, thông tin và các icon sẵn có) · tiêu đề · mô tả | 40 · 80 |

- Không trùng cấu hình: điện thoại, email, địa chỉ sửa ở Hotel Settings; `mapUrl`, giờ lễ tân ở thẻ "Liên hệ và vị trí". Thẻ mới chỉ có dòng dẫn tới hai nơi đó.
- Không có ô nhập email nhận lời nhắn (C2) hay công tắc bật form.
- Dùng lại mẫu thẻ Giới thiệu, Vị trí: tab ngôn ngữ, tải ảnh (`website-photo-field.js`), lỗi theo trường, vòng đời ảnh. Ảnh phải vào cả danh sách ảnh công khai lẫn danh sách ảnh được giữ.

## 5. Form liên hệ

### 5.1 Trường và kiểm tra

| Trường | Bắt buộc | Quy tắc đề xuất |
| --- | --- | --- |
| Họ và tên | có | 1–200 ký tự sau khi cắt khoảng trắng, một dòng |
| Email | có | quy tắc email sẵn có của PMS (`GuestContactRules`), ≤ 254 |
| Chủ đề | có | một mã: `BOOKING` (Đặt phòng), `ROOMS` (Phòng và tiện nghi), `EXISTING_BOOKING` (Đặt phòng đã có), `DIRECTIONS` (Đường đi và gợi ý địa phương), `OTHER` (Khác) |
| Nội dung | có | 10–2.000 ký tự, nhiều dòng, văn bản thường |

Website kiểm ở form (lỗi cạnh trường và `ErrorSummary`) và kiểm lại ở server; PMS kiểm lần cuối, từ chối trường lạ.

### 5.2 Luồng gửi

```text
Trình duyệt ─POST /api/contact─▶ Next.js (Route Handler) ─POST /api/public/v1/contact-inquiries─▶ PMS
                                                                       └─ ghi outbox_event ─▶ SMTP ─▶ email khách sạn
```

1. Route Handler: chỉ `POST` JSON, kiểm `Origin` theo host đã cấu hình, giới hạn 16 KB, kiểm schema, chống spam, `Cache-Control: no-store`.
2. PMS ghi một dòng outbox rồi trả `202 {"status":"ACCEPTED"}`. Dispatcher sẵn có gửi và thử lại (8 lần, ≈ 19 giờ).
3. **Nơi nhận và quản lý:** hộp thư ở email của Hotel Settings. Tiêu đề `[Website] <chủ đề> – <tên>`; thân gồm tên, email, chủ đề, ngôn ngữ trang, thời điểm, nội dung; **Reply-To là email khách** để nhân viên bấm Trả lời. PMS không có danh sách hay trạng thái xử lý.
4. Không gửi email tự động cho khách (tránh bị lợi dụng gửi thư tới địa chỉ bất kỳ).

### 5.3 Dùng lại outbox email

| Đã có | Phải thêm |
| --- | --- |
| Bảng `outbox_event`, thử lại, khóa chống trùng, nhật ký không PII, ẩn danh nội dung sau 30 ngày, chuyển mọi thư về địa chỉ override ở Local/Staging | loại sự kiện liên hệ và mẫu VI; nới quy tắc payload (hiện **cấm văn bản tự do** và bắt buộc mã đặt phòng); `Reply-To` theo từng thư (hiện một giá trị chung); loại mẫu này khỏi trình sửa mẫu email |

Khi khách sạn **chưa** nhận được lời nhắn (mail hoặc scheduler tắt, hoặc chưa có email khách sạn): PMS trả `503 CONTACT_UNAVAILABLE` và `inquiryAvailable=false`; website không hiện form gửi được. **Không bao giờ báo thành công khi chưa ghi vào outbox đang hoạt động.**

### 5.4 Chống spam và gửi trùng

| Lớp | Đề xuất |
| --- | --- |
| Gửi trùng | nút khóa khi đang gửi; form tạo `submissionId` (UUID), khóa outbox `CONTACT_INQUIRY:<id>`; gửi lại cùng nội dung giữ id, sửa nội dung thì id mới |
| Bot | ô ẩn (honeypot) và thời gian điền tối thiểu 3 giây; bị chặn thì **báo lỗi kèm điện thoại, email**, không giả thành công |
| Website | tối đa 5 lời nhắn/phút cho cả instance |
| PMS | tối đa 20 lời nhắn/giờ cho cả khách sạn (đếm trên outbox, giữ qua khởi động lại) |
| Không làm | CAPTCHA; giới hạn theo IP khách (website chưa chuyển tiếp IP tin cậy: OPS-2, FE-09) |

Hạn chế: chưa giới hạn được theo từng khách, nên kẻ spam có thể làm đầy hạn mức chung; khi đó khách thật được hướng sang điện thoại, email. Lời gọi gửi dùng chung bộ đếm 60 lời gọi/phút của website, vì vậy hạn mức phía website là bắt buộc.

### 5.5 Trạng thái và thông báo

| Trạng thái | Khách thấy (`vi` / `en`) |
| --- | --- |
| Đang gửi | nút bận, các ô khóa |
| Thành công (`202`) | **Đã nhận lời nhắn của bạn** · Khách sạn sẽ trả lời qua email bạn đã nhập. · [Gửi lời nhắn khác] / **We've received your message** · The hotel will reply to the email address you entered. · [Send another message] |
| Lỗi trường (`400`) | lỗi cạnh trường, giữ dữ liệu |
| Quá nhiều (`429`) | Hiện nhận quá nhiều lời nhắn. Vui lòng thử lại sau ít phút, hoặc gọi, gửi email cho khách sạn. / Too many messages right now. Please try again in a few minutes, or call or email the hotel. |
| Chưa nhận được (`503`) | Biểu mẫu tạm thời không nhận được lời nhắn. Vui lòng gọi hoặc gửi email cho khách sạn. / The form can't take messages right now. Please call or email the hotel. |
| Chưa rõ (timeout, mất mạng, `5xx` khác) | Chưa xác nhận được khách sạn đã nhận lời nhắn. Bạn có thể bấm gửi lại; sẽ không tạo lời nhắn thứ hai. / We couldn't confirm that your message was received. You can send it again; it won't create a second message. |

Thành công nghĩa là PMS đã nhận và xếp hàng email, không phải email đã tới hộp thư; thông báo không hứa thời hạn trả lời. SMTP vẫn có thể (hiếm) gửi lặp một thư. Thư thất bại sau mọi lần thử chỉ hiện trong nhật ký vận hành (`OUTBOX_EVENT_FAILED`), nội dung còn 30 ngày trong database, **không có màn hình đọc lại**.

Dữ liệu khách: không vào URL, log, analytics, bộ nhớ trình duyệt; nút gửi chỉ bật sau khi JavaScript sẵn sàng, tắt JavaScript thì hiện điện thoại, email. Ngoài PMS, nội dung còn nằm ở dịch vụ SMTP và hộp thư khách sạn.

## 6. Database, API, cấu hình

| Phần | Thay đổi |
| --- | --- |
| Database | `V104` (chỉ thêm): cột `contact_page JSONB NOT NULL DEFAULT '{}'` và ràng buộc ở `website_content`, `website_publication`. Lời nhắn dùng `outbox_event`, không bảng mới |
| API đọc | `GET /website-content?locale=&include=contact` thêm khối `contact`: `intro`, `image`, `features[]`, `inquiryAvailable`. `include` chỉ nhận thêm giá trị `contact` |
| API ghi | `POST /contact-inquiries`: `submissionId`, `locale`, `fullName`, `email`, `subject`, `message`. Trả `202`; lỗi `400`, `413`, `429`, `503 CONTACT_UNAVAILABLE` (mã lỗi mới), `500` |
| Hợp đồng | schema, fixture, negative control, kiểu sinh, adapter, PMS giả lập |
| Website | route `/contact`, `/api/contact`; `features/contact`; template `contact`; chuỗi VI/EN; SEO, sitemap (khi có ít nhất một kênh liên hệ, dùng `site-config`); sửa test đang coi `/contact` là trang chưa dựng; bỏ `headerWash` của `contact` trong cấu hình instance |
| Cấu hình | không biến mới. PMS cần `HOTEL_MAIL_ENABLED`, `HOTEL_SCHEDULING_ENABLED`, SMTP; Local và Staging bắt buộc địa chỉ override |

**Trạng thái, SEO:** `site-config` lỗi: khối gián đoạn trong vỏ. `website-content` lỗi hoặc chưa xuất bản: banner, thông tin liên hệ, thẻ thay thế và thông báo; `noindex`. Hai lời gọi PMS khi mở trang. Canonical, hreflang, Open Graph, `data-header` và điều hướng theo mẫu About, Location.

**Tương thích:** website cũ không đổi. Website mới gặp PMS cũ nhận `400` cho `include=contact`: **phát hành PMS trước, hoàn tác website trước**. Xem trước bản nháp chưa gồm trang này.

**Hiện trạng mail:** `.env` cục bộ bật mail và scheduler, đã khai SMTP và override; `outbox_event` đang trống. **Chưa xác minh** tiến trình PMS đang chạy gửi được thư; cấu hình mail Staging chưa kiểm.

**Thứ tự triển khai sau khi duyệt:** (1) backup database local, thử khôi phục; (2) PMS: migration, mã, test với SMTP giả trên bản sao tách biệt; (3) PO khởi động lại PMS; (4) hợp đồng và website; (5) nhập, xuất bản demo qua PMS Admin; (6) gửi thử tới địa chỉ override khi PO cho phép; (7) kiểm `/contact`, `/en/contact` ở ba bề rộng. Không đụng Staging.

**Việc để lại:** FE-09 (giới hạn theo IP khách sau OPS-2, kiểm origin và kích thước dùng chung, CSP); chính sách riêng tư (trang chưa dựng) nêu việc nhận lời nhắn; FE-11 (mail production, bỏ override, theo dõi thư thất bại).

## 7. Khác biệt so với mockup

| # | Khác biệt | Lý do |
| --- | --- | --- |
| 1 | Banner 394 thay vì ≈ 380, chữ viết tay, không `headerWash` | ADR 027 |
| 2 | Phông Reddit Sans; tiêu đề nhỏ hơn rõ (32 so với ≈ 50, 26 so với ≈ 42); icon dải 32 so với ≈ 44; nút 48 so với ≈ 55; ô nhập 44 so với ≈ 46 | ADR 021, 028; chỉ thị PO theo About, Location |
| 3 | Lề theo khung chung (72 ở 1440, mockup ≈ 89); hai cột giữ tỉ lệ 526 : 690 | đồng nhất website |
| 4 | Footer không icon mạng xã hội | `DV-02`, vỏ chung |
| 5 | Chữ và liên hệ lấy từ PMS và `{hotel}`; địa chỉ chỉ một ngôn ngữ; giờ lễ tân là chữ khách sạn nhập; dòng, ảnh, mục thiếu dữ liệu thì ẩn | không hardcode |
| 6 | Lựa chọn chủ đề (mockup không cho thấy) | C3 |
| 7 | Trạng thái lỗi, đang gửi, thành công, không nhận được; dòng quyền riêng tư dưới nút | mockup không có (C7, C8) |
| 8 | Địa chỉ bấm được, hình thức không đổi | C11 |
| 9 | Bố cục tablet, mobile bằng chữ | mockup chỉ có desktop |
| 10 | Câu "trả lời trong 24 giờ" chỉ hiện khi khách sạn tự nhập | C10 |

Không section nào bị bỏ hay gộp. Ngoại lệ duy nhất về nội dung là icon mạng xã hội đã có quyết định trước.

### Chuỗi giao diện đề xuất (ngoài các thông báo ở 5.5)

| Vị trí | `vi` | `en` |
| --- | --- | --- |
| Banner | Liên lạc · Liên hệ · Chúng tôi sẵn sàng giúp bạn chuẩn bị kỳ nghỉ tuyệt vời tại {hotel}. | Get in Touch · Contact · We're here to help you plan a wonderful stay at {hotel}. |
| Cột trái | Liên hệ với chúng tôi · Địa chỉ · Điện thoại · Email · Giờ lễ tân | Contact Us · Address · Phone · Email · Reception Hours |
| Form | Gửi lời nhắn cho chúng tôi · Điền thông tin bên dưới, chúng tôi sẽ phản hồi sớm nhất có thể. | Send Us an Inquiry · Fill in the form below and we'll get back to you as soon as possible. |
| Nhãn / gợi ý | Họ và tên / Họ và tên của bạn · Email / Địa chỉ email của bạn · Chủ đề / Chọn chủ đề · Nội dung / Bạn cần hỗ trợ điều gì? | Full Name / Your full name · Email / Your email address · Subject / Select a subject · Message / Tell us what you need… |
| Chủ đề | tên ở 5.1 | Booking · Rooms and facilities · My existing booking · Directions and local tips · Other |
| Nút | Gửi lời nhắn | Send Inquiry |
| Quyền riêng tư | Thông tin bạn gửi chỉ được dùng để phản hồi liên hệ này. | Your details are used only to reply to this inquiry. |
| Thẻ thay thế | Liên hệ trực tiếp · Gọi điện · Gửi email | Contact Us Directly · Call · Send email |

## 8. Câu hỏi cho PO

| ID | Câu hỏi | Đề xuất (A) | Khác |
| --- | --- | --- | --- |
| C1 | Xử lý form | email tới khách sạn qua outbox PMS, không lưu hộp thư trong PMS (5.2) | B: A kèm danh sách lời nhắn chỉ đọc trong PMS (thêm bảng, màn hình, quyền) · C: không form, thẻ gọi/email · D: dịch vụ form bên ngoài (không khuyến nghị: gửi dữ liệu khách ra ngoài) |
| C2 | Email nhận | email ở Hotel Settings | B: trường riêng "Email nhận lời nhắn" |
| C3 | Chủ đề | năm mục cố định ở 5.1 | B: khách sạn tự quản lý danh sách · PO sửa danh sách |
| C4 | Trường, giới hạn | theo 5.1, không thêm số điện thoại | B: thêm số điện thoại tùy chọn (khác mockup) |
| C5 | Chống spam, hạn mức | theo 5.4: 5/phút, 20/giờ, không CAPTCHA | B: thêm Cloudflare Turnstile (dịch vụ ngoài, khóa, CSP) · PO sửa số |
| C6 | Email xác nhận cho khách | không | B: có (rủi ro bị lợi dụng) |
| C7 | Khi chưa nhận được lời nhắn | cùng vị trí là thẻ "Liên hệ trực tiếp" với nút gọi, email | B: vẫn hiện form, báo lỗi khi gửi · C: bỏ cột phải |
| C8 | Quyền riêng tư | một dòng ghi chú; thêm liên kết khi trang chính sách được dựng. PO và khách sạn xác nhận yêu cầu pháp lý | B: ô đồng ý bắt buộc · C: không ghi |
| C9 | Soạn nội dung trong PMS | thẻ "Trang Liên hệ" với trường, giới hạn ở mục 4 | B: gộp vào "Liên hệ và vị trí" · C: không thêm trường (chữ cố định, ảnh instance, dải chữ cố định) |
| C10 | Nội dung demo của dải bốn mục | chữ mockup, riêng mục 2 là "Phản hồi nhanh · Chúng tôi trả lời sớm nhất có thể" | B: đúng chữ mockup, PO xác nhận khách sạn cam kết 24 giờ. Với cả hai: PO xác nhận khách sạn nhận hỗ trợ thay đổi đặt phòng qua liên hệ (website không tự đổi đặt phòng) |
| C11 | Địa chỉ và bản đồ | không thêm bản đồ; địa chỉ là liên kết mở `mapUrl`, hình thức không đổi | B: chữ thường · C: thêm bản đồ hoặc nút chỉ đường (khác mockup) |
| C12 | Giờ lễ tân | PO cung cấp VI và EN, nhập vào trường sẵn có | B: chưa nhập, ẩn dòng |
| C13 | Ảnh cột trái (demo) | PO cung cấp ảnh thật của khách sạn, như đã làm ở Location | B: dùng `pool-contact` đã cắt góc trắng |
| C14 | Khác biệt mockup, bố cục tablet/mobile, chuỗi (mục 1, 7, 5.5) | chấp nhận | PO nêu mục cần sửa |
| C15 | Cập nhật PMS đang chạy | Claude backup, kiểm khôi phục; PO khởi động lại | B: PO cho phép Claude khởi động lại |
| C16 | Gửi email thử | PO cho phép tối đa hai thư dữ liệu giả từ Local tới địa chỉ override | B: chỉ SMTP giả; khi đó chức năng gửi chưa được coi là nghiệm thu thực tế |
| C17 | Phát sinh từ đồng bộ Location, ảnh hưởng cả trang Liên hệ: Staging đang có địa chỉ khác Local, chưa đặt `mapUrl` ([FE-05/05 mục 14](05-tasks-and-readiness.md#14-nghiệm-thu-vị-trí-và-đồng-bộ-staging-2026-11-30)). Địa chỉ nào đúng? | PO xác nhận và tự cập nhật trên Staging trước khi phát hành website (không thuộc M0, Claude không sửa) | B: giao Claude cập nhật bằng chỉ thị riêng |
