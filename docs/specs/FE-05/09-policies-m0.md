# FE-05 — Ba trang chính sách: phân tích và thiết kế M0

**Ngày:** 2026-11-30 · **Trạng thái: PO đã duyệt M0 cùng ngày** ("FE-05 – Policies: M0 Approval & Implementation"): Q-P1…Q-P7 theo đề xuất; Q-P8 cho phép nội dung demo VI, EN trên Local; Q-P9 đồng ý bỏ cookie sau khi xác minh. Quyết định cuối ở [ADR 031](../../decisions/031-policy-pages.md), kết quả triển khai ở [05 mục 16](05-tasks-and-readiness.md#16-ba-trang-chính-sách-2026-11-30). **PO ACCEPTED / COMPLETED** ngày 2026-11-30 ("FE-05 Final Acceptance & FE-06 M0"). Phần còn lại là bản phân tích lúc M0 (khi đó chưa có mã, chưa đổi dữ liệu).
**Nguồn:** chỉ thị PO "FE-05 – Privacy Policy, Terms and Conditions & Cancellation Policy"; [client-specs](../client-specs.md) mục 3.1 (8), 8.2; [ADR 003](../../decisions/003-pms-booking-authority.md), [014](../../decisions/014-po02-booking-request-price-guarantee.md), [016](../../decisions/016-po04-legacy-booking-cancellation.md), [019](../../decisions/019-website-visual-baseline-and-staged-mockup-gates.md), [021](../../decisions/021-single-menu-font.md), [023](../../decisions/023-bilingual-published-content.md), [027](../../decisions/027-photo-banner-standard.md), [030](../../decisions/030-pms-managed-contact-page.md); [bảo mật](../../security/README.md); đặc tả BE-16 của repo PMS; mã website `develop` `c9f18ff`, PMS `develop-v2` `0c3811f3` (chỉ đọc).

Tài liệu này thay đề xuất P7–P9 trong [01](01-business-spec.md#p7-p8-p9--chính-sách-không-có-mockup-q5-13) và Q5-13. Các tệp đó cập nhật sau khi PO duyệt (kèm ADR).

## Tóm tắt

- **PMS đã đủ.** Có nơi nhập Quyền riêng tư và Điều khoản (VI/EN, nháp và xuất bản), có chính sách hủy theo phiên bản (VI/EN), Public API trả đủ dữ liệu. **Không đổi PMS, hợp đồng, database.**
- **Website còn thiếu ba trang.** `/privacy`, `/terms`, `/cancellation-policy` và bản `/en` trả 404 (kiểm trên localhost 2026-11-30); footer và tab "Chính sách" của trang phòng đã trỏ tới.
- **Local chưa có văn bản** Quyền riêng tư và Điều khoản (bản công bố v17, cả VI và EN trống). Chính sách hủy đã có (phiên bản 2, chỉ tiếng Việt).
- Đề xuất **một bố cục văn bản dùng chung**, không banner ảnh, không mockup mới.
- Trang chính sách hủy chỉ hiện **chính sách đang công bố**, không phải điều khoản của một đặt phòng cụ thể.

## 1. Hiện trạng PMS

### 1.1 Quyền riêng tư và Điều khoản

| Mục | Hiện trạng |
| --- | --- |
| Nơi nhập | Cài đặt website → "Điều khoản và quyền riêng tư" (`website-settings/content.html`, `#ws-legal`), tab VI và EN |
| Database | `website_content` (nháp) và `website_publication` (bản công bố, chỉ thêm dòng): `privacy_text`, `terms_text` (V72, V73), `privacy_text_en`, `terms_text_en` (V98) |
| Giới hạn | Văn bản thuần, nhiều dòng, **≤ 20 000 ký tự** (ứng dụng; database 50 000); từ chối `<`, `>` và ký tự điều khiển ngoài xuống dòng (kể cả tab) |
| Nháp và xuất bản | Đi cùng toàn bộ nội dung website: Lưu nháp → Xuất bản. Quyền sửa `MANAGE_WEBSITE_CONFIG`, xuất bản `PUBLISH_WEBSITE` |
| Điều kiện xuất bản | Không đòi hai văn bản này; được phép công bố khi trống |
| Public API | `GET /website-content?locale=` → `content.privacyText`, `content.termsText` (chuỗi hoặc `null`); thiếu bản EN thì trả bản VI và liệt kê `privacyText`, `termsText` trong `localization.fallbackFields` |

Lưu ý vận hành: bấm Xuất bản sẽ công bố **mọi** thay đổi đang nằm trong bản nháp, không riêng văn bản pháp lý. Website chưa có xem trước bản nháp.

### 1.2 Chính sách hủy và quản lý phiên bản

| Mục | Hiện trạng |
| --- | --- |
| Nơi quản lý | Menu "Chính sách hủy" (`/cancellation-policy`, quyền `MANAGE_CANCELLATION_POLICY`). Trang trong Cài đặt website chỉ để xem và dẫn tới đó |
| Phiên bản | `cancellation_policy_revision` **bất biến** (trigger cấm sửa, xóa): loại, giờ miễn phí, `policy_text`, `policy_text_en`; các mức phí ở `cancellation_policy_rule`. Văn bản mỗi ngôn ngữ ≤ 1 000 |
| Kích hoạt | Lưu **chưa** áp dụng. Kích hoạt hoặc tắt là thao tác riêng, ghi nối vào `cancellation_policy_activation` |
| Chính sách công bố trên website | Phiên bản của lần kích hoạt mới nhất; chưa từng kích hoạt thì là phiên bản cũ (legacy) cao nhất; đã tắt thì không có |
| Điều kiện hiển thị | `site-config` chỉ trả chính sách có mức miễn phí đầu **24, 48 hoặc 72 giờ**; khác thì trả `cancellationPolicy: null` (`PublicSiteConfigService`) |
| Ràng buộc khi đang mở đặt phòng | Không kích hoạt được phiên bản ngoài 24/48/72, không tắt được chính sách (BE-16 PD-3) |
| Chu kỳ công bố | **Không đi qua Xuất bản.** Kích hoạt là website thấy ngay (`ETag` tính từ nội dung trả về) |
| Public API | `GET /site-config?locale=` → `cancellationPolicy {revision, freeCancellationHours, text}` hoặc `null`; thiếu bản EN thì trả bản VI, `fallbackFields` có `cancellationPolicy.text` |

`null` vì vậy có ba nguyên nhân: chưa có chính sách; đã tắt; hoặc đang dùng loại không biểu diễn được trong hợp đồng ("Miễn phí hủy", "Không hoàn tiền", hay tùy chỉnh ngoài 24/48/72), chỉ xảy ra khi đặt phòng đang đóng. Website không phân biệt được và **không bao giờ** hiểu `null` là miễn phí.

### 1.3 Chính sách công bố khác chính sách của từng đặt phòng

| | Chính sách công bố trên website | Điều khoản của một đặt phòng |
| --- | --- | --- |
| Là gì | phiên bản đang hiệu lực lúc khách xem | ảnh chụp gắn vào reservation: phiên bản, mốc giờ nhận phòng, múi giờ, hạn miễn phí, lúc chấp nhận |
| Thay đổi | đổi ngay khi kích hoạt phiên bản khác | **bất biến** (trigger database) |
| Ghi lúc nào | — | đặt trên website: lúc gửi, theo phiên bản của báo giá (đổi giữa chừng ⇒ `POLICY_CHANGED`); nhân viên tạo: lúc xác nhận, chỉ khi chính sách đã kích hoạt tường minh |
| Không có | — | đặt phòng OTA, khác VND, hoặc tạo trước khi có cơ chế; không tự hủy qua website (ADR 016) |
| Nơi khách xem | `/cancellation-policy`, tab "Chính sách" của trang phòng | quản lý đặt phòng (**FE-08**, ngoài task này) |

Trang `/cancellation-policy` chỉ hiện cột trái. Không hiện lịch sử phiên bản, không tự diễn giải mức phí hay số giờ thành câu chữ: `freeCancellationHours` chỉ là mức đầu, nói riêng sẽ sai với chính sách nhiều mức. PMS không kiểm văn bản có khớp các mức phí hay không; khách sạn chịu trách nhiệm (màn hình PMS có nút chèn điều kiện vào văn bản).

### 1.4 Dữ liệu Local (đọc chỉ đọc, 2026-11-30)

| Mục | Hiện trạng |
| --- | --- |
| Bản công bố · nháp | v17 · phiên bản nháp 17, không còn thay đổi chờ |
| Quyền riêng tư, Điều khoản (VI, EN) | **trống cả bốn** |
| Chính sách hủy | phiên bản 2 đang kích hoạt (FLEXIBLE, mức đầu 24 giờ, ba mức phí), văn bản VI ba dòng; **chưa có EN** |
| Đặt phòng trực tuyến | đang mở, chế độ Instant |

Thêm bản EN cho chính sách hủy nghĩa là tạo **phiên bản mới** rồi kích hoạt; báo giá đang chờ sẽ nhận `POLICY_CHANGED`. Staging không được kiểm trong M0.

## 2. Hiện trạng website

| Thành phần | Hiện trạng | Dùng lại / bổ sung |
| --- | --- | --- |
| Ba route | chưa có (404 trong vỏ) | **thêm** |
| Footer | ba liên kết (`POLICY_ITEMS`), chuyển trang client-side | dùng lại, không đổi |
| Tab "Chính sách" trang phòng | hiện văn bản hủy; liên kết `/cancellation-policy`, `/terms` | dùng lại, không đổi |
| Biểu mẫu Liên hệ | có dòng quyền riêng tư, **chưa có liên kết** (ADR 030; C8 hẹn thêm khi có trang) | **thêm liên kết** (Q-P7) |
| Chính sách hủy từ `site-config` | `SiteView.cancellationText`, `cancellationTextLang` | dùng lại |
| Đọc `website-content` | adapter luôn gửi `include` | **thêm** một lần đọc không `include` |
| Thiếu bản dịch | `LegalFallbackNotice`, `fallbackLang` (đã ghi sẽ dùng cho ba trang) | dùng lại |
| Tách đoạn, breadcrumb, khung, khối gián đoạn | `paragraphs`, `Breadcrumb`, `CONTAINER`, `Unavailable` | dùng lại |
| SEO, sitemap | `publicPageMetadata`, `loadContentPaths` | mở rộng |
| Header trang không banner | header nền kem | dùng lại |
| Spinner chuyển trang | đã có ở vỏ | không đổi |

## 3. Ánh xạ dữ liệu

| | Quyền riêng tư `/privacy` | Điều khoản `/terms` | Chính sách hủy `/cancellation-policy` |
| --- | --- | --- | --- |
| Nội dung | `website-content.content.privacyText` | `…content.termsText` | `site-config.cancellationPolicy.text` |
| Fallback EN | `privacyText` | `termsText` | `cancellationPolicy.text` |
| Công bố | Xuất bản website | Xuất bản website | Kích hoạt phiên bản |
| Không dùng | `publishedAt`, `contentVersion` | như bên trái | `revision`, `freeCancellationHours` |
| Lời gọi PMS | 2 (`site-config`, `website-content`) | 2 | 1 (`site-config`) |
| Rỗng | `null` hoặc chỉ khoảng trắng | như bên trái | `cancellationPolicy: null` |
| Gián đoạn | một trong hai lần đọc lỗi | như bên trái | `site-config` lỗi |

Chữ giao diện (đề xuất):

| Vị trí | `vi` | `en` |
| --- | --- | --- |
| Eyebrow | Chính sách | Policies |
| H1, title | Chính sách quyền riêng tư · Điều khoản và điều kiện · Chính sách hủy | Privacy Policy · Terms and Conditions · Cancellation Policy |
| Description | Chính sách quyền riêng tư của {hotel}. · Điều khoản và điều kiện của {hotel}. · Chính sách hủy đặt phòng của {hotel}. | Privacy policy of {hotel}. · Terms and conditions of {hotel}. · Booking cancellation policy of {hotel}. |
| Rỗng (riêng tư, điều khoản) | Khách sạn chưa công bố nội dung này. | The hotel has not published this content yet. |
| Rỗng (hủy), chuỗi sẵn có | Khách sạn chưa công bố điều khoản hủy. | The hotel has not published cancellation terms yet. |
| Câu phụ khi rỗng | Vui lòng liên hệ khách sạn để biết thêm. | Please contact the hotel for more information. |
| Ghi chú trang hủy (Q-P6) | Chính sách này áp dụng cho đặt phòng mới. Đặt phòng đã có theo điều khoản ghi nhận cho đặt phòng đó; vui lòng liên hệ khách sạn nếu cần xác nhận. | This policy applies to new bookings. An existing booking follows the terms recorded for it; please contact the hotel to confirm them. |
| Cuối trang | Chính sách khác · Cần hỏi thêm? Liên hệ khách sạn | Other policies · Questions? Contact the hotel |
| Liên kết ở biểu mẫu (Q-P7) | Xem chính sách quyền riêng tư (mở tab mới) | Read the privacy policy (opens in a new tab) |
| Thiếu bản dịch, chuỗi sẵn có | — | An English version is not available yet. The original text is shown below. |

## 4. Thiết kế UI/UX đề xuất

Chưa có mockup được duyệt (M02…M13 không có trang chính sách), nên sơ đồ và số đo dưới đây cần PO duyệt trước khi làm (Q-P1).

```text
Desktop 1440 — sơ đồ chữ, không phải mockup
[ header nền kem, vỏ chung ]
                 ┌──────────── cột 680, căn giữa ────────────┐
                 │ Trang chủ › Chính sách hủy                │
                 │                                           │
                 │ CHÍNH SÁCH                                │  eyebrow
                 │ Chính sách hủy                            │  H1
                 │ ───                                       │
                 │ [ghi chú đặt phòng mới — chỉ trang hủy]   │
                 │ [thông báo thiếu bản dịch — chỉ khi cần]  │
                 │ Đoạn văn của khách sạn, giữ xuống dòng.   │
                 │ Đoạn kế…                                  │
                 │ ───────────────────────────────────────── │
                 │ Chính sách khác: Quyền riêng tư · Điều khoản
                 │ Cần hỏi thêm? Liên hệ khách sạn           │
                 └───────────────────────────────────────────┘
[ footer, vỏ chung ]
```

| Thành phần | Desktop ≥ 1280 | Tablet 768–1279 | Mobile |
| --- | --- | --- | --- |
| Cột | tối đa 680, căn giữa | tối đa 680, lề 32 | hết bề rộng, lề 16 |
| Eyebrow | 12, đậm, giãn 0,14em, `--ds-eyebrow` | 12 | 12 |
| H1 (Reddit Sans 600) | 32 | 30 | 26 |
| Thân | 15, giãn dòng 1,7, đoạn cách 12 | 15 | 15 |
| Đệm trên · dưới | 32 · 56 | 24 · 40 | 20 · 40 |
| Liên kết cuối trang | một hàng, mục tiêu chạm ≥ 44 | xuống dòng | xếp dọc |

- **Đồng nhất:** eyebrow, cỡ tiêu đề và thân theo mục của About, Location, Contact đã nghiệm thu; giãn dòng 1,7 (các trang kia 1,6) vì văn bản dài. Màu và token của theme, không mã màu mới, không phông mới.
- **Header, Footer, spinner:** giữ nguyên. Không `loading.tsx`, không khung chờ: trang chờ đủ dữ liệu.
- **Văn bản:** thuần chữ; dòng trống tách đoạn, xuống dòng đơn giữ nguyên, chuỗi dài không khoảng trắng được ngắt. Không diễn giải HTML hay Markdown, không tự tạo liên kết hay tiêu đề, không cắt, không "xem thêm".
- **Thiếu bản dịch:** `LegalFallbackNotice` ngay trước văn bản, văn bản mang `lang="vi"`.
- **Không** nội dung mẫu, ngày cập nhật, mục lục, nút đồng ý, banner cookie.
- **Thành phần mới:** một Server Component cho cả ba trang. Không Client Component, không dependency.

### Trạng thái

| Trạng thái | Khách thấy | HTTP | Chỉ mục, sitemap |
| --- | --- | --- | --- |
| Có nội dung | như sơ đồ | 200 | `index`, có trong sitemap |
| Chưa cấu hình hoặc chưa công bố | breadcrumb, H1, khối thông báo kèm gọi, email (không có thì liên kết Liên hệ), liên kết chính sách khác; **không** ghi chú đặt phòng mới | 200 | `noindex`, không vào sitemap |
| PMS lỗi, `429`, quá hạn, sai schema | khối gián đoạn trong vỏ, "Thử lại" | 200 | `noindex` |
| Website chưa từng xuất bản (`site-config` 404) | gián đoạn toàn website (hành vi hiện có) | 200 | `noindex` |

## 5. Phạm vi thay đổi

**PMS: không đổi** mã, migration, hợp đồng, quyền hay màn hình. Việc duy nhất phía PMS là nhập dữ liệu qua Admin (Q-P8).

**Website:**

| Phần | Thay đổi |
| --- | --- |
| Route | `src/app/[locale]/{privacy,terms,cancellation-policy}/page.tsx` |
| Adapter | một hàm đọc `website-content` chỉ với `locale` trong `lib/pms/operations/website-content.ts` |
| Feature | `features/content`: trạng thái trang chính sách (`ready`, `empty`, `unavailable`) |
| Template | một view chung; thêm mục `policy` vào `TemplateModule` |
| i18n | namespace `policies` ở `vi.json`, `en.json` |
| SEO | metadata từng trang; sitemap thêm trang có nội dung (vẫn tối đa 3 lời gọi) |
| Liên hệ | liên kết quyền riêng tư dưới nút gửi (Q-P7) |
| Hỗ trợ test | văn bản giả ghi rõ là dữ liệu thử trong PMS giả lập; fixture canonical không đổi |
| Test cũ | `e2e/navigation.spec.ts`, `shell.spec.ts` đang dùng `/privacy`, `/terms` làm "trang chưa dựng": chuyển sang `/manage-booking` |
| Tài liệu | ADR mới; cập nhật [01](01-business-spec.md), [04](04-test-plan.md), [05](05-tasks-and-readiness.md), [06](06-reconciliation-and-open-questions.md), lộ trình |

Không đổi: Header, Footer, spinner, trang phòng, nghiệp vụ đặt phòng và hủy.

## 6. API contract và database

**Không thêm operation, trường, mã lỗi hay migration.** `GET /website-content?locale=` không `include` đã nằm trong hợp đồng (UI-02) và PMS; website sẽ lưu `ETag` riêng cho cách đọc này.

## 7. Tương thích ngược

- Website cũ không bị ảnh hưởng vì PMS không đổi.
- Ba trang chạy được với PMS hiện tại; task này không thêm ràng buộc thứ tự triển khai.
- Hoàn tác: gỡ bản website, ba đường dẫn trở lại 404 như hiện nay; dữ liệu PMS giữ nguyên.
- Instance chưa nhập văn bản vẫn dùng được: trang hiện trạng thái chưa công bố.

## 8. Tiêu chí nghiệm thu

| ID | Tiêu chí |
| --- | --- |
| AC-PL-01 | Ba trang hoạt động ở `/` và `/en`, cùng một bố cục đã duyệt; header nền kem, footer và spinner không đổi |
| AC-PL-02 | Văn bản hiện đúng nguyên văn bản **đã công bố**, giữ đoạn và xuống dòng; nội dung nháp chưa xuất bản và phiên bản hủy chưa kích hoạt không xuất hiện |
| AC-PL-03 | Kích hoạt phiên bản hủy khác thì lần tải sau hiện văn bản mới, khớp tab "Chính sách" của trang phòng |
| AC-PL-04 | Chuỗi chứa thẻ HTML, Markdown, URL hiện thành chữ, không được diễn giải |
| AC-PL-05 | `/en` thiếu bản dịch: có thông báo, văn bản `lang="vi"`; có bản dịch: hiện tiếng Anh, không thông báo |
| AC-PL-06 | Rỗng hoặc `null`: thông báo và cách liên hệ, `noindex`, không vào sitemap; không câu chữ nào ám chỉ hủy miễn phí; không nội dung mẫu |
| AC-PL-07 | PMS lỗi hoặc `429`: khối gián đoạn trong vỏ cả khi tải tài liệu lẫn chuyển trang; không trống, không lộ mã nội bộ, không dùng bản cũ |
| AC-PL-08 | Liên kết footer, tab trang phòng, liên kết chéo (và biểu mẫu Liên hệ theo Q-P7) đúng locale; chuyển trang nội bộ không tải tài liệu, không request tải trước; Back, Forward đúng |
| AC-PL-09 | 320, 390, 768, 1280, 1440: không cuộn ngang, không chồng chữ, kể cả 20 000 ký tự và chuỗi không khoảng trắng |
| AC-PL-10 | Một H1, thứ tự bàn phím đúng, focus thấy rõ, chữ đạt AA |
| AC-PL-11 | Title, description, canonical, hreflang, Open Graph theo `CANONICAL_ORIGIN` |
| AC-PL-12 | Ghi số lời gọi PMS: 2 · 2 · 1; sitemap không quá 3; không dependency mới; bộ kiểm hiện có đạt |

## 9. Kế hoạch kiểm thử

| Lớp | Nội dung |
| --- | --- |
| Unit | ánh xạ ba trạng thái; chuỗi trắng; fallback từng trường; sitemap theo từng trang; adapter không `include`, `ETag` riêng |
| Component | tách đoạn, escape, `lang`, `LegalFallbackNotice`, ghi chú trang hủy, liên kết chéo, trạng thái rỗng |
| E2E (PMS giả lập, Chromium và WebKit) | sáu URL; đủ trạng thái ở mục 4; tải tài liệu và client-side; năm bề rộng với văn bản dài; số lời gọi; regression điều hướng, vỏ, Liên hệ, trang phòng |
| Build | `lint`, `typecheck`, `test`, `build`, `test:boundary`, chạy ở bản sao ngoài repo |
| Thực tế (localhost `:3000`, PMS `:8080`) | `/` và `/en` ba trang, đối chiếu văn bản với PMS Admin, không lỗi console hay API; chỉ đọc, trừ phần nhập dữ liệu PO cho phép |
| Không làm | gửi đặt phòng, hủy, thao tác Staging |

## 10. Câu hỏi cho PO

| ID | Câu hỏi | Đề xuất (A) | Phương án khác |
| --- | --- | --- | --- |
| **Q-P1** | Bố cục khi chưa có mockup | **Duyệt mục 4**: header nền kem, không banner ảnh, cột 680 căn giữa, số đo và trạng thái như bảng | B: thêm banner ảnh theo ADR 027 (cần ảnh và slot instance) · C: chờ mockup |
| **Q-P2** | Tên trang và chữ giao diện | **Duyệt bảng mục 3**; H1 "Điều khoản và điều kiện / Terms and Conditions", footer giữ nhãn ngắn "Điều khoản / Terms" | B: H1 giống footer · PO sửa chuỗi |
| **Q-P3** | Định dạng văn bản dài | **Văn bản thuần**: khách sạn đánh số và tách đoạn ngay trong chữ | B: quy ước dòng tiêu đề (website đọc, PMS thêm hướng dẫn, không migration) · C: soạn theo từng mục trong PMS (migration, đổi hợp đồng) |
| **Q-P4** | Ngày cập nhật | **Không hiện**; khách sạn ghi ngày hiệu lực trong văn bản (`publishedAt` là của cả bản nội dung) | B: PMS thêm trường ngày riêng (migration, hợp đồng) |
| **Q-P5** | Trang chưa có nội dung | **Vẫn mở**, thông báo và liên hệ, `noindex`, giữ liên kết footer | B: trả 404 và ẩn liên kết |
| **Q-P6** | Ghi chú "áp dụng cho đặt phòng mới" trên trang hủy | **Hiện** câu ở mục 3 khi có chính sách, để khách không nhầm với điều khoản đặt phòng của mình | B: không ghi chú · PO sửa câu |
| **Q-P7** | Liên kết quyền riêng tư ở biểu mẫu Liên hệ | **Hiện khi văn bản đã công bố** (không thêm lời gọi PMS), **mở tab mới** để không mất lời nhắn đang gõ (ngoại lệ có chủ ý của quy tắc điều hướng) | B: chuyển trang client-side cùng tab (mất chữ đã gõ) · C: không thêm |
| **Q-P8** | Dữ liệu nghiệm thu trên Local | **PO hoặc khách sạn cung cấp văn bản VI (EN nếu có)**; Claude nhập và xuất bản qua PMS Admin, PO tự đăng nhập. Chính sách hủy giữ phiên bản 2; EN chỉ thêm khi PO đưa bản dịch (tạo phiên bản mới). Chưa có văn bản thì trang riêng tư, điều khoản chỉ nghiệm thu được trạng thái chưa công bố | B: PO cho phép nhập văn bản thử ghi rõ "không phải chính sách" vào Local rồi gỡ · C: PO tự nhập |
| **Q-P9** | Cookie `NEXT_LOCALE` đang được đặt dù website không đọc (`localeDetection: false`) | **Tắt** (`localeCookie: false`) trong task này, kiểm hồi quy đổi ngôn ngữ | B: giữ, chuyển FE-09; khách sạn nêu cookie trong chính sách |

## 11. Rủi ro và việc để lại

| Mục | Ghi chú |
| --- | --- |
| Nội dung pháp lý | Do PO và khách sạn soạn, chịu trách nhiệm; website và Claude không viết hay sửa. Chưa có văn bản thì **chưa nên phát hành** |
| Dữ liệu để khách sạn cân nhắc khi soạn (hiện trạng kỹ thuật, không phải câu chữ chính sách) | Biểu mẫu Liên hệ: họ tên, email, chủ đề, nội dung → PMS → email khách sạn, PMS xóa nội dung 30 ngày sau khi dòng kết thúc ([ADR 030](../../decisions/030-pms-managed-contact-page.md)). Trang Vị trí có bản đồ nhúng của Google. Website đặt cookie `NEXT_LOCALE` (Q-P9). Không thấy analytics hay lưu bộ nhớ trình duyệt trong mã. Đặt phòng (FE-07, FE-08) sẽ phát sinh thêm dữ liệu |
| Chính sách hủy không biểu diễn được | Xem [1.2](#12-chính-sách-hủy-và-quản-lý-phiên-bản); muốn hiện "Miễn phí hủy", "Không hoàn tiền" phải đổi hợp đồng và quyết định PD-3 (ngoài task) |
| `policyText` khi quản lý đặt phòng | PMS chỉ trả bản tiếng Việt của điều khoản đã chụp: ghi cho FE-08 |
| Đặt phòng đồng ý chính sách | Liên kết ở bước đặt phòng thuộc FE-07 |
| Quan sát ngoài phạm vi | Local đang mở đặt phòng nên header hiện nút đặt phòng tới `/booking`, trang chưa dựng (404). Không đổi trong task này; PO có thể tắt đặt phòng trong PMS cho tới FE-07 |

**Thứ tự sau khi duyệt:** (1) ADR; (2) adapter, feature, view, route, i18n, SEO; (3) liên kết ở Liên hệ và Q-P9; (4) test; (5) nhập dữ liệu theo Q-P8; (6) kiểm localhost và bàn giao. Không commit, push, deploy hay đóng issue khi chưa có chỉ thị.
