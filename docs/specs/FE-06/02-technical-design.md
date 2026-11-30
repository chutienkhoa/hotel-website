# FE-06 — Thiết kế kỹ thuật

**Ngày:** 2026-11-30 · **Trạng thái:** đề xuất M0, chưa triển khai · [Đặc tả](01-business-spec.md)

Không đổi framework, hợp đồng, PMS. **Không thêm dependency**, không biến môi trường mới.

## 1. Tái sử dụng

| Đã có | Dùng cho | Mở rộng |
| --- | --- | --- |
| `searchAvailability`, `createQuote` và schema, fixture (FE-02) | gọi PMS | truyền `signal` |
| `ERROR_CATALOG`, `readErrorDetails`, `PmsResult` | ánh xạ lỗi | — |
| `listRoomTypes`, `getRoomType`, `features/rooms` | tên, ảnh, mô tả theo `roomTypeCode` | hàm ghép |
| `loadSite`, `BookingClosedNotice`, `bookingAction` | đóng đặt phòng, liên hệ | đích nút "Đặt phòng" |
| `SearchBar`, `StayPanel`, `BannerDock` | giao diện M01–M03 | thành biểu mẫu hoạt động |
| `Field`, `SelectField`, `ErrorSummary`, `Notice`, `StateView`, `Button` | trường, lỗi, trạng thái | bộ tăng giảm số lượng |
| Mẫu `/api/contact` (kiểm `Origin`, giới hạn thân, hạn mức) | cửa gọi báo giá | tách phần dùng chung |
| Điều hướng client-side, spinner, `localeHref` | chuyển trang giữ tiêu chí | — |

## 2. Route

| Route | Vai trò | Dựng | Chỉ mục |
| --- | --- | --- | --- |
| `/rooms` (không tham số) | danh mục như hiện tại | server | `index` |
| `/rooms?checkIn&checkOut&adults&children[&room=slug:n…]` | kết quả | server, theo request | `noindex`, canonical `/rooms`, ngoài sitemap |
| `POST /api/booking/availability` | khối chi tiết phòng | Route Handler | `no-store` |
| `POST /api/booking/quote` | báo giá | Route Handler | `no-store` |

`/api` đã nằm ngoài `proxy.ts` và `robots` chặn. `/booking` để cho FE-07.

## 3. Cấu trúc

```text
src/features/booking/
├── criteria.ts            thuần: đọc, kiểm, ghi tiêu chí và giỏ trên URL
├── search-view.ts         thuần: ghép availability với phòng → view model
├── quote-view.ts          thuần: báo giá → view model (chữ tiền, ngày đã định dạng)
├── errors.ts              thuần: lỗi PMS → mã giao diện (union)
├── load-search.ts         server-only: site, availability, phòng
├── quote.ts, availability.ts  server-only: thân của hai Route Handler
├── limit.ts               hạn mức phía website
└── client/                useQuote (trạng thái, hủy, hết hạn), giỏ
src/templates/modern-tropical/booking/   SearchForm, GuestPicker, ResultRow, NightlyRates,
                                         Selection, QuoteSummary, StayCheck
```

Template chỉ nhận view model (ESLint, `test:boundary`). Client Component: biểu mẫu tìm, bộ chọn khách, giỏ và báo giá, khối chi tiết. Hàng phòng là Server Component.

## 4. Tiêu chí và giỏ

- **URL là nguồn duy nhất của tiêu chí.** Tham số: `checkIn`, `checkOut` (`YYYY-MM-DD`), `adults`, `children`, `room=slug:số` (lặp). Thiếu hoặc sai: hiện biểu mẫu kèm lỗi, **không gọi PMS**. Tham số lạ bị bỏ.
- Gửi biểu mẫu: `router.push` của `@/i18n/navigation` (client-side, không tải trước). Không có JavaScript: `<form method="get">` với `action` là `/rooms` theo locale vẫn dùng được.
- Đổi giỏ cập nhật URL bằng `history.replaceState` (Next đồng bộ `useSearchParams`, **không gọi server**), nên giỏ còn khi đổi ngôn ngữ, tải lại.
- Tải trang: số lượng trên URL bị cắt về `maxSelectable`; slug lạ hay hết phòng bị bỏ và báo cho khách.

## 5. Phản hồi cũ và cache

| Nơi | Cách |
| --- | --- |
| Tìm phòng (điều hướng) | Router bỏ lượt điều hướng bị thay; trang hiển thị luôn khớp URL. **Phải chứng minh bằng E2E** với phản hồi chậm của lượt cũ |
| Back, Forward | Router có thể dùng bản đã dựng. View model mang thời điểm đọc; cũ hơn 60 giây thì `router.refresh()` |
| Khối chi tiết, báo giá | mỗi lần gọi hủy lượt trước (`AbortController`), đánh số thứ tự và khóa theo dấu vân tay tiêu chí + giỏ; phản hồi không khớp bị bỏ |
| Đổi tiêu chí hoặc giỏ | xóa báo giá ngay |
| Cache | không cache availability, quote ở bất cứ đâu; adapter không cache `POST`; trang kết quả dựng theo request, header `no-store` (kiểm trên bản build) |

## 6. Báo giá

```text
Trình duyệt ─POST /api/booking/quote {locale, checkIn, checkOut, adults, children, rooms:[{slug, quantity}]}
  Route Handler: Origin hợp lệ · ≤ 8 KB · kiểm schema · hạn mức
     listRoomTypes(locale)  → slug → roomTypeCode
     createQuote(...)       → PMS
  ◀ QuoteView: quoteId, secondsLeft, bookingMode, lines[{slug, name, quantity, nights[]}],
               total, cancellation{revision, text, lang}, deposit{policyRevision, type, required, amount, hours, text, lang}
```

