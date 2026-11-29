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
| TP5-11 | Manifest gallery: danh mục tùy chọn, tương thích tệp cũ, danh mục không khai ⇒ sai; chip chỉ cho danh mục có ảnh; lọc; rỗng | U, C | 08 |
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
