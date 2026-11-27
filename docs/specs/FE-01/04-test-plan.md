# FE-01 — Kế hoạch kiểm thử (M0)

**Ngày:** 2026-11-27 · **Trạng thái:** đã thực thi (kết quả ở [mục 6](#6-kết-quả-thực-thi-fe-01)) và **đã được PO nghiệm thu** ([mục 7](#7-nghiệm-thu-của-po)). Nhãn và nguồn: [01](01-business-spec.md#quy-ước-nguồn-và-trạng-thái).

**Lưu ý về lệnh.** Mục 2 và 3 giữ nguyên kế hoạch M0. Tên script ở đây **đã trở thành script thật** trong `package.json` (`lint`, `typecheck`, `build`, `test`, `test:e2e`, `test:boundary`, `format:check`); kết quả chạy thật ở mục 6. Sai khác giữa kế hoạch và thực tế được ghi ở [02 mục 11](02-technical-design.md#11-kết-quả-triển-khai-và-sai-khác-so-với-m0).

**Phạm vi bằng chứng** (S09): FE-01 không có giao diện sản phẩm, không gọi PMS, không có luồng booking. Vì vậy **không áp dụng** kiểm tra theo mockup, viewport 320/390/768/1440, PMS test hay staging. Lý do ghi rõ để không bị đọc nhầm là thiếu sót. Responsive, accessibility và bằng chứng PMS thuộc FE-03 trở đi và FE-10.

## 1. Tiền điều kiện môi trường

| Bước | Lệnh (đề xuất) | Kết quả mong đợi |
| --- | --- | --- |
| Phiên bản Node | `node --version` | Trùng phiên bản khóa ở T1. Nếu là `v22.19.0` thì **dừng**: `jsdom 31.0.1` yêu cầu ≥ 22.22.2 hoặc ≥ 24.15.0 |
| Phiên bản pnpm | `pnpm --version` | `12.23.0` (nếu PO duyệt) |
| Cài đặt tái lập | `pnpm install --frozen-lockfile` | Thành công, không sửa `pnpm-lock.yaml` |
| Trình duyệt E2E | `pnpm exec playwright install chromium webkit` | Tải được hai trình duyệt. Trên Linux cần thêm thư viện hệ thống (`playwright install-deps`, S18); chưa xác minh trên CI |

## 2. Nhóm kiểm tra

### 2.1 Lint (AC-1, R-04)

| ID | Lệnh | Mong đợi |
| --- | --- | --- |
| TP-01 | `pnpm lint` | Thoát 0, không cảnh báo (`--max-warnings 0`) |
| TP-02 | Đưa mã mẫu `const x: any = 1` qua `pnpm exec eslint --stdin --stdin-filename src/lib/x.ts` | Thoát khác 0, quy tắc `@typescript-eslint/no-explicit-any` |
| TP-03 | Đưa mã mẫu đọc `process.env.FOO` vào một tệp ngoài danh sách cho phép | Thoát khác 0, quy tắc `no-restricted-properties` |
| TP-04 | Cùng mã mẫu TP-03 đưa vào `src/lib/config/server.ts` | Không lỗi (tệp được phép) |
| TP-05 | `pnpm format:check` | Thoát 0 |

TP-02 và TP-03 chứng minh quy tắc đang hoạt động. Một quy tắc chỉ có trong cấu hình mà chưa từng bị kích hoạt thì chưa được tính là đã kiểm chứng.

### 2.2 Typecheck (AC-1, R-02)

| ID | Lệnh | Mong đợi |
| --- | --- | --- |
| TP-10 | `pnpm typecheck` | Thoát 0 |
| TP-11 | Mã mẫu vi phạm `strict` (tham số ngầm `any`, `null` chưa kiểm tra) qua `tsc --noEmit` trên tệp tạm | Thoát khác 0 |
| TP-12 | Đọc `tsconfig.json` | `strict: true` và alias `@/*` → `src/*` |

### 2.3 Build (AC-1)

| ID | Lệnh | Mong đợi |
| --- | --- | --- |
| TP-20 | `pnpm build` với cấu hình hợp lệ | Thoát 0; Turbopack mặc định; không chạy lint trong build (Next.js 16, S18) |
| TP-21 | `pnpm build` rồi `pnpm start` | Server lắng nghe, `GET /` trả `200` |
| TP-22 | Ghi lại thực tế: `pnpm build` với cấu hình sai | **Đo và ghi README**, không khẳng định trước. Dùng để quyết định AC-4 có áp dụng cho build hay chỉ cho khởi động (02 mục 7) |

### 2.4 Unit và component test (AC-1)

Chạy: `pnpm test`. Test đặt cạnh mã. Dùng dữ liệu giả, không PII.

| ID | Đối tượng | Ca |
| --- | --- | --- |
| TP-30 | `schema.ts` | Cấu hình hợp lệ tối thiểu cho kết quả `ok` với origin đã chuẩn hóa |
| TP-31 | `schema.ts` | Từng biến thiếu hoặc rỗng → `issues` nêu đúng tên biến |
| TP-32 | `schema.ts` | `PMS_ORIGIN` / `CANONICAL_ORIGIN`: có path, query, hash, thông tin đăng nhập, scheme lạ → bị từ chối |
| TP-33 | `schema.ts` | `http:` bị từ chối với host công khai, **chấp nhận** với `localhost`, `127.0.0.1`, `[::1]` |
| TP-34 | `schema.ts` | `PMS_PUBLIC_SERVICE_KEY`: ngắn hơn 32, ít hơn 8 ký tự khác nhau, chứa từng mẫu giữ chỗ (`changeme`, `replace`, `placeholder`, `example`, `your-key`, `todo`, `<`, `>`) → bị từ chối |
| TP-35 | `schema.ts` | `ALLOWED_HOSTS` rỗng, có scheme hoặc path, hoặc **không chứa host của `CANONICAL_ORIGIN`** → bị từ chối |
| TP-36 | `schema.ts` | **Không rò giá trị**: với giá trị đầu vào là chuỗi mẫu duy nhất, mọi `issues` và thông điệp lỗi tổng hợp không chứa chuỗi đó |
| TP-37 | `schema.ts` | Nhiều lỗi cùng lúc → báo gộp tất cả tên biến, không dừng ở lỗi đầu |
| TP-38 | `server.ts` | Đọc từ `process.env` (đã giả lập), chỉ phân tích một lần, ném lỗi `Invalid configuration: …` khi sai |
| TP-39 | `instrumentation.ts` | `register()` ném lỗi khi cấu hình sai và trả bình thường khi đúng |
| TP-40 | Vỏ ứng dụng (component test) | Trang giữ chỗ render được, không gọi mạng |
| TP-41 | Quét tệp | Không có `NEXT_PUBLIC_` trong `.env*`, `src`, tệp cấu hình; nếu có, tên không chứa `KEY`, `SECRET`, `TOKEN`, `PASSWORD`, `CREDENTIAL` (AC-3). Kỳ vọng ở FE-01: **không có `NEXT_PUBLIC_` nào** |
| TP-42 | Quét `.gitignore` | Có `.env*` (trừ `.env.example`), `node_modules`, `.next`, thư mục báo cáo test (AC-11) |
| TP-43 | Tệp mẫu | `.env.example` liệt kê đúng tập tên biến mà `schema.ts` đọc, không chứa giá trị thật |

Hạn chế đã biết: Vitest không hỗ trợ Server Component `async` (S18). Nếu về sau trang giữ chỗ trở thành Server Component `async`, kiểm tra bằng E2E.

### 2.5 E2E nền tảng (AC-10, R-34)

Chạy: `pnpm test:e2e`. Playwright khởi chạy server bằng `webServer` trên **bản build production** (khuyến nghị của tài liệu Next.js, S18), hai dự án: Chromium và WebKit.

| ID | Ca | Mong đợi |
| --- | --- | --- |
| TP-50 | `GET /` | `200`, có `<html lang>`, có nội dung giữ chỗ |
| TP-51 | Tailwind biên dịch | Một phần tử giữ chỗ dùng một lớp tiện ích; `getComputedStyle` khớp giá trị mong đợi. Chứng minh PostCSS và `@import "tailwindcss"` hoạt động |
| TP-52 | Cả hai trình duyệt | TP-50, TP-51 xanh trên Chromium **và** WebKit |
| TP-53 | Phản hồi `/` | Không có tiêu đề hay thân chứa chuỗi bí mật mẫu |

### 2.6 Rò bí mật (AC-6, AC-3, R-12, R-26)

Dùng một **chuỗi bí mật mẫu** hợp lệ (≥ 32 ký tự, không chứa mẫu giữ chỗ) làm `PMS_PUBLIC_SERVICE_KEY` khi build và chạy.

| ID | Kiểm tra | Mong đợi |
| --- | --- | --- |
| TP-60 | Tìm chuỗi mẫu trong `.next/static/**` | Không có |
| TP-61 | Tìm chuỗi mẫu trong HTML đã dựng sẵn và trong phản hồi HTTP của `/` | Không có |
| TP-62 | Tìm chuỗi mẫu trong phần còn lại của `.next/server/**` (trừ `.next/cache`) | Báo cáo kết quả. Không kỳ vọng có; nếu có, phân tích nguyên nhân trước khi chấp nhận |
| TP-63 | `NEXT_PUBLIC_` | Xem TP-41 |
| TP-64 | Test âm ranh giới (xem 2.7) | Build thất bại |

### 2.7 Ranh giới server/client (AC-5, R-31)

| ID | Kiểm tra | Mong đợi |
| --- | --- | --- |
| TP-70 | Trên **bản sao tạm của dự án** (ngoài cây làm việc), thêm một Client Component (`'use client'`) import `@/lib/config/server`, chạy `pnpm build` | Thoát khác 0; thông điệp lỗi nêu `server-only` hoặc việc import module server vào Client Component |
| TP-71 | Xác nhận bản sao tạm bị xóa và cây làm việc không đổi | `git status` trước và sau giống nhau |

Test này không ghi vào cây làm việc. Lệnh dự kiến là một script riêng (ví dụ `test:boundary`) chưa nằm trong `pnpm test` vì chậm.

### 2.8 Cấu hình sai (AC-4, R-30)

Chạy **tiến trình thật**: sau `pnpm build`, khởi `pnpm start` với từng bộ biến sai. Mỗi ca chạy với giá trị mẫu riêng để kiểm tra không rò.

| ID | Bộ biến | Mong đợi |
| --- | --- | --- |
| TP-80 | Thiếu `PMS_ORIGIN` | Tiến trình thoát khác 0 trước khi nhận request; stderr nêu `PMS_ORIGIN` |
| TP-81 | `PMS_ORIGIN` có path | Như trên |
| TP-82 | `CANONICAL_ORIGIN` là `http:` với host công khai | Như trên, nêu `CANONICAL_ORIGIN` |
| TP-83 | `PMS_PUBLIC_SERVICE_KEY` ngắn | Nêu `PMS_PUBLIC_SERVICE_KEY` |
| TP-84 | `PMS_PUBLIC_SERVICE_KEY` chứa mẫu giữ chỗ | Như trên |
| TP-85 | `ALLOWED_HOSTS` không chứa host canonical | Nêu `ALLOWED_HOSTS` |
| TP-86 | Không có biến nào | Nêu **cả bốn** tên biến |
| TP-87 | Mọi ca trên | stdout và stderr **không** chứa giá trị mẫu đã đặt (quét chuỗi) |
| TP-88 | Cấu hình hợp lệ | Khởi động bình thường (đối chứng dương) |

### 2.9 Phụ thuộc, khóa và tái lập (AC-7, AC-8, AC-9)

| ID | Kiểm tra | Mong đợi |
| --- | --- | --- |
| TP-90 | So `package.json` (dependencies và devDependencies) với bảng đã duyệt ở [02 mục 3](02-technical-design.md#3-ma-trận-công-nghệ-đề-xuất) | Chỉ có gói trong bảng, đúng phiên bản. Gói ngoài bảng là lỗi |
| TP-91 | `pnpm ls --depth 0` | Phiên bản khớp bảng; không prerelease |
| TP-92 | `pnpm ls typescript eslint` | Một phiên bản TypeScript (6.0.3) và ESLint (9.39.5); không có bản trùng lệch |
| TP-93 | Cảnh báo peer khi `pnpm install` | Không có cảnh báo peer chưa giải thích. Cảnh báo còn lại ghi vào báo cáo |
| TP-94 | `rm -rf node_modules && pnpm install --frozen-lockfile`, hai lần | Cùng kết quả `pnpm ls`; lockfile không đổi |
| TP-95 | `pnpm audit` (cần mạng) | Chỉ báo cáo. Không dùng làm điều kiện đạt |
| TP-96 | Không có Redux, Zustand, Axios, thư viện UI lớn | Đối chiếu TP-90 |
| TP-97 | Khóa Node | Cơ chế đã chọn ở T1 từ chối hoặc cảnh báo Node sai phiên bản |

### 2.10 Phạm vi và vệ sinh cây làm việc (AC-13, AC-14, R-27)

| ID | Kiểm tra | Mong đợi |
| --- | --- | --- |
| TP-100 | Duyệt cây `src/` | Chỉ có các tệp ở [02 mục 6](02-technical-design.md#6-cấu-trúc-thư-mục-fe-01); không có `lib/pms`, `features`, `templates`, `components/ui`, route sản phẩm; không thư mục rỗng |
| TP-101 | `git branch --show-current` | `develop` |
| TP-102 | `git status --short` | Chỉ tệp FE-01 dự kiến cộng thay đổi sẵn có (hợp đồng BE-19, mockup). Hợp đồng và mockup **không đổi so với trước FE-01** |
| TP-103 | README | Mọi lệnh trong README chạy được từ cây sạch (AC-12) |
| TP-104 | `environment-variables.md`, `test-strategy.md` | Cập nhật bằng tên biến và lệnh thật (AC-2) |

## 3. Ánh xạ AC → kiểm tra

| AC | Kiểm tra |
| --- | --- |
| AC-1 | TP-01, TP-10, TP-20, TP-21, `pnpm test` (TP-30 đến TP-43) |
| AC-2 | TP-104 |
| AC-3 | TP-41, TP-63 |
| AC-4 | TP-30 đến TP-39, TP-80 đến TP-88 |
| AC-5 | TP-70, TP-71 |
| AC-6 | TP-53, TP-60 đến TP-62 |
| AC-7 | TP-94, TP-97 |
| AC-8 | TP-90 đến TP-93 |
| AC-9 | TP-90, TP-96 |
| AC-10 | TP-50 đến TP-52 |
| AC-11 | TP-42 |
| AC-12 | TP-103 |
| AC-13, AC-14 | TP-100, TP-102 |

## 4. Báo cáo kết quả

Theo S09: ghi mã ca, phiên bản website, Node và pnpm, hệ điều hành, loại bằng chứng (lệnh), kết quả thực. Tách **Đạt**, **Lỗi**, **Chưa xác minh** kèm lý do. Không tắt hay bỏ test để build qua. Kiểm thử bằng fixture không thay bằng chứng PMS test, nhưng FE-01 không dùng PMS.

## 5. Giới hạn đã biết

- Chưa có CI trong repo; FE-01 không thêm CI (không thuộc phạm vi Issue). Việc chạy Playwright trên Linux chưa xác minh.
- Hành vi của `next build` khi cấu hình sai chưa biết (TP-22).
- `vite-tsconfig-paths` có thể không cần với Vite 8 (chưa xác minh); T4 quyết định và ghi lý do.
- Bản đồ cache build và ảnh hưởng của biến môi trường lúc build chưa kiểm chứng; nằm ở FE-04 và FE-11.

## 6. Kết quả thực thi FE-01

**Môi trường:** macOS (darwin-arm64), Node v24.22.3, pnpm 12.23.0, ngày 2026-11-27. Phiên bản website: cây làm việc `develop` trên HEAD `d485a45`, chưa commit. PMS: **không dùng** (FE-01 không gọi PMS). Loại bằng chứng: lệnh chạy thật trên máy phát triển, bản build production cục bộ. Không có staging, không có PMS test, không có mockup.

Chuỗi chạy cuối cùng bắt đầu từ cây sạch: `rm -rf node_modules .next`, rồi các lệnh dưới đây. Không có thay đổi mã sau lần chạy này (các thay đổi sau đó chỉ là tài liệu).

### 6.1 Lệnh, phạm vi và kết quả

| Lệnh | Phạm vi | Mã thoát | Kết quả |
| --- | --- | --- | --- |
| `pnpm install --frozen-lockfile` | 448 gói, 23 gói trực tiếp | 0 | ~1 giây (kho cục bộ đã ấm); `pnpm-lock.yaml` không đổi (sha256 `baa79b41…`); **không có cảnh báo peer hay deprecated** trong đầu ra; không chạy script cài đặt của dependency |
| `pnpm ls --depth 0` | Phiên bản trực tiếp | 0 | Khớp bảng đã duyệt, không prerelease |
| `pnpm lint` | `eslint --max-warnings 0 .` | 0 | 0 lỗi, 0 cảnh báo |
| `pnpm format:check` | `prettier --check .` | 0 | Mọi tệp trong phạm vi đúng định dạng |
| `pnpm typecheck` | `tsc --noEmit` | 0 | 0 lỗi |
| `pnpm build` | Không đặt biến cấu hình nào | 0 | Biên dịch thành công; Next.js 16.4.6 Turbopack; route `/[locale]` động, `Proxy`; ~5 giây |
| `pnpm test` | 6 tệp test | 0 | **63 test đạt, 0 lỗi, 0 bỏ qua**; ~1 giây. Theo tệp: `schema.test.ts` 40, `messages.test.ts` 9, `hygiene.test.ts` 4, `server.test.ts` 4, `page.test.tsx` 3, `instrumentation-node.test.ts` 3 |
| `pnpm test:e2e` | Build production + `next start` cổng 3200 | 0 | **27 đạt, 0 lỗi, 0 bỏ qua, 0 flaky**; ~10 giây. Chromium 8, WebKit 8, node-checks 11 (7 ca cấu hình sai, 1 đối chứng dương, 3 quét rò bí mật) |
| `pnpm test:boundary` | Build trên bản sao tạm | 0 | Đối chứng (bản sao sạch) build thành công; thêm Client Component import `server.ts` thì build thất bại với lỗi nêu `server-only`; bản sao tạm đã xóa; `git status` trước và sau giống nhau; ~5 giây |
| `pnpm audit` | Cây phụ thuộc | 0 | "No known vulnerabilities found" (dựa vào dịch vụ advisory của registry, cần mạng) |
| Cài sạch lần hai | `rm -rf node_modules .next` rồi `pnpm install --frozen-lockfile` | 0 | `pnpm ls --depth Infinity --json` cho cùng băm `80d6c9f3affd2e56` ở hai lần; lockfile không đổi |

Cảnh báo quan sát được trong quá trình làm việc, không phải trong lần chạy cuối: lần `pnpm install` đầu (chưa có `allowBuilds`) thất bại `ERR_PNPM_IGNORED_BUILDS` với `@swc/core` và `@parcel/watcher` (xem 02 mục 11), và in "eslint 9.39.5 … deprecated" (D-30 ở 06). Hai điều này được xử lý bằng cấu hình tường minh và ghi nhận; chúng không còn xuất hiện ở cài đặt khóa lockfile.

### 6.2 Kết quả theo mã kiểm tra

PASS = đã chạy và đạt. "Đo" = ca ghi nhận hành vi thay vì khẳng định trước.

| ID | Kết quả | Bằng chứng |
| --- | --- | --- |
| TP-01 | PASS | `pnpm lint` thoát 0 |
| TP-02 | PASS | Mã `any` qua `eslint --stdin`: thoát 1, `@typescript-eslint/no-explicit-any` |
| TP-03 | PASS | `process.env` ngoài tệp được phép: thoát 1, `no-restricted-properties` |
| TP-04 | PASS | Cùng mã trong `src/lib/config/server.ts`: thoát 0 |
| TP-05 | PASS | `pnpm format:check` thoát 0 |
| TP-10 | PASS | `pnpm typecheck` thoát 0 |
| TP-11 | PASS | `tsc --strict` trên mã vi phạm: `TS7006`, `TS2322`, thoát 2 (chạy với `--ignoreConfig` trên tệp tạm ngoài repo) |
| TP-12 | PASS | `tsconfig.json`: `"strict": true`, `"@/*": ["./src/*"]` |
| TP-20 | PASS | `pnpm build` không biến cấu hình, thoát 0 |
| TP-21 | PASS | E2E: `next start` phục vụ `/` trả 200 |
| TP-22 | **Đo** | `pnpm build` với biến cấu hình **sai** vẫn thoát 0 và không in thông điệp cấu hình: build không gọi kiểm tra cấu hình. Vậy AC-4 áp dụng cho **khởi động**, không áp dụng cho build |
| TP-30 đến TP-39 | PASS | `schema.test.ts` (40 ca), `server.test.ts` (4), `instrumentation-node.test.ts` (3): hợp lệ, từng biến thiếu hoặc chỉ khoảng trắng, origin sai (path, `/` cuối, query, hash, đăng nhập, scheme lạ, chữ hoa, cổng mặc định), `http` chỉ với loopback, khóa ngắn hoặc ít ký tự khác nhau hoặc mẫu giữ chỗ (8 mẫu), `ALLOWED_HOSTS` sai hoặc thiếu host canonical, báo gộp nhiều lỗi, **không rò giá trị** (thông điệp, `issues`, đầu ra), bộ nhớ đệm, `register`/khởi động |
| TP-40 | PASS | `page.test.tsx`: trang render tiếng Việt và tiếng Anh, điều hướng ngôn ngữ |
| TP-41 | PASS | `hygiene.test.ts`: không có `NEXT_PUBLIC_*` trong `src`, cấu hình, `.env.example` |
| TP-42 | PASS | `hygiene.test.ts`: `.gitignore` đủ mục |
| TP-43 | PASS | `hygiene.test.ts`: tập tên trong `.env.example` đúng bằng `CONFIG_VARIABLES`; sao chép nguyên văn thì bị từ chối (chỉ `PMS_PUBLIC_SERVICE_KEY`) |
| TP-50 | PASS | E2E: `/` và `/en` trả 200, `<html lang>` đúng, tiêu đề đúng |
| TP-51 | PASS | E2E: `font-size: 24px`, `font-weight: 600` trên lớp `text-2xl font-semibold` |
| TP-52 | PASS | Cả `chromium` và `webkit` đạt 8/8 |
| TP-53 | PASS | Header và thân của `/` không chứa chuỗi bí mật mẫu; có `robots noindex, nofollow` |
| TP-60 | PASS | `.next/static`: không chứa chuỗi bí mật mẫu; đối chứng dương tìm thấy `.text-2xl` trong CSS |
| TP-61 | PASS | HTML, RSC và meta dựng sẵn không chứa chuỗi bí mật mẫu |
| TP-62 | PASS | Toàn bộ `.next` (trừ `.next/cache`) không chứa chuỗi; đối chứng dương tìm thấy thông điệp lỗi cấu hình trong mã server |
| TP-63 | PASS | Xem TP-41 |
| TP-64, TP-70, TP-71 | PASS | `pnpm test:boundary` |
| TP-80 đến TP-85 | PASS | Tiến trình `next start` thật thoát mã 1; stderr nêu đúng tên biến |
| TP-86 | PASS | Không biến nào: nêu cả bốn tên |
| TP-87 | PASS | Đầu ra không chứa giá trị mẫu của từng ca |
| TP-88 | PASS | Đối chứng dương: cấu hình hợp lệ thì phục vụ, trả 200 |
| TP-90 | PASS | `package.json` khớp đúng 23 gói của bảng đã duyệt, không thừa không thiếu |
| TP-91 | PASS | `pnpm ls --depth 0`, không prerelease |
| TP-92 | PASS | Một phiên bản `typescript@6.0.3`, một `eslint@9.39.5` (`pnpm why`) |
| TP-93 | PASS | 0 cảnh báo peer, 0 cảnh báo deprecated trong `pnpm install --frozen-lockfile` |
| TP-94 | PASS | Hai lần cài sạch cho cùng băm; lockfile không đổi |
| TP-95 | PASS (chỉ báo cáo) | `pnpm audit`: không có lỗ hổng đã biết |
| TP-96 | PASS | Không Redux, Zustand, Axios, `ajv`, React Hook Form, Lucide, axe hay thư viện UI |
| TP-97 | PASS | Node 20.19.5: `ERR_PNPM_UNSUPPORTED_ENGINE`, từ chối cài |
| TP-100 | PASS có ghi chú | Cây `src/` có thêm các tệp ngoài danh sách M0 do T2i và kết quả đo: `i18n/`, `proxy.ts`, `types/next-intl.d.ts`, `instrumentation-node.ts`. Không có `lib/pms`, `features`, `templates`, `components/ui`, route sản phẩm hay thư mục rỗng. Chi tiết: 02 mục 11 |
| TP-101 | PASS | `develop` |
| TP-102 | PASS | Chỉ tệp FE-01 và tài liệu; hợp đồng (8 tệp sửa, 454 thêm, 10 xóa, đúng như trước FE-01) và 13 ảnh mockup không đổi; không tệp nào trong `docs/designs` và `docs/development/contracts` mới hơn `package.json` |
| TP-103 | PASS có ghi chú | Mọi lệnh trong README đã chạy thật. `cp .env.example .env.local` không chạy để không tạo tệp môi trường; `pnpm dev` đã chạy riêng với biến tổng hợp, trả 200 |
| TP-104 | PASS | `environment-variables.md` và `test-strategy.md` đã cập nhật bằng biến và lệnh thật |

### 6.3 Ma trận AC

| AC | Kết quả | Căn cứ |
| --- | --- | --- |
| AC-1 | PASS | `lint`, `typecheck`, `build`, `test` xanh (6.1); thêm `test:e2e` và `test:boundary` |
| AC-2 | PASS | TP-104 |
| AC-3 | PASS | TP-41, TP-63: không có `NEXT_PUBLIC_*` |
| AC-4 | PASS cho khởi động; NOT APPLICABLE cho build | TP-30 đến TP-39, TP-80 đến TP-88. Build không kiểm tra cấu hình (TP-22), đúng chỉ thị PO không đòi bí mật lúc build |
| AC-5 | PASS | TP-70, TP-71 |
| AC-6 | PASS | TP-53, TP-60 đến TP-62 |
| AC-7 | PASS (phần tái lập); commit lockfile chờ PO | TP-94, TP-97; `pnpm-lock.yaml` có trong cây làm việc, chưa stage hay commit |
| AC-8 | PASS | TP-90 đến TP-93 |
| AC-9 | PASS | TP-90, TP-96 |
| AC-10 | PASS | TP-50 đến TP-52 |
| AC-11 | PASS | TP-42 |
| AC-12 | PASS | TP-103 |
| AC-13 | PASS | Không có adapter PMS, trang sản phẩm hay component Modern Tropical |
| AC-14 | PASS có ghi chú | TP-100 |

### 6.4 Chưa kiểm chứng và giới hạn

- E2E chưa chạy trên Linux hay trong CI (repo chưa có CI). Firefox không nằm trong phạm vi và chưa kiểm tra.
- `pnpm audit` phụ thuộc dịch vụ của registry tại thời điểm chạy.
- Hành vi trên Next.js 16.4.6 (build không gọi `register`; `register` chỉ ném lỗi thì tiến trình sống tiếp) là kết quả đo của đúng phiên bản này; cần đo lại khi nâng bản Next.js.
- Không có bằng chứng về giao diện sản phẩm, mockup, PMS test hay booking, vì FE-01 không có những thứ đó.

## 7. Nghiệm thu của PO

**FE-01 ĐÃ ĐƯỢC PO NGHIỆM THU: nền tảng dự án hoàn tất** (2026-11-27). Nghiệm thu T0 đến T8 gồm T2i, phiên bản đã cài, kiến trúc, nền VI/EN, cấu hình môi trường và `server-only`, và các kết quả kiểm chứng đã báo cáo. Nghiệm thu dựa trên báo cáo triển khai và kiểm chứng; không có lần chạy kiểm thử bổ sung sau đó.

- Lịch sử thực thi ở mục 6 giữ nguyên, kể cả các ca ghi "Đo", "PASS có ghi chú" và "NOT APPLICABLE" (AC-4 cho build).
- PO xác nhận **không cần chạy thêm kiểm thử** cho các thay đổi tài liệu và danh sách ignore (`.vitest/`) làm sau lần chạy cuối. Sau các thay đổi đó chỉ có `pnpm lint`, `pnpm format:check` và `pnpm test` được chạy lại (đều đạt); `pnpm test:e2e` và `pnpm test:boundary` **không** được chạy lại.
- **Chưa kiểm chứng, được hoãn có chủ đích (không được coi là đạt):** chạy trên Linux và trong CI (hoãn tới FE-10 và FE-11); Firefox; bộ chuyển ngôn ngữ thật (hoãn tới FE-03, hiện liên kết sang `vi` có `href="/vi"` rồi chuyển hướng 307 về `/`).
- Giới hạn ở mục 6.4 vẫn còn hiệu lực. Không có kiểm toán bổ sung nào được thực hiện.