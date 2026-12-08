# WEB-I18N-01 — M1: Audit và đặc tả kiến trúc đa ngôn ngữ

Ngày: 2026-12-07 (Asia/Tokyo). Trạng thái: **M1 đã chốt (PO-1 đến PO-10, Q1–Q4 và các quyết định còn lại ngày 2026-12-07). M2 đã triển khai local, chờ PO review**; chi tiết thực tế ở [tài liệu M2](03-m2-implementation-and-api-contract.md). Chưa bắt đầu M3.

Issue: [chutienkhoa/hotel-system#189](https://github.com/chutienkhoa/hotel-system/issues/189), “WEB-I18N-01 — Website multilingual expansion (Chinese, Japanese, Korean)”. Đã đọc toàn bộ issue và danh sách comment (0 comment tại lúc audit). Kế hoạch và tiêu chí kiểm tra: [02-milestone-plan-and-po-decisions.md](02-milestone-plan-and-po-decisions.md).

## 1. Phạm vi, căn cứ và gate

Mở rộng Website từ VI/EN thành `vi`, `en`, `ja`, `zh-CN` (Trung giản thể), `ko`; gồm UI, nội dung động từ PMS, booking, Manage Booking, thanh toán/VietQR, lỗi, Turnstile, SEO và email nghiệp vụ. PMS Admin vẫn chỉ có giao diện VI/EN, nhưng cho nhập/xem trước nội dung của cả năm ngôn ngữ. Không dịch tự động khi khách truy cập, không đa tiền tệ, không Trung phồn thể, không thay đổi giá, tồn phòng, timezone, nghiệp vụ hay bảo mật.

**Gate FE-09 (đã giải quyết 2026-12-07):** PO xác nhận phạm vi phát triển FE-09 đã hoàn thành và cho phép bắt đầu M2. Các commercial gate và hạng mục NOT VERIFIED của FE-09 **không** được coi là PASS.

| Nguồn local | Nhánh | Revision đã audit |
| --- | --- | --- |
| `/Users/khoact/Documents/code/AI/hotel` | `develop-v2` | `1aaeac1901ce4289efa405226381f3d8eb6a0631` |
| `/Users/khoact/Documents/code/AI/hotel-website` | `develop` | `c9cbbcd23b2c3621519592c69136b4110bd75262` |

Audit là đọc source, schema, migration và tài liệu; không truy cập DB, không khởi động/restart dịch vụ, không kiểm môi trường LOCAL đang chạy, STAGING hoặc PRODUCTION. Các kết luận dưới đây về hành vi là kết luận từ mã, không phải kết quả nghiệm thu runtime. Không dùng trạng thái từ cuộc hội thoại cũ thay bằng chứng local.

Căn cứ: `AGENTS.md` của cả hai repo; PMS `docs/requirements/technical-spec-v1.md`, `docs/coding-rules/architecture.md`, `docs/coding-rules/database-standards.md`; Website `docs/specs/client-specs.md`, `docs/coding-rules/client-architecture.md`, `docs/coding-rules/frontend.md`, `docs/development/workflow.md`, ADR 023/031 và các hợp đồng Public API hiện có. Mục ghi **PO-n** là quyết định đã duyệt (bảng ở [tài liệu kế hoạch](02-milestone-plan-and-po-decisions.md#1-quyết-định-po)); phần còn lại là thiết kế đề xuất, chốt chi tiết contract và DDL ở M2. Business spec và ADR chưa được sửa.

## 2. Audit hiện trạng VI/EN

### 2.1 Routing, UI và SEO

| Thành phần | Bằng chứng trong `hotel-website` | Hiện trạng / khoảng thiếu |
| --- | --- | --- |
| Locale router | `src/i18n/routing.ts`, `request.ts`, `messages.ts`, `src/proxy.ts` | `vi/en`; VI không prefix, EN `/en`; `localeDetection:false`, `localeCookie:false`. Host guard và legacy Manage redirect đi trước i18n. Cần mở allowlist mà giữ thứ tự guard. |
| UI message | `messages/vi.json`, `messages/en.json`, `src/i18n/messages.ts` | Mỗi bộ có **832 khóa lá**, không lệch tên khóa theo kiểm tra tĩnh. Chưa đánh giá chất lượng dịch. Thiếu khóa EN hiện fallback VI bằng merge; chưa có EN ở giữa cho CJK. |
| Bộ đổi ngôn ngữ | `src/templates/modern-tropical/LanguageSwitcher.tsx`, `navigation.ts` | Nhãn, ngôn ngữ hiện tại và footer order hardcode VI/EN. `localeHref` giữ pathname/query; không giữ fragment. Dùng `next/link`, `prefetch=false` theo quyết định hiện có. |
| Font | `src/templates/modern-tropical/fonts.ts`, `fonts/README.md` | Local Reddit Sans cho body/heading, Oooh Baby cho ngoại lệ chữ viết tay; subset Latin/VI, chưa có font CJK đóng gói. Không được mặc nhiên coi font hệ thống là kết quả CJK đã nghiệm thu. |
| Metadata | `src/features/seo/metadata.ts`, `public-routes.ts` | Canonical theo cấu hình origin; hreflang sinh từ routing; OpenGraph locale chỉ VI/EN. Header riêng tư sinh từ locale list. |
| Sitemap | `src/app/sitemap.ts`, `src/features/content/load-content.ts` | Đọc điều kiện nội dung bằng VI rồi nhân URL cho mọi locale; chưa có readiness theo ngôn ngữ. `robots.ts` không chặn crawler đọc trang noindex. |
| Giao dịch | `public-routes.ts`, `src/app/[locale]/layout.tsx` | Booking/Manage nằm ngoài sitemap, mặc định noindex; Manage có no-referrer. Phải bao phủ thêm cả ba prefix mới và lỗi/redirect. |

Ô đồng ý ở bước review hiện đã bao gồm Chính sách hủy, Điều khoản đặt phòng và Quyền riêng tư (và điều kiện cọc khi phải cọc); chi tiết ở mục 6.1.

17 nhóm message hiện có: shell, states, ui, booking, home, content, amenities, rooms, gallery, about, location, contact, policies, search, manageBooking, payment, antiBot. Ba bộ mới tương đương khoảng 2.496 mục dịch tại baseline này, chưa tính nội dung PMS và email. Khóa có thể tăng trong implementation.

### 2.2 Nội dung động và PMS Admin

| Nguồn | Bằng chứng PMS (`hotel`) | Hiện trạng / yêu cầu M2 |
| --- | --- | --- |
| Locale và fallback | `common/ContentLocale.java`, `LocalizedTexts.java`; `controller/common/PublicContentLocales.java` | Chỉ nhận chính xác `vi/en`; thiếu/locale lạ/rỗng/lặp khi có tham số bị 400. Không truyền locale giữ hợp đồng cũ. EN fallback VI từng trường; `fallbackFields` chỉ nêu đường dẫn, không nêu ngôn ngữ nguồn. |
| Website draft/publication | `entity/common/WebsiteContent.java`, `WebsitePublication.java`; `mapper/common/PublicWebsiteContentMapper.java` | Scalar VI + trường EN; một số khối là JSONB. Xuất bản snapshot cả nội dung. Cần mở rộng cả ghi nháp, validation, copy publication, preview và mapper. Không đọc draft trong public request. |
| Hero, giới thiệu ngắn, giờ lễ tân, highlights, tiện ích khách sạn | `LocalizedWebsiteContentFields.java`, mapper trên; V98/V99 | Các title/description/eyebrow/slogan/CTA và trường văn bản tương ứng cần bản CJK. Icon, thứ tự, mã và số không dịch. |
| Gallery, About, Location, Contact | `entity/common/WebsiteGallery.java`, `WebsiteAbout.java`, `WebsiteLocation.java`, `WebsiteContactPage.java` | Các record có cặp trường VI/EN, gồm alt text; include và giới hạn số mục đã có. Cần giữ bản dịch đi cùng đúng mục khi reorder/xóa và publication. |
| Phòng | `mapper/room/PublicRoomTypeMapper.java`; room DTO/repository; V98/V100 | Name, description, detailDescription, bedType, view có VI/EN. **Ngoại lệ tên phòng hiện tại:** EN thiếu tên website dùng tên vận hành PMS, không dùng websiteName VI. Danh sách phòng chỉ có localization.locale, thiếu metadata từng item. |
| Ảnh phòng | `PublicRoomTypeMapper.image` | Alt text ảnh phòng còn một ngôn ngữ (ADR 023 gọi backlog ML-B1). Đề xuất đưa vào #189 vì nằm trong SEO/accessibility của năm locale; cần PO xác nhận phạm vi. |
| Nhận diện/liên hệ | `mapper/common/PublicSiteConfigMapper.java` | hotelName, địa chỉ, phone/email hiện lấy trực tiếp nguồn nhận diện, không qua resolver dịch. Đề xuất giữ tên thương hiệu, địa chỉ chính thức, số điện thoại/email nguyên bản; chỉ dịch nhãn/hướng dẫn. Nếu cần tên/địa chỉ hiển thị bằng CJK phải PO mở rộng rõ, không dịch dữ liệu ngân hàng hay tên pháp lý. |
| Dịch vụ/tiện nghi | Website message amenities + khối nội dung PMS | Dịch nhãn enum/code ở UI; dịch title/description do PMS quản lý tại nguồn. Chưa thấy hợp đồng catalog dịch vụ public riêng để mở rộng. Không tự tạo một module dịch vụ/endpoint mới. |

Đường dẫn trong cột bằng chứng tương đối với `src/main/java/com/pms/hotel/` nếu không ghi khác. Migration ở `src/main/resources/db/migration/`.

ADR 023 hiện quy định VI là bản gốc, EN có thể bỏ trống, fallback theo từng trường và đánh dấu `lang="vi"`. Frontend `src/features/localization/content.ts` và `LegalFallbackNotice.tsx` chỉ biểu diễn VI; không thể đánh dấu một trường CJK đang fallback EN. M1 đề xuất mở rộng metadata, không chỉ thêm enum locale.

### 2.3 Booking, locale, điều khoản và thanh toán

| Khu vực | Bằng chứng | Kết luận |
| --- | --- | --- |
| Locale frontend | Website `features/booking/api.ts`, `checkout-api.ts`, `checkout-model.ts`, `view-model.ts`; `lib/pms/result.ts` | Nhiều union/Zod schema vẫn VI/EN, không chỉ routing. Contact có allowlist riêng ở `features/contact/submit.ts`. |
| Đổi ngôn ngữ | Website `features/booking/flow/store.ts`, `flow/reducer.ts` | Store trong bộ nhớ giữ guest/basket qua navigation; đổi locale làm mất quote hiện tại, xóa consent và về editing nếu đang review; giữ lần gửi chưa rõ và dữ kiện trung lập. “Không mất trạng thái” cần hiểu là giữ thông tin/attempt, **không giữ consent cho văn bản khác**. |
| Locale tới PMS | Website `features/booking/submit.ts:toRequest`; PMS `dto/booking/request/PublicBookingSubmitRequest.java`, `service/booking/PublicBookingService.java` | Locale có ở request browser → Website để trình bày, nhưng không được chuyển trong booking payload PMS. Reservation chưa có field lưu locale theo kiểm tra entity. Đây là phần việc mới, không phải đã triển khai. |
| Quote/điều khoản hủy | Website `features/booking/quote.ts`, `quote-view.ts`; PMS `CancellationPolicyRevision.java`, `PublicSiteConfigMapper.java` | Quote trả văn bản VI. EN đọc thêm site-config không cache, chỉ thay chữ khi revision trùng và có bản dịch; nếu không giữ VI. Không được lấy policy hiện hành để thay điều khoản của booking cũ. |
| Deposit terms | Website `quote-view.ts`; PMS `entity/booking/ReservationDepositTerms.java` | Deposit quote text VI; EN được gắn lang VI. Các số tiền, tài khoản, deadline, reference, timezone đã snapshot. Phải bổ sung bản dịch văn bản, không thay các facts. |
| Manage Booking | Website `features/manage-booking/session.ts`, `legacy-link.ts`, template `manage-booking/side.tsx`; PMS `ManageBookingDetailService` | Cookie phiên riêng, HttpOnly, path API, hạn không gia hạn. UI hiện thông báo điều khoản đã chấp nhận bằng VI. Locale chuyển không được cấp phiên mới, đổi khóa hủy hoặc kéo dài hạn. |
| Tiền/ngày/calendar | Website `features/booking/money.ts`, `dates.ts`, template `booking/Calendar.tsx` | Nhánh VI hoặc EN, tên tháng viết tay, calendar chỉ vi/enGB. Formatter hiện vẫn hỗ trợ kiểu VND/USD cũ; #189 chỉ đổi trình bày theo locale, không mở tiền tệ mới hoặc đổi tính toán. |
| Turnstile | Website `features/anti-bot/client/use-turnstile.ts`, template `TurnstileField.tsx` | Widget nhận language string, render lại khi language đổi; interaction-only. Cần ánh xạ `zh-CN` của app thành `zh-cn` của Cloudflare; giữ lifecycle/token/action/hostname/server verification. |
| VietQR/SePay refresh | Các feature payment/booking/manage và đặc tả PMS-SEPAY hiện hữu | Dịch chú thích, trạng thái, lỗi và hướng dẫn; giữ nguyên QR payload, transfer reference, tên chủ tài khoản, số tài khoản, số tiền và mọi hạn/ngân sách refresh qua locale/remount/tab. |

### 2.4 Email: khác biệt giữa tài liệu cũ và mã thực tế

PMS đã có outbox, payload có `language`, template VI/EN và cơ chế pin published template version. Nhưng các producer đang chọn **VI cố định**:

- `PublicBookingService.java`: Request received, Instant confirmed, deposit required.
- `BookingRequestEmails.java`: approved, rejected, expired.
- `ManageBookingLookupService.java`: Manage Booking link.
- `ManageBookingCancellationService.java`: guest cancellation.
- `ReservationDepositTermsService.java`: deposit payment confirmed.
- `DepositTimeoutCancellationService.java`: deposit timeout cancelled.

`technical-spec-v1.md` đã ghi backlog `PMS-WEB-BOOKING-LANGUAGE` cho thiếu locale. Một số tài liệu BE-15 cũ mô tả lưu locale cùng Booking Request; **source hiện tại chưa làm vậy**, nên không dùng mô tả đó làm bằng chứng hoàn thành. Website còn có lời nhắc email tiếng Việt cần cập nhật sau M5.

`OutboxEmailLanguage.java` chỉ có vi/en. V83 tạo `email_template.language VARCHAR(2)` với CHECK vi/en; trigger pin dùng biến `v_language VARCHAR(2)`. `zh-CN` dài 5 ký tự, nên chỉ thêm enum sẽ hỏng. Cần migration cả cột, CHECK và phần PL/pgSQL liên quan. `StoredEmailTemplateResolver` kiểm cùng event/language, hash, validation, retirement; lỗi DB là retryable, không phải lý do đổi ngôn ngữ. `OutboxEmailRenderer` dùng builder link chung chưa nhận locale.

10 loại email gửi khách nằm trong phạm vi: BOOKING_CONFIRMED, BOOKING_DEPOSIT_REQUIRED, BOOKING_REQUEST_RECEIVED, BOOKING_REQUEST_APPROVED, BOOKING_REQUEST_REJECTED, BOOKING_REQUEST_EXPIRED, BOOKING_CANCELLED, BOOKING_DEPOSIT_TIMEOUT_CANCELLED, DEPOSIT_PAYMENT_CONFIRMED, MANAGE_BOOKING_LINK. CONTACT_INQUIRY là thư **gửi nhân viên**, hiện VI và chứa pageLanguage; đề xuất giữ ngôn ngữ nhân viên, mở rộng nhãn để nhận diện cả năm page locale. Không tự tạo thư auto-reply cho khách.

## 3. Locale và fallback

### 3.1 Một registry, ba mục đích độc lập

| Locale ứng dụng/API/lưu DB | URL chính | Nhãn chọn | Format | OpenGraph | Turnstile |
| --- | --- | --- | --- | --- | --- |
| `vi` | `/…` | Tiếng Việt | `vi-VN` | `vi_VN` | `vi` |
| `en` | `/en/…` | English | giữ EN hiện hữu | `en_US` | `en` |
| `ja` | `/ja/…` | 日本語 | `ja-JP` | `ja_JP` | `ja` |
| `zh-CN` | `/zh-CN/…` | 简体中文 | `zh-CN` | `zh_CN` | `zh-cn` |
| `ko` | `/ko/…` | 한국어 | `ko-KR` | `ko_KR` | `ko` |

**Đã duyệt (PO-1, PO-2):** năm locale trên; URL VI/EN hiện có giữ nguyên, không thêm redirect làm đổi link cũ. Redirect `/vi/…` và redirect liên kết Manage Booking cũ đang có vẫn như hiện tại.

Registry ở mỗi repo phải có cùng allowlist và contract fixtures kiểm chéo; không tạo dependency runtime giữa hai repo. Tách website/content locale, locale lưu trên booking và locale giao diện nhân viên. Không mở CJK ở `PmsLocaleResolver`, không để `pms-lang`, ngôn ngữ máy chủ hay Accept-Language quyết định thư gửi khách.

Mã API/DB phân biệt hoa thường: `zh-CN` hợp lệ; `zh`, `zh-TW`, `cn`, `ja-JP`, `zh-cn` không tự đổi trong API. Không thêm alias URL. Giữ locale detection/cookie tắt, không redirect theo IP/quốc tịch/trình duyệt. M3 kiểm cách `next-intl` xử lý tiền tố sai chữ hoa/thường.

### 3.2 Fallback theo loại dữ liệu

| Loại | Quy tắc | Ràng buộc |
| --- | --- | --- |
| Nội dung thông thường của PMS (**PO-3**) | Locale yêu cầu → EN → VI | Chọn từng trường; bỏ qua null/rỗng/blank; cả chuỗi thiếu thì không tự chế nội dung. |
| Tên phòng (**PO-3**) | Như trên; "VI" là tên mà trang VI đang hiện: `websiteName`, không có thì tên PMS | Đổi so với EN hiện tại, xem ghi chú dưới. |
| UI tĩnh | Locale yêu cầu → EN → VI | Chỉ là lưới an toàn; phát hành yêu cầu đủ khóa, ICU tương thích. Khóa pháp lý **không được** dựa vào lưới này (mục 6.3). |
| Pháp lý (**PO-4, PO-5**) | Bản dịch đã duyệt của đúng revision → nguyên văn VI kèm cảnh báo | Không qua EN, không ghép đoạn; xem mục 6. |
| Email | Template custom hợp lệ đã pin → bundled **cùng ngôn ngữ email** | Chuỗi fallback nội dung không áp cho template; booking không có locale dùng VI. |
| Mã, facts, bank/payee, lời khách nhập | Không dịch | Chỉ dịch label trình bày. |

**Tên phòng (Q1 đã chốt).** Representation v2 dùng locale yêu cầu → `websiteNameEn` → `websiteName` VI → tên PMS. Hợp đồng cũ (`locale=en` không có `localizationVersion`) giữ nguyên hành vi dùng tên PMS.

Frontend không được suy ra mọi fallback là VI (`fallbackLang` hiện chỉ trả `'vi'`). Phản hồi v2 có `localization.locale` (yêu cầu), `fieldLocales` (đường dẫn trường → ngôn ngữ thực tế) và `fallbackFields` (đúng bằng các trường có ngôn ngữ khác locale yêu cầu). Trường null không có ngôn ngữ. Map chỉ cho văn bản public, không lộ bản dịch khác hay draft. Danh sách phòng dùng đường dẫn `roomTypes[i].name`, ảnh dùng index trong chính phản hồi đó. Website gắn `lang` theo map khi khác ngôn ngữ trang.

```json
{
  "localization": {
    "locale": "ja",
    "fallbackFields": ["heroTitle", "termsText"],
    "fieldLocales": {"heroTitle": "en", "termsText": "vi"}
  }
}
```

Đây là trích đoạn schema đề xuất; map thật chứa mọi trường text được trả.

## 4. Thiết kế dữ liệu

Nguyên tắc rút từ kiểm tra rollback (mục 9): **dữ liệu mới nằm ở cột hoặc bảng mới mà PMS hiện tại không map**; không thêm khóa vào JSONB đang được map, không sửa revision/snapshot bất biến.

### 4.1 Bản dịch nội dung thông thường

- VI/EN hiện hữu tiếp tục là nguồn duy nhất của hai locale này. Ngoại lệ: **mô tả ảnh phòng** chưa có trường EN nên `en` lưu cùng `translations` (PO: alt text đa ngôn ngữ, fallback như nội dung thường).
- `website_content`, `website_publication`, `room_type`, `room_type_image`: cột `translations JSONB NOT NULL DEFAULT '{}'` dạng `{locale: {sha256(câu VI): bản dịch}}`.
- Bản dịch được tìm theo **câu VI**, áp dụng cho mọi trường (cả trường đơn), không theo vị trí hay id: reorder/xóa không gán nhầm; sửa câu VI thì bản dịch cũ không còn khớp và rơi về EN → VI. Hai chỗ có cùng câu VI dùng chung một bản dịch.
- **Không** đặt `translations` bên trong item JSONB hiện có: `WebsiteGallery`, `HotelAmenity`… là record không bỏ qua khóa lạ, nên PMS bản cũ nhiều khả năng không đọc được dòng đó (mặc định Jackson/Hibernate; chưa chạy kiểm chứng).
- Publish copy `translations` cùng transaction. Validation giữ giới hạn độ dài/plain text hiện có, không cho HTML, locale hay field lạ. Đo kích thước tổng; nâng body limit Admin cần review riêng, không nâng limit của cửa ghi công khai.
- Icon, imageId, thứ tự, cờ, thời gian, khoảng cách và bank data không nằm trong map.

### 4.2 Bản dịch pháp lý và việc duyệt

Một bảng mới chỉ chèn, `legal_translation`:

| Cột | Ý nghĩa |
| --- | --- |
| `document_type` | CANCELLATION, DEPOSIT, TERMS, PRIVACY |
| `source_text_hash` | SHA-256 văn bản VI mà bản dịch tương ứng |
| `locale` | `en`, `ja`, `zh-CN`, `ko` |
| `text` | Bản dịch nguyên văn |
| `approved_by`, `approved_at` | Người duyệt; **không có dòng nghĩa là chưa duyệt** |
| `entry_type` | APPROVED hoặc WITHDRAWN; rút bản dịch sai bằng dòng mới, dòng mới nhất của cùng khóa quyết định |

- **Q3 đã chốt:** cả bốn loại văn bản khớp theo hash câu VI (`source_text_hash`). Bản dịch đã duyệt còn hiệu lực chừng nào câu VI và bản dịch không đổi, kể cả khi publish lại hoặc tạo revision mới có cùng câu chữ. Câu VI đổi thì phải duyệt lại.
- Bản dịch có thể lưu **nháp** trước khi duyệt (lưu trong `translations` của bản nháp website, không bao giờ hiển thị như văn bản pháp lý).
- Người duyệt: người có quyền `PUBLISH_WEBSITE` (PO hoặc quản trị khách sạn được phân quyền), một bước, bắt buộc tick xác nhận đã đối chiếu; có audit.
- Bản EN đang nhập ở `policy_text_en`, `privacy_text_en`, `terms_text_en` **chưa có metadata duyệt**; nó chỉ được coi là đã duyệt khi có dòng trong bảng này khớp nguyên văn.
- Migration **không chèn dòng nào**. Không seed, không dịch máy, không backfill trạng thái duyệt.

Không thêm cột bản dịch vào `cancellation_policy_revision` hay `deposit_policy_revision` (cả hai bị trigger cấm UPDATE nên không thể duyệt sau). Nếu về sau `CancellationPolicyService` nhận bản dịch cùng lúc tạo revision, phép so "không đổi nên không tạo revision" (`CancellationPolicyService.java:430`) phải tính cả phần đó.

### 4.3 Locale và bằng chứng của booking

- `public_quote_presentation` (mới): khóa `quote_id` với `ON DELETE CASCADE`. Ghi trong cùng transaction tạo quote, **cho mọi quote** (quote không nêu locale thì `requested_locale` null): publication version, và cho từng văn bản: hash câu VI, `textLocale`, hash bản dịch đã hiển thị.
- `reservation.guest_locale VARCHAR(16)` nullable, CHECK năm locale. PMS lấy từ presentation của quote trong transaction tạo booking; **browser không gửi locale ở bước submit**.
- `booking_terms_acceptance` (mới, không UPDATE, khóa `reservation_id`): bản sao presentation lúc submit, `accepted_at`, người thực hiện. Chỉ giữ hash, không chứa PII. Booking Request không ghi deposit.
- Null `guest_locale` = booking cũ hoặc quote theo hợp đồng cũ; dùng VI (**PO-6**), không backfill.
- Không đổi `reservation_deposit_terms`, các cột cancellation snapshot, `public_booking_quote` hay `public_idempotency_record` (**PO-8**).

Locale email và ngôn ngữ văn bản đã chấp thuận có thể khác nhau (khách chọn JA, chấp thuận nguyên bản VI). Hash không phải bằng chứng xác lập hiệu lực pháp lý.

### 4.4 Template email

Forward migration mở `email_template.language` thành `VARCHAR(16)`, mở CHECK năm locale, `CREATE OR REPLACE` function trigger của V83 đang dùng `v_language VARCHAR(2)`. Giữ ràng buộc event/language và các trigger bảo vệ version. Rà JDBC/DTO còn giả định hai ký tự. Không đổi payload hay version đã pin.

## 5. Hợp đồng Public API

**Contract đã chốt ở M2:** chi tiết tại [tài liệu M2](03-m2-implementation-and-api-contract.md). Không đổi base `/api/public/v1`. Mọi cửa `POST` công khai từ chối field lạ và schema response phía Website chặt, nên mọi phần mới đều là opt-in.

### 5.1 Content reads

| Request | Hành vi |
| --- | --- |
| Không locale, không selector | Giữ body, validator và ETag cũ. |
| `locale=vi/en`, không selector | Giữ body/fallback/ETag hiện hữu, không thêm metadata. |
| `locale` thuộc năm locale + `localizationVersion=2` | Schema localized v2 với provenance và `textLocale` cho văn bản pháp lý. |
| CJK không selector; selector hoặc locale lạ/rỗng/lặp | 400 INVALID_INPUT đúng field; không tự fallback. |

Áp dụng site-config, website-content (giữ include allowlist), draft preview, room-types list/detail. Draft preview giữ xác thực token, no-store/noindex, không nới phạm vi. Cache/ETag key gồm operation, path/slug, locale, include, localizationVersion, publication/policy version và trạng thái duyệt bản dịch; v2 có ETag namespace riêng. PMS resolve fallback trong một lần đọc; không tăng số call theo số locale; sitemap dùng một manifest readiness public được cache.

### 5.2 Quote, submit, reconcile, Manage Booking

| Operation | Thay đổi |
| --- | --- |
| `POST /quotes` | Thêm cặp optional `locale` + `localizationVersion: 2` (cùng có hoặc cùng không). Response v2 trả cancellation/deposit đã giải theo locale kèm `textLocale`, và version + `textLocale` của terms/privacy. Request cũ nhận response cũ. |
| `POST /bookings` | Không đổi request, response, fingerprint. PMS đọc locale và bằng chứng từ presentation của `quoteId`. **Q4:** nếu điều khoản/quyền riêng tư (câu VI) hoặc bản dịch đã hiển thị thực sự thay đổi, từ chối bằng mã sẵn có `POLICY_CHANGED` (bản dịch cọc: `DEPOSIT_POLICY_CHANGED`). |
| Reconcile, booking status | Không đổi; trả kết quả gốc, không cập nhật locale đã lưu. |
| Manage Booking detail | Opt-in v2 trả văn bản **đã chấp thuận** (theo bản ghi acceptance) kèm `textLocale`; booking cũ trả VI từ revision đã lưu. Bản dịch duyệt sau không đổi booking đã có. |
| Manage lookup | Email dùng `guest_locale`; không cập nhật theo locale trang; không đổi expiry phiên hay cancel nonce. |

Vì `quoteId` đã gắn locale, idempotency hiện hữu tự giữ nó: key vẫn là HMAC của `quoteId`, lần gửi lại sau khi đổi ngôn ngữ vẫn mang quote cũ. Trước khi gửi, đổi locale giữ basket/guest, lấy quote mới và yêu cầu đồng ý lại như hiện nay. Cookie `hb_attempt` và quote token niêm phong **không đổi schema**, nên cũng không đổi giới hạn kích thước cookie.

Website v2 bỏ lời gọi `site-config?locale=en` phụ ở `features/booking/quote.ts` vì quote đã trả đúng văn bản.

Hai repo cập nhật cùng nhau schema, generated types, validator registry và fixture. Thứ tự triển khai: PMS trước (mở rộng DB/API), rồi Website ở chế độ hợp đồng cũ, rồi bật v2 và công bố locale mới sau khi đạt gate M6. Website v2 gặp PMS chưa hỗ trợ thì hiện trạng thái gián đoạn, không đoán schema. Đây là kế hoạch, không phải cho phép deploy.

## 6. Chính sách và điều khoản

### 6.1 Revision được hiển thị và chấp thuận (hiện trạng đã đối chiếu source)

| Văn bản | Revision hiển thị | Submit kiểm | Booking đang lưu | #189 thêm |
| --- | --- | --- | --- | --- |
| Chính sách hủy | Revision **đang hiệu lực cho website** (bản được activate; trước activation đầu tiên là revision legacy mới nhất), chốt vào quote trong transaction tạo quote | Revision của quote phải còn hiệu lực và bằng `acceptedCancellationPolicyRevision`, nếu không `POLICY_CHANGED` | `reservation.cancellation_policy_revision_id` + `cancellation_policy_accepted_at`, cho Instant và Request (VND, không OTA) | `textLocale`, bản dịch đã dùng |
| Điều kiện đặt cọc | Revision deposit **cao nhất** tại lúc quote. Chỉ hiện ở Instant; Request chỉ hiện câu "không đặt cọc khi gửi yêu cầu" | Chỉ Instant: sai thì `DEPOSIT_POLICY_CHANGED` | Instant: `reservation_deposit_terms.policy_revision_id` + `accepted_at`. Request: không có | Như trên, chỉ cho Instant. Lời đồng ý chỉ nêu cọc khi `deposit.required` (giữ nguyên) |
| Điều khoản, Quyền riêng tư | Publication website hiện hành lúc khách bấm liên kết; ô đồng ý nêu cả hai (`ConsentBlock.tsx`) | **M2 (Q4):** hash câu VI lúc quote phải bằng bản đang công bố (trước M2 không kiểm) | `booking_terms_acceptance` giữ publication version và hash (trước M2 không lưu) | Chỉ publish lại câu chữ không đổi thì không hỏi lại |

Ghi chú:

- Revision "đã chấp thuận" của booking là revision trong snapshot ở trên, không phải chính sách hiện hành. Booking cũ luôn đọc theo snapshot.
- Booking do nhân viên tạo (`snapshotOnConfirm`) không phải khách chấp thuận trên website: không tạo bản ghi acceptance, locale null → VI.
- **Q4 đã chốt:** nội dung điều khoản thực sự đổi giữa quote và submit thì khách phải xem và đồng ý lại. Lần gửi bị từ chối được lưu và phát lại như mọi từ chối khác; khách lấy quote mới nên có key mới; không có booking nào được tạo bởi lần bị từ chối. Bản dịch **mới được duyệt** cho văn bản khách đã xem bằng VI không tính là thay đổi.

### 6.2 Quy tắc ngôn ngữ

1. Locale VI: nguyên bản VI.
2. Locale khác: bản dịch **đã duyệt** của đúng revision (mục 4.2) → nếu không có, **trọn văn bản VI** kèm cảnh báo bằng ngôn ngữ khách chọn. Không dùng EN làm trung gian, kể cả EN đã duyệt (PO-4 quy định về VI; PO-5 cấm EN chưa duyệt).
3. Khách được tiếp tục đặt phòng sau khi chủ động chọn ô đồng ý (không chọn sẵn, như hiện nay). Đổi locale hoặc quote thì đồng ý lại.
4. Không tự dịch, không phát hành văn bản pháp lý chưa được PO hoặc người PO chỉ định duyệt. Fixture test dùng chữ giả rõ ràng, không đưa vào dữ liệu vận hành. Không tự thêm câu "bản VI được ưu tiên".
5. Nội dung chưa công bố: giữ trang 200 với thông báo/liên hệ, noindex, ngoài sitemap (ADR 031); lỗi đọc khác với chưa công bố. Trường rỗng không có nghĩa miễn phí hủy hay không cần cọc.
6. Thiếu bản dịch pháp lý **không chặn phát hành locale** (hệ quả PO-4). UI, chuỗi cảnh báo/đồng ý và email khách vẫn phải được duyệt trước khi công bố locale.

**Hệ quả cho EN đang chạy:** hôm nay trang EN hiện chính sách hủy, điều khoản, quyền riêng tư bằng EN mà không có bước duyệt. Khi chuyển sang v2, bản nào chưa có dòng duyệt sẽ hiện VI kèm cảnh báo. PO cần duyệt các bản EN hiện có trước cutover, hoặc chấp nhận hiện VI (Q2).

### 6.3 Cảnh báo không được phép biến mất

Rủi ro đã thấy trong mã hiện tại nếu chỉ thêm locale:

- `features/booking/quote-view.ts`: `lang` của điều khoản cọc chỉ đặt khi `locale === 'en'`, nên khách JA/ZH-CN/KO sẽ thấy tiếng Việt **không có cảnh báo**.
- `src/i18n/messages.ts` trộn khóa thiếu từ VI, nên thiếu `content.legalFallback` thì cảnh báo hiện bằng tiếng Việt.
- Dưới breakpoint `xl`, khách thu gọn được tóm tắt (`BookingSummary.tsx`, `max-xl:hidden`); điều khoản và cảnh báo bị ẩn trong khi ô đồng ý vẫn hiện.

Yêu cầu thiết kế:

1. **Nguồn sự thật là `textLocale` do PMS trả**, bắt buộc trong schema v2. Thiếu hoặc không hợp lệ thì coi như đọc PMS lỗi, không hiển thị điều khoản không rõ ngôn ngữ. Điều kiện cảnh báo là một hàm duy nhất `textLocale !== pageLocale`; không viết cứng tên locale. Fallback nội dung thường không đi qua hàm này.
2. Chuỗi cảnh báo, các biến thể câu đồng ý và tiêu đề văn bản pháp lý là **khóa bắt buộc có ở chính file của từng locale**. Test đọc file gốc (không phải bản đã trộn) và làm hỏng build khi thiếu; locale chưa đủ thì không công bố.
3. Cảnh báo đứng ngay trước từng văn bản VI, trong cùng khối; văn bản gắn `lang="vi"`. Không dùng toast, tooltip, không đóng được.
4. **Cạnh ô đồng ý** luôn có cảnh báo tổng, liệt kê văn bản nào đang là nguyên bản VI (gồm cả terms/privacy chỉ mở qua liên kết), nằm ngoài vùng thu gọn và nối với checkbox bằng `aria-describedby`. Áp dụng cho cả màn review thường và màn "báo giá đã đổi".
5. Bề mặt phải kiểm: tóm tắt báo giá ở bước chọn phòng, review, báo giá đã đổi, khối chính sách ở trang chi tiết phòng, ba trang chính sách, Manage Booking.
6. Template email hiện không chứa văn bản chính sách; nếu M5 thêm thì email phải mang cùng cảnh báo.

**PO đã chốt (2026-12-07):** cảnh báo đặt cạnh checkbox đồng ý, luôn nhìn thấy trên desktop và mobile; cho phép dùng nguyên bản VI kèm cảnh báo khi chưa có bản dịch được duyệt. Lời chữ CJK/EN của cảnh báo do người duyệt cung cấp; tài liệu này không soạn.

## 7. Locale và template email

`guest_locale` là locale của quote đã đặt thành công, không phải ngôn ngữ lúc nhân viên duyệt, job chạy hay khách mở email (**PO-6, PO-7**). Booking cũ/null → VI. Mọi producer ở mục 2.4 đọc cùng một resolver. Outbox chụp `language` và pin template version lúc enqueue; retry không đọc lại.

Mẫu custom không dùng được thì dùng bundled cùng locale; lỗi DB vẫn retry. Bundled JA/ZH-CN/KO cần đủ subject, HTML, plain text, messages, định dạng ngày/tiền, hướng dẫn chuyển khoản. Không công bố locale khi thiếu template bắt buộc; lỗi template không rollback booking đã commit. Payload có locale không hợp lệ vẫn bị từ chối, không biến thành VI.

**PO-8:** không enqueue lại, không gửi lại email lịch sử; không sửa payload hay pin cũ; email đang chờ giữ ngôn ngữ đã chụp.

Link Manage/thanh toán theo `guest_locale`, dùng canonical origin cấu hình, giữ secret ở fragment; renderer/link builder nhận locale, không lấy Host hay URL từ khách. CONTACT_INQUIRY tiếp tục là thư VI cho nhân viên, nhãn pageLanguage đủ năm giá trị. PMS Email Templates giữ giao diện VI/EN, cho chọn template của năm ngôn ngữ (**PO-9**).

## 8. Website, font, routing và SEO

Mở rộng typed registry cho toàn bộ local unions/schemas, calendar, ngày, tiền, aria labels, errors, Turnstile và mọi UI message. Duy trì cùng App Router, feature/template/adapter boundary; không tạo năm bản copy route hoặc Booking Engine.

Language switch giữ pathname, room slug, query **công khai được allowlist** và trạng thái in-memory. Không mang PII, token hay query giao dịch sang URL. Trường hợp link Manage còn fragment chưa exchange: không dùng generic language switch làm rơi token hoặc chép token sang query; hoàn tất exchange và xóa fragment theo flow hiện hữu trước khi đổi locale, hoặc có điều phối riêng đã được review. Không log/telemetry fragment. Booking result, cancel unresolved và payment refresh giữ absolute expiry/budget qua locale/remount; stale response khác locale/epoch bị bỏ.

**PO đã chốt (2026-12-07):** giữ Reddit Sans cho VI/EN; dùng Noto Sans JP, Noto Sans SC, Noto Sans KR đúng theo locale; chỉ tải font của locale hiện tại. Switcher dùng tên bản địa: Tiếng Việt, English, 日本語, 简体中文, 한국어. M3 đóng gói font local (kiểm giấy phép và kích thước), không gọi CDN, không nới CSP. Chữ viết tay không phủ CJK: ở CJK dùng font Noto của locale cùng vị trí. Không redesign Modern Tropical. Kiểm glyph, mixed VI/EN/CJK, line breaking, tên dài, focus và overflow 320/390/768/desktop.

SEO đề xuất:

- Self-canonical đúng URL locale, giữ `/` và `/en` hiện hữu, origin từ cấu hình, không từ Host. Hreflang `vi/en/ja/zh-CN/ko`, x-default VI; OpenGraph map như mục 3.1. Structured data hiện có nếu có phải nhận text/lang tương ứng, không bịa giá/availability.
- **PO đã chốt:** chỉ index và khai báo hreflang cho phiên bản đủ điều kiện SEO. Manifest public readiness cùng publication/policy quyết định locale/page nào sẵn sàng lập chỉ mục. Nội dung fallback vẫn cho khách đọc nhưng trang CJK có main content chưa được dịch/duyệt không được quảng bá như trang CJK hoàn chỉnh. Đề xuất noindex và bỏ khỏi sitemap/alternate set tới khi primary content được review. VI/EN giữ eligibility hiện tại, không buộc backfill metadata duyệt để mất index đang có.
- Alternate set chỉ gồm URL public, indexable, cùng page identity, có self-reference và reciprocal links. Sitemap và metadata dùng cùng resolver; không nhân năm URL chỉ vì router có năm locale. X-default trỏ VI khi VI indexable. Header hreflang tự sinh từ middleware cũng phải lọc/tắt để không mâu thuẫn với readiness; giữ proxy host guard.
- Booking/Manage/Result/API, draft preview, error/unpublished không đưa sitemap hoặc hreflang public; mở rộng headers noindex/noarchive/no-referrer đúng prefix. Không chặn crawler đọc noindex bằng robots mới.
- Không dịch slug phòng hay path segment ở #189. Không viết lastModified giả. Cache/readiness không làm tăng call gấp năm hoặc bật prefetch. Giữ thông báo gián đoạn khi PMS lỗi, kể cả 429.

Tham khảo chính thức đã đối chiếu ngày 2026-12-07: [next-intl routing](https://next-intl.dev/docs/routing/configuration), [Google localized versions](https://developers.google.com/search/docs/specialty/international/localized-versions), [Cloudflare Turnstile languages](https://developers.cloudflare.com/turnstile/reference/supported-languages/). Các quy tắc readiness, legal và email ở tài liệu này là thiết kế đề xuất cho dự án, không phải khẳng định do nhà cung cấp hoặc pháp luật bắt buộc.

## 9. Tương thích ngược và rollback

Kết luận ở mục này dựa trên đọc source PMS `1aaeac1` và Website `c9cbbcd`. **Chưa chạy migration hay binary nào**; các dòng ghi "kiểm ở M2" là điều kiện bắt buộc trước khi dùng kế hoạch.

### 9.1 Migration

Chỉ forward, không có down migration. Thư mục migration hiện kết thúc ở V113; không đặt trước số. Không sửa migration cũ.

| Thay đổi | PMS hiện tại chạy trên schema mới |
| --- | --- |
| Cột `translations` (`NOT NULL DEFAULT '{}'`) | Không map nên UPDATE không đụng; INSERT nhận default. |
| `reservation.guest_locale` nullable | Không map; booking mới để null. |
| Bảng `legal_translation`, `public_quote_presentation`, `booking_terms_acceptance` | Không dùng. FK tới quote phải cascade, nếu không job dọn quote lỗi. |
| `email_template.language` → 16, CHECK năm locale, function thay mới | Vẫn ghi `vi/en`; dòng CJK không hiện trên Admin cũ (liệt kê theo enum). |

Không thêm ràng buộc đòi dữ liệu mới khi INSERT reservation hay quote. Khởi động binary cũ trên schema mới dựa vào `ddl-auto: validate` bỏ qua cột thừa và mặc định Flyway bỏ qua migration "future" (cấu hình chỉ đặt `flyway.enabled`): **kiểm ở M2** bằng cách chạy bản `1aaeac1` trên DB test đã nâng cấp. Migration lỗi giữa chừng được PostgreSQL rollback theo transaction của migration đó.

Trước migration trên dữ liệu PO: backup đã thử khôi phục, phương án phục hồi, PO cho phép riêng. **Không khôi phục backup làm rollback sau khi đã có booking hoặc giao dịch mới** (sẽ mất dữ liệu); chỉ dùng khi lỗi trước lúc mở lại lưu lượng.

### 9.2 Ma trận phiên bản

| Website | PMS | Kết quả |
| --- | --- | --- |
| cũ | cũ | Hiện tại. |
| cũ | mới | Request cũ, response cũ; booking có `guest_locale` null. |
| mới, chế độ cũ | cũ hoặc mới | Chỉ VI/EN, không gửi `locale`/`localizationVersion`. Văn bản pháp lý ở locale khác VI hiện **nguyên bản VI + cảnh báo** (không có trạng thái duyệt để dựa vào). |
| mới, v2 | mới | Đầy đủ. |
| mới, v2 | cũ | Không hỗ trợ: PMS trả 400. Phải đổi chế độ Website trước. |

### 9.3 Trình tự rollback

1. Website: ẩn locale mới khỏi switcher, sitemap, hreflang và ngừng tạo quote mới cho chúng bằng cấu hình instance. **Giữ route** `/ja`, `/zh-CN`, `/ko`, đặc biệt Manage Booking: link trong email đã gửi phải còn dùng được. Vì vậy mức lùi thấp nhất của Website là bản có đủ route năm locale.
2. Website chuyển về chế độ hợp đồng cũ. Booking đang chưa rõ kết quả không bị ảnh hưởng: request submit, key, cookie không đổi.
3. **Điều kiện chặn rollback PMS:** không được lùi binary khi truy vấn sau trả về khác 0. PMS cũ coi payload đó là `PAYLOAD_INVALID`, lỗi vĩnh viễn, mất email. Phải chờ gửi hết (hoặc xử lý có PO duyệt) rồi mới lùi; không sửa payload. Ở M2 chưa có producer nào tạo email CJK nên truy vấn luôn là 0; điều kiện áp dụng từ M5.

```sql
SELECT COUNT(*) FROM outbox_event WHERE status IN ('PENDING', 'SENDING') AND payload ->> 'language' IN ('ja', 'zh-CN', 'ko');
```
4. Lùi binary, giữ nguyên schema và dữ liệu. Không thu hẹp cột, không drop.

Hệ quả khi chạy PMS cũ, PO cần chấp nhận: email mới của booking CJK/EN được gửi bằng VI (producer cũ cố định VI) dù `guest_locale` vẫn còn; bản publish tạo bởi PMS cũ không mang `translations` nên CJK rơi về EN tới khi publish lại; revision chính sách mới tạo bởi PMS cũ chưa có bản dịch nên hiện VI; booking tạo trong thời gian này không có bản ghi acceptance.

## 10. Bất biến phải giữ

| Bất biến | Cách giữ | Kiểm |
| --- | --- | --- |
| Booking idempotency | Không đổi request/response `POST /bookings`, tập field fingerprint `public-idempotency-v1`, cách suy key từ `quoteId`, retention 48 giờ, cookie attempt 24 giờ. Lưu ý: fingerprint tính cả số field, nên thêm field dù null cũng đổi hash | Golden fingerprint, replay trước/sau upgrade |
| Cancellation snapshot | Không đổi cột và trigger; bản dịch và acceptance ở bảng riêng | Upgrade có booking cũ; so snapshot byte-for-byte |
| Deposit snapshot | Không đổi `reservation_deposit_terms`, số tiền, deadline, grace, bank revision, transfer reference | Như trên |
| Timezone | Locale chỉ đổi cách viết; mọi formatter mới nhận timezone của khách sạn/snapshot như hiện nay, không lấy theo locale | Cùng instant ở năm locale ra cùng ngày giờ |
| VND | Đơn vị luôn lấy từ PMS; `ja-JP`/`ko-KR` không được suy ra JPY/KRW; không quy đổi, không làm tròn | Fixture tiền ở năm locale |
| FE-09 | Host guard vẫn chạy trước i18n; header noindex/no-referrer sinh từ danh sách locale nên phải bao ba prefix mới; cửa API không theo locale nên Origin/rate limit/Turnstile server không đổi; cookie flags không đổi; font local, không nới CSP; không đụng phần Caddy M5 đang chờ PO | Test proxy, header, cookie và Turnstile ở prefix mới |

## 11. Bảo vệ công việc đồng thời và giới hạn bàn giao

PMS đúng nhánh và sạch tại lúc audit. Website ban đầu sạch, sau đó M8 xuất hiện các thay đổi sau; **đều là công việc ngoài #189, không được sửa/stage/đưa vào diff bàn giao của #189**:

- `docs/deployment/deployment-guide.md`
- `docs/deployment/production-readiness-checklist.md`
- `docs/deployment/staging-hardening-m5.md`
- `docs/security/README.md`
- `docs/specs/FE-09/01-spec-and-status.md`
- Các file mới `docs/specs/FE-09/02-final-security-acceptance-report.md`, `03-follow-up-issue-drafts.md` khi chúng xuất hiện trong lượt audit.

Chỉ tạo và sửa hai tài liệu trong `docs/specs/WEB-I18N-01/`. Không cập nhật shared docs index, roadmap, ADR, business spec hoặc FE-09 lúc M8 đang chạy. Sau PO review, người triển khai mới đồng bộ tài liệu được duyệt trong phạm vi milestone tương ứng. Không có source, migration, config, staging Git, commit, push, issue update, deploy hoặc truy cập staging/prod trong M1 này.

**M1 kết thúc 2026-12-07** với các quyết định đã chốt. Không đóng issue #189 hay backlog booking language; M3 cần PO cho phép riêng.

## 12. Kiểm tra bàn giao M1

- Kiểm tra tĩnh hai bộ message: VI 832 khóa lá, EN 832, tập khóa giống nhau; không tuyên bố chất lượng ngôn ngữ đã được duyệt.
- Kiểm tra liên kết local giữa hai tài liệu và code fences; `prettier --check` đúng hai file M1 đạt. Không chạy application lint/build/test hoặc ghi dữ liệu test.
- So sánh hash các file tracked trước/sau audit: PMS không đổi; Website chỉ thấy tiếp tục thay đổi trong tài liệu M8 `docs/deployment/production-readiness-checklist.md` và `docs/specs/FE-09/01-spec-and-status.md` so với snapshot giữa lượt. Các file application/contract/migration tracked không đổi; HEAD hai repo giữ nguyên. Đây là thay đổi đồng thời được quan sát, không quy nhận vào #189.
- File mới do lượt M1 tạo chỉ có `01-m1-architecture-and-spec.md` và `02-milestone-plan-and-po-decisions.md` trong thư mục này, chưa stage. Các file M8 mới/untracked tiếp tục thuộc phiên M8.
- Lượt cập nhật theo quyết định PO: đọc thêm source của quote, submit, snapshot, idempotency, outbox, JSONB mapping, cookie đặt phòng và khối cảnh báo pháp lý ở hai repo (chỉ đọc). Chỉ sửa hai tài liệu này; `prettier --check` trên hai file. Không chạy application test, migration hay dịch vụ; các kết luận rollback là từ mã, chưa kiểm runtime.
