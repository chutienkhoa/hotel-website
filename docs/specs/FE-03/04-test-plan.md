# FE-03 — Kiểm tra và kết quả

**Ngày:** 2026-11-27 · macOS (Darwin 27.2), Node 24.22.3, pnpm 12.23.0 · Cây làm việc trên `develop` (`a58fc63` cộng thay đổi chưa commit) · PMS: **mock** từ fixture canonical.

## 1. Lệnh và kết quả (lần chạy cuối, sau thay đổi mã cuối)

| Lệnh | Kết quả |
| --- | --- |
| `pnpm lint` | Đạt, 0 cảnh báo |
| `pnpm typecheck` | Đạt |
| `pnpm format:check` | Đạt |
| `pnpm test` | **914/914**, 27 tệp (111 test thuộc 10 tệp mới của FE-03) |
| `pnpm build` | Đạt; `/[locale]` và `/[locale]/[...rest]` render theo request |
| `pnpm test:boundary` | Đạt (đối chứng và 3 ca vi phạm) |
| `pnpm test:pms-build` | **54/54** |
| `pnpm test:e2e` | **53/53**, hai lần liên tiếp: Chromium 21, WebKit 21, node 11 |
| Build chặn mạng ngoài (`sandbox-exec`, đối chứng `fetch` bị `EPERM`) | Đạt; 6 tệp `woff2` (131 512 byte); CSS không trỏ máy chủ phông ngoài |
| `pnpm install --frozen-lockfile`, `pnpm audit` | Đạt; không lỗ hổng đã biết |

## 2. Phủ theo tiêu chí

| Phần | Bằng chứng |
| --- | --- |
| Registry, view model, `loadSite`, ảnh hero | `registry.test.ts`, `view-model.test.ts`, `load-site.test.ts`, `hero.test.ts` |
| Vỏ, menu, ngôn ngữ, banner, thẻ phòng, gián đoạn | `shell.test.tsx`; `e2e/shell.spec.ts` |
| Component dùng chung, nhãn trạng thái (đối chiếu enum canonical), đặt phòng đóng | `ui.test.tsx`, `booking-states.test.tsx` |
| Trang chủ, không tìm thấy, lỗi (thay `page.test.tsx` của FE-01) | `routes.test.tsx` |
| Token, không mã màu ngoài theme, không dữ liệu mockup, tương phản, lớp tối | `theme.test.ts` |
| 404, `/vi`, không dò ngôn ngữ, không cuộn ngang 320…1440, phông cục bộ, không gọi máy chủ ngoài, không lộ khóa | `e2e/shell.spec.ts`, `secret-leak.spec.ts` |

## 3. Thay đổi trên test có sẵn

| Tệp | Thay đổi | Lý do |
| --- | --- | --- |
| `e2e/pms-build-check.mjs` | Chờ server bằng `/icon.svg` thay `/`; **thêm** kiểm "chờ server sẵn sàng không gọi PMS" | Tái hiện trước khi sửa: 1 FAIL ("hỏi lại có điều kiện bằng If-None-Match"). Chẩn đoán: vòng chờ vào `/` tạo một `getSiteConfig` (vỏ mới đọc ở mọi trang), số request thành 3 thay vì 2. Không đổi adapter, không nới assertion |
| `e2e/secret-leak.spec.ts` | Đối chứng dương dùng `.mt-header`; bỏ qua đúng tệp **đã biến mất** dưới `.next/dev` | Trang nền tảng cũ không còn; `next dev` đang chạy xóa tệp giữa lúc quét (đã gặp `ENOENT`). Phạm vi quét giữ nguyên |
| `e2e/shell.spec.ts`, `playwright.config.ts`, `e2e/support/env.ts` | Viết lại cho vỏ FE-03, thêm mock PMS làm webServer | Trang nền tảng được thay |

## 4. Kiểm tra trực quan

