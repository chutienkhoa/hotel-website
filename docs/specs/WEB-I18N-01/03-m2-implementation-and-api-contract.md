# WEB-I18N-01 — M2: triển khai PMS và API Contract

Ngày: 2026-12-07. Trạng thái: **triển khai local trên `hotel-system` (`develop-v2`), chưa commit, chờ PO review. Chưa bắt đầu M3; mã Website không đổi.**

Căn cứ: [đặc tả M1](01-m1-architecture-and-spec.md), [quyết định](02-milestone-plan-and-po-decisions.md).

## 1. Đã làm

| Phần | Nội dung |
| --- | --- |
| Database | `V114` cột `translations`; `V115` `legal_translation`, `public_quote_presentation`, `booking_terms_acceptance`, `reservation.guest_locale`; `V116` `email_template.language` rộng 16, CHECK năm locale, cập nhật hàm kiểm pin |
| Quản trị (giao diện VI/EN) | Website Settings → **Nội dung đa ngôn ngữ** (5 tab); → **Bản dịch pháp lý** (nháp/duyệt/rút, EN/JA/ZH-CN/KO); tab Website của loại phòng → **Nội dung đa ngôn ngữ** (5 tab) |
| Public API | `localizationVersion=2` cho năm locale, `/localization-readiness`, quote v2, Manage Booking detail v2 |
| Booking | Lưu `guest_locale` và bằng chứng chấp thuận; cổng Q4 ở submit |

Quyền: sửa nội dung và lưu nháp pháp lý cần `MANAGE_WEBSITE_CONFIG`; nội dung phòng cần `MANAGE_ROOM_TYPE`; duyệt/rút bản dịch pháp lý cần `PUBLISH_WEBSITE`. Không thêm quyền mới. Mọi thao tác ghi audit.

### 1.1 Màn hình đa ngôn ngữ (điều chỉnh theo PO review 2026-12-07)

- Năm tab theo thứ tự Tiếng Việt, English, 日本語, 简体中文, 한국어; đổi tab không tải lại trang; còn thay đổi chưa lưu thì hỏi trước (hộp xác nhận chung của PMS) và khi rời trang.
- Tab VI sửa nội dung gốc, không có cột tham chiếu. Tab EN: VI bên trái. Tab CJK: VI và EN bên trái (nền xám, "chỉ đọc"), bản dịch bên phải. Mỗi tab (trừ VI) hiện số mục chưa dịch. Mỗi tab lưu riêng.
- **Một nguồn dữ liệu:** VI/EN là đúng các trường của trang nội dung và tab Website loại phòng, lưu qua cùng service (cùng validation, khóa phiên bản, audit). Không có bản sao.
- Nội dung website vào **bản nháp**, khách thấy sau Publish. **Nội dung loại phòng không có bước nháp**: hiển thị ngay khi lưu, như bản EN từ trước tới nay.
- Thêm, xóa, sắp xếp mục và đổi ảnh/icon vẫn ở trang cũ.

### 1.2 Bản nháp pháp lý

Nút **Lưu nháp** giữ bản dịch trong cột `translations` của bản nháp website (không cần migration). API công khai không bao giờ đọc nó cho trường pháp lý; chỉ nút **Duyệt** mới tạo dòng `legal_translation`. Nháp được chép theo publication khi Publish nhưng vẫn không hiển thị. Cơ chế duyệt theo câu VI giữ như M1.

**Cập nhật 2026-12-08 (yêu cầu PO):** hai nút **Lưu nháp** và **Duyệt bản dịch** nằm ở header và áp dụng cho mọi văn bản của tab ngôn ngữ đang mở, kể cả văn bản chưa hiển thị cho khách; không còn ô xác nhận và nút riêng từng card. Duyệt hỏi xác nhận một lần. Mỗi thao tác là một giao dịch: một văn bản lỗi thì không văn bản nào được ghi. **Rút phê duyệt** vẫn theo từng card. Ô sửa hiện bản nháp đã lưu trước, rồi tới bản đã duyệt.

## 2. API Contract

Base `/api/public/v1`, xác thực không đổi. Request cũ nhận phản hồi cũ.

### 2.1 Đọc nội dung

`site-config`, `website-content` (kể cả `include`), `website-content/preview`, `room-types`, `room-types/{slug}` nhận thêm `localizationVersion=2` cùng `locale` ∈ `vi|en|ja|zh-CN|ko` (phân biệt hoa thường).

