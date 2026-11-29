# FE-04 — Thiết kế kỹ thuật

**Ngày:** 2026-11-28 · **Trạng thái:** đã triển khai theo quyết định PO · [Đặc tả](01-business-spec.md)

Không đổi kiến trúc, framework, hợp đồng; **không thêm dependency**; không biến môi trường mới.

## 1. Tái sử dụng

| Nền | Dùng nguyên | Mở rộng tối thiểu |
| --- | --- | --- |
| FE-01 | `getServerConfig().canonicalOrigin`, i18n, `proxy.ts` (đã loại `/media`) | `next.config.ts` (ảnh, header, metadata) |
| FE-02 | `getSiteConfig`, `getWebsiteContent`, `listRoomTypes`, `getRoomType`, `getRoomTypeImage`, `ETag`, khử trùng trong một render | Không sửa logic `lib/pms` (chỉ sửa một chú thích) |
| FE-03 | `Shell`, header, footer (**không đổi**), `ImageFrame`, `Notice`, `Skeleton`, `StateView`, `buttonClass`, registry | `HeroBanner` (`dock`, cỡ tiêu đề dài, bề rộng mô tả trang chủ), `RoomCard` (`description`, `prefetch`), `ArrowLink` (`prefetch`), `TemplateModule.home`, slot ảnh `home-location`, `SiteView.contact.address` |

## 2. Cấu trúc

```text
src/
├── app/
│   ├── sitemap.ts · robots.ts                       # render theo request
│   ├── media/room-types/[slug]/[imageId]/route.ts   # proxy ảnh
│   └── [locale]/{layout.tsx, (home)/{page.tsx, loading.tsx}}
├── features/
│   ├── home/            # view-model.ts (thuần), load-home.ts (server-only)
│   ├── rooms/           # image-url.ts (thuần), image-proxy.ts (server-only)
│   ├── seo/             # public-routes.ts, metadata.ts (thuần)
│   └── website-config/  # gallery-manifest.ts, gallery-images.ts
└── templates/modern-tropical/home/   # HomeView, các section, loading, gián đoạn (Server Components)
```

`templates/` chỉ nhận view model đã lọc; không import `lib/pms` hay cấu hình server (ESLint, `test:boundary`).

## 3. Luồng dữ liệu

1. `layout.tsx`: `loadSite()`; không `ready` ⇒ `Unavailable`.
2. Trang: `loadHome()` đọc `getWebsiteContent()` (bắt buộc). Lỗi ⇒ `home.Unavailable` và **không** gọi tiếp operation phòng.
3. Phần phòng render sau `<Suspense>` riêng: `listRoomTypes()` rồi `getRoomType` cho tối đa 3 phòng (song song).
4. Template nhận `HomeContent` và `RoomsState = ready(rooms ≤ 3) | error`.

Không chuyển `clientIp` (FE-09). Không cache theo thời gian.

## 4. Trình bày

