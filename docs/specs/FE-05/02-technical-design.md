# FE-05 — Thiết kế kỹ thuật

**Ngày:** 2026-11-29 · **Trạng thái:** đề xuất M0, chưa triển khai, trừ mục 11 (nhóm GN, đã triển khai) · [Đặc tả](01-business-spec.md)

Không đổi kiến trúc, framework, hợp đồng, PMS. **Không thêm dependency**, không biến môi trường mới. `next.config.ts` không cần đổi cho ảnh.

## 1. Tái sử dụng

| Nền | Dùng nguyên | Mở rộng tối thiểu |
| --- | --- | --- |
| FE-01 | `getServerConfig().canonicalOrigin`, i18n, `proxy.ts` | — |
| FE-02 | `getSiteConfig`, `getWebsiteContent`, `listRoomTypes`, `getRoomType`, `ETag`, khử trùng trong một render | không sửa `lib/pms` |
| FE-03 | `Shell`, header, footer, `HeroBanner`, `Breadcrumb`, `Chip`, `StateView`, `Notice`, `Skeleton`, `ImageFrame`, `buttonClass`, `BookingLink`, `not-found`, `error` | `HeroBanner`: bậc cỡ tiêu đề dài cho banner trang con; thanh dock chồng mép (P1) |
| FE-04 | Route ảnh, `roomImageUrl`, `SearchBar`, `SectionHeading`, `CONTAINER`, `publicPageMetadata`, `metaDescription`, `safeMapUrl`, `heroImage`, `galleryImages` | chuyển phần dùng chung ra khỏi `home/`; `ArrowLink`, `RoomCard` không đổi |

### Kiểm lại route ảnh FE-04 (không xây lại)

Đã đọc mã `features/rooms/image-proxy.ts`, `image-url.ts`, route `/media/room-types/[slug]/[imageId]` và `next.config.ts` ở `734abea`.

| Yêu cầu Issue #6 | Hiện có |
| --- | --- |
| Cùng origin, adapter server-only, khóa dịch vụ không tới trình duyệt, không redirect sang PMS | Có |
| `Cache-Control: public, max-age=31536000, immutable`, `ETag`, `If-None-Match` | Có; lỗi trả `no-store` |
| Ảnh đổi ⇒ `contentVersion` đổi ⇒ URL đổi | Có (`v`) |
| `next/image` allowlist origin website | `images.localPatterns`, không `remotePatterns` |
| Biến thể `card`, `detail`, `hero` | Có; PMS cho `detail` và `hero` cùng một tệp ≤ 1600 px, `card` ≤ 800 px |

FE-05 chỉ **gọi** `roomImageUrl` với biến thể phù hợp. Điểm còn mở không thuộc FE-05: route nhận mọi `v` nguyên dương (FE-04 B-5, FE-09).

## 2. Route

```text
src/app/[locale]/
├── rooms/
│   ├── (catalog)/{page.tsx, loading.tsx}     # /rooms
│   └── [slug]/page.tsx                        # /rooms/{slug} — KHÔNG có loading.tsx phía trên
├── gallery/page.tsx
├── about/{page.tsx, loading.tsx}
├── location/{page.tsx, loading.tsx}
├── contact/{page.tsx, loading.tsx}
├── privacy/{page.tsx, loading.tsx}
├── terms/{page.tsx, loading.tsx}
└── cancellation-policy/{page.tsx, loading.tsx}
```

**404 đúng mã HTTP:** `loading.tsx` bao cả segment con, khiến phản hồi bắt đầu stream với 200 trước khi `notFound()` chạy (đã ghi chú ở `(home)/loading.tsx`). Vì vậy khung chờ danh mục nằm trong nhóm `(catalog)`, `rooms/` không có `loading.tsx`; trang chi tiết `await getRoomType` **trước** mọi `<Suspense>`. `generateMetadata` và trang dùng chung một lời gọi (khử trùng của React). Kiểm bằng mã HTTP trên bản build.

