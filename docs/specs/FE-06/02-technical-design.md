# FE-06 — Thiết kế kỹ thuật

**Ngày:** 2026-11-30 · **Trạng thái:** duyệt cùng Cổng 4 (2026-12-01, [ADR 033](../../decisions/033-booking-search-and-quote.md)); đã triển khai (ghi chú ở mục 12), PO nghiệm thu 2026-12-01 · [Đặc tả](01-business-spec.md)

Không đổi framework, hợp đồng, mã PMS. **Một dependency trực tiếp mới:** `react-day-picker` v10 (PO chấp nhận). **Một biến môi trường mới** theo [phương án 08](08-client-ip-and-rate-limit.md), đã triển khai ở 06.1.

## 1. Tái sử dụng

| Đã có | Dùng cho | Mở rộng |
| --- | --- | --- |
| `searchAvailability`, `createQuote`, schema, fixture (FE-02) | gọi PMS | truyền `signal` |
| `ERROR_CATALOG`, `readErrorDetails`, `PmsResult` | ánh xạ lỗi | — |
| `listRoomTypes`, `getRoomType`, `features/rooms` | tên, ảnh, mô tả theo `roomTypeCode` | hàm ghép |
| `loadSite`, `BookingClosedNotice`, `bookingAction` | đóng đặt phòng, liên hệ | đích nút "Đặt phòng" |
| `SearchBar`, `StayPanel`, `BannerDock` | giao diện M01–M03 | thành biểu mẫu hoạt động |
| `Dialog`, `Field`, `SelectField`, `ErrorSummary`, `Notice`, `StateView`, `Button` (`components/ui`) | hộp thoại, trường, lỗi, trạng thái | bộ tăng giảm, bảng nổi. **Chưa có component lịch** |
| Mẫu `/api/contact` (kiểm `Origin`, giới hạn thân, hạn mức) | cửa tìm và báo giá | tách phần dùng chung |
| `LanguageSwitcher` giữ query; spinner; `Link` nội bộ | giữ tiêu chí khi đổi trang | — |

## 2. Route

| Route | Vai trò | Dựng | Chỉ mục |
| --- | --- | --- | --- |
| `/rooms` (không tham số) | danh mục như hiện tại | server | `index` |
| `/rooms?checkIn&checkOut&adults&children[&room=slug:n…]` | kết quả | server cho lần mở; tìm lại tại chỗ | `noindex`, canonical `/rooms`, ngoài sitemap |
| `POST /api/booking/availability` | tìm lại, kiểm ở chi tiết | Route Handler | `no-store` |
| `POST /api/booking/quote` | báo giá | Route Handler | `no-store` |

`/api` nằm ngoài `proxy.ts` và bị `robots` chặn. `/booking` để cho FE-07.

## 3. Cấu trúc

```text
src/features/booking/
├── criteria.ts            thuần: đọc, kiểm, ghi tiêu chí và lựa chọn trên URL
├── dates.ts               thuần: chuỗi ngày, số đêm, ngày vô hiệu
├── availability-view.ts   thuần: ghép availability với phòng → view model
├── quote-view.ts          thuần: báo giá → view model (tiền, ngày đã định dạng)
├── errors.ts              thuần: lỗi PMS → mã giao diện (union)
├── load-search.ts         server-only: lần mở trang kết quả
├── availability.ts, quote.ts  server-only: thân hai Route Handler
├── limit.ts               giới hạn theo khách và trần hệ thống (06.1)
└── client/                useAvailability, useQuote, lựa chọn, URL
src/templates/modern-tropical/booking/
   SearchForm, DateRangePicker, GuestPicker, Stepper, Results, ResultRow,
   NightlyRates, Selection, QuoteSummary, BookingBar, QuoteSheet, StayCheck
```

`src/lib/request/` (06.1): địa chỉ khách tin cậy và ngữ cảnh lời gọi PMS, chỉ ở server. Template chỉ nhận view model (ESLint, `test:boundary`).

## 4. Tìm tại chỗ