| Request | Kết quả |
| --- | --- |
| Không `localizationVersion` | Y như trước (`locale` chỉ `vi|en`) |
| `localizationVersion` khác `2`, lặp, hoặc thiếu/sai/lặp `locale` | 400 `INVALID_INPUT` đúng field |

Phần thêm ở v2:

| Trường | Ý nghĩa |
| --- | --- |
| `localization.fieldLocales` | đường dẫn trường → ngôn ngữ thực của chữ. Trường rỗng không có mục |
| `localization.fallbackFields` | các trường có ngôn ngữ khác `locale` yêu cầu |
| `cancellationPolicy.textLocale` (site-config) | ngôn ngữ của văn bản chính sách |
| `content.privacyTextLocale`, `content.termsTextLocale` (website-content, preview) | như trên; vắng khi không có chữ |
| `localization` của danh sách phòng | cùng ba trường `locale`, `fallbackFields`, `fieldLocales` (`roomTypes[i].name`, `roomTypes[i].coverImage.altText`) |

Fallback nội dung thường: locale → EN → VI. Pháp lý: bản dịch đã duyệt của đúng câu VI → VI.

ETag `website-content` v2 đổi khi publish **hoặc** khi có duyệt/rút bản dịch pháp lý; các endpoint còn lại dùng hash thân phản hồi.

### 2.2 `GET /localization-readiness`

```json
{"contentVersion": 3, "locales": [{"locale": "ja",
  "pages": {"home": false, "amenities": false, "about": false, "gallery": false, "location": false,
            "contact": false, "terms": false, "privacy": false, "cancellationPolicy": false},
  "rooms": {"deluxe-double": false}}]}
```

404 khi chưa publish. `vi`, `en` luôn `true` (giữ eligibility hiện tại). `ja`, `zh-CN`, `ko`: phần đó có chữ và không chữ nào fallback (không tính alt text); trang pháp lý cần bản dịch đã duyệt. Việc trang có được công bố hay không vẫn là quy tắc của Website.

### 2.3 `POST /quotes`

Thêm cặp tùy chọn `"locale"` và `"localizationVersion": 2` (cùng có hoặc cùng không, nếu không 400). Chỉ khi có cặp này phản hồi mới thêm:

- `quote.cancellationPolicy.text` theo locale, kèm `textLocale`;
- `quote.deposit.text` kèm `textLocale` (Booking Request: giữ VI);
- `quote.documents`: `{"contentVersion": 3, "terms": {"textLocale": "vi"}, "privacy": {"textLocale": "vi"}}`.

Lưu ý cho M3: schema chuẩn giới hạn `maxProperties` của `quoteDeposit`; v2 cần nới thêm 1.

### 2.4 `POST /bookings`

Request, response, fingerprint, cách tạo key **không đổi**. Mới (Q4), dùng mã sẵn có:

| Thay đổi giữa quote và submit | Mã |
| --- | --- |
| Câu VI của điều khoản hoặc quyền riêng tư đang công bố khác lúc quote | `409 POLICY_CHANGED` |
| Bản dịch hủy/điều khoản/quyền riêng tư đã hiển thị bị rút hoặc sửa | `409 POLICY_CHANGED` |
| Bản dịch cọc đã hiển thị bị rút hoặc sửa | `409 DEPOSIT_POLICY_CHANGED` |
| Publish lại, câu chữ pháp lý không đổi | Không từ chối |

Quote cũ (không nêu locale) cũng được so câu VI. Lời chữ hiện tại của Website cho `POLICY_CHANGED` nói "Chính sách hủy đã thay đổi"; M4 cần lời chữ chung cho cả điều khoản/quyền riêng tư.

### 2.5 `GET /manage-booking/detail`

Với `localizationVersion=2&locale=…`: `cancellation.policyText` là văn bản **đã chấp thuận** và có `cancellation.policyTextLocale` (null khi không có chữ). Booking cũ trả VI.

Schema kiểm máy phía PMS: `src/test/resources/contracts/public-api-v1/web-i18n-01/`. Schema chuẩn trong `hotel-website` chưa đổi (việc của M3).

## 3. Triển khai và rollback

Chỉ forward; không sửa dữ liệu cũ, không backfill, không bản dịch nào được duyệt sẵn. **V114–V116 đã được áp vào DB LOCAL lúc 22:58 ngày 2026-12-07** (một lần khởi động từ IDE), nên ba file này bất biến.

**Điều kiện chặn rollback PMS:** truy vấn sau phải trả 0, nếu không PMS cũ sẽ đánh email đang chờ thành lỗi vĩnh viễn.

