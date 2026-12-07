# WEB-I18N-01 — M2: triển khai PMS và API Contract

Ngày: 2026-12-07. Trạng thái: **triển khai local trên `hotel-system` (`develop-v2`), chưa commit, chờ PO review. Chưa bắt đầu M3; mã Website không đổi.**

Căn cứ: [đặc tả M1](01-m1-architecture-and-spec.md), [quyết định](02-milestone-plan-and-po-decisions.md).

## 1. Đã làm

| Phần | Nội dung |
| --- | --- |
| Database | `V114` cột `translations`; `V115` `legal_translation`, `public_quote_presentation`, `booking_terms_acceptance`, `reservation.guest_locale`; `V116` `email_template.language` rộng 16, CHECK năm locale, cập nhật hàm kiểm pin |
| Quản trị (giao diện VI/EN) | Website Settings → **Nội dung (JA/ZH/KO)**; → **Văn bản pháp lý** (duyệt/rút, EN/JA/ZH-CN/KO); tab Website của loại phòng → **Bản dịch** (JA/ZH/KO, mô tả ảnh thêm EN) |
| Public API | `localizationVersion=2` cho năm locale, `/localization-readiness`, quote v2, Manage Booking detail v2 |
| Booking | Lưu `guest_locale` và bằng chứng chấp thuận; cổng Q4 ở submit |

Quyền: nhập bản dịch nội dung cần `MANAGE_WEBSITE_CONFIG`; bản dịch phòng cần `MANAGE_ROOM_TYPE`; duyệt/rút bản dịch pháp lý cần `PUBLISH_WEBSITE`. Không thêm quyền mới. Mọi thao tác ghi audit.

Bản dịch nội dung đi vào **bản nháp**, khách thấy sau Publish. Bản dịch phòng và việc duyệt pháp lý có hiệu lực ngay.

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
- Tiện ích đang ẩn không hiện trên màn nhập bản dịch cho tới khi bật hiển thị.
- Hai chỗ trùng câu VI dùng chung một bản dịch.
- Publish xảy ra đúng trong lúc submit đang chạy được xét theo thời điểm kiểm, không khóa publication.
- Trang EN pháp lý hiện tại (hợp đồng cũ) vẫn hiện bản EN chưa duyệt cho tới khi Website chuyển sang v2 (M3/M4).

## 5. Kiểm thử

Chạy trong bản sao riêng của working tree, PostgreSQL bằng Testcontainers.

@@TESTS@@

## 6. Hướng dẫn PO nghiệm thu (LOCAL)

Cần ứng dụng PMS chạy với mã hiện tại (khởi động lại từ IDE; Claude không tự restart). Đăng nhập ADMIN.

1. **Nội dung:** Website Settings → Nội dung (JA/ZH/KO) → chọn 日本語, nhập vài mục, Lưu. Nút Publish ở trang nội dung phải bật; Publish.
2. **Phòng:** mở một loại phòng → tab Website → Bản dịch; nhập tên tiếng Hàn và mô tả ảnh tiếng Anh, Lưu.
3. **Pháp lý:** Website Settings → Văn bản pháp lý → English: bản đang lưu hiện sẵn nhưng ghi "Chưa duyệt". Thử duyệt một bản thử nghiệm rồi **Rút phê duyệt** (đừng để lại bản duyệt của nội dung DEMO).
4. **API:** gọi với service key LOCAL: `site-config?locale=ja&localizationVersion=2`, `website-content?locale=ja&localizationVersion=2`, `localization-readiness`.
5. **Website hiện tại** (`:3000`): trang VI/EN, đặt phòng và Manage Booking phải như trước.
6. **Q4:** mở bước review trên Website, đổi một câu trong Điều khoản và Publish, rồi bấm đặt: phải được yêu cầu xem và đồng ý lại; đặt lại thành công và chỉ có một booking.