Mục tiêu: đổi ngày hay số khách chỉ tốn **2** lời gọi PMS thay vì 3 + N ([03 mục 6](03-api-integration.md#6-ngân-sách-lời-gọi)).

1. **Mở trang kết quả** (từ trang khác, tải lại, đổi ngôn ngữ): server đọc `site-config`, danh sách phòng, `availability`, chi tiết từng phòng; dựng đầy đủ (HTML dùng được khi chưa có JavaScript).
2. **Đổi tiêu chí rồi bấm "Tìm phòng":** trình duyệt gọi `POST /api/booking/availability`; server gọi `availability` và danh sách phòng (đổi `roomTypeCode` → slug), trả view model; `history.pushState` URL mới. Mô tả và tiện nghi lấy từ dữ liệu của lần mở trang; loại phòng mới xuất hiện sau đó hiện không có hai phần này.
3. **Back, Forward, trang được phục hồi:** tiêu chí trên URL khác dữ liệu đang hiện, hoặc trang được phục hồi từ bộ đệm router, thì tìm lại (2 lời gọi). Không hiển thị tồn phòng cũ.
4. **Chọn số lượng:** chỉ đổi trạng thái và `history.replaceState`; 0 lời gọi.

Hệ quả: hàng phòng là Client Component (dữ liệu đổi tại trình duyệt), khác ưu tiên Server Component; đổi lấy ngân sách lời gọi. `roomTypeCode` vẫn chỉ ở server.

**Đã thử ở FE-06.2 (2026-12-01), đạt** trên Next 16.4.6, Chromium và WebKit, bản build production ngoài repo:

- `pushState`, `replaceState` không gọi server; `useSearchParams` và bộ đổi ngôn ngữ cập nhật theo; spinner chuyển trang không hiện.
- Back, Forward giữa các mục đã đẩy: không gọi server, component giữ nguyên, URL đổi → tìm lại.
- Rời trang rồi Back: trang dựng lại từ bộ đệm router với dữ liệu của lần mở đầu; nhận ra bằng mã lần dựng đã gặp → tìm lại.

## 5. Tiêu chí, phản hồi cũ và cache

- URL là nguồn của tiêu chí: `checkIn`, `checkOut`, `adults`, `children`, `room=slug:số` (lặp). Thiếu hoặc sai: hiện biểu mẫu kèm lỗi, **không gọi PMS**. Tham số lạ bị bỏ.
- Trang chủ, danh mục, chi tiết gửi biểu mẫu bằng `router.push` của `@/i18n/navigation` (không tải trước). Không có JavaScript: `<form method="get" action="/rooms">` theo locale.
- Số lượng trên URL bị cắt về `maxSelectable`; slug lạ hay hết phòng bị bỏ và báo khách.
- Mỗi lượt tìm hoặc báo giá hủy lượt trước (`AbortController`), đánh số thứ tự và khóa theo dấu vân tay tiêu chí + lựa chọn; phản hồi không khớp bị bỏ. Hủy ở trình duyệt **không** hoàn lại lời gọi PMS đã gửi.
- Không cache availability, quote ở đâu; phân loại đầy đủ ở [03 mục 5](03-api-integration.md#5-phân-loại-dữ-liệu-và-cache).

## 6. Bộ chọn ngày

- Giá trị vào và ra là hai chuỗi `YYYY-MM-DD`; đổi sang `Date` chỉ ở một hàm, dựng từ năm, tháng, ngày lúc giữa trưa.
- `mode="range"` có điều khiển: dùng ngày vừa bấm (`triggerDate`) cùng ô đang chọn, **không** dùng cách tự nới khoảng mặc định của thư viện.
- Chỉ nhập `react-day-picker`, `react-day-picker/locale/vi`, `…/locale/en-GB`; không nhập gói gộp mọi ngôn ngữ, không nhập `date-fns` trực tiếp, không dùng CSS mặc định (đặt `classNames` bằng token).
- Lịch chỉ dựng sau khi khách mở (không dựng ở server); tải theo nhu cầu.
- Nâng cấp dần: HTML ban đầu là `<input type="date">`; sau khi hydrate đổi thành nút mở bộ chọn.
- Ngày vô hiệu: trước ngày UTC hôm nay trừ 1; website không biết múi giờ khách sạn, PMS quyết `PAST_DATE`.
- Tiêu đề tháng mặc định tiếng Việt là "Tháng Mười Hai 2026": đặt formatter cho đúng "Tháng 12, 2026".
- Hộp thoại, bảng nổi, trả focus là phần website tự làm.

### Kết quả thử (2026-11-30, bản sao ngoài repo, PMS giả lập)

| Mục | Kết quả |
| --- | --- |
| Phiên bản | `react-day-picker` 10.0.2 trên Next 16.4.6, React 19.3.1, TypeScript 6.0.3, Node 24: `tsc`, ESLint (thư mục template), `next build` đạt |
| Giấy phép | MIT; kéo thêm `date-fns` 4.4.0 và `@date-fns/tz` 1.5.0, cùng MIT. Lockfile thêm đúng ba gói |
| VI, EN | tiêu đề, thứ, nhãn nút, nhãn ngày đúng ngôn ngữ; tuần bắt đầu Thứ Hai |
| Bàn phím | mũi tên (kèm Shift), Home, End, PageUp, PageDown, Enter, Space đúng; mũi tên không vào ngày vô hiệu |
| Ngày vô hiệu | trả phòng không sau nhận phòng, quá 366 đêm bị chặn; đổi ngày nhận xóa ngày trả không còn hợp lệ |
| Trình duyệt, múi giờ | Chromium, WebKit; Hồ Chí Minh, Los Angeles, Kiritimati, London: cùng giá trị, không lỗi console |
| Responsive | 320, 390 xếp dọc; 768, 1280 hai tháng, rộng 672; ô 44 × 44; không cuộn ngang (sau khi đặt nút điều hướng tuyệt đối và đệm ngang 6) |
| Accessibility tự động | axe: 22 quy tắc đạt, 0 vi phạm; tương phản 1–2 phần tử "chưa kết luận", đo lại với theme ở 06.3 |
| Cỡ tải thêm | một tệp ≈ 79 KB (≈ 23 KB gzip), gồm hai ngôn ngữ và mã thử |
| **Chưa kiểm** | trình đọc màn hình, Firefox, thiết bị thật (FE-10); hộp thoại và theme thật |

Bản sao và công cụ thử đã xóa; repo không đổi `package.json`.

## 7. Báo giá

```text
Trình duyệt ─POST /api/booking/quote {locale, checkIn, checkOut, adults, children, rooms:[{slug, quantity}]}
  Route Handler: Origin hợp lệ · ≤ 8 KB · kiểm schema · hạn mức website
     listRoomTypes(locale)  → slug → roomTypeCode
     createQuote(...)       → PMS            (+ site-config(en) khi locale = en)
  ◀ QuoteView: quoteId, secondsLeft, bookingMode, lines[{slug, name, quantity, nights[]}],
               total, cancellation{revision, text, lang}, deposit{policyRevision, type, required, amount, hours, text, lang}
```

- `roomTypeCode` không rời server, cả trong lỗi: `SOLD_OUT.details.roomTypeCode` đổi thành `slug`.
- Chỉ gọi khi khách bấm; khóa nút khi đang gọi. Không tự gọi lại: PMS không có khóa chống trùng, mỗi lần tạo một bản ghi và mã mới.
- Quá hạn 10 giây: "chưa lấy được", bấm lại được vì báo giá không giữ phòng.
- **Hết hạn:** server tính `secondsLeft` từ `expiresAt`; trình duyệt đếm bằng đồng hồ đơn điệu.
- Giá khác lúc tìm: chỉ **so** giá từng đêm của báo giá với kết quả đang hiện; khác thì báo và tìm lại một lần. `SOLD_OUT`, `ROOM_TYPE_NOT_PUBLISHED`: tìm lại một lần.
- Điều khoản tiếng Anh: nếu `cancellationPolicy.revision` trùng `site-config` đọc theo `en` thì dùng chữ đó; không thì chữ của báo giá, `lang="vi"` kèm `LegalFallbackNotice`. Điều khoản cọc: bản Việt kèm thông báo.
- **Định dạng:** tiền định dạng ở server bằng `Intl.NumberFormat` nhận chuỗi thập phân (không qua `number`), tiền tệ theo `currency`; ngày dựng ở `timeZone: 'UTC'`.

## 8. An toàn và giới hạn tần suất

- Không dữ liệu cá nhân. Log chỉ tên thao tác, mã lỗi, thời gian; không ghi thân, không ghi địa chỉ khách.
- Hai Route Handler: chỉ `POST` JSON, `Origin` theo host cấu hình, giới hạn thân, schema chặt, `no-store`, `X-Robots-Tag`.
- Địa chỉ khách tin cậy, giới hạn theo khách, trần hệ thống và cấu hình: [08](08-client-ip-and-rate-limit.md). Đã có từ 06.1: route đặt phòng gọi `takeBookingSlot` trước khi gọi PMS và trả `bookingLimitedResponse` khi bị từ chối.

## 9. Bàn giao sang FE-07

| Dữ liệu | Nguồn | Giữ ở |
| --- | --- | --- |
| `checkInDate`, `checkOutDate`, `adults`, `children` | tiêu chí đã dùng để báo giá | trạng thái trong trình duyệt |
| `rooms[{slug, quantity}]` | lựa chọn của báo giá; server đổi sang `roomTypeCode` lúc gửi | trình duyệt |
| `quoteId`, `secondsLeft`, `bookingMode` | báo giá | trình duyệt |
| `acceptedCancellationPolicyRevision`, `acceptedDepositPolicyRevision` | `cancellation.revision`, `deposit.policyRevision` | trình duyệt |
| Chữ tóm tắt đã định dạng | `QuoteView` | trình duyệt |
| Khách, ghi chú, khóa chống trùng | **FE-07 tạo** | — |

Giữ trong bộ nhớ trang (React context của `features/booking`); `quoteId` không vào cookie, `localStorage`, URL. Tải lại hoặc đổi ngôn ngữ: mất báo giá, còn tiêu chí và lựa chọn trên URL. PMS không có thao tác đọc lại báo giá.

## 10. SEO, i18n, accessibility

- Kết quả: `noindex`, canonical `/rooms`; sitemap không đổi.
- Namespace `booking`; `home.search` chuyển thành `search`; số nhiều theo ICU.
- Nhãn, `fieldset`, lỗi liên kết `aria-describedby`; kết quả, báo giá, hết hạn thông báo qua vùng trạng thái; đếm ngược chỉ đọc khi đổi phút hoặc hết hạn; bộ tăng giảm là nút có tên đầy đủ và giá trị đọc được; mục tiêu chạm ≥ 44; hộp thoại giữ và trả focus.
- Chuyển trang giữ trang cũ kèm spinner; không `loading.tsx`.

## 11. Rủi ro kỹ thuật

| Rủi ro | Giảm thiểu |
| --- | --- |
| History API và router cache trên Next của repo | thử ở FE-06.2, có phương án lùi (mục 4) |
| Lịch trong hộp thoại và theme thật khác bản thử | kiểm bàn phím, tương phản ở 06.3 |
| 60 lời gọi/phút | mục 4; [08](08-client-ip-and-rate-limit.md); kiểm Staging trước phát hành |
| `availability` chỉ có `roomTypeCode` | ghép với danh sách phòng; loại không ghép được thì bỏ, ghi cảnh báo |
| Quy tắc lưu trú chỉ lộ khi báo giá | thông báo rõ theo `rule`, `limit`; backlog B6-1 |

## 12. Ghi chú triển khai (2026-12-01)

Cấu trúc thực tế khác mục 3 ở các điểm sau; hành vi theo thiết kế.

| Điểm | Thực tế |
| --- | --- |
| Tệp thêm | `pick.ts` (chọn khoảng ngày), `money.ts`, `api.ts` (biên chung hai cửa), `page-start.ts`, `handoff.tsx` |
| `client/` | `api.ts`, `countdown.ts`, `results.ts` (hàm thuần), `use-booking-results.ts`, `use-stay-search.ts`, `use-stay-check.ts` |
| Template | thêm `ResultsView`, `ResultsBody`, `ResultsStates`, `StandaloneSearch`, `SearchCard`, `Calendar`, `DatePicker`, `Alert`, `HotelLink`; component cũ `SearchBar`, `StayPanel` đã bỏ |
| Biên chung | `src/lib/request/guard.ts`: kiểm `Origin`, loại và cỡ thân, dùng cho liên hệ và đặt phòng |
| `SiteView` | thêm `bookingMode`; nút "Đặt phòng" trỏ `/rooms` |
| Bàn giao FE-07 | `BookingHandoffProvider` ở layout `[locale]`; giữ khi chuyển trang trong website, xóa khi đổi tiêu chí hoặc lựa chọn |
| PMS giả lập | chế độ trình diễn có phòng trống và báo giá; `POST /__mock/demo?booking=open` mở đặt phòng |

## 13. Giá trung bình đêm ở thẻ phòng (PO 2026-12-01)

| Điểm | Cách làm |
| --- | --- |
| Tính | ở server: `averagePerNight` (`money.ts`) chia `subtotal` cho số dòng `nightlyBreakdown` bằng số nguyên (`BigInt`), không qua `number`; một đêm trả nguyên chuỗi PMS |
| View model | `OfferedRoom.averagePrice` (chuỗi đã định dạng, tùy chọn); `price` (cả kỳ) giữ cho khối kiểm tra kỳ lưu trú; `nights` giữ để so với báo giá |
| Thẻ phòng | `ResultRow`: nhãn, giá 22 đậm, "Cho 1 phòng"; bỏ `NightlyRates`. Dưới 1280: giá trái, tình trạng và bộ đếm phải; mobile xếp dọc; từ 1280 ở cột phải |
| Không đổi | báo giá (`QuoteSummary`), Chi tiết loại phòng (`StayCheck`), luồng đặt phòng, hợp đồng và lời gọi PMS |
| Nếu PMS sau này trả giá trung bình | dùng số của PMS thay phép chia (đổi hợp đồng: website nhận trường mới trước) |
