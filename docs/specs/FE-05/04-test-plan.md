# FE-05 — Kế hoạch kiểm thử

**Ngày:** 2026-11-29 · **Trạng thái:** kế hoạch M0; test của FE-05 **chưa viết, chưa chạy** · Tiêu chí: [01 mục 11](01-business-spec.md#11-tiêu-chí-nghiệm-thu)

Công cụ đã duyệt: Vitest, React Testing Library, Playwright (Chromium, WebKit) trên bản build production, mock PMS dựng từ fixture canonical. Không thêm dependency. Không lưu ảnh chụp.

## 1. Baseline tại M0

| Lệnh | Kết quả trên `734abea`, 2026-11-29 |
| --- | --- |
| `pnpm test` | **1037/1037** đạt, 34 tệp |
| `lint`, `typecheck`, `format:check`, `build`, `test:boundary`, `test:pms-build`, `test:e2e`, `test:pms-live` | **Không chạy ở M0.** Kết quả gần nhất ghi ở [FE-04/04](../FE-04/04-test-plan.md#1-lệnh-và-kết-quả) (E2E 169/169) |

## 2. Ca kiểm

Mức: U = unit, C = component, E = E2E, T = kiểm tay.

| ID | Kiểm | Mức | AC |
| --- | --- | --- | --- |
| TP5-01 | View model danh mục: thứ tự, cover, thiếu ảnh, mô tả rỗng, mã tiện nghi lạ, 0 phòng, `N` lớn | U | 02, 04 |
| TP5-02 | View model chi tiết: sắp gallery, cover không đứng đầu, 0, 1, 10 ảnh; chính sách `null` | U | 06, 10 |
| TP5-03 | HTTP **404** cho slug không tồn tại, sai mẫu, `NOT_FOUND`, ở `/` và `/en`; không `loading.tsx` che mã | E | 03 |
| TP5-04 | Đổi thứ tự, cover ở mock (`ETag` mới) ⇒ tải lại thấy đổi; `contentVersion` đổi ⇒ URL ảnh đổi | E | 02, 05 |
| TP5-05 | Phòng ngừng công bố giữa danh sách và chi tiết: bỏ hàng; vắng ở phòng khác và sitemap | U, E | 03 |
| TP5-06 | Không rò: HTML, payload RSC, props không có `roomTypeCode`, khóa, origin PMS, mã lỗi, `requestId`; không gọi preview | E, node | 04 |
| TP5-07 | `next/image` từ chối URL ngoài và đường dẫn ngoài allowlist; khung thay thế khi ảnh lỗi | E | 05 |
| TP5-08 | `RoomGallery`: mũi tên, ảnh nhỏ, nhãn đếm, bàn phím, thông báo; một ảnh, không ảnh | C, E | 06, 14 |
| TP5-09 | `Tabs`: ngữ nghĩa, phím, ẩn tab Tiện nghi khi rỗng; nội dung có trong HTML server | C | 06, 14 |
| TP5-10 | Thanh tìm phòng, khối kỳ lưu trú: mọi điều khiển vô hiệu, không form, không giá, không "Available"; liên kết liên hệ đúng bốn nhánh | C, E | 07 |
| TP5-11 | Thư viện từ PMS (ADR 026): thứ tự, `alt` và `lang` dự phòng, danh mục có ảnh, `gallery` vắng; chip, lọc không gọi PMS; rỗng, gián đoạn, ảnh lỗi; route ảnh | U, C, E | 08 |
| TP5-12 | Slot ảnh mới: tương thích tệp cũ; thiếu ảnh ⇒ bố cục dự phòng | U, C | 09 |
| TP5-13 | About: 0–6 điểm nổi bật, thiếu từng nguồn, rỗng toàn bộ | U, C | 09 |
| TP5-14 | Location, Contact: lọc `mapUrl`, điện thoại, email; thiếu từng trường; `website-content` lỗi ⇒ bản rút gọn; không `<form>`, không iframe hay script ngoài | U, C, E | 09, 11 |
| TP5-15 | Chính sách: văn bản có `<`, Markdown, URL, 20 000 ký tự, không khoảng trắng; chỉ là text; `null` | C, E | 10, 13 |
| TP5-16 | Ma trận lỗi từng operation: lỗi, chưa công bố, ngắt, sai schema, `429`; không bản cũ | U, E | 11 |
| TP5-17 | Metadata, canonical, hreflang, OG trong `<head>`; `Host` lạ không đổi URL | U, E | 12 |
| TP5-18 | Sitemap: đủ URL khi có dữ liệu; bỏ trang rỗng; một nguồn lỗi ⇒ vẫn trả; luôn có `/`. Thay ca TP4-24 | U, E | 12 |
| TP5-19 | Đủ khóa hai ngôn ngữ; không dữ liệu riêng của khách sạn trong mockup (tên, địa danh, giá, liên hệ) ở `src/`, `messages/`; một phông | U, E | 01, 16 |
| TP5-20 | 320, 390, 768, 1280, 1440: không cuộn ngang, không chồng chữ, chuỗi dài tối đa, tiếng Việt, tên khách sạn dài trên banner | E | 13 |
| TP5-21 | Bàn phím theo thứ tự nhìn thấy, focus, một H1, `alt` | E | 14 |
| TP5-22 | Tương phản chữ banner và header từng trang, đo trên bản build; ghi mọi mục dưới ngưỡng | T | 14 |
| TP5-23 | Đếm lời gọi PMS mỗi trang, cache ảnh lạnh và ấm, có và không tải trước | E, T | 15 |
| TP5-24 | So M02 (hàng phòng), M03, M10…M13 ở 1440 `en`; xem thêm 1280, 768, 390, 320, `vi`; Chromium, WebKit; ảnh chụp tạm ngoài repo, xóa sau kiểm | T | 01, 17 |
| TP5-25 | Kiểm trên PMS cục bộ, **chỉ đọc**, giãn nhịp tránh `429`; ghi ca thiếu dữ liệu ([03 mục 7](03-api-integration.md#7-dữ-liệu-cần-có-để-kiểm-tích-hợp)) | T | 02, 03, 11 |
| TP5-26 | Mỗi liên kết nội bộ, `vi` và `en`, desktop và menu di động: không request `document`; đánh dấu trên `window` còn; nút `header`, `footer` không đổi | E | 18 |
| TP5-27 | Mở trang, cuộn, rê chuột, chạm: không request có `next-router-prefetch` hoặc `next-router-segment-prefetch`; đếm lời gọi mock cho mỗi lần mở và click; ghi ca phát 2 request RSC. `Link` chung mặc định không tải trước, kể cả khi nhận `prefetch={undefined}` | C, E | 19 |
| TP5-28 | Đổi ngôn ngữ ở ba vị trí: không request `document`, URL và tham số, `lang`, chữ menu, canonical; Back, Forward qua hai ngôn ngữ | E | 20 |
| TP5-29 | Back, Forward cùng locale: URL, nội dung, vị trí cuộn; menu di động đóng | E | 20 |
| TP5-30 | Mock trả `429`, lỗi, `NOT_FOUND` sau khi đã mở trang, rồi click tới từng trang: khối gián đoạn có "Thử lại" trong vỏ, không trống | U, E | 21 |
| TP5-31 | Mở trực tiếp đường dẫn không tồn tại vẫn HTTP 404; "Thử lại", `tel:`, `mailto:`, liên kết ngoài vẫn là liên kết thường | E | 18, 21 |
| TP5-32 | PMS chậm: khung chờ và trang cùng kiểu header (About, Location, Contact) | E, T | 18 |

## 3. Lệnh phải đạt khi bàn giao

`pnpm lint` · `pnpm typecheck` · `pnpm format:check` · `pnpm test` · `pnpm build` · `pnpm test:boundary` · `pnpm test:pms-build` · `pnpm test:e2e`. `test:pms-live` chỉ chạy khi có chỉ thị (bộ đó tạo báo giá).

## 4. Test hiện có dự kiến phải sửa

| Tệp | Lý do | Giới hạn |
| --- | --- | --- |
| `e2e/shell.spec.ts` | ca `noindex` và "không tìm thấy" đang dùng route nay có trang; ca đổi ngôn ngữ thêm kiểm không tải lại | đổi sang route chưa có; không nới assertion |
| `shell.test.tsx`, `ui.test.tsx` | `Link` chung mới, `LanguageSwitcher` dùng `next/link` | không nới assertion |
| `e2e/home.spec.ts`, `seo.test.ts` | sitemap, thành phần chuyển khỏi `home/` | theo [02 mục 7](02-technical-design.md#7-seo) |
| `routes.test.tsx`, `navigation.test.ts`, `registry.test.ts` | route và hợp đồng template mới | — |
| `playwright.config.ts` | thêm spec FE-05 | — |

## 5. Không kiểm được trong FE-05

Trình đọc màn hình, axe (chưa có công cụ duyệt, FE-10); thiết bị thật; hiệu năng (LCP); giới hạn tần suất PMS dưới tải (FE-09, FE-11); nền tảng chia sẻ đọc ảnh OG WebP; quyền sử dụng ảnh AI và việc ảnh đại diện đúng khách sạn.

## 6. Kết quả nhóm GN (2026-11-29)

Trên `develop`, base `734abea`, diff local; Node 24.22.3.

| Lệnh | Kết quả |
| --- | --- |
| `pnpm lint`, `typecheck`, `format:check`, `build` | đạt |
| `pnpm test` | **1047/1047**, 35 tệp (thêm 10 ca) |
| `pnpm test:e2e` | **211/211** (thêm 42 ca ở [navigation.spec.ts](../../../e2e/navigation.spec.ts), Chromium và WebKit) |
| `pnpm test:boundary`, `test:pms-build` | đạt |
| `pnpm test:pms-live` | không chạy (chưa có chỉ thị) |

| Ca | Phủ bởi |
| --- | --- |
| TP5-26…TP5-31 | `navigation.spec.ts`; `navigation.test.ts` (mặc định không tải trước, nơi duy nhất dùng `next/link`); `routes.test.tsx`; `shell.test.tsx` |
| TP5-32 | trang chủ: `navigation.spec.ts` và `home.test.tsx`; About, Location, Contact chờ G5 |

Test đã sửa: `routes.test.tsx` (ca "trang không dựng nội dung" thay bằng ca gián đoạn trong trang, thêm ca locale lạ); chú thích về tải trước ở `shell.spec.ts`, `home.spec.ts`; `playwright.config.ts` thêm spec. Không nới assertion nào khác.

## 7. Kết quả nhóm Rooms (2026-11-29)

Trên `develop`, base `43f398f`, diff local; Node 24.22.3.

| Lệnh | Kết quả |
| --- | --- |
| `pnpm lint`, `typecheck`, `format:check` | đạt |
| `pnpm test` | **1142/1142**, 37 tệp |
| `pnpm test:e2e` | Lượt toàn bộ: 338/341; ba ca trượt thuộc `rooms.spec.ts` (breadcrumb tràn ngang ở 768 với tên không khoảng trắng; ảnh giả của test gallery). Sửa xong chạy lại `rooms.spec.ts`: **26/26** (Chromium, WebKit); không chạy lại toàn bộ |
| `pnpm test:boundary`, `test:pms-build` | đạt |
| `pnpm test:pms-live` | không chạy (chưa có chỉ thị) |

**Trực tiếp trên localhost** (PMS cục bộ thật, chỉ đọc; `next dev` của PO, không khởi động lại): `/` và `/en` → danh mục → chi tiết → phòng khác → đổi ngôn ngữ, Back, Forward: 0 tải tài liệu ngoài hai lần mở, 0 tải trước, không lỗi console hay HTTP ≥ 400; slug lạ và sai mẫu trả 404; sitemap đủ bốn phòng ở hai ngôn ngữ; HTML không có `roomTypeCode`. Xem bố cục Chromium 390, 1440; WebKit 390, 768. Ảnh chụp tạm ngoài repo, đã xóa.

**Chưa đạt hoặc còn mở**

- Tương phản chữ trắng trên banner `/rooms` với ảnh instance hiện tại (đo theo điểm ảnh nền dưới dòng chữ, thấp nhất): eyebrow 3,9–4,2 (cần 4,5); tiêu đề 3,6 ở 390 và 768, 1,9–2,1 ở 1280, 1440 tại vài điểm sáng (cần 3); mô tả 3,9–4,4 (cần 4,5). **Không ghi là đạt**; Q5-16 chưa quyết. `shade: "strong"` trong `hero.json` là cách không sửa mã, chưa áp.
- Giới hạn tần suất PMS (OPS-2): danh mục tốn 2 + N lời gọi, chi tiết 3, cộng một lời gọi mỗi ảnh chưa cache và bề rộng; mở dồn nhiều trang khi cache ảnh còn lạnh làm ảnh hiện khung thay thế hoặc trang báo gián đoạn khoảng một phút.
- Chưa kiểm: Firefox, thiết bị thật, trình đọc màn hình.

## 8. Kết quả thư viện ảnh quản lý ở PMS (2026-11-29)

Chỉ thị và quyết định: [05 mục 9](05-tasks-and-readiness.md#9-thư-viện-ảnh-quản-lý-ở-pms-2026-11-29). PMS chạy trên bản sao tạm ngoài repo (không đụng ứng dụng đang chạy), PostgreSQL bằng Testcontainers.

| Kiểm | Kết quả |
| --- | --- |
| `pnpm lint`, `typecheck`, `format:check`, `test` (website) | Đạt; 1163 test |
| `pnpm test:e2e` (build production, PMS mock) | 373 đạt (Chromium, WebKit, kiểm không trình duyệt) |
| PMS: `WebsiteGalleryIntegrationTest` (10), `WebsiteGalleryMigrationTest` (1), `WebsiteGalleryBrowserTest` (8, Chromium và WebKit) | Đạt |
| PMS trình duyệt: `ResponsiveLayoutTest` (trang Cài đặt website, 32), `WebsiteSettingsBrowserTest` (42) | 32 đạt; 34 đạt, 8 lỗi ở trang Chính sách hủy và Xuất bản **giống hệt trên `HEAD` chưa sửa** |
| PMS: 43 lớp website, API công khai, ảnh phòng, hợp đồng, message | 41 đạt; `MessageBundlesTest.shouldUseApprovedKeyFamilies` và `RoomTypeImageMigrationTest.shouldChangeNothingThatExisted` trượt **cả trên `HEAD` chưa sửa** |
| `V101` trên bản khôi phục của database cục bộ (container tạm) | Khôi phục khớp số hàng; `V101` đạt; script gỡ đưa về đúng trạng thái trước |

**Lỗi PO báo và đã sửa:** nút "Tải ảnh lên" bị hộp trắng đè lên. Hai ô chọn tệp chỉ ẩn bằng `.visually-hidden` nên vẫn nhận chiều cao, padding, viền của style `input` chung; đổi sang thuộc tính `hidden`. Test trình duyệt mới tái hiện lỗi rồi đạt (VI/EN; 1440, 768, 390, 320).

**Trên máy PO (PMS `:8080`, website `:3000`, PO tự đăng nhập):** nút tải lên đạt ở VI/EN và ba bề rộng, mở hộp thoại chọn nhiều ảnh; nhập 6 danh mục, 12 ảnh qua PMS Admin, Lưu nháp, Xuất bản (v6). `/`, `/en`, `/gallery`, `/en/gallery`: đúng thứ tự và mô tả, trang chủ 4 ảnh đầu, chip 12/2/3/1/2/2/2 không gọi mạng, không tràn ngang ở 320–1440, không lỗi console hay API; `/rooms` và chi tiết phòng vẫn dùng ảnh loại phòng. Thay ảnh, xóa ảnh, sửa danh mục và khôi phục kiểm bằng test tự động, không thực hiện trên dữ liệu của PO. Ảnh chụp tạm đã xóa.

**Chưa kiểm:** Firefox, thiết bị thật, trình đọc màn hình; triển khai Staging.

## 9. Kết quả chuẩn banner ảnh (2026-11-29)

Chỉ thị và quyết định: [ADR 027](../../decisions/027-photo-banner-standard.md). Trên `develop`, base `43f398f`, diff local; Node 24.22.3.

| Kiểm | Kết quả |
| --- | --- |
| `pnpm lint`, `typecheck`, `format:check`, `test` | Đạt; 1168 test, 38 tệp |
| `pnpm test:e2e` (build production, PMS mock) | 418 đạt, 1 bỏ qua có chủ ý (đọc phông qua DevTools chỉ chạy Chromium) |
| `pnpm test:boundary` | Đạt |
| `pnpm test:pms-build`, `test:pms-live` | Không chạy |
| Localhost (PMS cục bộ thật, chỉ đọc) | Chromium `/`, `/en`, `/rooms`, `/gallery` ở 320–1440 và WebKit ở 390, 1440: đúng chiều cao, header trên ảnh, thanh tìm phòng không che chữ hay nội dung dưới, không tràn ngang; điều hướng giữa ba trang, Back, Forward: 1 tải tài liệu, 0 tải trước, không lỗi console hay HTTP |
| Phông | Mọi chữ banner do Oooh Baby vẽ, gồm toàn bộ chữ Việt có dấu (dựng sẵn và tổ hợp), không rơi về phông hệ thống |

**Lớp tối trang chủ** (đo tỉ lệ làm tối trung bình sau khối chữ): trước 60%, đỉnh 69% (`.mt-hero-shade` 0,42; thêm `.mt-hero-copy::before` 0,08–0,46, eyebrow 0,26, mô tả 0,22, slogan 0,26); sau 37%, đỉnh 38% (một lớp). Ảnh gốc `public/images/modern-tropical/hero/home.webp` không phải nguyên nhân; mảng mây tối phía trên bên trái là của ảnh.

**Chưa đạt, không ghi là đạt** (điểm ảnh thấp nhất sau chữ, ảnh instance hiện tại, VI và EN; ngưỡng chữ nhỏ 4,5, tiêu đề 3)

| Nơi | Số đo thấp nhất |
| --- | --- |
| Chữ trang chủ | eyebrow 2,4–3,7 (EN 1280: 6,8); tiêu đề 2,6–3,0 ở 768, 320; mô tả 2,9–4,5 ở 390–768; slogan 2,5–3,0 ở 320–390 |
| Chữ Phòng, mobile | eyebrow 3,1–3,4; mô tả 4,0–4,4 |
| Chữ Thư viện ảnh, mobile | eyebrow 3,1–3,9; tiêu đề 2,9; mô tả 3,0–3,9 |
| Header | Bộ đổi ngôn ngữ 1,4–2,3 (Phòng, 768–1440), 4,2–4,3 (trang chủ); "Đặt phòng của tôi" 1,5–2,2; tên khách sạn 1,9 (Phòng, 320), 3,1–3,3 (Thư viện ảnh, desktop) |

**PO nghiệm thu 2026-11-30** chuẩn banner với các mục trên còn mở; không mục nào được ghi là đạt. Chuyển [backlog FE-10](../frontend/01-implementation-roadmap.md#22-backlog-fe-10-tương-phản-và-khả-năng-tiếp-cận).

Test đã đổi: bỏ kiểm tương phản 4,5:1 và ảnh trắng của banner trang chủ (thay bằng mức sàn 3:1 cho 95% điểm ảnh, một lớp tối đậm nhất 0,38); các ca bố cục theo chiều cao, header và `BannerDock` mới; ca phông theo ADR 027.

Chưa kiểm: Firefox, thiết bị thật, trình đọc màn hình.

## 10. Kết quả trang Giới thiệu (2026-11-30)

Bản theo [ADR 028](../../decisions/028-pms-managed-about-page.md) ([05 mục 12](05-tasks-and-readiness.md#12-about-quản-lý-ở-pms-và-chỉnh-sát-mockup-2026-11-30)). Website `develop`, base `43f398f`; PMS `develop-v2`, base `4edf8ee8`; diff local.

| Kiểm | Kết quả |
| --- | --- |
| Website `lint`, `typecheck`, `format:check`, `test`, `test:boundary` | Đạt; 1198 test, 40 tệp |
| Website `test:e2e` (build production, PMS mock) | 452 đạt, 1 bỏ qua có chủ ý (đọc phông chỉ chạy Chromium) |
| `test:pms-build`, `test:pms-live` | Không chạy |
| PMS: tích hợp, migration, hợp đồng, bộ lọc công khai của website (19 lớp) | 184 test đạt |
| PMS trình duyệt: `WebsiteAboutBrowserTest`, `WebsiteGalleryBrowserTest`, `ResponsiveLayoutTest` (trang cài đặt website) | 6, 8, 32 đạt |
| PMS `WebsiteSettingsBrowserTest` | 34 đạt, **8 lỗi có sẵn** (trang Chính sách hủy và luồng Xuất bản), cùng dòng trên mã gốc `4edf8ee8` |
| PMS cục bộ | Sao lưu và khôi phục thử trước `V102`; nâng cấp và hoàn tác thử trên bản khôi phục; `V102` đã áp. Dữ liệu demo VI/EN và hai ảnh nhập qua PMS Admin, xuất bản v10; không trường nào ngoài trang Giới thiệu đổi |
| Localhost, dữ liệu PMS thật | `/about`, `/en/about`: Chromium 320–1440, WebKit 390 và 1440: không tràn ngang, không ảnh hỏng, không lỗi console hay HTTP. Trang chủ, Phòng, chi tiết phòng, Thư viện ảnh: chiều cao banner như đã nghiệm thu; chuyển trang 1 tải tài liệu, 0 tải trước |

**So với M11 ở 1440** (mockup → trang, px)

| Số đo | Mockup | Trang |
| --- | --- | --- |
| Cao dải câu chuyện / đặc trưng / dịch vụ / trích dẫn | 488 / 282 / 500 / 210 | 481 / 282 / 495 / 210 |
| Ảnh câu chuyện (x, rộng × cao) | 647, 754 × 407 | 626, 742 × 400 |
| Chữ ba cột (x) | 89, 552, 1011 | 90, 551, 1012 |
| Ảnh dịch vụ (x, rộng × cao) | 53, 710 × 425 | 72, 700 × 419 |
| Bước dòng cam kết | 40 | 41 |
| Tâm trích dẫn, vạch ngang | 873, 83 | 873, 83 |

**Khác biệt còn lại, chờ PO quyết** (không tự coi là đã chấp nhận)

1. Lề: giữ khung nội dung chung (72 px, thẳng hàng header, banner, footer); mockup đặt lề khác nhau theo dải (câu chuyện 83 trái, 39 phải; ảnh dịch vụ 53). Vì vậy ảnh và chữ lệch 11–33 px, ảnh nhỏ hơn khoảng 1,5%.
2. Tiêu đề Reddit Sans thay serif (ngoại lệ PO), nên chỗ xuống dòng khác; nội dung demo khác chữ mockup (đoạn một bốn dòng thay năm).
3. Icon House, Layers, Heart của bộ icon website; nét vẽ khác nhẹ so với mockup.
4. Mockup in đậm "the little things"; nội dung PMS là văn bản thuần.
5. Eyebrow dùng màu nâu đã duyệt (đậm hơn mockup để đạt tương phản).
6. Trích dẫn: phông viết tay, chữ đứng (ngoại lệ PO), nội dung là khẩu hiệu PMS; nền chuyển sang kem đều, mockup còn ánh xanh trời ở mép phải.
7. Banner thấp hơn mockup (ADR 027, đã duyệt).
8. Tablet, mobile không có mockup: một cột, ảnh trước chữ.

### Tinh chỉnh chữ và icon (2026-11-30)

Theo yêu cầu PO, cỡ chữ và icon trong thân trang theo [ADR 028](../../decisions/028-pms-managed-about-page.md), thay các số liên quan ở bảng trên: dải đặc trưng cao 219 (`en`) và 195 (`vi`), bước dòng cam kết 34. Chữ nhỏ hơn mockup là sai khác PO yêu cầu. Khung ảnh (742 × 400, 700 × 419), banner và trích dẫn không đổi; dải dịch vụ dời lên theo dải đặc trưng thấp hơn. Đo trên localhost với dữ liệu PMS thật, `vi` và `en`, 320–1440 (WebKit 390, 1440): đúng cỡ, không tràn ngang, không lỗi console hay HTTP. Test `about`, `content`, `home`: 269 đạt, 1 bỏ qua (chỉ Chromium); lint, typecheck, format và 1198 unit test đạt.

**Chưa đạt, không ghi là đạt:** banner không đổi, các số đo tương phản đã ghi ở [backlog FE-10](../frontend/01-implementation-roadmap.md#22-backlog-fe-10-tương-phản-và-khả-năng-tiếp-cận) (F10-04, F10-05) vẫn còn. Chưa kiểm: Firefox, thiết bị thật, trình đọc màn hình.

## 11. Kết quả trang Vị trí (2026-11-30)

Phạm vi: [ADR 029](../../decisions/029-pms-managed-location-page.md). Dữ liệu demo đã nhập và xuất bản trên PMS của PO, kiểm trên localhost (bảng cuối mục).

**PO ACCEPTED / COMPLETED 2026-11-30** trên Local ([05 mục 14](05-tasks-and-readiness.md#14-nghiệm-thu-vị-trí-và-đồng-bộ-staging-2026-11-30)). Số đo dưới đây là của lượt kiểm với bản công bố v12; các mục chưa đạt vẫn không ghi là đạt.

| Kiểm tra | Kết quả |
| --- | --- |
| Website: unit test, typecheck, lint, format | 1236 đạt; sạch |
| Website: E2E trên bản build (Chromium, WebKit, kiểm rò bí mật và cấu hình), lượt chạy đủ cuối | 484 đạt, 1 bỏ qua, **2 lỗi**: `gallery` trên WebKit khi chạy chung một server với Chromium (hai ảnh thành "Không hiển thị được ảnh"). Chạy riêng WebKit trên bản build sạch: 15/15 đạt. Chạy lại trên bộ đệm ảnh `.next` đã bị dùng thì mã `HEAD` cũng lỗi y hệt. Nguyên nhân suy đoán là bộ đệm ảnh; **chưa chạy cả bộ trên `HEAD` để khẳng định lỗi có từ trước** |
| Ranh giới server (`pnpm test:boundary`) | đạt |
| PMS: test đơn vị và tích hợp liên quan | 186/187 đạt; lỗi duy nhất `MessageBundlesTest.shouldUseApprovedKeyFamilies` (khóa `contentLanguage`, có sẵn ở `HEAD`) |
| PMS: test trình duyệt Vị trí, Giới thiệu, Thư viện ảnh (Chromium, WebKit) | 20/20 đạt, gồm căn chỉnh ô mô tả ảnh và nút sắp xếp ở 320–1440 |
| PMS: `WebsiteSettingsBrowserTest` | 8 lỗi ở trang chính sách và đặt phòng; chạy trên mã `HEAD` cũng lỗi 8 ca |
| Database | Sao lưu `V102` 11:45, khôi phục thử khớp số hàng 70 bảng; nâng cấp và hoàn tác `V103` thử trên bản khôi phục; `V103` áp lên database cục bộ 11:54 khi PMS khởi động lại |
| Dữ liệu thật trên PMS và website dùng một lần (bản sao database), 320, 390, 820, 1440, VI và EN | đủ các mục, bản đồ Google tải được, không tràn ngang, không lỗi console; không ảnh (trừ dải cuối) |
| So với M12 ở 1440 (dữ liệu giả lập đúng khung chữ M12, đủ ảnh) | đủ S0–S8; bản đồ và thẻ cùng cao 424; hai thẻ đường đi một hàng; bốn địa điểm một hàng, nhãn km trên ảnh; dải cuối ảnh trái chuyển mềm sang kem |

### Localhost với dữ liệu PMS thật (bản công bố v12, 2026-11-30)

| Kiểm tra | Kết quả |
| --- | --- |
| Bản công bố v12 | mọi trường VI/EN khớp dữ liệu chuẩn bị; so với v11 chỉ `location_page` đổi; bản nháp trùng bản công bố |
| `/location`, `/en/location`: Chromium 320, 390, 820, 1280, 1440; WebKit 390, 1440 | HTTP 200; đủ S0–S8; khung bản đồ Google tải được; không tràn ngang, không ảnh hỏng, không lỗi console hay HTTP |
| Bố cục | 1440: bản đồ 847 × 424, thẻ 429 × 424; 1280 và 1440: hai thẻ đường đi một hàng, bốn địa điểm một hàng; 820: thẻ đường đi một cột, địa điểm hai cột; mobile một cột |
| Chỉ đường | hai nút mở tab mới tới đúng địa điểm của `mapUrl` |
| Chuyển trang | từ trang chủ, đổi ngôn ngữ, Back: 0 lần tải tài liệu; sitemap có hai URL |
| Hồi quy | `/`, `/rooms`, một chi tiết phòng, `/gallery`, `/about`, `/en`, `/en/gallery`, `/en/about`: HTTP 200, không lỗi, chiều cao banner như đã nghiệm thu |
| Ảnh | dải cuối có ảnh; sáu thẻ đường đi và địa điểm dùng khung thay thế |

**Khác M12:** các ngoại lệ ở ADR 029 mục 9; nút trong thẻ liên hệ cao 48 (mockup ≈ 59); bản đồ nhúng của Google dùng nút điều khiển camera thay cho nút +/−, ghim theo tên địa điểm trên Google, ngôn ngữ theo địa chỉ nhúng đã dán (tiếng Việt cả ở `/en`).

**Chưa đạt, không ghi là đạt:** tương phản header trên ảnh và eyebrow mobile ([backlog F10-08](../frontend/01-implementation-roadmap.md#22-backlog-fe-10-tương-phản-và-khả-năng-tiếp-cận)). Chưa kiểm: Firefox, thiết bị thật, trình đọc màn hình.

## 12. Kết quả trang Liên hệ (2026-11-30)

Phạm vi: [ADR 030](../../decisions/030-pms-managed-contact-page.md). **PO ACCEPTED về giao diện** 2026-11-30 ([GOV-05/10](../GOV-05/10-gate-3-acceptance-record.md)); các mục chưa kiểm ở dưới chuyển FE-10.

| Kiểm tra | Kết quả |
| --- | --- |
| Website: unit test, typecheck, lint, format | 1347 đạt; sạch |
| Website: E2E trên bản build (Chromium kèm kiểm rò bí mật và cấu hình; WebKit chạy riêng) | lượt đủ: 264 và 253 đạt, mỗi trình duyệt 2 lỗi ở `contact.spec` do test viết sai (vạch ngăn nằm mép phải; không có JavaScript thì nội dung stream không vào `main`); sửa test, chạy lại `contact.spec`: Chromium 14 đạt 1 bỏ qua, WebKit 15 đạt. Không chạy lại cả bộ sau khi sửa hai test |
| Ranh giới server (`pnpm test:boundary`) | đạt |
| PMS: test đơn vị và tích hợp liên quan (65 lớp) | 64 đạt; lỗi duy nhất `MessageBundlesTest.shouldUseApprovedKeyFamilies` (khóa `contentLanguage`, có sẵn) |
| PMS: test trình duyệt Liên hệ, Vị trí, Giới thiệu, Thư viện ảnh | 24/24 đạt (Thư viện ảnh: sau khi thêm mục "Liên hệ" vào danh sách menu mà test mong đợi) |
| PMS: `WebsiteSettingsBrowserTest` | 34/42 đạt; 8 lỗi **có sẵn**: chạy trên baseline `09da7026` lỗi đúng 8 ca, cùng dòng (chính sách đã chuyển sang trang khác; dữ liệu test xuất bản thiếu tiêu đề banner). Một ca WebKit 390 (`opened with #ws-homepage`) lỗi một lần, chạy lại đạt |
| PMS: `MessageBundlesTest` | 1 lỗi có sẵn, xác nhận trên baseline `09da7026` |
| PMS: menu Cài đặt website trên màn hình thấp (`WebsiteSettingsMenuBrowserTest`) | 4/4 đạt: Chromium, WebKit ở 1440×900, 1440×700, 1366×600, 1920×1300 (khối ngôn ngữ luôn trên màn hình, danh sách cuộn riêng) và 820, 390, 320 (không đổi). Bỏ bản sửa thì test trượt. Test cũ so khối ngôn ngữ với mục menu cuối được sửa thành so với vùng danh sách |
| Database | sao lưu `V103` 13:26, khôi phục thử khớp số hàng 70 bảng; nâng cấp và hoàn tác `V104` thử trên bản khôi phục; `V104` áp lên database cục bộ 13:35 khi PMS được khởi động lại từ VS Code |

### Localhost với dữ liệu PMS thật (bản công bố v15–v17)

PMS chạy từ jar của mã hiện tại, mail trỏ vào máy chủ SMTP giả `127.0.0.1:2525`; chưa gửi thư thật.

| Kiểm tra | Kết quả |
| --- | --- |
| `/contact`, `/en/contact`: Chromium 320, 390, 820, 1280, 1440; WebKit 390, 820, 1440 | HTTP 200; giới thiệu, địa chỉ, điện thoại, email, ảnh, biểu mẫu, bốn mục; không tràn ngang, không lỗi console hay HTTP |
| So với M13 ở 1440 | hai cột 538 và 706, khe 52; Họ tên và Email một hàng; bốn mục một hàng có vạch ngăn; banner 394 |
| Bản nháp và xuất bản | tắt biểu mẫu: sau Lưu nháp website chưa đổi, sau Xuất bản (v16) hiện "Liên hệ trực tiếp"; bật lại tương tự (v17) |
| Không hợp lệ | gửi trống 4 lỗi, email sai và nội dung ngắn báo lỗi, không gọi server |
| Hợp lệ, bấm đúp | một lời gọi, một dòng outbox; thư tới địa chỉ override, From hệ thống, Reply-To email khách |
| Gửi lại, đổi nội dung | `202` không thêm dòng; `409` |
| Chặn và giới hạn | ô bẫy, gửi quá nhanh `422`; origin lạ `403`; trường sai hoặc lạ `400`; quá 5 lượt/phút `429`, form giữ dữ liệu |
| Máy chủ mail ngừng | website báo đã tiếp nhận; dòng chờ `SMTP_UNAVAILABLE`, bật lại thì gửi ở lần thử hai |
| Log PMS | không có tên, email, nội dung của lời nhắn |
| Hồi quy | `/`, `/rooms`, một chi tiết phòng, `/gallery`, `/about`, `/location` ở VI và EN: 200, không lỗi; chuyển trang tới Liên hệ, Back, Forward không tải lại tài liệu; sitemap có hai URL Liên hệ |

**Chưa đạt hoặc chưa kiểm:** giờ lễ tân chưa được nhập nên chưa hiện; gửi thư thật; trạng thái "máy chủ không gửi được email" trên localhost (đã có test tự động); hạn mức 20 lời nhắn/giờ trên localhost (đã có test tích hợp); Firefox, thiết bị thật, trình đọc màn hình. Tắt JavaScript thì trang con có khung chờ chỉ hiện khung chờ, nên dòng hướng dẫn trong biểu mẫu không được thấy.

## 13. Kết quả ba trang chính sách (2026-11-30)

Phạm vi: [ADR 031](../../decisions/031-policy-pages.md). **PO ACCEPTED / COMPLETED** ngày 2026-11-30 ("FE-05 Final Acceptance & FE-06 M0"), PO kiểm trên localhost. Tổng kết FE-05: [10](10-final-report.md).

| Kiểm tra | Kết quả |
| --- | --- |
| Unit test, typecheck, lint, format | 1415 đạt; sạch |
| E2E trên bản build (bản sao ngoài repo), Chromium: `policy`, `shell`, `navigation`, `contact`, `loading` | lượt đầu 135 ca: 123 đạt, 1 bỏ qua, 11 lỗi trong `policy.spec` do test viết sai (đếm cả liên kết đổi ngôn ngữ; sai chuỗi gián đoạn trong vỏ); sửa test, chạy lại `policy.spec`: 20/20 |
| Cùng bộ, WebKit | 135/135 |
| Chromium: `rooms`, `about`, `location`, `home` | 91 đạt, 1 lỗi do kỳ vọng sitemap cũ chưa có hai trang mới; cập nhật, chạy lại `home.spec` hai trình duyệt: 104/104 |
| `node-checks` (rò bí mật, cấu hình), `pnpm test:boundary` | 11/11; đạt |
| Không chạy | `gallery.spec`, `content.spec` (phần không đổi); không chạy lại cả bộ một lượt |

### Localhost với dữ liệu PMS thật (bản công bố v18), Chromium và WebKit

Mỗi trình duyệt 126/126 mục đạt, chỉ đọc (không gửi biểu mẫu).

| Kiểm tra | Kết quả |
| --- | --- |
| Sáu URL | 200; title, H1, `index`, canonical, hreflang, description, `lang` đúng; văn bản riêng tư và điều khoản trùng từng ký tự bản đã nhập; trang hủy hiện phiên bản đang hiệu lực, `/en` kèm thông báo và `lang="vi"` |
| 1440, 1280, 768, 390, 320 | không tràn ngang; cột ≤ 680 căn giữa; H1 32 / 30 / 26; thân 15; header nền kem; liên kết trong trang cao ≥ 44 |
| Điều hướng | liên kết chân trang và liên kết chéo, đổi ngôn ngữ, Back, Forward: không tải lại tài liệu, header giữ nguyên, spinner hiện khi chuyển trang, không request tải trước |
| Biểu mẫu Liên hệ (VI, EN) | liên kết mở tab mới đúng locale; chữ đang gõ còn nguyên |
| Trang phòng | tab "Chính sách" cùng văn bản, dẫn tới trang hủy |
| Chung | không cookie `NEXT_LOCALE`; không lỗi console hay HTTP |

**Chỉ kiểm bằng PMS giả lập:** chưa công bố, PMS lỗi và `429`, văn bản dài sát giới hạn và ký tự đặc biệt, sitemap khi chưa công bố, không có liên kết ở biểu mẫu (không đổi dữ liệu Local và không dừng PMS để tạo các trạng thái này). Số lời gọi PMS: riêng tư 2, điều khoản 2, hủy 1, sitemap ≤ 3. Tương phản thấp nhất của chữ mới: eyebrow 4,63 : 1.

**Chưa kiểm:** Firefox, thiết bị thật, trình đọc màn hình.