```sql
SELECT COUNT(*) FROM outbox_event WHERE status IN ('PENDING', 'SENDING') AND payload ->> 'language' IN ('ja', 'zh-CN', 'ko');
```

M2 chưa tạo email nào ngoài `vi`, nên hiện không bị chặn.

Chạy PMS cũ trên schema mới: không nhận được bảng/cột mới; publish bằng PMS cũ không mang `translations` (CJK rơi về EN); booking tạo lúc đó không có `guest_locale`, không có bằng chứng và không có cổng Q4.

## 4. Giới hạn

- Email vẫn chỉ gửi tiếng Việt (M5). `guest_locale` đã lưu nhưng chưa dùng.
- Contact inquiry vẫn chỉ nhận `vi|en` (M4/M5).
- Website hiện tại chưa gửi `localizationVersion`, nên chưa thấy bản dịch CJK nào (M3).
- Ở tab JA/ZH/KO, hai chỗ trùng câu VI hiện một dòng và dùng chung một bản dịch.
- Website hiện tại chỉ xem trước được VI/EN; xem trước CJK mới có ở API (`website-content/preview` v2).
- Publish xảy ra đúng trong lúc submit đang chạy được xét theo thời điểm kiểm, không khóa publication.
- Trang EN pháp lý hiện tại (hợp đồng cũ) vẫn hiện bản EN chưa duyệt cho tới khi Website chuyển sang v2 (M3/M4).

## 5. Dữ liệu đã điền trên LOCAL (2026-12-07)

Nguồn VI chính, EN tham chiếu. Ghi bằng chính các service nghiệp vụ, chỉ điền chỗ trống, đứng tên tài khoản `admin` trong audit. Sao lưu trước khi ghi: `~/Library/Application Support/Hotel PMS/backups/hotel-20261207-232243-pre-web-i18n-translations.dump`.

| Ngôn ngữ | Nội dung website (bản nháp) | Loại phòng (5 loại) | Mô tả ảnh phòng | Còn thiếu (nội dung thường) | Pháp lý (nháp, chưa duyệt) |
| --- | --- | --- | --- | --- | --- |
| 日本語 | 88 | 25 | 27 | 0 | 4 |
| 简体中文 | 88 | 25 | 27 | 0 | 4 |
| 한국어 | 88 | 25 | 27 | 0 | 4 |

Đã kiểm bằng SQL: không cột VI/EN nào đổi; publication v19 không đổi; `legal_translation` trống.

**English còn thiếu 33 mục** (ngoài phạm vi dịch lần này, không điền): 6 mô tả ảnh ở trang Vị trí và 27 mô tả ảnh phòng. Khách EN thấy bản VI ở các chỗ đó.

**Văn bản pháp lý chờ PO duyệt** (12 bản nháp: 4 văn bản × JA/ZH-CN/KO): Chính sách hủy (revision 2), Điều kiện đặt cọc (revision 4), Điều khoản đặt phòng, Quyền riêng tư. Tab English hiện bản EN đang lưu của Điều khoản/Quyền riêng tư (chưa duyệt); Chính sách hủy và Đặt cọc chưa có bản EN.

**Cần PO xem lại ở bản VI** (bản dịch đã làm theo đúng bản VI; sửa VI thì phải dịch lại mục đó):

- Điều khoản và Quyền riêng tư là nội dung DEMO, nói chưa có đặt phòng/thanh toán trực tuyến ([rà soát](04-en-legal-review.md)). Không nên duyệt.
- Điều kiện đặt cọc: "Đặt trước tiền cọc 10k" không nêu đơn vị tiền; bản dịch giữ nguyên "10k".
- Mô tả ảnh phòng là chữ tạm ("room 1", "Ảnh phòng Single 1"), bản dịch chỉ đánh số tương ứng.
- Mô tả ảnh "San bay Nha Trang" thiếu dấu và nói sân bay Nha Trang, trong khi tuyến đường là từ Cam Ranh.
- Chưa có người bản ngữ rà soát bản dịch.

## 6. Kiểm thử

Chạy trong bản sao riêng của working tree, PostgreSQL bằng Testcontainers.