- `roomTypeCode` không rời server, cả trong lỗi: `SOLD_OUT.details.roomTypeCode` đổi thành `slug`.
- Chỉ gọi khi khách bấm; khóa nút khi đang gọi. Không tự gọi lại: PMS không có khóa chống trùng cho báo giá, mỗi lần tạo một bản ghi.
- Timeout (10 giây): báo "chưa lấy được", bấm lại được (báo giá không giữ phòng nên lặp là an toàn).
- **Hết hạn:** server tính `secondsLeft` từ `expiresAt`; trình duyệt đếm bằng đồng hồ đơn điệu, không phụ thuộc giờ máy khách.
- Giá khác lúc tìm: so từng giá đêm của báo giá với kết quả đang hiện, khác thì báo và làm mới kết quả. Chỉ so, không tính.
- Điều khoản tiếng Anh (Q6-13): nếu `cancellationPolicy.revision` trùng `site-config` đọc theo `en` thì dùng chữ đó; không thì chữ của báo giá, `lang="vi"` kèm `LegalFallbackNotice`.

## 7. Định dạng

- **Tiền:** chuỗi thập phân của PMS định dạng ở server bằng `Intl.NumberFormat` nhận chuỗi (không qua `number`); trình duyệt chỉ nhận chuỗi đã định dạng. Tiền tệ theo `currency` (PMS hiện cố định `VND`).
- **Ngày:** dựng từ `YYYY-MM-DD` ở `timeZone: 'UTC'` để không lệch ngày.
- **Ô ngày tối thiểu** (Q6-07): website không biết múi giờ khách sạn, đặt `min` = ngày UTC hôm nay trừ 1; PMS quyết `PAST_DATE`.

## 8. An toàn, tải và hạ tầng

- Không dữ liệu cá nhân. Log chỉ tên thao tác, mã lỗi, thời gian; không ghi thân.
- Route Handler theo mẫu liên hệ: chỉ `POST` JSON, `Origin` theo host cấu hình, giới hạn thân, schema chặt, `no-store`, `X-Robots-Tag`.
- Hạn mức phía website (một instance, trong bộ nhớ): báo giá 10/phút, khối chi tiết 20/phút. Trang kết quả không chặn được theo khách: **OPS-2 vẫn chặn phát hành** (Q6-05).
- Ngân sách lời gọi: [03 mục 5](03-api-integration.md#5-ngân-sách-lời-gọi).

## 9. Bàn giao sang FE-07

FE-07 cần đủ để gửi `POST /bookings` mà không tính lại gì:

| Dữ liệu | Nguồn | Giữ ở |
| --- | --- | --- |
| `checkInDate`, `checkOutDate`, `adults`, `children` | tiêu chí đã dùng để báo giá | trạng thái trong trình duyệt |
| `rooms[{slug, quantity}]` | giỏ của báo giá; server đổi sang `roomTypeCode` lúc gửi | trình duyệt |
| `quoteId`, `secondsLeft`, `bookingMode` | báo giá | trình duyệt |
| `acceptedCancellationPolicyRevision`, `acceptedDepositPolicyRevision` | `cancellation.revision`, `deposit.policyRevision` | trình duyệt |
| Chữ tóm tắt đã định dạng | `QuoteView` | trình duyệt |
| Khách, ghi chú, khóa chống trùng | **FE-07 tạo** | — |

- Giữ trong bộ nhớ trang (React context của `features/booking`), không lưu cookie, `localStorage` hay URL cho `quoteId`. Tải lại trang: mất báo giá, còn tiêu chí và giỏ trên URL, khách lấy báo giá mới.
- Không thêm khóa ký hay kho phiên. FE-07 được đổi cách giữ nếu thiết kế của nó cần, nêu ở M0 của FE-07.
- PMS không có thao tác đọc lại báo giá.

## 10. SEO, i18n, accessibility

- Kết quả: `noindex`, canonical `/rooms`; sitemap không đổi.
- Namespace `booking`; `home.search` chuyển thành `search`; chữ số nhiều theo ICU.
- Biểu mẫu có nhãn, `fieldset`, lỗi liên kết `aria-describedby`; kết quả, báo giá, hết hạn thông báo qua vùng trạng thái; đếm ngược chỉ đọc khi đổi phút hoặc hết hạn; bộ tăng giảm là nút có tên đầy đủ và giá trị đọc được; mục tiêu chạm ≥ 44.
- Chuyển trang giữ trang cũ kèm spinner; không `loading.tsx`.

## 11. Rủi ro kỹ thuật

| Rủi ro | Giảm thiểu |
| --- | --- |
| 60 lời gọi/phút dùng chung: một lượt tìm có thể tốn 3 + N | Q6-04, Q6-05; đo ở FE-06.7 |
| `availability` không có tên, chỉ `roomTypeCode` | ghép với danh sách phòng; loại không ghép được thì bỏ, ghi cảnh báo |
| Quy tắc lưu trú chỉ lộ khi báo giá | thông báo rõ theo `rule`, `limit` (Q6-09) |
| Ô ngày của trình duyệt hiển thị theo ngôn ngữ máy, khác chữ mockup | Q6-06 |
| `history.replaceState` và router cache chưa được kiểm trên Next 16.4.6 của repo | thử ở FE-06.1 trước khi dựng giỏ |
