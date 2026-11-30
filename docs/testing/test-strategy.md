# Chiến lược kiểm thử V2A

**Áp dụng từ FE-01 (2026-11-27), cập nhật sau FE-02.** Phạm vi và tầng kiểm tra dựa trên quy tắc frontend; công cụ và lệnh dưới đây là thực tế của repo (`package.json`, `pnpm-lock.yaml`). [Quy tắc frontend](../coding-rules/frontend.md#kiểm-tra-khi-thay-đổi-mã)

## Lệnh thực tế

Dùng Node 24.22.3 và pnpm 12.23.0 (xem [README](../../README.md)). Lần đầu chạy E2E: `pnpm exec playwright install chromium webkit`.

| Lệnh | Công cụ | Phạm vi |
| --- | --- | --- |
| `pnpm lint` | ESLint 9.39.5 (`eslint-config-next` core-web-vitals và typescript), `--max-warnings 0`; quy tắc `no-explicit-any`, cấm `process.env` ngoài module cấu hình, cấm UI dùng chung import mã server, cấm ép kiểu và `fetch` ngoài transport trong `lib/pms` | Mã ứng dụng, cấu hình, E2E |
| `pnpm format:check` | Prettier 3.10.1 | Mã và cấu hình; **không** gồm `docs/`, `*.md`, mockup, hợp đồng |
| `pnpm typecheck` | TypeScript 6.0.3 `strict` | Toàn bộ `.ts`, `.tsx`, `.mts` |
| `pnpm build` | Next.js 16.4.6 (Turbopack) | Không cần biến cấu hình |
| `pnpm test` | Vitest 5.1.2 + React Testing Library 16.3.3 + jsdom 31.0.1 | `src/**/*.test.{ts,tsx}`: schema cấu hình, module server, kiểm tra khi khởi động, bản dịch và chọn locale, trang nền tảng, vệ sinh bí mật; adapter PMS (hợp đồng, 14 operation, lỗi, cache, bí mật) chạy với mock server |
| `pnpm test:e2e` | Playwright 1.65.1 trên **bản build production** | Dự án `chromium` và `webkit` (vỏ ứng dụng, i18n, Tailwind) và `node-checks` (quét rò bí mật, khởi động tiến trình thật với cấu hình sai) |
| `pnpm test:boundary` | Node + `next build` trên bản sao tạm | Client Component import module `server-only` (cấu hình, `lib/pms`) phải làm build thất bại; đối chứng phải đạt |
| `pnpm test:pms-build` | Node + build production + `next start` + mock | Adapter trong runtime Next.js: 14 operation, redirect, khử trùng, không rò bí mật hay mã mock |
| `pnpm test:pms-live` | Vitest với PMS test **cục bộ** (cần biến `PMS_LIVE_*`) | Đọc công bố, preview, ảnh, tìm phòng, báo giá, hợp đồng proxy tin cậy. Không ghi đặt phòng |
| `pnpm contract:types` | `json-schema-to-typescript` | Sinh lại kiểu khi hợp đồng đổi; `pnpm test` đỏ nếu quên |
| `pnpm mock:pms` | `node:http` | Mock PMS từ fixture canonical cho phát triển cục bộ |

Hạn chế đã biết: Vitest không hỗ trợ Server Component `async` ([tài liệu Next.js](https://nextjs.org/docs/app/guides/testing/vitest)), dùng E2E cho chúng. Chưa có CI; E2E chưa chạy trên Linux. Chưa có axe, `@testing-library/jest-dom`, `user-event` (thêm khi task cần). E2E của FE-01 **không** phải bằng chứng PMS test, mockup hay luồng booking; mock không chứng minh hành vi ghi của PMS. `config-failure.spec.ts` chạy `next start` trong bản sao tạm không có tệp `.env*`, nên `.env.local` của máy không ảnh hưởng ([FE-02/04 mục 6.1](../specs/FE-02/04-test-plan.md#61-closeout-chạy-mới-sau-báo-cáo-triển-khai)).

## Chọn kiểm tra theo rủi ro

| Thay đổi | Kiểm tra trước khi bàn giao | Khi nào mở rộng |
| --- | --- | --- |
| Template Modern Tropical hoặc component trình bày | Mở trực tiếp màn hình và trạng thái liên quan trên mobile, tablet và desktop. So với mockup đã duyệt, kiểm tra nội dung dài, bàn phím, focus và CTA. | Kiểm tra các route dùng chung layout hoặc token Tailwind bị đổi. Nếu thay đổi metadata, xem HTML và URL canonical thực tế. |
| Form hoặc điều phối booking | Component test kiểm tra thao tác, lỗi trường và cập nhật báo giá. E2E với fixture cho các nhánh booking bị ảnh hưởng. | Với thay đổi dùng chung, chạy lại hành trình từ chọn ngày đến kết quả trên Chromium và WebKit. |
| Adapter PMS hoặc Route Handler | Unit test cho decode, ánh xạ lỗi và timeout. Kiểm tra tích hợp biên HTTP, schema, giới hạn dữ liệu công khai và cache theo thao tác. | Chạy ca đối chiếu trên PMS test khi hợp đồng, quyền, báo giá, trạng thái hoặc chống ghi trùng thay đổi. |
| Domain, cache, secrets hoặc cấu hình build | Kiểm tra bản build phục vụ thật trong staging, gồm HTTPS, host, canonical, sitemap, staging access và cache giao dịch. | Rà lại các đường đi của PII và bí mật qua response, log, trình duyệt và proxy/CDN. |

Kèm lint, typecheck và build theo script của repo cho thay đổi mã. Với UI, dùng các mốc viewport đề xuất trong quy tắc frontend và ghi rõ ảnh nào đã mở. Ảnh kiểm tra lưu theo hướng dẫn thiết kế khi cần bàn giao. [Tư liệu thiết kế](../designs/README.md)

## Dữ liệu và mức bằng chứng

- **Fixture và mock** dùng cho test nhanh và ca khó tái hiện. Giữ fixture có thể lặp lại, bám schema PMS đã xác nhận khi có và dùng dữ liệu khách giả lập. Đối với tìm phòng, tạo ca phản hồi cũ đến sau khi khách đổi tiêu chí.
- **PMS test** dùng để xác minh quyền và hành vi tại biên thực. Ghi version hợp đồng, cấu hình Instant hoặc Request, ngày, hạng phòng và giá test. Với timeout sau khi PMS đã ghi hoặc hai lượt gửi đồng thời, kiểm tra số bản ghi qua cách đối soát được cấp quyền. Kết quả mock chỉ chứng minh hành vi của website.
- **Staging** dùng để kiểm tra đúng bản build, cấu hình domain, proxy/CDN, SEO và hành vi trình duyệt. Dùng upstream test và dữ liệu giả lập, giới hạn truy cập và tránh đụng dữ liệu của phiên kiểm tra khác.

## Báo cáo và điều kiện nghiệm thu

**Task UI (chỉ thị PO 2026-11-27):** test tự động không đủ để nghiệm thu giao diện. Chạy website, so thành phần hoặc màn hình với [mockup được duyệt](../designs/README.md#thiết-kế-được-duyệt) ở desktop, tablet, mobile, kiểm bàn phím và accessibility, sửa sai khác đáng kể chưa duyệt, theo [quy tắc frontend](../coding-rules/frontend.md#độ-trung-thực-với-mockup-bắt-buộc). Ảnh chụp Playwright chỉ dùng **tạm** và xóa sau khi kiểm; **không lưu ảnh làm bằng chứng**, bản tóm tắt chữ là đủ. Phân biệt trang website thật với trang trưng bày chỉ dùng cho test; test chức năng đạt không chứng minh giao diện khớp.

Ghi mã ca, phiên bản website và PMS, môi trường, loại bằng chứng, lệnh hoặc bước chạy, browser/viewport khi áp dụng và kết quả thực tế. Tách **Đạt**, **Lỗi** và **Chưa xác minh**, kèm lý do và bước tái hiện. Khi test hồi quy, dùng lại mã ca liên quan và bổ sung bằng chứng cho bản mới.

Trước khi mở booking thật, cần bằng chứng PMS test cho luồng gửi, kết quả Instant/Request và các ca đối soát, cùng bằng chứng staging cho domain, cache giao dịch và bảo mật dữ liệu khách. [Tiêu chí nghiệm thu](../requirements/acceptance-criteria.md), [Kiểm tra bảo mật](../security/README.md#kiểm-tra-trước-khi-mở-booking), [Hướng dẫn triển khai](../deployment/deployment-guide.md)
