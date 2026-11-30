# FE-03 — Thiết kế kỹ thuật (đã triển khai)

**Ngày:** 2026-11-27 · [Đặc tả](01-business-spec.md)

## 1. Cấu trúc

```text
src/
├── app/[locale]/            # layout (vỏ), (home)/, [...rest]/, not-found, error
├── app/icon.svg             # favicon biểu tượng cọ
├── templates/
│   ├── registry.ts · types.ts
│   └── modern-tropical/     # theme.css, fonts.ts + fonts/, Shell, Header, MobileMenu, Footer,
│                            # LanguageSwitcher, HeroBanner, RoomCard, Lockup, BookingLink, Unavailable
├── components/ui/           # component dùng chung, không phụ thuộc template
├── features/
│   ├── website-config/      # view model, load-site (server), ảnh hero, BookingClosedNotice
│   └── booking/             # BookingStatusBadge (8 trạng thái)
└── test/                    # trợ giúp test component
```

`components/` và `templates/` không import `@/lib/pms` hay cấu hình server (ESLint và `server-only`).

## 2. Luồng dữ liệu

1. `layout.tsx` gọi `loadSite()`: `await connection()` (build không bao giờ gọi PMS), rồi `getSiteConfig()` của adapter FE-02. Trong một lần render, `generateMetadata`, layout và trang dùng chung một request (khử trùng của adapter).
2. `toSiteView` chỉ giữ `hotelName`, `tagline`, `template`, `bookingEnabled`, `contact.phone`, `contact.email`.
3. `resolveTemplate(code)` chọn module tĩnh; module khai `themeClassName`, `fontVariables`, `Shell`, `HeroBanner`, `Unavailable`.
4. Layout dựng `Shell` hoặc `Unavailable`; khi gián đoạn trang con không được dựng.

## 3. Giao diện

| Mục | Cách làm |
| --- | --- |
| Token | `theme.css` là nơi duy nhất chứa mã màu (`--ds-*`); `globals.css` ánh xạ sang token ngữ nghĩa bằng `@theme inline`. Test chặn mã màu ở nơi khác và kiểm tương phản |
| Phông | `next/font/local`, Newsreader 500 (opsz 36, bản tĩnh) và Reddit Sans 400–700, mỗi subset một tệp `woff2` với `unicode-range`, `adjustFontFallback: false`; preload tiếng Việt và Latin. Nguồn, giấy phép OFL và SHA-256: `src/templates/modern-tropical/fonts/README.md` |
| Header | `solid` mặc định; banner khai `data-header` `transparent` hoặc `overlay`, CSS `:has()` đổi header (từ 2026-11-29 chỉ còn `solid` và `transparent`, [ADR 027](../../decisions/027-photo-banner-standard.md)). `transparent` trên ảnh không khai `headerWash`: `.mt-header::before` là gradient nền sáng nhẹ (từ 2026-11-29 đậm nhất 14%, [ADR 022](../../decisions/022-homepage-banner-header-and-overlay.md)); không viền hay quầng sáng quanh chữ, nút |
| Ảnh template | WebP ở `public/images/modern-tropical/` ([ghép ảnh](../../designs/README.md#ảnh-tái-tạo-cho-modern-tropical)); template không trỏ cứng tới ảnh |
| Banner | `size`: `home`, `about`, `contact`, `location`, `page`, `rooms`, `compact` theo M01, M11, M13, M12, M10, M02, M07 (`rooms` và `compact` cùng chiều cao, khác cỡ chữ); tablet ≈ 75%, mobile ≈ 60% |
| Lớp tối trên ảnh | Mặc định đo theo mockup, chỉ phủ vùng chữ từ 768px (toàn khung ở mobile); `shade: "strong"` đạt 4,5:1 cho chữ nhỏ kể cả trên nền trắng (`DV-14`) |
| Ảnh hero | `public/instance/hero/hero.json` (schema Zod, tên tệp phẳng; tùy chọn `headerWash`, `shade`, `focusY` 0–100 cho khung cắt dọc, `mobileFocusX` 0–100 cho khung cắt ngang dưới 768px) và tệp ảnh hoặc liên kết tượng trưng; thư mục bị `.gitignore` loại; tệp phải có lúc build; cách đưa vào instance thuộc FE-11 |
| Điều hướng | `nav` đầy đủ từ 1280px; dưới đó là menu `<dialog>` gốc (đóng bằng Escape, khi chọn mục và khi đổi trang) |
| Breakpoint | Dùng `min-[90rem]` cho khung 1440: trộn đơn vị `px` với breakpoint `rem` của Tailwind 4 làm sai thứ tự CSS (đã gặp và sửa) |
| Lớp CSS | `buttonClass` không đặt hai lớp cùng một thuộc tính; biến thể và cỡ (`header`) khai đủ |
| Ngôn ngữ | Liên kết `<a>` thường để `<html lang>` đổi theo; `vi` không qua chuyển hướng `/vi`. Footer và header có hai vị trí ẩn/hiện theo breakpoint để thứ tự bàn phím khớp thứ tự nhìn thấy |
| Trạng thái | `(home)/loading.tsx` đặt trong nhóm để đường dẫn lạ vẫn trả 404; `error.tsx` dùng `retry` của Next.js 16.4 |

## 4. Server và client

Server Components mặc định. Client Component: `Header`, `MobileMenu`, `LanguageSwitcher`, `Dialog`, `ErrorSummary`, `ImageFrame`, `TextareaField`, `error.tsx`.

## 5. Phụ thuộc

Thêm duy nhất `lucide-react` **1.81.0** (ghim đúng phiên bản).

| Kiểm | Kết quả 2026-11-27 |
| --- | --- |
| Giấy phép | ISC |
| Tương thích | `peer react ^16.5.1 … ^19.0.0`; không có dependency runtime; lint, typecheck, test, build đạt |
| Tuổi phát hành | Phát hành 2026-11-26T06:17:21Z, cài sau hơn 24 giờ; `pnpm` báo "Lockfile passes supply-chain policies"; `pnpm-workspace.yaml` không đổi, không có ngoại lệ |
| Bảo mật | `pnpm audit`: "No known vulnerabilities found"; `pnpm install --frozen-lockfile` đạt; `integrity` trong lockfile khớp registry |
| Cảnh báo "1 deprecated package" | Là `eslint@9.39.5` có từ FE-01 |

`1.82.0` (phát hành 2026-11-27) không dùng.