**Cách làm:** build production của một **bản sao tạm** (thêm trang thử, không vào repo), Chromium 159.0.8154.6, viewport 1440×900, 768×1024, 390×844, 320×700, locale `en` (và `vi` cho trang chủ, component, menu). Dữ liệu tổng hợp. Ảnh banner tự vẽ; để so mockup dùng vùng cắt từ mockup nạp bằng chặn request (U-10). Vùng cắt phải phản chiếu để xóa chữ vẽ sẵn nên nội dung ảnh khác mockup một phần: số đo ảnh là **chỉ dấu**, không phải so từng điểm ảnh. Mọi ảnh đã xóa sau khi kiểm.

**Trang website thật:** trang chủ, không tìm thấy, tạm gián đoạn, đặt phòng đóng, tên dài. **Trang thử chỉ cho test** (không phải trang được duyệt): gallery, about, location, contact, manage-booking, chi tiết phòng, xem trước component.

**Mockup gốc đã mở và xem:** M01, M02, M03, M04, M05, M06, M07, M08, M10, M11, M12, M13. M09 (nháp) không dùng.

| Thành phần | Mockup | Kết quả ở 1440 |
| --- | --- | --- |
| Header đặc và trên ảnh | M01, M03, M07, M10, M11, M12, M13 | Khớp bố cục; cao 76, lề 72, nút cách mép phải 72. Khác đã duyệt: `DV-01`, `DV-05`, `DV-11` |
| Banner | M01, M07, M10, M11, M12, M13 | Cao 572 / 228 / 318 / 515 / 352 / 380; cỡ tiêu đề lệch ≤ 6% |
| Footer | M01, M03, M10 | Khớp bố cục, cao 116. Khác đã duyệt: `DV-02`…`DV-04`, `DV-12` |
| Nút, chip | M05, M10, M13 | Khớp kiểu; M13 dùng nút cao hơn (xem [06 mục 3](06-reconciliation-and-open-questions.md#3-sai-khác-còn-lại-so-với-mockup)) |
| Trường nhập | M04, M07, M13 | Khớp; viền đậm hơn (`DV-08`) |
| Thẻ phòng dọc | M01 | Khớp ảnh 1,92, nhãn sức chứa, nút tròn; mô tả và giá chờ `DV-20`, `DV-21` |
| Nhãn trạng thái, breadcrumb | M03, M05, M06, M07 | Khớp màu và kiểu; hủy xám (`DV-13`) |

**Sai khác đã sửa trong lượt kiểm:** lề 32 thay vì 72 ở 1440 (breakpoint sai đơn vị); lớp tối làm tối cả banner; chiều cao banner theo màn; thang chữ hero, mô tả, eyebrow; chữ banner gọn; lockup footer xuống dòng; đậm chữ menu; dấu ngôn ngữ hiện tại ở "EN \| VI" (mockup không có); nút phụ mất viền; nút header mobile sai cỡ; chip; vùng chạm dưới 44px; dấu phân cách breadcrumb treo ở mobile.

**Độ sáng nền sau đoạn mô tả** (độ sáng tuyến tính trung vị, website / mockup): M10 0,119/0,131 · M11 0,048/0,150 (ảnh thử tối hơn ở vùng này) · M12 0,137/0,111 · M13 0,120/0,153 · M07 0,082/0,070.

**Tương phản chữ trên ảnh với lớp tối mặc định** (ảnh cắt mockup; trung vị / 10% nền sáng nhất; chữ nhỏ cần 4,5, chữ lớn 3):

| Banner | Eyebrow 1440 | Tiêu đề 1440 | Mô tả 1440 | Eyebrow 390 |
| --- | --- | --- | --- | --- |
| M10 | 3,7 / 3,5 | 6,8 / 3,9 | 6,4 / 4,9 | 3,6 / 3,5 |
| M11 | 11,1 / 8,1 | 6,7 / 2,5 | 11,5 / 5,3 | 4,3 / 3,8 |
| M12 | 3,2 / 2,9 | 4,4 / 3,9 | 5,7 / 4,7 | 4,1 / 4,0 |
| M13 | 3,2 / 2,9 | 4,5 / 3,9 | 6,3 / 5,0 | 6,3 / 4,6 |
| M07 | 4,9 / 3,6 | 5,5 / 4,1 | 9,5 / 6,1 | 5,0 / 3,6 |

Eyebrow dưới 4,5 ở một số ảnh (eyebrow trên chính mockup M12, M13 cũng khoảng 3,5–3,8): theo `DV-14`, ảnh đó khai `shade: "strong"`, đạt 4,5 trên mọi nền (test token). Menu chữ tối trên header đạt ≥ 11 ở 1440 (trang chủ khai `headerWash`).

## 5. Responsive và accessibility

| Kiểm | Kết quả |
| --- | --- |
| 59 trạng thái × viewport: đúng một `h1`; mọi điều khiển có tên; ảnh có `alt`; không ảnh hỏng; không cuộn ngang; điều khiển ngoài đoạn văn ≥ 44×44 | Đạt |
| Tab qua trang chủ, contact, component ở 1440 và 390 (17–44 điểm dừng) | Focus luôn nhìn thấy |
| Bàn phím: liên kết bỏ qua, menu (Enter, Escape, trả focus, đóng khi quay lại), danh sách ngôn ngữ | Đạt (E2E, Chromium và WebKit) |
| Responsive 768, 390, 320 theo GOV-05/06 mục 11 (xem ảnh tạm) | Header, menu, footer, banner, thẻ, form xếp đúng; tên dài cắt hai dòng |
| Console, request ra ngoài | Không lỗi, không request ngoài |

## 6. Chưa xác minh

PMS thật cho FE-03; trình đọc màn hình; công cụ tự động như axe (chưa được duyệt làm phụ thuộc); Firefox; Linux, Windows; ảnh thật của khách sạn; staging, domain, CDN; hiệu năng.

## 7. Kiểm tra với ảnh tái tạo (2026-11-28)

Thay đổi mã: `focusY` và cỡ banner `rooms`. Chạy lại trên cây làm việc hiện tại: `lint`, `typecheck`, `format:check`, `build`, `test:boundary` đạt; `test` **917/917**; `test:pms-build` **54/54**; `test:e2e` **53/53** (một lần). Không đổi phụ thuộc nên không chạy lại build chặn mạng và `pnpm audit`.

**Trực quan:** bản sao tạm có thêm trang thử, ảnh thật từ `public/images/modern-tropical/` (không chặn request, không cắt mockup), mock PMS, Chromium ở 1440, 768, 390, 320: 32 lượt không cuộn ngang, không ảnh hỏng, đúng một `h1`, không lỗi console, không request ngoài. Bảy banner (M01, M02, M07, M10…M13) khớp bố cục ảnh mockup. Trang chủ và ba trang thử được mở thêm bằng WebKit, không lỗi. Ảnh tạm đã xóa; 48 ảnh và 13 mockup giữ nguyên (SHA-256).

**Tương phản, lớp tối mặc định** (trung vị / phần nền xấu nhất; chữ nhỏ cần 4,5, chữ lớn 3):

| Banner | Eyebrow 1440 | Tiêu đề 1440 | Mô tả 1440 | Eyebrow 390 |
| --- | --- | --- | --- | --- |
| M01 | — | 8,5 / 4,8 | 10,9 / 8,4 | — |
| M02 | 9,8 / 7,0 | 9,4 / 6,4 | 7,9 / 5,2 | 4,8 / 4,4 |
| M07 | 11,7 / 11,3 | 10,3 / 7,1 | 11,8 / 9,4 | 5,9 / 5,3 |
| M10 | 10,6 / 8,8 | 12,1 / 10,5 | 10,8 / 8,5 | 4,3 / 3,9 |
| M11 | 12,7 / 11,6 | 10,4 / 2,6 | 10,8 / 7,3 | 10,4 / 8,6 |
| M12 | 12,3 / 3,6 | 5,7 / 5,3 | 8,6 / 6,8 | 4,4 / 4,3 |
| M13 | 8,5 / 7,5 | 10,7 / 7,8 | 10,0 / 7,7 | 7,5 / 3,9 |

Header trong suốt ở 1440: M01 có `headerWash` ≥ 11. M13 không có lớp sáng thì lockup chỉ 2,5 / 1,1 (chữ tối trên lá cọ), nên khai `headerWash` (đạt 10,9 / 7,1).

## 8. FE-03 Closeout (2026-11-28)

Thay đổi: giãn chữ eyebrow theo màn, header trang chủ không còn lớp sáng, `mobileFocusX`, ảnh WebP. `lint`, `typecheck`, `format:check`, `build`, `test:boundary` đạt; `test` **919/919**; `test:pms-build` **54/54**; `test:e2e` **53/53** (một lần). Không đổi phụ thuộc.

**Trực quan** (bản sao tạm, mock PMS): bảy banner ở 320, 390, 768, 1440 (Chromium) và 390, 1440 (WebKit), 42 lượt: không cuộn ngang, không ảnh hỏng, không lỗi console, không request ngoài. Ảnh tạm đã xóa.

| Kiểm | Kết quả |
| --- | --- |
| Header trang chủ (viền sáng quanh chữ) | Đã bị PO từ chối và thay thế: [mục 9](#9-v-10-điều-chỉnh-header-2026-11-28) |
| Banner trang chủ ở 390 và 320 sau khi dời khung | Tiêu đề ≥ 7,4 · mô tả ≥ 5,9 |
| Sáu banner còn lại ở mobile sau khi dời khung | Tiêu đề ≥ 3,9 (cần 3) · mô tả ≥ 5,4 · eyebrow 3,5–4,6 (V-01) |
| Bề rộng eyebrow ở 1440 so mockup (M02, M10…M13) | Lệch ≤ 2px |

**Ảnh:** 48 PNG (RGB 8 bit, 117,97 MB) → 48 WebP q95 `smartSubsample` (21,41 MB), cùng kích thước; PSNR 35,8–47,7 dB, SSIM trung bình thấp nhất 0,9807; xem phóng 2x các ảnh khó nhất không thấy khác biệt.

## 9. V-10: điều chỉnh header (2026-11-28)

Gỡ mọi viền và quầng sáng; thêm gradient nền sáng nhẹ. `lint`, `typecheck`, `format:check`, `build` đạt; `test` **919/919**; `test:e2e` **53/53** (một lần). `test:boundary` và `test:pms-build` không chạy lại: thay đổi chỉ ở CSS, hai lớp CSS của nút và test của template.

Bản sao tạm, mock PMS, phần nền xấu nhất (chữ cần 4,5, icon cần 3):

| Phạm vi | Lockup | Menu | Ngôn ngữ | Icon ngôn ngữ | Icon menu |
| --- | --- | --- | --- | --- | --- |
| Chromium, 34 bề rộng 320…3440, tên 22 ký tự | 8,6 | 4,9 | 4,8 | 4,7 | 5,6 |
| Chromium, 6 bề rộng, tên 16 ký tự | 11,4 | 11,3 | 9,0 | 5,7 | 9,0 |
| WebKit, 8 bề rộng 320…2200 | 11,5 | 11,4 | 4,9 | 4,8 | 5,8 |

Không phần tử nào trong header có `text-shadow` hay `filter`; không nút nào có lớp phía sau; không cuộn ngang. Header của các banner khác không đổi. Website cục bộ nối PMS đã nhận kiểu mới ở 1440 và 390. Ảnh tạm đã xóa.