- Section là Server Component; không thêm Client Component.
- Chuỗi PMS render dạng text, `break-words`; `aboutText` giữ xuống dòng.
- Màu chỉ ở `theme.css`: thêm `--ds-band` `#F3F2ED`, `--ds-band-strong` `#EBEBE6` (đo từ M01), `--ds-eyebrow-strong` `#7A5A41` (eyebrow trên nền dải đậm và ảnh cọ, để đạt 4,5:1).
- Chữ ([ADR 021](../../decisions/021-single-menu-font.md)): `--ds-font-heading` và `--ds-font-body` cùng một chuỗi Reddit Sans; token `--ds-heading-weight`, `-tracking`, `-leading` áp ở `globals.css` cho `h1`–`h3` và `.font-heading`.
- Lớp tối của banner trang chủ (AC-F4-12): khối chữ `.mt-hero-copy` co theo nội dung; `::before` của khối (đậm dần sang phải từ 768 px, đúng đoạn lớp nền nhạt đi) và của đoạn mô tả cộng vào lớp nền. Không đặt hiệu ứng trên chữ.
- Ranh giới dưới header: lớp nền (`--mt-ramp-lead`, `--mt-ramp`) và mép trên lớp theo khối chữ cùng tăng theo đường cong mềm; dưới 1280 từ 52 đến 84 px, từ 1280 từ 76 đến 152 px.
- Từ 1280, banner có thanh tìm phòng là lưới bốn hàng `minmax(80px, 1fr) auto minmax(0, 1fr) auto`: khối chữ vẫn ở giữa, cách header ít nhất 80 px.
- Header trong suốt trên ảnh không khai `headerWash`: `.mt-header::before` là gradient kem 14% → 0, kết thúc 16 px dưới header.
- Liên kết tới trang chưa dựng đặt `prefetch={false}` trong nội dung trang chủ. Header và footer giữ nguyên nên vẫn tải trước ([03 mục 5](03-api-integration.md#5-ngân-sách-lời-gọi-và-giới-hạn-tần-suất)). **Thay từ 2026-11-29** ([FE-05/02 mục 11.9](../FE-05/02-technical-design.md#119-triển-khai-nhóm-gn-2026-11-29)): mọi liên kết nội bộ, gồm header và footer, mặc định không tải trước.

## 5. Ảnh

| Ảnh | Nguồn | Cách phục vụ |
| --- | --- | --- |
| Banner, khối vị trí | `public/instance/hero/hero.json`, slot `home`, `home-location` | `next/image` |
| Hotel Gallery | `public/instance/gallery/gallery.json` ([định dạng](../../designs/README.md#cấu-hình-ảnh-của-instance)) | `next/image` |
| Nền cọ | Tài sản template | `next/image`, `alt=""` |
| Phòng | PMS | `/media/room-types/{slug}/{imageId}?v={contentVersion}` (`variant` chỉ ghi khi khác `card`) |

### Route ảnh (hợp đồng PMS mục 3.2)

| Yêu cầu | Xử lý |
| --- | --- |
| Tham số | `v` số nguyên dương, `variant` ∈ `card\|detail\|hero`; tham số lạ hoặc lặp ⇒ `404`, không gọi PMS |
| `200` | Stream; `Cache-Control: public, max-age=31536000, immutable`; `ETag`; `nosniff` |
| `If-None-Match` | Chỉ chuyển một `ETag` đơn hợp lệ; `304` giữ header |
| `NOT_FOUND`, đầu vào sai | `404`, `no-store` |
| `RATE_LIMITED` | `503`, `Retry-After` nếu có |
| Lỗi khác | `502`, thân rỗng |
| `HEAD` | Hủy luồng, trả header |
| Hủy | `request.signal` hủy lời gọi PMS |

`images.localPatterns`: `/media/room-types/**` (có query), `/instance/**`, `/images/**` (không query); URL khác bị `400`. Ảnh phòng vừa ngừng công bố còn trong cache tới khi hết hạn (hệ quả của URL bất biến).

## 6. SEO

| Mục | Thiết kế |
| --- | --- |
| `metadataBase` | `CANONICAL_ORIGIN`; không theo `Host` hay `displayDomain` |
| Title | `hotelName`; mẫu `%s \| {hotelName}` cho trang sau |
| Description | `aboutText` gộp khoảng trắng, cắt ở ranh giới từ ≈ 160 ký tự; dự phòng `tagline`; không có thì bỏ |
| Canonical, hreflang | Đặt ở trang: `/`, `/en`; `x-default` → `/` |
| Open Graph | `website`, `siteName`, `title`, `description`, `url`, `vi_VN`/`en_US`, ảnh banner `home` nếu có (Next suy thêm thẻ Twitter) |
| robots meta | Layout `noindex, nofollow`; trang chủ có dữ liệu `index, follow` |
| Giao dịch | `public-routes.ts`: `/booking`, `/manage-booking` (mọi tiền tố locale) mang `X-Robots-Tag` |
| `sitemap.ts`, `robots.ts` | `force-dynamic`; sitemap từ `PUBLIC_PATHS` (hiện chỉ `/`), không gọi PMS; robots cho `/`, chặn `/api/` |
| Thẻ trong `<head>` | `htmlLimitedBots: /.*/` tắt stream metadata. Đã kiểm mã Next: nội dung trang vẫn stream |
| Favicon | `app/icon.svg` |

## 7. Trạng thái và mã HTTP

Khung chờ ở `(home)/loading.tsx`. Trang tạm gián đoạn trả **HTTP 200 + `noindex`**: App Router đã bắt đầu stream nên không đổi được mã; trả `503` cần kiểm PMS ở `proxy.ts` (backlog, Q4-10).
