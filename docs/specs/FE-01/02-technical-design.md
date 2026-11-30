# FE-01 — Thiết kế kỹ thuật (M0)

**Ngày:** 2026-11-27 · **Trạng thái:** M0 đã được PO chấp nhận và đã triển khai; các mục "đề xuất" của M0 nay là quyết định đã duyệt hoặc ghi rõ sai khác ở [mục 11](#11-kết-quả-triển-khai-và-sai-khác-so-với-m0). Quy ước nhãn và mã nguồn (S01…S18, P) ở [01](01-business-spec.md#quy-ước-nguồn-và-trạng-thái).
**Phần dưới đây là thiết kế M0; kết quả cài đặt và chạy thật ở mục 11 và [04 mục 6](04-test-plan.md#6-kết-quả-thực-thi-fe-01).** Mọi phiên bản dưới đây lấy từ metadata npm registry và lịch phát hành Node ngày 2026-11-27 (S16, S17), không nhớ từ trước. "Tương thích" chỉ nghĩa là các khai báo `engines` và `peerDependencies` cho phép; **chưa chạy thử** vì chưa cài. Việc chạy thử là nội dung của T1 đến T7.

## 1. Baseline đã duyệt (giữ nguyên, không mở lại)

Đối chiếu đầy đủ ở [S03 mục 2](../frontend/00-approved-baseline.md#2-baseline-công-nghệ). Chỉ liệt kê phần FE-01 dựa vào.

| Hạng mục | Quyết định | Nguồn | Trạng thái |
| --- | --- | --- | --- |
| Framework | Next.js App Router | S01, S14 mục 1, P | ĐÃ DUYỆT |
| Ngôn ngữ | TypeScript `strict`, cấm `any` | S14 mục 1; `strict`/`any` ở S07 | ĐÃ DUYỆT (TS); quy tắc `strict`, `any`: TÀI LIỆU ĐỀ XUẤT |
| Styling | Tailwind CSS | S01, S14 mục 1, P | ĐÃ DUYỆT |
| Template | Modern Tropical – Bright & Fresh; không UI khi mockup chưa duyệt | S11 (ADR 002, 012), P | ĐÃ DUYỆT |
| API client | Server-side adapter PMS, xác thực service-to-service, không gọi PMS từ trình duyệt | S11 (ADR 008), S06, P | ĐÃ DUYỆT |
| Ranh giới render | Server Components mặc định; Client Components cho tương tác | S01, S07, P | ĐÃ DUYỆT |
| Cache giao dịch | `no-store` | S01, S06, S11 (ADR 008), P | ĐÃ DUYỆT |
| Runtime | SSR, không static export | S05 FE-11, P | ĐÃ DUYỆT |
| Triển khai | Docker, Caddy, một instance cho một khách sạn | S14, S11 (ADR 001), P | ĐÃ DUYỆT |
| Cấu trúc thư mục | `src/` với `app`, `features`, `templates`, `components/ui`, `lib/pms` | S06 | TÀI LIỆU ĐỀ XUẤT |
| Giờ khách sạn | Theo `hotel_setting.time_zone`, không theo trình duyệt | S11 (ADR 009) | ĐÃ DUYỆT |

## 2. Quyết định kỹ thuật cần chốt ở M0

Các mục không có nguồn duyệt nằm ở bảng này, mỗi mục đã đối chiếu với baseline.

| ID | Quyết định | Nguồn | Trạng thái |
| --- | --- | --- | --- |
| TD-1 | Trình quản lý gói: **pnpm** | Ứng viên P; tài liệu Next.js hỗ trợ pnpm (S18) | ĐÃ DUYỆT (Q-03, P) |
| TD-2 | Node: **LTS 24** (khuyến nghị) hoặc 26 | S16, S17 | ĐÃ DUYỆT: Node 24 (Q-02, P) |
| TD-3 | **TypeScript 6.0.3**, không dùng 7.0.2 | S16, S18 | ĐÃ DUYỆT (Q-03, P); TS 6.0.3 giữ nguyên |
| TD-4 | **ESLint 9.39.5**, không dùng 10.15.0 | S16 | ĐÃ DUYỆT (Q-03, P); ESLint 9.39.5 giữ nguyên, **đã EOL** (06 D-30) |
| TD-5 | `cacheComponents` **không bật** trong FE-01 | S18, S01 (no-store) | ĐÃ DUYỆT (Q-04, P) |
| TD-6 | Khởi tạo bằng cài đặt thủ công, **không** chạy `create-next-app` ở thư mục gốc repo | S18; xem mục 5 | Đã thực hiện (không dùng `create-next-app`) |
| TD-7 | Thư viện schema runtime: **Zod 4** | Ứng viên P; S12 giao việc chọn | ĐÃ DUYỆT (Q-07, P) |
| TD-8 | Test unit/component: **Vitest + React Testing Library**; E2E: **Playwright** | Ứng viên P; S07, S09 | ĐÃ DUYỆT (Q-03, P) |
| TD-9 | Cấu hình khởi động kiểm tra trong `instrumentation.ts` | S18 | Đã thực hiện; **bổ sung thoát tường minh** (mục 11) |
| TD-10 | Tên biến môi trường | Xem mục 7 | ĐÃ DUYỆT (Q-05, P) |
| TD-11 | Nguồn ảnh: không có nguồn ảnh từ xa trong V2A | S03 D-06, hợp đồng canonical | ĐÃ DUYỆT (Q-06, P) |
| TD-12 | i18n: chờ PO; khuyến nghị ở mục 9 | S03 D-02 | ĐÃ DUYỆT (Q-01, P) |

## 3. Ma trận công nghệ đề xuất

Cột "Giai đoạn": **FE-01** = cài trong task này; **Sau** = task ghi trong cột, không cài ở FE-01. "Phiên bản" là bản `latest` ổn định ngày 2026-11-27 (S16) trừ khi ghi khác. Không chọn bản prerelease nào. Lockfile của T1 là bản ghi cuối cùng của cây phụ thuộc.

### 3.1 Ứng viên do PO giao

| Ứng viên | Mục đích | Cần thiết? | Phiên bản | Tương thích (S16) | Giai đoạn | Phương án đã duyệt, hệ quả |
| --- | --- | --- | --- | --- | --- | --- |
| Node.js LTS | Runtime dev, build, test, chạy | Có | **24.22.3** (Krypton). Phương án 26.13.1 (Lithium) | Next `engines >=20.9.0`; mọi công cụ dưới đây khai báo hỗ trợ 24 và 26 (xem 3.4). Lịch: 24 Maintenance từ 2026-10-20, hết hạn 2028-04-30; 26 Active LTS từ 2026-10-28, hết hạn 2029-04-30; 22 hết hạn 2027-04-30 (S17) | FE-01 | Không có phương án đã duyệt. Node cục bộ hiện là `v22.19.0`, không đủ cho `jsdom` (mục 4). Docker/Caddy thuộc FE-11, xem 06 Q-02 |
| pnpm | Trình quản lý gói, lockfile | Có | **12.23.0** | `engines node >=18`. Tài liệu pnpm: bản 12 là executable gốc, bộ cài `get-pnpm` cần Node 22.13+. Corepack **không còn đi kèm Node từ v25** (tài liệu Node 24, S18), nên khóa phiên bản qua `packageManager` hoặc cách cài chính thức của pnpm, cần xác minh ở T1 | FE-01 | Không có phương án đã duyệt. Hệ quả: một lockfile `pnpm-lock.yaml`; cơ chế chặn script cài đặt của dependency cần xem lại ở T1 (chưa xác minh) |
| Thành phần UI tự viết với Tailwind | Không dùng thư viện UI lớn | Có | Không có gói | — | FE-03 trở đi | Phù hợp S01/S07 ("Giữ triển khai gọn"); không có quyết định chọn thư viện UI |
| Lucide React | Bộ icon (mockup dùng nhiều icon đường nét) | Chưa, FE-01 không có UI | **1.82.0** | `peer react ^16.5.1 \|\| … \|\| ^19.0.0` ✓. Giấy phép ISC | **FE-03** | Thay thế: SVG nội tuyến tự viết. Quyết định ở FE-03 cùng mockup duyệt |
| Zod | Schema runtime: cấu hình khởi động (FE-01), response PMS (FE-02), form (FE-06/07) | **Có, cho cấu hình** | **4.6.7** | Không `engines`, không peer. `@hookform/resolvers 7.0.9` khai báo `zod ^3.25 \|\| ^4` ✓ | FE-01 | Phương án cho FE-02: hợp đồng canonical là JSON Schema 2020-12 (18 schema, fixture, negative control). `z.fromJSONSchema()` của Zod còn **experimental** (S18), nên schema Zod của FE-02 viết tay và phải có test chống lệch với fixture và negative control. Phương án thay thế là kiểm tra trực tiếp bằng `ajv` (`8.20.0`, chưa nằm trong ứng viên). Quyết định cho FE-02 ở 06 Q-07 |
| React Hook Form | Form khách, validation theo trường, focus lỗi đầu tiên | Chưa | **7.92.0** (+ `@hookform/resolvers 7.0.9`) | `peer react ^16.8 … ^19` ✓; resolvers `react-hook-form ^7.55.0` ✓. Bản 8 mới ở alpha/beta, không dùng | **FE-07** | Thay thế: form React thuần + Zod. Quyết định ở FE-07 khi có form thật |
| React state / Context | Trạng thái tiêu chí tìm phòng, bước booking | Có, nhưng không phải gói | Không có gói | — | FE-06 trở đi | Phù hợp S07 "một nguồn trạng thái"; không Redux, Zustand |
| next-intl | i18n: định tuyến theo locale, bản dịch, format | **Chờ PO** (Q-01) | **4.16.2** | `peer next ^12 … ^16` ✓, `react … ^19` ✓. Tài liệu next-intl dùng `proxy.ts` cho Next.js 16 (S18) | FE-01 **chỉ nếu** PO xác nhận VI/EN; nếu không, bỏ | Cấu trúc `[locale]` thay đổi cây `app/`, nên phải quyết trước khi tạo `app/` |
| Vitest | Unit/component test | Có | **5.1.2** | `engines node ^22.12 \|\| ^24 \|\| >=26` ✓. `peer vite ^6.4 \|\| ^7 \|\| ^8`. Tài liệu Next.js: Vitest không hỗ trợ Server Component `async`, dùng E2E cho chúng (S18) | FE-01 | Không có phương án đã duyệt. Thay thế: Jest |
| React Testing Library | Component test theo hành vi | Có | **16.3.3** (+ `@testing-library/dom 10.4.2`) | `peer react/react-dom ^18 \|\| ^19`, `@testing-library/dom ^10` ✓ | FE-01 | Không có phương án đã duyệt |
| Playwright | E2E, Chromium + WebKit | Có | **1.65.1** (`@playwright/test`) | `engines node >=20` ✓. Next có `peer @playwright/test ^1.51.1` (tùy chọn) ✓. Trình duyệt tải riêng bằng `playwright install` | FE-01 | S07/S09 nêu Chromium + WebKit; công cụ chưa chốt trước đây |
| axe-core | Kiểm tra accessibility tự động | Chưa | `@axe-core/playwright` **4.14.1** (kéo `axe-core 4.14.1`) | `engines node >=22.12` ✓. **Giấy phép MPL-2.0**, cần PO/pháp chế nhìn trước khi thêm | **FE-10** (hoặc FE-03 nếu cần sớm) | Thay thế: kiểm tra thủ công + `jsx-a11y` (đã có trong `eslint-config-next`) |
| ESLint | Lint, cấm `any` | Có | **9.39.5** (không phải 10.15.0) | Xem mục 4 | FE-01 | Next.js 16 đã bỏ `next lint`; dùng CLI ESLint trực tiếp (S18) |
| Prettier | Định dạng | Có | **3.10.1** | `engines node >=14` ✓ | FE-01 | Không có phương án đã duyệt. Không thêm `prettier-plugin-tailwindcss` (`0.8.1`, không nằm trong ứng viên); xem lại ở FE-03 |

### 3.2 Gói bắt buộc không nằm trong danh sách ứng viên

Các gói này là hệ quả kỹ thuật của lựa chọn ở 3.1, không phải lựa chọn mới.

| Gói | Lý do | Phiên bản | Bằng chứng | Giai đoạn |
| --- | --- | --- | --- | --- |
| `next` | Framework | **16.4.6** (2026-11-09) | `engines node >=20.9.0`; Next 16 yêu cầu TypeScript tối thiểu 5.1.0 (S18) | FE-01 |
| `react`, `react-dom` | Bắt buộc của Next | **19.3.1** | `react-dom peer react ^19.3.1`; Next `peer react ^18.2 \|\| ^19`. Tài liệu Next khuyến nghị khai báo cả hai trong `package.json` (S18) | FE-01 |
| `typescript` | Ngôn ngữ | **6.0.3** | Mục 4 | FE-01 |
| `@types/react`, `@types/react-dom` | Kiểu | **19.3.3**, **19.3.0** | `@types/react-dom peer @types/react ^19.3.0` ✓ | FE-01 |
| `@types/node` | Kiểu Node | **24.19.4** (khớp Node 24; đổi sang bản 26.x nếu chọn Node 26) | `vitest peer @types/node ^22 \|\| >=24` ✓ | FE-01 |
| `tailwindcss`, `@tailwindcss/postcss`, `postcss` | Tailwind v4 cho Next theo hướng dẫn chính thức | **4.3.5**, **4.3.5**, **8.5.33** | Hướng dẫn cài: `npm install tailwindcss @tailwindcss/postcss postcss`, `@import "tailwindcss"` trong `app/globals.css` (S18). Tailwind yêu cầu Chrome 111, Safari 16.4, Firefox 128 | FE-01 |
| `eslint-config-next` | Cấu hình ESLint chính thức của Next (preset `core-web-vitals` và `typescript`) | **16.4.6** | `peer eslint >=9`, `typescript >=3.3.1`. Phụ thuộc trực tiếp `typescript-eslint ^8.56.0`, `eslint-plugin-react`, `eslint-plugin-jsx-a11y`, `eslint-plugin-import`, `eslint-plugin-react-hooks` | FE-01 |
| `server-only` | Làm build thất bại khi mã server bị import vào Client Component | **0.0.1** (bản duy nhất) | Tài liệu Next.js khuyến nghị gói này để chặn dùng nhầm trong Client Component (S18) | FE-01 |
| `vite` | Peer của Vitest và plugin | **8.4.0** | `engines node ^20.19 \|\| >=22.12`; `@vitejs/plugin-react peer vite ^8` | FE-01 |
| `@vitejs/plugin-react` | JSX trong Vitest, theo hướng dẫn Next | **6.3.0** | `peer vite ^8` ✓ | FE-01 |
| `jsdom` | Môi trường DOM cho Vitest | **31.0.1** | `engines node ^22.22.2 \|\| ^24.15.0 \|\| >=26` | FE-01 |
| `vite-tsconfig-paths` | Hướng dẫn Next dùng cho alias `@/*` trong Vitest | **6.1.1** | `peer vite *`. **Chưa xác minh** Vite 8 có xử lý alias sẵn không; chỉ thêm nếu cần, ghi lý do ở T4 | FE-01 (có điều kiện) |

### 3.3 Hoãn, không cài ở FE-01

`react-hook-form` + `@hookform/resolvers` (FE-07) · `lucide-react` (FE-03) · `@testing-library/jest-dom 8.0.0` (`peer vitest >=5 <6`; thêm ở test component đầu tiên cần matcher DOM) · `@testing-library/user-event 14.6.13` (FE-06, khi có tương tác) · `@axe-core/playwright` và `axe-core` (FE-10) · `next-intl` (sau Q-01) · `ajv` (đánh giá ở FE-02).

### 3.4 Chuỗi tương thích đã đối chiếu

| Cặp | Kết luận | Căn cứ |
| --- | --- | --- |
| Node 24.x với `next 16.4.6`, `eslint 9.39.5`, `vitest 5.1.2`, `vite 8.4.0`, `@vitejs/plugin-react 6.3.0`, `@playwright/test 1.65.1`, `prettier 3.10.1` | Thỏa `engines` | Khai báo registry |
| Node 24.x với `jsdom 31.0.1` | Thỏa **chỉ khi Node ≥ 24.15.0** (Node 24 mới nhất 24.22.3) | `engines ^22.22.2 \|\| ^24.15.0 \|\| >=26` |
| Node 22.19.0 (máy hiện tại) với `jsdom 31.0.1` | **Không thỏa** (cần ≥ 22.22.2) | Như trên |
| `react 19.3.1` với `react-dom 19.3.1`, `@testing-library/react 16.3.3`, `next 16.4.6` | Thỏa | peer |
| `typescript 6.0.3` với `typescript-eslint 8.74.0` | Thỏa (`>=4.8.4 <6.1.0`) | peer của `typescript-eslint` |
| `typescript 7.0.2` với `typescript-eslint 8.74.0` | **Không thỏa** | Như trên |
| `eslint 9.39.5` với `eslint-config-next 16.4.6` và các plugin react, jsx-a11y, import, react-hooks, typescript-eslint | Thỏa | peer của từng plugin |
| `eslint 10.15.0` với `eslint-plugin-react 7.37.5` (`^9.7`), `jsx-a11y 6.10.2` (`^9`), `import 2.32.0` (`^9`) | **Không thỏa** | peer của từng plugin |
| `vitest 5.1.2` với `vite 8.4.0` | Thỏa (`^6.4 \|\| ^7 \|\| ^8`) | peer |
| `@vitejs/plugin-react 6.3.0` với `vite 8.4.0` | Thỏa (`^8`) | peer |
| `tailwindcss 4.3.5` với `@tailwindcss/postcss 4.3.5` | Cùng phiên bản | Hướng dẫn Tailwind |
| `zod 4.6.7` với `@hookform/resolvers 7.0.9` | Thỏa (sau FE-07) | peer |

## 4. Ba điểm lệch khỏi "bản mới nhất" và lý do

1. **TypeScript 6.0.3, không phải 7.0.2.** Tài liệu Next.js 16 nêu TypeScript 7 chưa cung cấp JavaScript compiler API, và Next phải dùng CLI `tsc` riêng, kèm tùy chọn `experimental.useTypeScriptCli` (S18). `typescript-eslint 8.74.0` giới hạn `typescript >=4.8.4 <6.1.0`. Dùng TS 7 sẽ phá lint với quy tắc `no-explicit-any` đã được yêu cầu (R-04). Điều kiện để đổi: `typescript-eslint` hỗ trợ TS 7. **Không đoán**; xác minh lại khi có bản mới.
2. **ESLint 9.39.5, không phải 10.15.0.** `eslint-config-next 16.4.6` cho phép `eslint >=9`, nhưng các plugin nó kéo theo (`eslint-plugin-react`, `jsx-a11y`, `import`) khai báo peer chỉ tới `^9`. Chạy ESLint 10 sẽ vi phạm peer. Bản 9.39.5 là bản gắn thẻ `maintenance` của ESLint. Đây là suy luận từ peer range; hành vi thực tế chưa chạy thử.
3. **Node cục bộ phải nâng.** `v22.19.0` không đủ cho `jsdom 31.0.1`. T1 kèm bước kiểm tra phiên bản Node trước khi cài.

Ngoài ra: Tailwind 4 cần Firefox 128 trong khi Next.js ghi hỗ trợ Firefox 111. Firefox 111 đến 127 nằm ngoài vùng Tailwind hỗ trợ; ghi lại, không chặn (06, mục "Sai lệch").

## 5. Khởi tạo dự án

- **Không** chạy `create-next-app` ở thư mục gốc. Công cụ mặc định bật "Cache Components" và tạo `AGENTS.md` (S18), trong khi repo đã có `AGENTS.md`, `CLAUDE.md`, `README.md` và `docs/` do chủ repo sở hữu. Hành vi khi thư mục không rỗng không được tài liệu mô tả, nên không dựa vào nó.
- Dùng **cài đặt thủ công** theo tài liệu "Manual installation" của Next.js: cài gói, thêm script, tạo `src/app/layout.tsx` và `page.tsx`. Mọi tệp tạo ra được xem xét từng cái.
- Script chuẩn (tên script ĐỀ XUẤT M0; lệnh gốc theo S18): `dev` (`next dev`), `build` (`next build`), `start` (`next start`), `lint` (`eslint`), `typecheck` (`tsc --noEmit`), `format`, `format:check` (Prettier), `test` (`vitest run`), `test:e2e` (`playwright test`). Next.js 16 không còn chạy lint trong `next build`, nên `lint` là bước riêng.
- Bundler: Turbopack là mặc định ở Next.js 16 (S18). Không đặt cờ riêng.
- Alias import `@/*` trỏ `src/*`.

## 6. Cấu trúc thư mục FE-01

Chỉ liệt kê tệp có nội dung thật. Cây dự kiến đầy đủ ở S06; phần còn lại tạo khi có mã.

```text
.gitignore                    # mới; .env*, node_modules, .next, báo cáo test
.env.example                  # tên biến thật, giá trị minh họa an toàn
.nvmrc hoặc engines           # khóa Node (cơ chế chốt ở T1)
package.json, pnpm-lock.yaml
tsconfig.json, next.config.ts, postcss.config.mjs, eslint.config.mjs, .prettierrc.*
vitest.config.ts, playwright.config.ts
README.md                     # thay dòng hiện tại bằng lệnh thật
e2e/                          # test Playwright (ngoài src/)
src/
├── instrumentation.ts        # gọi kiểm tra cấu hình khi server khởi động
├── app/
│   ├── layout.tsx            # root layout
│   ├── page.tsx              # trang giữ chỗ không có nội dung sản phẩm
│   └── globals.css           # @import "tailwindcss"
└── lib/
    └── config/
        ├── schema.ts         # thuần: schema và hàm parse, không đọc process.env
        ├── server.ts         # import 'server-only'; đọc env, bộ nhớ đệm, lỗi an toàn
        └── *.test.ts
```

- Test đơn vị đặt cạnh mã (`*.test.ts[x]`). Test E2E ở `e2e/`.
- **Không tạo** `features/`, `templates/`, `components/ui/`, `lib/pms/`, route `rooms`, `booking`, `api/` (S06: "Thêm thư mục khi có mã tương ứng").
- Trang giữ chỗ: không dùng chữ, màu hay bố cục của Modern Tropical (ADR 012). Chỉ đủ để E2E gọi được và để kiểm tra Tailwind biên dịch.

## 7. Cấu hình môi trường

Nguồn tham chiếu: S08 (bảng kiểm kê), S12, S06, S10, S15. **S08 ghi rõ chưa có tên biến nào được xác nhận.** Vì vậy mọi tên dưới đây là ĐỀ XUẤT M0.

| Biến | Phạm vi | Bắt buộc | Định dạng và quy tắc (đề xuất) | Gốc tên |
| --- | --- | --- | --- | --- |
| `PMS_ORIGIN` | Server | Có | Origin của PMS: scheme và host(+port), không path, query, hash, thông tin đăng nhập | S06 ("một PMS origin đã cấu hình"); tên: đề xuất |
| `PMS_PUBLIC_SERVICE_KEY` | **Bí mật server** | Có | ≥ 32 ký tự, ≥ 8 ký tự khác nhau, không chứa mẫu giữ chỗ `changeme`, `replace`, `placeholder`, `example`, `your-key`, `todo`, `<`, `>` (phản chiếu quy tắc của PMS, S15) | Tên và quy tắc: S15 |
| `CANONICAL_ORIGIN` | Server (giá trị công khai) | Có | Cùng quy tắc origin | Tên xuất hiện một lần ở gap analysis G-24 (`docs/audits/issue-30-gap-analysis.md`, mục audit, chưa duyệt) |
| `ALLOWED_HOSTS` | Server | Có | Danh sách phân cách dấu phẩy, mỗi mục `host` hoặc `host:port`, chữ thường, không scheme và path; **phải chứa host của `CANONICAL_ORIGIN`** | Đề xuất; vai trò: S10 ("từ chối host ngoài cấu hình"), S08 |

Quy tắc chung (ĐỀ XUẤT M0):

- Origin: `https:` bắt buộc, **trừ** khi hostname là `localhost`, `127.0.0.1` hoặc `[::1]` thì cho phép `http:`. S08/S10 yêu cầu HTTPS cho domain công khai và domain staging; ngoại lệ loopback phục vụ dev và E2E.
- Nguồn gốc của "origin được phép cho thao tác ghi" ở FE-09 được **suy từ `ALLOWED_HOSTS` và scheme** của `CANONICAL_ORIGIN`, không tạo biến `ALLOWED_ORIGINS` riêng ở FE-01. Có cần biến riêng hay không do FE-09 quyết (S05 FE-09).
- **Không có biến `NEXT_PUBLIC_*` nào** ở FE-01 (AC-3). Next.js inline giá trị `NEXT_PUBLIC_*` lúc `next build` (S18), nên không dùng cho giá trị theo môi trường.
- Mọi biến đọc phía server lúc chạy qua `process.env` trong `src/lib/config/server.ts`. Quy tắc ESLint cấm `process.env` ngoài tệp này và các tệp cấu hình công cụ (xem mục 8).
- Next.js nạp `.env*` từ **thư mục gốc dự án**, không từ `src/` (S18). `.env.local` không được nạp khi `NODE_ENV=test`; `.env.test` được commit, `.env*.local` thì không (S18).
- Nguồn ảnh (TD-11): hợp đồng canonical không có URL ảnh từ xa; ảnh phòng đi qua route cùng origin `/media/room-types/{slug}/{imageId}?v={contentVersion}` (S06, hợp đồng mục 3.2, Issue #6). Nên **không có** biến nguồn ảnh và `images.remotePatterns` để trống (mặc định từ chối nguồn ngoài). Với Next.js 16, ảnh cục bộ có query string cần `images.localPatterns` khai báo `search` (S18). Việc này thuộc FE-05, không thuộc FE-01.
- Hạn chế: cấu hình ảnh trong `next.config` được đọc lúc **build**, không phải runtime. Quyết định về nguồn ảnh vì vậy gắn với build, chứ không gắn với biến runtime.

### Kiểm tra và báo lỗi an toàn

- `schema.ts` (thuần) nhận một object, trả về `{ ok: true, config }` hoặc `{ ok: false, issues: [{ variable, rule }] }`. `issues` **không bao giờ** chứa giá trị đầu vào.
- `server.ts` (`import 'server-only'`) đọc `process.env`, gọi `schema.ts`, ném lỗi duy nhất `Invalid configuration: <TÊN> (<quy tắc>), …` và giữ kết quả trong bộ nhớ.
- `instrumentation.ts` gọi `server.ts` trong `register()` khi `process.env.NEXT_RUNTIME === 'nodejs'`. Next.js gọi `register` **một lần** khi một instance server khởi tạo và phải hoàn tất trước khi server sẵn sàng nhận request (S18). Cấu hình sai làm server không phục vụ (R-30), với điều kiện thoát tường minh ở production (mục 11, I-1).
- **Đã đo (Next.js 16.4.6):** `next build` không gọi kiểm tra cấu hình nên không cần bí mật; `register` chỉ ném lỗi thì tiến trình vẫn chạy và trả 500, nên production thoát mã 1 tường minh (mục 11, I-1 và I-2).
- Không `console.log` giá trị cấu hình. Không ghi header xác thực vào log.

## 8. Ranh giới server/client và quy tắc import

| Quy tắc | Cơ chế thực thi | Nguồn |
| --- | --- | --- |
| Server Components mặc định; `'use client'` ở component nhỏ nhất cần tương tác | Quy ước S07; review | S01, S07 |
| Module cấu hình và (sau này) `lib/pms` chỉ chạy trên server | `import 'server-only'`; build thất bại nếu Client Component import | S18, R-31 |
| `schema.ts` thuần, không đọc môi trường, có thể test không cần Next | Quy ước + test đơn vị | ĐỀ XUẤT M0 |
| `process.env` chỉ đọc trong `src/lib/config/server.ts` và các tệp cấu hình công cụ | Quy tắc ESLint lõi `no-restricted-properties` (không thêm gói) với `overrides` cho tệp được phép | ĐỀ XUẤT M0 |
| Không `any` | `@typescript-eslint/no-explicit-any: error`, đặt tường minh trong `eslint.config.mjs` thay vì dựa vào preset (preset nào bật quy tắc này chưa xác minh) | S07, S12 |
| Không import chéo ngược: `features/*` không import `app/*`; template không import `lib/pms` | Quy ước S06; FE-02/FE-03 bổ sung quy tắc khi có thư mục | S06 |
| Props qua ranh giới server→client chỉ chứa dữ liệu tuần tự hóa được và cần cho UI | Quy ước S07 | S07 |

## 9. i18n (đã duyệt Q-01; mục này là thiết kế được thực hiện)

Trạng thái: **ĐÃ DUYỆT** (P, 2026-11-27): VI và EN, mặc định `vi`, `next-intl`, nội dung PMS nguyên văn. Bối cảnh M0 như sau: VI/EN được đề xuất bởi mockup (công tắc EN/VI), Issue #13/#14 ("VI/EN") và đặc tả PMS về thanh toán; đặc tả client mục 9 nói "không tự giả định ngôn ngữ"; `site-config` và `website-content` không có trường locale (S03 D-02). Không sửa `site-config` và backend (P).

| Chủ đề | Khuyến nghị | Căn cứ và giới hạn |
| --- | --- | --- |
| Locale mặc định | **`vi`** nếu PO không có ý khác | Khách sạn ở Việt Nam, người vận hành PMS và email giao dịch dùng VI/EN. **Chưa có nguồn nêu ngôn ngữ nội dung do nhân viên nhập**, nên đây là khuyến nghị, PO quyết định |
| Định tuyến | Tiền tố locale, `localePrefix: 'as-needed'`: locale mặc định không tiền tố, `/en/...` cho tiếng Anh; segment `[locale]` dưới `src/app/`; `proxy.ts` (Next.js 16 đổi tên từ `middleware`) chạy `next-intl` | Tài liệu next-intl (S18): prefix-based mặc định, `localePrefix` có `always`, `as-needed`, `never`. Loại trừ `/api`, `/media`, `_next` khỏi matcher. `proxy.ts` sẽ dùng chung với kiểm tra Host của FE-09 |
| Canonical và SEO | Mỗi ngôn ngữ một URL canonical riêng, `hreflang` qua `alternateLinks`; cân nhắc tắt `localeDetection` để URL ổn định cho người dùng và crawler | next-intl routing configuration. Trang manage, checkout, kết quả vẫn `noindex` |
| Tài nguyên bản dịch | `messages/vi.json`, `messages/en.json` ở thư mục gốc; chia theo vùng (`common`, `booking`, `manage`, `errors`); `src/i18n/routing.ts` và `src/i18n/request.ts` | Cấu trúc theo tài liệu next-intl. Khóa có kiểu qua TypeScript augmentation |
| Chuỗi giao diện tĩnh | Bản dịch đầy đủ cho cả hai locale; thiếu khóa làm test thất bại | ĐỀ XUẤT M0 |
| Nội dung khách sạn từ PMS | **Hiển thị nguyên văn một ngôn ngữ**, kể cả khi người dùng chọn locale khác. Không giả định PMS có bản dịch | Hợp đồng canonical: `site-config` (`tagline`, `contact`) và `website-content` (`aboutText`, `heroTitle`…) là chuỗi đơn. Cần PO xác nhận chấp nhận trang tiếng Anh chứa nội dung khách sạn bằng ngôn ngữ nguồn (06 Q-01) |
| Thông báo lỗi từ PMS | **Ánh xạ theo `code` sang bản dịch**, không hiển thị `message` của PMS | Phong bì lỗi có `message` tiếng Việt (ví dụ BE-20 `03-api.md`: "Đã quá thời hạn hủy miễn phí…"). Thuộc FE-02 |
| Dự phòng | Khóa thiếu ở `en` dùng chuỗi `vi` (locale mặc định) và ghi log cảnh báo ở dev/test; locale lạ về locale mặc định | ĐỀ XUẤT M0 |
| Tiền tệ | Số tiền PMS là **chuỗi** thập phân kèm `currency` (VND/USD); định dạng chỉ để hiển thị bằng `Intl.NumberFormat` theo locale và currency của PMS; **không** làm phép tính giá trên client | Hợp đồng `common.schema.json`; S07; ADR 003, 017 |
| Ngày | Ngày lưu trú là `YYYY-MM-DD` định dạng như ngày lịch, không qua múi giờ trình duyệt. Thời điểm (hạn hủy, hạn cọc) hiển thị theo `timeZone` của khách sạn do PMS trả về | S07; ADR 009; hợp đồng `manage-detail` có `timeZone` |
| Thuộc tính `lang` | `<html lang>` theo locale hiện hành | Accessibility |

PO đã xác nhận VI/EN nên T2i được thực hiện (xem [05](05-tasks-and-readiness.md) và mục 11).

## 10. Quy ước code (FE-01 áp dụng, từ S07)

- TypeScript `strict`, không `any`, dùng `unknown` rồi thu hẹp; không `!` để bỏ kiểm tra; PascalCase cho component, kebab-case cho thư mục nghiệp vụ, tên tệp route theo App Router.
- Không log PII hay bí mật; chỉ ghi tên thao tác, mã theo dõi, nhóm lỗi, thời gian.
- Không thêm abstraction hay dependency khi chưa có nơi dùng cụ thể (S07 "Giữ triển khai gọn").
- Mọi dependency mới ngoài bảng mục 3 cần ghi nhu cầu và được PO duyệt trước khi cài.

## 11. Kết quả triển khai và sai khác so với M0

Ngày 2026-11-27. Bằng chứng chạy: [04 mục 6](04-test-plan.md#6-kết-quả-thực-thi-fe-01).

### 11.1 Phiên bản thực tế

Đúng bảng ứng viên M0 cho toàn bộ 23 gói trực tiếp; **không có thay đổi phiên bản**. Mọi gói đã được xác minh trước khi cài (tồn tại, ổn định, không deprecated trừ ESLint, không advisory; xem [06 mục 0.1](06-reconciliation-and-open-questions.md#01-xác-minh-phiên-bản-trước-khi-cài-t0-2026-11-27)). Node 24.22.3 và pnpm 12.23.0 được khóa bằng `.nvmrc`, `engines`, `packageManager` và `engineStrict`.

| Nhóm | Gói (đã cài) |
| --- | --- |
| Runtime và công cụ | Node 24.22.3, pnpm 12.23.0 |
| Ứng dụng | next 16.4.6, react 19.3.1, react-dom 19.3.1, next-intl 4.16.2, zod 4.6.7, server-only 0.0.1 |
| Kiểu và biên dịch | typescript 6.0.3, @types/node 24.19.4, @types/react 19.3.3, @types/react-dom 19.3.0, tailwindcss 4.3.5, @tailwindcss/postcss 4.3.5, postcss 8.5.33 |
| Lint, định dạng | eslint 9.39.5, eslint-config-next 16.4.6, prettier 3.10.1 |
| Unit và component test | vitest 5.1.2, vite 8.4.0, @vitejs/plugin-react 6.3.0, jsdom 31.0.1, @testing-library/react 16.3.3, @testing-library/dom 10.4.2 |
| E2E | @playwright/test 1.65.1 (Chromium và WebKit) |

Không cài: `vite-tsconfig-paths` (alias `@/*` là một dòng trong `vitest.config.mts`), `@testing-library/jest-dom`, `user-event`, `ajv`, React Hook Form, Lucide, axe, và mọi thư viện bị cấm.

### 11.2 Sai khác và quyết định kỹ thuật nhỏ phát sinh khi triển khai

Mọi mục đều nằm trong baseline đã duyệt. Không mục nào đổi kiến trúc hay yêu cầu nghiệp vụ.

| ID | Nội dung | Lý do và bằng chứng |
| --- | --- | --- |
| I-1 | **`instrumentation.ts` ném lỗi không bảo đảm fail-fast.** Đã đo: `next start` in "Failed to prepare server" nhưng tiến trình vẫn chạy và trả 500. Giải pháp: thoát mã 1 ở production | Chỉ thị PO "verify rather than assume". Logic nằm ở `src/instrumentation-node.ts` (nạp động khi `NEXT_RUNTIME=nodejs`) vì `process.exit` trong `instrumentation.ts` gây cảnh báo Edge Runtime khi build |
| I-2 | **`next build` không gọi kiểm tra cấu hình** (kể cả khi biến sai) | Đã đo. Phù hợp chỉ thị không đòi bí mật lúc build. AC-4 áp dụng cho khởi động |
| I-3 | **`next dev` tự ghi một khối chỉ dẫn tiếng Anh vào `AGENTS.md`** khi phát hiện agent | Gây thay đổi ngoài ý muốn lên tài liệu do chủ repo duyệt. Đã gỡ khối đó và đặt `agentRules: false` trong `next.config.ts`; đã xác nhận `next dev` không sửa `AGENTS.md` nữa |
| I-4 | `localeDetection: false` | Giữ một URL cho một ngôn ngữ (02 mục 9 đã nêu "cân nhắc tắt"). Header `Accept-Language` bị bỏ qua (có E2E) |
| I-5 | Liên kết đổi sang `vi` có `href="/vi"`, được proxy chuyển hướng 307 về `/` | Hành vi của `Link` khi truyền `locale` tường minh với `localePrefix: 'as-needed'`. Giới hạn đã biết; bộ chuyển ngôn ngữ thật (FE-03) có thể dùng `getPathname` |
| I-6 | `NextIntlClientProvider` trong layout | `Link` của next-intl là Client Component cần ngữ cảnh i18n. Thông điệp UI tĩnh gửi tới trình duyệt, không có bí mật |
| I-7 | Dự phòng khóa thiếu bằng gộp bản dịch (`mergeMessages`) thay vì ghi log; test đối chiếu khóa thay cho log cảnh báo | Đơn giản hơn, và test làm thất bại khi hai bộ bản dịch lệch |
| I-8 | `vitest.config.mts` (không phải `.ts`) và `vitest.setup.ts` | Vite cảnh báo cú pháp ESM trong tệp `.ts` khi `package.json` không có `"type": "module"`. `afterEach(cleanup)` vì Vitest không bật `globals` |
| I-9 | `test.server.deps.inline: ['next-intl']` và alias `server-only` tới `node_modules/server-only/empty.js` trong Vitest | next-intl import `next/navigation` không kèm phần mở rộng; `server-only` ném lỗi ngoài điều kiện `react-server` và gói không export `empty.js` qua `exports`, nên dùng đường dẫn tệp |
| I-10 | `pnpm-workspace.yaml` với `allowBuilds` (`@swc/core`, `@parcel/watcher` = `false`) và `engineStrict: true` | pnpm 12 chặn script cài đặt và thất bại `ERR_PNPM_IGNORED_BUILDS`. Hai gói chỉ đến từ next-intl (tính năng trích xuất thông điệp, không dùng) |
| I-11 | `e2e/boundary-check.mjs` dùng bản sao tạm `.boundary-tmp-*` **trong gốc repo** (đã `.gitignore`, bị xóa khi xong) | Bản sao ở ngoài repo với `node_modules` symlink làm Turbopack không tìm thấy `next` (đã đo). Bản sao không chứa lockfile nên workspace root là gốc repo |
| I-12 | Trang nền tảng có `robots: noindex, nofollow` | Tránh bị lập chỉ mục nhầm; SEO thật thuộc FE-04 |
| I-13 | Quy tắc ESLint cấm `src/components/**` và `src/templates/**` import `@/lib/config/server`, `@/lib/pms` | Thực thi ranh giới S06 ở lint, bổ sung cho `server-only`. Thư mục chưa tồn tại; quy tắc được kiểm bằng mã mẫu qua stdin |
| I-14 | Schema: Zod 4 (`error`, `abort: true` ở kiểm tra rỗng) | Kiểm thử phát hiện lỗi trùng báo cáo khi giá trị chỉ gồm khoảng trắng; đã sửa bằng `abort` |
| I-15 | Không có `noUncheckedIndexedAccess` hay cờ nghiêm ngặt ngoài `strict` | Giữ đúng mức đã duyệt |

### 11.3 Môi trường cục bộ đã thay đổi (ngoài repo, phạm vi người dùng)

Không `sudo`, không đổi Node hệ thống, Node 22 và các dự án khác nguyên vẹn.

- `nvm install 24.22.3` (nvm sẵn có; bản tải được nvm kiểm tra checksum). Alias `default` của nvm **không đổi** (vẫn `24.8.0`).
- `npm install -g pnpm@12.23.0` **trong Node 24.22.3 của nvm** (chỉ có hiệu lực khi dùng Node đó).
- Kho gói của pnpm dùng đường dẫn mặc định `~/Library/pnpm/store/v11`.
- `pnpm exec playwright install chromium webkit` tải vào `~/Library/Caches/ms-playwright` (WebKit 2388, Chromium 1255).
- Lần `next build` đầu tiên chạy trước khi đặt `NEXT_TELEMETRY_DISABLED=1`, nên Next.js đã thông báo bật telemetry ẩn danh một lần; các lần sau đã tắt.

