# UI-01, UI-02, UI-03 — Tích hợp API

**Ngày:** 2026-11-29 · **Trạng thái:** áp dụng phương án A. Hợp đồng canonical: `docs/development/contracts/public-api-v1/`; mô tả hành vi: `hotel/docs/specs/PMS-0034-public-api-contract.md`.

## 1. Chọn phương án (ML-Q05)

| Phương án | Đánh giá |
| --- | --- |
| **A. `?locale=vi\|en`, PMS giải fallback** (đề xuất) | Một nguồn quy tắc; thân gọn; URL phân biệt ngôn ngữ nên cache rõ; không `locale` giữ nguyên hợp đồng cũ |
| B. Trả cả hai ngôn ngữ trong một phản hồi | Phá consumer đang kiểm `additionalProperties: false` trừ khi cũng thêm cờ chọn; website phải tự giữ quy tắc fallback; thân nặng gấp đôi ở văn bản pháp lý |
| C. `Accept-Language` | Consumer vô tình gửi header sẽ đổi hình dạng phản hồi; cần `Vary` |

## 2. Thao tác

| Thao tác | `locale` |
| --- | --- |
| `GET /site-config` | Mới |
| `GET /website-content`, `/website-content/preview` | Mới |
| `GET /room-types`, `/room-types/{slug}` | Mới |
| Ảnh phòng, availability, quote, booking, reconcile, manage-booking | Không đổi |

- Không có tham số: thân và `ETag` **y như hiện nay**.
- `vi` hoặc `en`: hình dạng bản địa hóa. Giá trị khác, rỗng hoặc lặp tham số: `400 INVALID_INPUT`, `fields` gồm `locale`.
- Điều kiện `404`, quyền, header, giới hạn tần suất, preview `no-store` và `noindex`: không đổi.

## 3. Hình dạng bản địa hóa

Cùng cấu trúc cũ, thêm:

| Schema mới | Thêm so với schema cũ |
| --- | --- |
| `site-config-localized` | `localization { locale, fallbackFields }` |
| `website-content-localized-response` | `localization`; `content.heroEyebrow`, `content.heroSlogan` (chuỗi hoặc `null`, luôn có mặt); `content.amenities[]` (UI-03, luôn có mặt, có thể rỗng) |
| `website-content-localized-preview-response` | Như trên |
| `room-type-list-localized` | `localization { locale }` |
| `room-type-detail-localized` | `localization` |

- Giá trị văn bản đã được giải theo locale; không trả cả hai ngôn ngữ, không có khóa `…En`.
- `fallbackFields`: đường dẫn các trường **không rỗng** đang lấy từ bản gốc vì thiếu bản tiếng Anh, từ vựng đóng: `tagline`, `aboutText`, `heroTitle`, `heroEyebrow`, `heroSlogan`, `heroCtaLabel`, `receptionHours`, `privacyText`, `termsText`, `highlights[0]`…`highlights[5]` (website-content); `tagline`, `cancellationPolicy.text` (site-config); `roomType.name`, `roomType.description` (chi tiết). Luôn `[]` với `vi`.
- `site-config.tagline` giữ quy ước chuỗi `""` khi chưa có.
- UI-03: `content.amenities[]` gồm tối đa 12 mục **đang hiển thị** theo thứ tự cấu hình: `{ "icon": "WIFI", "title": "…", "description": "…" | null }`. `icon` là khóa dạng `^[A-Z][A-Z0-9_]*$` (danh mục mở như tiện nghi phòng). Từ vựng `fallbackFields` thêm `amenities[i].title`, `amenities[i].description` theo chỉ số trong mảng trả về. Không thêm thao tác hay request; đổi tiện ích chỉ ra công khai khi publish và đổi `ETag` theo phiên bản. Hình dạng không `locale` không có trường này.

Ví dụ `GET /website-content?locale=en` (rút gọn):

```json
{ "contentVersion": 4, "templateCode": "modern-tropical", "publishedAt": "2026-12-01T03:00:00Z",
  "localization": { "locale": "en", "fallbackFields": ["privacyText", "highlights[1]"] },
  "content": { "heroEyebrow": "A peaceful escape in", "heroTitle": "Nha Trang", "heroSlogan": "Good Stays\nBrighter Days",
               "highlights": ["Quiet retreat", "Wi-Fi miễn phí"], "privacyText": "Chúng tôi…" } }
```

## 4. Cache, `ETag`, làm mới

| Phản hồi | `ETag` khi có `locale` | Đổi khi |
| --- | --- | --- |
| website-content | `"website-content-v{n}-{locale}"` | Publish |
| site-config, room-types, chi tiết | Băm đúng thân gửi đi (đã gồm `localization.locale`) | Publish, đổi bản dịch loại phòng, kích hoạt chính sách, đổi cấu hình |
| preview | Không có | — |

`Cache-Control` giữ `private, no-cache`. Website giữ một bản theo `(thao tác, slug, locale)`, chỉ dùng khi PMS trả `304`; không TTL, không phục vụ bản cũ khi lỗi. Ảnh phòng không phụ thuộc locale.

**Số lời gọi:** mỗi lượt trang dùng đúng các thao tác và số lần như hiện nay, chỉ thêm tham số. Đổi ngôn ngữ vốn đã dựng lại server nên không phát sinh lời gọi mới. Ngân sách của FE-04 giữ nguyên; B-4 (giới hạn tần suất) vẫn mở.

## 5. Đồng bộ hợp đồng

| Nơi | Việc |
| --- | --- |
| Website, canonical | 5 schema mới; `$defs` mới trong `common` (`contentLocale`, `localization`, nội dung bản địa hóa); fixture `*.localized-vi`, `*.localized-en` (có và không fallback, thưa); `manifest.json`; negative control: thân cũ bị schema mới từ chối và ngược lại, `locale` lạ, thiếu `localization`, `fallbackFields` ngoài từ vựng, `fallbackFields` không rỗng với `vi`; README |
| Website | `schemas.ts`, kiểu sinh (`pnpm contract:types`, 20 → 25 schema), validator test, mock PMS trả fixture theo `locale` |
| PMS | Làm mới bản sao từng byte, `PROVENANCE.sha256`, README nguồn; `JsonSchemaSubsetValidator` thêm từ khóa nếu cần (vẫn thất bại với từ khóa lạ); test hợp đồng cho phản hồi thật |

Schema, fixture và negative control cũ **không sửa**: đó là bằng chứng tương thích. Không thêm trường tùy chọn vào schema cũ.

## 6. Tương thích và thứ tự triển khai

| Website | PMS | Kết quả |
| --- | --- | --- |
| Cũ | Cũ | Như hiện nay |
| Cũ | Mới | Như hiện nay (không gửi `locale`) |
| Mới | Mới | Đa ngôn ngữ |
| Mới | Cũ | PMS bỏ qua tham số, trả hình dạng cũ; website từ chối theo schema và hiện gián đoạn |

**Triển khai PMS trước, website sau.** Quay lui: website trước, PMS sau. Ghi vào hướng dẫn triển khai ở M3.