| Nhóm | Kết quả |
| --- | --- |
| `WebI18nM2IntegrationTest` (fallback, duyệt/nháp pháp lý, Q4 + idempotency, 5 tab, đồng bộ VI/EN, preview) | 10/10 |
| `WebI18nM2MigrationTest` (nâng cấp từ V113 có dữ liệu) | 1/1 |
| Hồi quy tích hợp liên quan: nội dung website, quote/booking/idempotency, Manage Booking, email template, message (44 lớp) | Đạt (2 lỗi do M2 đã sửa và chạy lại đạt) |
| Chạy lại sau khi đổi giao diện: 18 lớp nội dung website, loại phòng, message | Đạt |
| Binary HEAD trên schema V116 (khởi động, lưu/publish giữ `translations`, đặt phòng) | 1/1 |
| `ResponsiveLayoutTest` (website-settings, tab Website và bản dịch loại phòng) | 32/32 |
| `WebsiteTranslationsBrowserTest` (Chromium, WebKit; desktop, mobile) | 4/4 |
| `WebsiteSettingsMenuBrowserTest` 4/4, `WebsiteSettingsStickyHeaderBrowserTest` 6/6, `RoomTypeWebsiteBrowserTest` 12/12 | Đạt |
| `WebsiteSettingsBrowserTest` | 34/42; **8 lỗi có sẵn**, giống hệt khi chạy trên HEAD chưa sửa (`policyRevision`, `publishFlow`, `publishAfterRefusedSave`, `noRedundantBanners`) |
| `scripts/flyway/check_migration_integrity.py` | Đạt |

Không chạy toàn bộ test suite.

## 7. Hướng dẫn PO nghiệm thu 5 ngôn ngữ trên LOCAL

**Trước tiên: khởi động lại PMS từ IDE** (bản đang chạy được build giữa chừng; Claude không tự restart). Đăng nhập tài khoản ADMIN.

1. Website Settings → **Nội dung đa ngôn ngữ** (mục đầu tiên của menu bên trái).
2. Bấm lần lượt 5 tab: trang không tải lại. Tab 日本語, 简体中文, 한국어 phải ghi 0 mục chưa dịch; English ghi 6.
3. Đọc lướt bản dịch từng nhóm (Trang chủ, Tiện ích, Giới thiệu, Thư viện ảnh, Vị trí, Liên hệ).
4. Gõ thử vào một ô rồi bấm tab khác: có hộp hỏi. Chọn Hủy thì còn nguyên; chọn Bỏ thay đổi thì chuyển tab.
5. Đồng bộ: ở tab Tiếng Việt sửa Khẩu hiệu, Lưu; mở trang nội dung cũ phải thấy câu mới. Tab JA/ZH/KO báo 1 mục chưa dịch (đúng quy tắc). **Sửa lại đúng câu cũ** thì bản dịch khớp lại.
6. Loại phòng → mở một loại → tab Website → **Nội dung đa ngôn ngữ**: xem 5 tab; JA/ZH/KO ghi 0 mục.
7. Từ màn đa ngôn ngữ, menu trái → Vận hành → **Bản dịch pháp lý** (ở trang nội dung cũ: liên kết trong thẻ Điều khoản): mỗi tab có 4 thẻ "Chưa duyệt", ô bên phải đã điền sẵn nháp (JA/ZH-CN/KO). **Đừng duyệt** nội dung DEMO.
8. Quay lại trang nội dung, bấm **Publish** khi đã xem xong. Sau đó kiểm API (thay `<KEY>` bằng service key LOCAL):

```bash
curl -s -H "X-PMS-Service-Key: <KEY>" "http://localhost:8080/api/public/v1/website-content?locale=ja&localizationVersion=2&include=gallery,about,location"
curl -s -H "X-PMS-Service-Key: <KEY>" "http://localhost:8080/api/public/v1/room-types?locale=ko&localizationVersion=2"
curl -s -H "X-PMS-Service-Key: <KEY>" "http://localhost:8080/api/public/v1/site-config?locale=zh-CN&localizationVersion=2"
curl -s -H "X-PMS-Service-Key: <KEY>" "http://localhost:8080/api/public/v1/localization-readiness"
```

9. Website (`:3000`): VI/EN, đặt phòng, Manage Booking phải như trước. M2 không sửa mã Website; lúc bàn giao repo `hotel-website` đang có thay đổi chưa commit ngoài phạm vi M2, nên nếu thấy khác thường hãy đối chiếu với thay đổi đó.
10. Q4: mở bước review trên Website, đổi một câu trong Điều khoản và Publish, rồi bấm đặt: được yêu cầu xem và đồng ý lại; đặt lại thành công, chỉ một booking. Sau đó trả lại câu cũ.