Khung chờ của About, Location, Contact khai cùng `data-header` với trang ([mục 11.7](#117-thiết-kế-điều-hướng-po-duyệt-2026-11-29), N-5).

## 3. Feature và view model

```text
src/features/
├── rooms/            view-model.ts (thuần) · load-rooms.ts, load-room.ts (server-only) · image-url, image-proxy (có sẵn)
├── content/          view-model.ts (thuần) · load-content.ts (server-only): about, location, contact, chính sách
├── website-config/   + contact-links.ts (tách từ view-model) · hero-manifest (slot mới) · gallery-manifest (danh mục)
├── home/             dùng lại hàm ánh xạ phòng của features/rooms, hành vi không đổi
└── seo/              public-routes.ts, metadata.ts
```

| Kiểu | Nội dung (chỉ trường công bố cần dùng) |
| --- | --- |
| `RoomCatalogState` | `ready{rooms[{slug, name, capacity, image?, description?, amenities[]}]}` · `error` |
| `RoomDetailState` | `ready{room{slug, name, capacity, description?, amenities[], images[{src, thumb, alt}], coverIndex}, policy?}` · `not-found` · `unavailable` |
| `AmenityKey` | `'wifi' \| 'air-conditioning'`; mã PMS khác bị loại ở biên |
| `ContentPage` | `ready{…khối tùy chọn}` · `empty` · `unavailable` (và `degraded` cho Location, Contact) |
| `GalleryView` | `{categories[{id, label}], images[{src, alt, category?}]}` |

`templates/` chỉ nhận view model; không import `lib/pms` hay cấu hình server (ESLint, `test:boundary`). `invalid-request` của adapter ở slug (slug sai mẫu) ánh xạ thành `not-found`.

## 4. Template và component

`TemplateModule` thêm `rooms` (Catalog, CatalogLoading, Detail, MoreRooms, MoreRoomsLoading) và `pages` (Gallery, About, Location, Contact, TextPage, ContentLoading, Unavailable). `home.Unavailable` được tổng quát hóa thành khối dùng chung.

| Component | Loại | Ghi chú |
| --- | --- | --- |
| `RoomRow`, `RoomCompactCard`, `AmenityList` | Server | hàng M02, thẻ ngang M03 (FE-03 V-08 hoãn tới đây) |
| `RoomGallery` | **Client** | ảnh chính, mũi tên, ảnh nhỏ, nhãn đếm |
| `components/ui/Tabs` | **Client** | mẫu WAI-ARIA; nội dung mọi tab render sẵn ở server, ẩn bằng thuộc tính |
| `StayPanel` | Server | chỉ trình bày, `fieldset disabled`, không `<form>` |
| `GalleryMosaic` (chip + lưới) | **Client** | lọc cục bộ, không gọi mạng |
| `StoryBand`, `FeatureColumns`, `QuoteBand`, `ContactList`, `ContactActions`, `MapBlock`, `CtaBand`, `TextPage` | Server | `TextPage` tách đoạn theo dòng trống, `whitespace-pre-line` |

Chỉ ba Client Component mới. Màu và khoảng cách thêm ở `theme.css` dạng token; không đặt phông ở component (ADR 021).

## 5. Luồng dữ liệu

1. `layout.tsx`: `loadSite()` như hiện tại. Layout không render lại khi chuyển trang client-side, nên mỗi trang tự xử lý `loadSite()` không sẵn sàng ([mục 11.6](#116-lỗi-nội-dung-trống-khi-pms-lỗi-lúc-chuyển-trang)).
2. P1: `listRoomTypes()` rồi `getRoomType` cho mọi phòng (song song); `NOT_FOUND` bỏ hàng, lỗi khác bỏ phần bổ sung.
3. P2: `getRoomType(slug)` (chặn, quyết định 404) → render; `listRoomTypes()` cho phòng khác trong `<Suspense>`. Chính sách hủy lấy từ `loadSite()` (thêm `cancellationPolicy.text` vào view model, chỉ trường `text`).
4. P4: `getWebsiteContent()`; `listRoomTypes()` cho cover (Q5-10).
5. P5, P6: `getWebsiteContent()` không chặn: lỗi ⇒ `degraded`.
6. P7, P8: `getWebsiteContent()`. P9: chỉ `loadSite()`.

Không truyền `clientIp` (FE-09). Không cache theo thời gian (PO-4).

## 6. Ảnh

| Vị trí | Nguồn, biến thể | `sizes` (ý) |
| --- | --- | --- |
| Hàng danh mục, thẻ phòng khác, ảnh nhỏ | PMS `card` | theo bề rộng ô; ảnh nhỏ ≈ 115 px |
| Ảnh chính, ảnh rộng, cover ở About | PMS `detail` | 1280+: 612 px; dưới đó 100vw |
| Open Graph phòng | PMS `hero` | — |
| Banner, `about-story`, `location-map`, `location-cta`, `contact-side` | `public/instance/hero/` | theo khối |
| Gallery | `public/instance/gallery/` | theo cột |
| `palm-outline`, `palms-about` | tài sản template | `alt=""` |

**Cấu hình instance** (chỉ khi Q5-07, Q5-10 được duyệt; tương thích ngược, mọi trường mới là tùy chọn). Phần `gallery.json` và dòng "Gallery" của bảng trên đã thay bởi [ADR 026](../../decisions/026-pms-managed-hotel-gallery.md) (ảnh từ PMS, `/media/gallery/{imageId}`):

- `HERO_SLOTS` thêm `about-story`, `contact-side`, `location-map`, `location-cta`.
- `gallery.json` thêm `categories` (≤ 8; `id` chữ thường, `label.vi`, `label.en` ≤ 30) và `images[].category`. Ảnh trỏ danh mục không khai ⇒ tệp sai.
- Schema đang `strict`: tệp có khóa mới đưa vào **bản build cũ** sẽ bị bỏ cả tệp. FE-11 phải triển khai mã trước hoặc cùng lúc với cấu hình. Cập nhật [designs/README](../../designs/README.md#cấu-hình-ảnh-của-instance) và ADR 020 khi triển khai.

## 7. SEO

| Trang | Title (mẫu `%s \| {hotel}`) | Description | Lập chỉ mục khi | Sitemap | Ảnh OG |
| --- | --- | --- | --- | --- | --- |
| P1 | Phòng | chuỗi i18n | danh sách đọc được và ≥ 1 phòng | như trên | slot `rooms` |
| P2 | `name` | `description`, dự phòng i18n | phòng đọc được | từng slug trong `room-types` | cover (`hero`) |
| P3 | Thư viện ảnh | i18n | ≥ 1 ảnh | như trên | slot `gallery` |
| P4 | Giới thiệu | `aboutText`, dự phòng i18n | có `aboutText`, `highlights` hoặc `tagline` | như trên | slot `about` |
| P5 | Vị trí | i18n + địa chỉ | đủ nguồn và có địa chỉ hoặc `mapUrl` | như trên | slot `location` |
| P6 | Liên hệ | i18n | đủ nguồn và có ít nhất một kênh | như trên | slot `contact` |
| P7, P8 | tiêu đề trang | i18n | văn bản khác rỗng | như trên | — |
| P9 | tiêu đề trang | i18n | chính sách khác `null` | như trên | — |

- Canonical và hreflang (`vi`, `en`, `x-default`) đặt ở từng trang; URL theo `CANONICAL_ORIGIN`. Description cắt bằng `metaDescription`.
- 404, gián đoạn, rỗng: giữ `noindex` mặc định của layout.
- **Sitemap đổi hành vi:** hiện chỉ có `/` và không gọi PMS. FE-05 làm `sitemap.ts` bất đồng bộ, đọc `site-config`, `website-content`, `room-types` (3 lời gọi); chỉ đưa URL đủ điều kiện lập chỉ mục. Nguồn lỗi ⇒ bỏ URL phụ thuộc, sitemap vẫn trả được và luôn có `/`. Không bịa `lastModified`. Test FE-04 TP4-24 phải đổi theo.
- Không JSON-LD, không analytics.

## 8. i18n và accessibility

- Namespace mới: `rooms`, `amenities`, `gallery`, `about`, `location`, `contact`, `policies`; `home.search` chuyển thành `search`. Hai tệp đủ khóa như nhau.
- `RoomGallery`: nút có nhãn "Ảnh trước", "Ảnh sau", "Xem ảnh {n} trên {total}"; ảnh đang chọn `aria-current`; đổi ảnh được báo qua vùng `aria-live`; phím trái, phải trong cụm ảnh nhỏ.
- `Tabs`: `tablist`/`tab`/`tabpanel`, phím mũi tên, Home, End; focus thấy rõ.
- Chip: `aria-pressed` (đã có); số ảnh sau lọc được báo qua vùng trạng thái.
- Mỗi trang một H1; thứ tự đọc khớp thứ tự nhìn thấy khi xếp một cột.
- Tương phản banner: đo từng trang (FE-03 V-01 để lại M11 tiêu đề 2,6 và M12 eyebrow 3,9 với phông cũ; phải đo lại với Reddit Sans). Xử lý theo Q5-16.
- Header: `transparent` có ảnh mà không khai `headerWash` đang nhận gradient 14% (luật CSS chung, áp cả Contact); giữ nguyên, đo và ghi kết quả.

## 9. Tải trước và hiệu năng

FE-04 đo 9/10 lời gọi `getSiteConfig` của một lượt mở trang đến từ tải trước liên kết header, footer; đo lại ngày 2026-11-29 ở [mục 11.3](#113-hiện-trạng-đo-được-production). Khi trang đích tồn tại, hành vi tải trước của route động **phải đo lại**, không suy đoán. PO yêu cầu không tải trước hàng loạt; đã tắt mặc định ở mọi liên kết nội bộ (Q5-17, [mục 11.7](#117-thiết-kế-điều-hướng-po-duyệt-2026-11-29), N-1); không đổi hình thức. Ảnh PMS chưa có trong cache của trình tối ưu tốn một lời gọi cho **mỗi bề rộng** được yêu cầu; giữ `sizes` sát bố cục để ít biến thể.

## 10. Hỗ trợ kiểm thử

Mở rộng `e2e/support/mock-pms/demo-data.mjs` (chỉ dev, test, E2E): ≥ 4 loại phòng, gallery nhiều ảnh, chính sách hủy, giờ lễ tân, văn bản riêng tư và điều khoản giả. Không sửa fixture canonical. Cấu hình ảnh demo ở `public/instance/` (không commit).

## 11. Điều hướng client-side (bổ sung theo yêu cầu PO, 2026-11-29)

**Yêu cầu (S7):** PO thấy click menu có dấu hiệu tải lại toàn trang. Kiểm tra Header, Footer, đổi ngôn ngữ, CTA nội bộ; ưu tiên điều hướng client-side; dùng lại layout chung; không tải trước hàng loạt (PMS giới hạn 60 lời gọi/phút); đúng locale, Back/Forward bình thường; không đổi UI đã duyệt. Mục 11.1–11.6 là **hiện trạng trước khi sửa** (`734abea`); PO duyệt Q5-17…Q5-20 cùng ngày, kết quả triển khai ở [11.9](#119-triển-khai-nhóm-gn-2026-11-29).

### 11.1 Kết luận

| Câu hỏi | Kết quả trên `734abea` |
| --- | --- |
| Link nội bộ (menu, footer, lockup, menu di động, CTA, thẻ phòng, nút trang 404) có tải lại toàn trang? | **Không** trong mọi ca đã đo: 0 request `document`, ngữ cảnh JavaScript và nút DOM của Header, Footer được giữ |
| Đổi ngôn ngữ? | **Có**, chủ ý trong mã: dùng `<a>` thường |
| Shared layout có được dùng lại? | **Có** khi cùng locale |
| Có tải trước hàng loạt? | **Có**: Header, Footer đang để mặc định; một lượt mở trang chủ phát 18 request tải trước |
| Lỗi phát hiện thêm | PMS lỗi lúc chuyển trang client-side về trang chủ ⇒ **vùng nội dung trống** |

### 11.2 Cách đo

Bản sao tạm của mã `734abea` ngoài repo (đã xóa bản sao sau khi đo), Next.js 16.4.6, next-intl 4.16.2, Node 24.22.3, mock PMS chế độ trình diễn (`bookingEnabled = false`). Playwright 1.65.1, viewport 1440 × 900 và 390 × 844. Mỗi thao tác ghi: request `document`, request RSC, số lời gọi tới mock, biến đặt trên `window` còn hay mất, nút `header`/`footer` còn là cùng một nút hay không. Không ảnh chụp, không PMS thật, không đụng server đang chạy ở cổng 3000. Đây là phép đo phân tích, **không** phải test trong repo.

| Môi trường | Phạm vi đã đo |
| --- | --- |
| Production, Chromium | Mọi ca ở 11.3 ở `vi`; `en`: mở trang và 2 mục menu; PMS chậm, `429` |
| `next dev`, Chromium (cache trống và đã biên dịch) | Cache đã biên dịch: mọi ca; cache trống: 6 mục menu của header |
| Production, WebKit | 6 mục menu header, đổi ngôn ngữ, Back/Forward, menu di động, khôi phục cuộn |

### 11.3 Hiện trạng đo được (production)

Lời gọi PMS gồm cả phần do tải trước phát sinh sau thao tác.

| Thao tác | `document` | RSC chuyển trang / tải trước | Header, Footer | Lời gọi PMS |
| --- | --- | --- | --- | --- |
| 6 mục menu header, từ trang chủ | 0 | 1 / 7 | giữ | 6 |
| Footer: "Giới thiệu", "Chính sách riêng tư" | 0 | 1 / 7–8 | giữ | 5–6 |
| CTA trang chủ: xem tất cả phòng, thẻ phòng, giới thiệu, ảnh | 0 | 1 / 7 | giữ | 6 |
| Lockup, nút "Về trang chủ" của trang 404 | 0 | 1 / 0 | giữ | 6 |
| Menu di động 390 → "Phòng" | 0 | 1 / 19 | giữ, menu đóng | 12 |
| Back, Forward cùng locale | 0 | 0 / 0 | giữ; Back khôi phục đúng vị trí cuộn | 0 |
| Đổi ngôn ngữ ở header hoặc footer | **1** | 0 / 11–17 | **dựng lại**, tải lại 10 script | 14–17 |
| Back, Forward qua hai ngôn ngữ (sau đổi ngôn ngữ) | **1** mỗi lần | 0 / 14 | dựng lại | 14–17 |

Mở trang (cuộn hết trang):

| Trang | Request tải trước | Lời gọi PMS |
| --- | --- | --- |
| `/` | 18 | 18 (`site-config` 10, ảnh 3) |
| `/en` | 13 | 15 (ảnh đã cache) |
| `/rooms` (đang là 404) | 18 | 12 |

Trên `next dev` không có tải trước; kết quả điều hướng giống production.

### 11.4 Đối chiếu mã nguồn

| Nơi | Cơ chế | Đánh giá |
| --- | --- | --- |
| [Header](../../../src/templates/modern-tropical/Header.tsx) :24, [Footer](../../../src/templates/modern-tropical/Footer.tsx) :32, :61, [MobileMenu](../../../src/templates/modern-tropical/MobileMenu.tsx) :72, [Lockup](../../../src/templates/modern-tropical/Lockup.tsx) :19, [BookingLink](../../../src/templates/modern-tropical/BookingLink.tsx) :29, [not-found](../../../src/app/[locale]/not-found.tsx) :16, :19 | `Link` của next-intl, **không** đặt `prefetch` | Đúng client-side; tải trước theo mặc định |
| `Breadcrumb` :22, `BookingClosedNotice` :23 | `Link` của next-intl, không đặt `prefetch` | Như trên |
| `RoomsSection` :25, :45, `GallerySection` :20, `StorySection` :25 | `Link` (qua `ArrowLink`, `RoomCard`), `prefetch={false}` | Đạt |
| [LanguageSwitcher](../../../src/templates/modern-tropical/LanguageSwitcher.tsx) :43–55 | `<a href>`; chú thích: tải lại để `<html lang>` và nội dung server đổi theo | Tải lại toàn trang |
| `Unavailable` :17, `HomeUnavailable` :17 | `<a href="">` "Thử lại" | Tải lại có chủ ý, giữ |
| `BookingLink` :23, `BookingClosedNotice` :19, `LocationSection` :45 | `<a>` cho `tel:`, `mailto:`, bản đồ ngoài | Đúng, giữ |
| `Shell` :12, `ErrorSummary` :30 | `<a href="#…">` | Trong trang, giữ |
| `src/` ngoài test | Không có `useRouter`, `router.push`, `window.location`, `redirect` cho điều hướng của khách | — |
| [Layout `[locale]`](../../../src/app/[locale]/layout.tsx) :48 | `Shell` nằm ở layout, không `template.tsx` | Header, Footer không dựng lại khi cùng locale |

Chưa đo: CTA `/booking` (chỉ xuất hiện khi `bookingEnabled = true`).

### 11.5 Vì sao trông như tải lại

PO gặp trên Google Chrome (macOS), `localhost:3000`, khi click mục menu; server đó chạy `pnpm dev` (11.9). Ba nguyên nhân quan sát được:

1. **Trang đích chưa có.** Năm mục menu của FE-05 và "Đặt phòng của tôi" hiện trang "không tìm thấy": cả vùng nội dung bị thay, header từ trong suốt đè trên banner chuyển sang đặc nằm trên nội dung ([theme.css](../../../src/templates/modern-tropical/theme.css) :94–109).
2. **Về trang chủ.** Nội dung bị thay ngay bằng khung "Đang tải…" của `(home)/loading.tsx`, header đặc trong lúc chờ rồi chuyển sang trong suốt khi nội dung tới; chiều cao trang đổi 900 → 1386 → 2168. Với PMS giả làm chậm 1,2 giây mỗi lời gọi, khung còn ở mốc 1,8 giây và đã hết ở mốc 4,5 giây.
3. **Đổi ngôn ngữ** tải lại thật.

Chỉ đọc mã, **chưa tái hiện**: router của Next.js tự tải toàn trang khi phản hồi RSC không thành công, không phải dữ liệu RSC, hoặc mã bản build đổi (server build, triển khai lại trong khi tab đang mở) — `next/dist/client/components/router-reducer/fetch-server-response.js`. Đây là hành vi của framework, giữ nguyên.

### 11.6 Lỗi: nội dung trống khi PMS lỗi lúc chuyển trang

- **Tái hiện:** mở `/rooms`; mock trả `429` cho `site-config`, `website-content`, `room-types`; click "Trang chủ". URL thành `/`, Header và Footer còn, vùng nội dung **trống**, không thông báo, không nút thử lại.
- **Nguyên nhân:** [`(home)/page.tsx`](../../../src/app/[locale]/%28home%29/page.tsx) :45 trả `null` vì cho rằng layout đã hiển thị trạng thái gián đoạn. Layout không render lại khi chuyển trang client-side. Mở trực tiếp không đi qua nhánh này (theo mã: layout thay cả trang).
- **Sửa đề xuất:** trang tự hiển thị khối gián đoạn đã có trong vỏ. Mọi trang FE-05 theo cùng quy tắc.

### 11.7 Thiết kế điều hướng (PO duyệt 2026-11-29)

| # | Thay đổi | Ghi chú |
| --- | --- | --- |
| N-1 | `src/i18n/navigation.ts` xuất `Link` bọc `Link` của next-intl, mặc định `prefetch={false}` | Một điểm duy nhất, trang mới không sót. Phải dùng `prefetch ?? false` vì `ArrowLink`, `RoomCard` truyền `prefetch={undefined}`. `false` tắt cả tải trước khi rê chuột, chạm. Không gọi `router.prefetch` |
| N-2 | `LanguageSwitcher` dùng `next/link` với `localeHref` hiện có, `prefetch={false}` | **Không** dùng `Link locale=…` của next-intl: nó ép tiền tố `/vi` rồi chuyển hướng (đọc mã), trái quy tắc "về tiếng Việt không qua `/vi`". Là ngoại lệ có ghi chú của quy tắc dùng `Link` chung |
| N-3 | Giữ `Shell` ở layout `[locale]`; trang không tự dựng vỏ; không `template.tsx`, không `key` làm dựng lại | Đã đúng |
| N-4 | `(home)/page.tsx` và mọi trang mới tự xử lý gián đoạn; không trả `null` | Dùng khối đã duyệt, không UI mới |
| N-5 | Khung chờ của trang FE-05 có header `overlay` hoặc `transparent` khai cùng `data-header` với trang | Tránh header đổi kiểu giữa chừng. Trang chủ: Q5-19 |
| N-6 | Giữ `<a>` cho "Thử lại", `tel:`, `mailto:`, liên kết ngoài, neo trong trang | — |

**Đã thử trên bản sao tạm** (tắt tải trước từng liên kết ở vỏ và trang 404; N-2): production, Chromium và WebKit.

| Kiểm | Kết quả |
| --- | --- |
| Tải trước khi mở `/` | 0 request |
| Lời gọi PMS | `/` và `/en` 6 (ảnh đã cache; cache lạnh thêm 1 mỗi ảnh và kích thước); `/rooms` 2; click menu tới trang 404 thường 1, về trang chủ 6 |
| Đổi ngôn ngữ | 0 `document`, 1 request RSC; `lang`, chữ menu, canonical đổi đúng; class theme, biến phông, tham số URL được giữ; `vi` không qua `/vi` |
| Back, Forward qua hai ngôn ngữ | Đúng ngôn ngữ, 0 request; Back khôi phục vị trí cuộn |
| Menu thả, menu di động | Đóng sau khi đổi (menu di động: chỉ Chromium) |

Bảng trên là kết quả thử trước khi duyệt (chưa gồm N-1, N-4, N-5); kết quả của mã đã triển khai ở 11.9.

### 11.8 Hệ quả và giới hạn

- **Đổi ngôn ngữ vẫn dựng lại Header, Footer** vì đoạn `[locale]` đổi; chỉ không tải lại tài liệu, script. Focus về `body`, như khi tải lại.
- **Không tải trước thì chờ một vòng server.** Trang có `loading.tsx` hiện khung chờ; trang không có (P2, P3) giữ trang cũ tới khi có phản hồi (suy từ cơ chế Next.js, chưa đo). Không thêm chỉ báo mới: đó là UI mới, cần duyệt.
- **Vỏ không đọc lại** `site-config` khi chuyển trang client-side: tên, liên hệ, `bookingEnabled` ở Header, Footer giữ giá trị lúc tải tài liệu. Hành vi này đã có hiện nay. FE-06, FE-07 phải lấy chế độ đặt phòng từ PMS ở từng bước giao dịch.
- **Back, Forward dùng cache router** (0 request). Trang giao dịch của FE-06 trở đi không được dựa vào dữ liệu đó.
- Có lúc một lần chuyển trang phát **2 request RSC** (trên bản thử: lần đầu tới `/rooms` sau khi đổi ngôn ngữ, 2 lời gọi PMS); chưa xác định nguyên nhân, đo lại ở TP5-27.
- Tắt tải trước **không** giải quyết giới hạn tần suất: mỗi lượt xem vẫn gọi PMS trên bộ đếm chung (OPS-2, FE-09).

### 11.9 Triển khai nhóm GN (2026-11-29)

**Mã đã đổi** (trên `develop`, chưa commit):

| # | Nơi | Thay đổi |
| --- | --- | --- |
| N-1 | [navigation.ts](../../../src/i18n/navigation.ts) | `Link` chung bọc `Link` của next-intl, `prefetch ?? false`. Bỏ khai báo `prefetch` lặp ở `ArrowLink`, `RoomCard` và ba mục trang chủ |
| N-2 | [LanguageSwitcher](../../../src/templates/modern-tropical/LanguageSwitcher.tsx), [MobileMenu](../../../src/templates/modern-tropical/MobileMenu.tsx) | `next/link` với `localeHref`, `prefetch={false}`; chọn lại ngôn ngữ đang dùng thì đóng danh sách (trả focus về nút) hoặc đóng menu mobile |
| N-4 | [trang chủ](../../../src/app/[locale]/%28home%29/page.tsx) | `loadSite()` không sẵn sàng ⇒ khối gián đoạn đã có (`home.Unavailable`), không trả `null` |
| N-5 | [HomeLoading](../../../src/templates/modern-tropical/home/HomeLoading.tsx) | Khối banner của khung chờ khai `data-header="transparent"` như trang |
| N-3, N-6 | — | Giữ nguyên |

Nguyên tắc chung đã ghi ở [AGENTS.md](../../../AGENTS.md#điều-hướng-giữa-các-trang-bắt-buộc) và skill `build-template`.

**Môi trường PO.** Cổng 3000 do `pnpm dev` phục vụ (Next.js 16.4.6, chế độ phát triển; xác minh bằng cây tiến trình). PO khởi động lại lúc 15:28, sau khi mã đã sửa; kiểm trên server đó bằng Google Chrome 158 (hồ sơ tạm, PMS cục bộ, chỉ đọc): mở `/`, menu Phòng, Trang chủ, đổi EN, Back, Forward ⇒ 0 request tài liệu sau lần mở, 0 tải trước, không lỗi console.

**Số đo trước (`734abea`) và sau** — bản build production, mock trình diễn, Chromium 1440 (mobile 390), cùng kịch bản. Ô ghi *lời gọi PMS / request tải trước*.

| Thao tác | Trước | Sau |
| --- | --- | --- |
| Mở `/` (ảnh chưa cache) | 18 / 18 | 9 / 0 |
| Mở `/en` (ảnh đã cache) | 15 / 13 | 6 / 0 |
| Mở `/rooms` (404) | 12 / 18 | 2 / 0 |
| Menu, CTA từ trang chủ tới trang chưa dựng | 6 / 7 | 1 / 0 |
| Footer: chính sách riêng tư | 5 / 6 | 1 / 0 |
| Về trang chủ (menu, logo, nút 404) | 6 / 0 | 6 / 0 |
| Menu mobile → Phòng | 11 / 18 | 1 / 0 |
| Đổi ngôn ngữ ở trang chủ (desktop) | 14 / 11–14, **tải tài liệu** | 6 / 0 |
| Đổi ngôn ngữ ở trang chưa dựng | 13 / 11, **tải tài liệu** | 1 / 0 |
| Chọn lại ngôn ngữ đang dùng (trang chủ) | 14 / 14–17, **tải tài liệu** | 6 / 0 |
| Back, Forward qua hai ngôn ngữ | 14–17, **tải tài liệu** | 0 / 0 |
| Back, Forward cùng ngôn ngữ | 0 / 0 | 0 / 0 |
| Phiên mẫu: mở `/` rồi 8 bước (menu, đổi EN, Back × 2) | **59** lời gọi, 51 tải trước, 3 lần tải tài liệu | **22**, 0, 1 (lần mở đầu) |

`next dev` (như PO): vốn không tải trước; phiên mẫu giảm từ 28 xuống 22 lời gọi, từ 3 xuống 1 lần tải tài liệu. WebKit trên bản sau cho cùng kết quả (khác biệt duy nhất: WebKit không đặt focus vào liên kết khi bấm chuột).

| Kiểm | Trước | Sau |
| --- | --- | --- |
| Khung chờ trang chủ (client-side, 390 và 1440) | header đặc, khung bắt đầu dưới header; đổi sang trong suốt khi nội dung tới | header trong suốt từ khung chờ tới trang, khung bắt đầu ở đầu trang |
| `429` rồi click Trang chủ | vùng nội dung trống | khối gián đoạn trong vỏ, "Thử lại" hoạt động |
| `429` khi đổi ngôn ngữ | không đo ở bản trước (đổi ngôn ngữ khi đó tải lại tài liệu) | trạng thái tạm gián đoạn toàn trang (layout locale mới), không trống |
| Hình thức: `/`, `/en`, `/rooms`, menu mở; 320–1440; Chromium, WebKit | — | 42 phép so từng điểm ảnh với bản trước: **0 điểm khác**. Ảnh giữ trong bộ nhớ; hai ảnh khung chờ tạm đã xem và xóa |

**Khác biệt hành vi đã biết**

- Sang ngôn ngữ khác: vẫn về đầu trang, focus về `body`, Header và Footer dựng lại (như trước, nay không tải lại tài liệu).
- Chọn lại ngôn ngữ đang dùng: trang tải lại dữ liệu, không tải lại tài liệu; bấm ở footer thì **giữ vị trí cuộn** (trước: về đầu trang).
- Sáu mục menu chưa có trang vẫn hiện "Không tìm thấy trang" và header đặc cho tới các nhóm sau; đây là nguyên nhân còn lại khiến click menu trông như đổi cả trang.

**Chưa kiểm:** Firefox, thiết bị thật, trình đọc màn hình; `429` trên PMS thật; N-5 cho About, Location, Contact (trang chưa dựng). Giới hạn tần suất vẫn chặn phát hành (FE-09).

## 12. Chuyển trang: giữ trang cũ và spinner (yêu cầu PO, 2026-11-30)

**Yêu cầu:** khi chuyển trang nội bộ, giữ nguyên trang đang mở, chỉ thêm spinner giữa màn hình; thay trang khi trang mới sẵn sàng; không thanh tiến trình, không khung chờ, không màn trống; không thêm lời gọi PMS, không tải trước, giữ mã 404. Thay phương án thanh tiến trình và khung chờ cùng ngày (chưa nghiệm thu).

**Cơ chế.** Router giữ trang cũ khi trang mới còn chờ dữ liệu, miễn là trang mới không mang theo ranh giới `<Suspense>` mới. `loading.tsx` và `<Suspense>` trong trang đều là ranh giới như vậy.

| Phần | Cách làm | Mã |
| --- | --- | --- |
| Khung chờ cấp trang | Bỏ sáu `loading.tsx` và component khung chờ đi kèm. Đo trên bản build trước đó: khi mở trực tiếp, các khung này gần như không bao giờ hiện vì phản hồi chờ metadata, nên không mất gì ở lần tải đầu | — |
| Khối chờ trong trang (mục phòng trang chủ, phòng khác) | Giữ khi **tải cả tài liệu** (`Sec-Fetch-Dest: document`); khi chuyển trang client-side, trang chờ đủ dữ liệu. Thứ tự và số lời gọi PMS không đổi | [document-load.ts](../../../src/features/navigation/document-load.ts), [trang chủ](../../../src/app/%5Blocale%5D/%28home%29/page.tsx), [trang phòng](../../../src/app/%5Blocale%5D/rooms/%5Bslug%5D/page.tsx) |
| Trạng thái chờ | Bắt đầu ở `onRouterTransitionStart` (liên kết, `router.push`, Back/Forward), kết thúc khi router hiển thị URL mới. Bấm lại trang đang mở hoặc neo không tính; quay lại trang đang hiển thị là hủy; chuyển liên tiếp theo lần cuối; chốt an toàn 30 giây | [pending.ts](../../../src/features/navigation/pending.ts), [instrumentation-client.ts](../../../src/instrumentation-client.ts), [react.tsx](../../../src/features/navigation/react.tsx) |
| Spinner | 36px, vòng 3px màu `--ds-primary`, 0,85 giây một vòng, giữa viewport; không chữ, nền hay lớp phủ; không chặn cuộn, bấm; giảm chuyển động thì đứng yên; `role="progressbar"` có nhãn | [NavigationSpinner](../../../src/templates/modern-tropical/NavigationSpinner.tsx), `theme.css` |
| Đổi ngôn ngữ | Chọn xong, danh sách và menu mobile đóng ngay để không che trang cũ và spinner | [LanguageSwitcher](../../../src/templates/modern-tropical/LanguageSwitcher.tsx) |

**Trang thêm sau** (chính sách, đặt phòng): không thêm `loading.tsx`. Mục cần stream khi mở trực tiếp thì theo mẫu `isDocumentLoad` ở trên.

**Giới hạn:** ảnh của trang mới tải sau khi trang đã hiện; mở trực tiếp trang chờ PMS chậm thì trình duyệt chờ tới khi đủ dữ liệu như trước; trình duyệt không gửi `Sec-Fetch-Dest` (HTTP ngoài localhost) không có hai khối chờ trong trang; spinner không có khi cả vỏ là trạng thái tạm gián đoạn (chỉ tải lại tài liệu từ đó); mạng đứt lúc chuyển trang thì router tải cả tài liệu (hành vi của framework).
