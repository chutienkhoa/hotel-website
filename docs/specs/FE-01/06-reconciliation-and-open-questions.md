# FE-01 — Đối chiếu, sai lệch và câu hỏi mở (M0)

**Ngày:** 2026-11-27 · **Trạng thái:** M0 đã được chấp nhận (mục 0) và **FE-01 đã được nghiệm thu (mục 8)**; các mục còn lại ghi nhận trạng thái khi lập M0. Nhãn và nguồn: [01](01-business-spec.md#quy-ước-nguồn-và-trạng-thái).

## 0. Quyết định của PO (2026-11-27)

PO chấp nhận M0 và cho phép triển khai T0 đến T8 kèm T2i. Các quyết định dưới đây là **ĐÃ DUYỆT** (nguồn: P, chỉ thị triển khai FE-01 ngày 2026-11-27) và thay thế trạng thái "đề xuất" ở các mục còn lại của tài liệu này.

| ID | Quyết định | Ghi chú triển khai |
| --- | --- | --- |
| Q-01 | **i18n được duyệt.** VI và EN trong V2A; mặc định `vi`; dùng `next-intl`; chuỗi UI tĩnh qua bản dịch; nội dung khách sạn từ PMS hiển thị nguyên văn, không tự dịch hay tạo; không thêm trường locale vào PMS hay hợp đồng; định tuyến, dự phòng và định dạng theo [02 mục 9](02-technical-design.md#9-i18n-khuyến-nghị-cho-po-chưa-duyệt) | Mục 9 của 02 từ nay là thiết kế được duyệt (trừ phần ghi rõ là chi tiết kỹ thuật tối thiểu) |
| Q-02 | **Node.js 24 LTS.** Không chọn Node 26. Ưu tiên trình quản lý phiên bản sẵn có; giữ Node 22 và các dự án khác; không gỡ hay thay Node hệ thống; không `sudo` | Thực hiện: `nvm install 24.22.3` (nvm sẵn có, thư mục người dùng) |
| Q-03 | **Ma trận công nghệ được duyệt**: Next.js, React, TypeScript strict, Tailwind, pnpm, UI tự viết, Zod, next-intl, server-only, ESLint, Prettier, Vitest, React Testing Library, Playwright, jsdom. Lucide React, React Hook Form, axe-core và tiện ích test bổ sung được duyệt cho task sau, **không** cài ở FE-01. Không Redux, Zustand, Axios, thư viện UI lớn | Phiên bản là bản ứng viên; phải xác minh trước khi cài (mục 0.1) |
| Q-04 | **Không bật Cache Components.** Phải xác minh mặc định thực tế của bản Next.js đã chọn từ tài liệu chính thức | Xem mục 0.2 |
| Q-05 | **Biến môi trường** `PMS_ORIGIN`, `PMS_PUBLIC_SERVICE_KEY`, `CANONICAL_ORIGIN`, `ALLOWED_HOSTS`; không `NEXT_PUBLIC_*` | Ngữ nghĩa theo [02 mục 7](02-technical-design.md#7-cấu-hình-môi-trường) |
| Q-06 | **Không cấu hình nguồn ảnh từ xa tùy ý**; không allowlist ký tự đại diện; tích hợp ảnh thật hoãn tới task sau | `images.remotePatterns` để trống |
| Q-07 | **Dùng Zod** cho cấu hình ứng dụng và môi trường. Đánh giá `ajv` cho JSON Schema canonical ở FE-02; **không** cài `ajv` và không làm adapter PMS ở FE-01 | |

D-01 và D-06 vẫn ngoài FE-01 (xử lý riêng dưới GOV-04). Giữ nguyên thay đổi BE-19 chưa commit và 13 mockup.

### 0.1 Xác minh phiên bản trước khi cài (T0, 2026-11-27)

Nguồn: npm registry (metadata từng phiên bản) và API `security/advisories/bulk` của registry. Mọi gói dưới đây: **tồn tại, ổn định (không prerelease), không bị deprecated trừ ESLint, không có advisory** cho đúng phiên bản trực tiếp. Ràng buộc `engines` và `peerDependencies` đã đối chiếu ở [02 mục 3.4](02-technical-design.md#34-chuỗi-tương-thích-đã-đối-chiếu). Kết quả cài đặt thật và `pnpm audit` ghi ở [04 mục 6](04-test-plan.md#6-kết-quả-thực-thi-fe-01).

| Phát hiện mới | Chi tiết | Xử lý |
| --- | --- | --- |
| **ESLint 9.39.5 bị npm đánh dấu deprecated** | Trang `eslint.org/version-support` ghi dòng v9 (v9.0.0 đến v9.39.5) là **EOL**, hết hỗ trợ 2026-08-06; v10 là Current. M0 chọn 9.39.5 chỉ dựa trên peer range | **Giữ ESLint 9.39.5** (đúng phiên bản ứng viên đã duyệt). ESLint 10 vi phạm peer của `eslint-plugin-react` (`^9.7`), `jsx-a11y` (`^9`), `import` (`^9`) nên cần override không được hỗ trợ, bị PO cấm. Đây là **rủi ro đã biết và là điều kiện của nghiệm thu** (mục D-30); hướng dẫn: chuyển ESLint 10 khi `eslint-config-next` và các plugin hỗ trợ |
| Node 24.8.0 sẵn có không đủ | `jsdom 31.0.1` cần Node ≥ 24.15.0 trên dòng 24 | Cài Node 24.22.3 bằng nvm |

### 0.2 Xác minh mặc định Cache Components

Tài liệu Next.js (`getting-started/installation`, `guides/upgrading/version-16`, đọc 2026-11-27): `cacheComponents` là tùy chọn **opt-in** trong `next.config`; công cụ `create-next-app` mới đặt "Cache Components" trong bộ mặc định đề xuất. Vì vậy cấu hình mặc định khi cài thủ công là **không bật**, và FE-01 không đặt `cacheComponents`. Kết luận này lấy từ tài liệu, và kiểm chứng lại bằng một test đọc cấu hình đã tải (xem 04).

### 0.3 Câu hỏi M0 sau quyết định PO

Q-01 đến Q-07 đã được PO quyết định (mục 0). **Không còn câu hỏi PO nào chặn FE-01.** Hai điều cần PO biết khi nghiệm thu, vì phát sinh khi triển khai: D-30 (ESLint 9 đã EOL) và các sai khác kỹ thuật nhỏ ở [02 mục 11.2](02-technical-design.md#112-sai-khác-và-quyết-định-kỹ-thuật-nhỏ-phát-sinh-khi-triển-khai) (đặc biệt I-1 và I-3).

## 1. Quyết định đã duyệt (giữ nguyên, không đưa ra PO lần nữa)

| Quyết định | Nguồn |
| --- | --- |
| Next.js App Router; TypeScript; Tailwind CSS | S01, S14 mục 1, P |
| Modern Tropical – Bright & Fresh là template V2A; không UI khi mockup chưa duyệt | ADR 002, 012; P |
| Adapter PMS phía server, xác thực service, không gọi PMS từ trình duyệt | ADR 008; P |
| PMS quyết định giá, tồn, chế độ, kết quả | ADR 003 |
| Server Components mặc định; Client Components cho tương tác | S01, S07; P |
| Dữ liệu giao dịch `no-store` | S01, S06; P |
| SSR runtime, Docker và Caddy, một instance cho một khách sạn | S05 FE-11, S14, ADR 001; P |
| Giờ khách sạn theo `hotel_setting.time_zone` | ADR 009 |
| Đặt cọc chuyển khoản thuộc V2A qua BE-17; Q-02 của chuẩn bị frontend đã giải quyết | P |
| Chỉ phát triển trên `develop`; commit, push, PR do PO quyết định | S02, workflow.md, P |
| GOV-03 đã đóng; FE-01 chỉ phụ thuộc GOV-03 | S13 |

Bằng chứng GOV-03 (đã đọc): `hotel-system#125` ở trạng thái CLOSED lúc 2026-11-12T00:41:38Z; comment đóng ghi nhận PO chỉ đạo đóng khi mọi tiêu chí thỏa. Bảng "Mở khóa tác vụ" trong `PMS-0034-hotel-website-direct-booking-v2a.md` mục 2 ghi: *FE-01 — không có D-xx riêng; chỉ phụ thuộc GOV-03 (gap G-26 không thuộc D-01…D-09); điều kiện còn lại: hoàn tất GOV-03; giao diện vẫn theo mockup gate D-09*. Không tìm thấy bản ghi PO riêng cho FE-01 ngoài chỉ thị giao việc M0 này.

## 2. Quyết định đề xuất ở M0 (chưa duyệt)

Chi tiết và lý do: [02 mục 2 đến 9](02-technical-design.md#2-quyết-định-kỹ-thuật-cần-chốt-ở-m0).

| ID | Đề xuất | Chặn |
| --- | --- | --- |
| TD-1 | pnpm 12.23.0 | T1 |
| TD-2 | Node 24.22.3 (phương án: 26.13.1) | T1 |
| TD-3 | TypeScript 6.0.3 (không dùng 7.0.2) | T1 |
| TD-4 | ESLint 9.39.5 (không dùng 10.15.0) | T1, T3 |
| TD-5 | Không bật `cacheComponents` ở FE-01 | T1 |
| TD-6 | Cài đặt thủ công, không chạy `create-next-app` ở thư mục gốc | T1 |
| TD-7 | Zod 4.6.7 | T5 |
| TD-8 | Vitest 5.1.2, React Testing Library 16.3.3, Playwright 1.65.1 | T4, T6 |
| TD-9 | Kiểm tra cấu hình ở `instrumentation.ts` | T5 |
| TD-10 | Tên biến: `PMS_ORIGIN`, `PMS_PUBLIC_SERVICE_KEY`, `CANONICAL_ORIGIN`, `ALLOWED_HOSTS` | T5 |
| TD-11 | Không có nguồn ảnh từ xa; không có biến nguồn ảnh | T5 |
| TD-12 | i18n: chờ PO | T2, T2i |

## 3. Sai lệch và rủi ro đã xác nhận

| ID | Nội dung | Bằng chứng | Hệ quả và hướng xử lý |
| --- | --- | --- | --- |
| D-01 | Hợp đồng canonical thiếu các trường đặt cọc BE-17 trong quote và submit | S03 D-01; [03 mục 4](03-api-integration.md#4-bàn-giao-cho-fe-02-hợp-đồng-và-sai-lệch-đã-biết) | Không chặn FE-01 (P). Xử lý trước khi nghiệm thu FE-02. Thuộc chủ sở hữu hợp đồng (GOV-04) |
| D-06 | `website-content` thiếu schema và fixture | S03 D-06 | Như trên |
| D-02 | i18n mâu thuẫn giữa mockup, Issue #13 và #14, đặc tả PMS và đặc tả client mục 9 | S03 D-02 | Q-01 |
| D-17 | **Phiên bản "mới nhất" không phải lúc nào cũng tương thích.** TypeScript 7.0.2 lệch peer của `typescript-eslint`; ESLint 10.15.0 lệch peer của các plugin trong `eslint-config-next` | S16; [02 mục 4](02-technical-design.md#4-ba-điểm-lệch-khỏi-bản-mới-nhất-và-lý-do) | Dùng TypeScript 6.0.3 và ESLint 9.39.5. Suy luận từ peer range, chưa chạy thử. Xác minh lại khi plugin cập nhật |
| D-18 | Node cục bộ `v22.19.0` thấp hơn mức `jsdom 31.0.1` yêu cầu (≥ 22.22.2 hoặc ≥ 24.15.0). pnpm chưa cài | `node --version`, S16 | Chặn T1. Nâng Node trên máy |
| D-19 | Hướng dẫn mặc định của Next.js 16 (`create-next-app --yes`) bật Cache Components và tạo `AGENTS.md`; repo đã có `AGENTS.md` và `CLAUDE.md` | S18 | TD-5, TD-6 |
| D-20 | **Tên biến môi trường không có nguồn duyệt.** S08 nói rõ chưa có tên biến nào được xác nhận. Chỉ `PMS_PUBLIC_SERVICE_KEY` (S15) và `CANONICAL_ORIGIN` (một lần ở audit G-24) có dấu vết | S08, S15, `issue-30-gap-analysis.md` | Q-05. Các tên còn lại là đề xuất |
| D-21 | **Biến theo môi trường và build.** `NEXT_PUBLIC_*` và cấu hình `next/image` được cố định lúc `next build`; `.env*` chỉ nạp từ thư mục gốc, không từ `src/` | S18 | FE-01 không dùng `NEXT_PUBLIC_*`; FE-04 và FE-11 phải kiểm tra việc dùng cùng một build cho nhiều môi trường |
| D-22 | Tailwind 4 yêu cầu Firefox 128+; Next.js ghi hỗ trợ Firefox 111+ | S18 | Firefox 111 đến 127 nằm ngoài vùng Tailwind hỗ trợ. Ghi nhận, không chặn. PO có thể muốn nêu trình duyệt tối thiểu cho khách sạn |
| D-23 | Thư viện schema runtime: hợp đồng là JSON Schema 2020-12, nhưng `z.fromJSONSchema()` của Zod còn experimental | S18 (zod.dev), hợp đồng canonical | Q-07. Không chặn FE-01 (chỉ dùng Zod cho cấu hình) |
| D-24 | Cơ chế cố định pnpm 12 chưa xác minh (Corepack không còn đi kèm Node từ v25; pnpm 12 là executable gốc). pnpm 12 mới là dòng hiện hành, chưa có bằng chứng thực chạy với toàn bộ cây phụ thuộc | S18 | T1 xác minh và ghi lại. Có thể lùi về dòng pnpm cũ hơn nếu T1 phát sinh vấn đề, cần PO duyệt |
| D-25 | `.gitignore` chưa tồn tại; `docs/.DS_Store` đã bị theo dõi trong git | `git ls-files`, `ls` | T1 tạo `.gitignore`. Không đụng `.DS_Store` ở FE-01 |
| D-26 | `@axe-core/playwright` và `axe-core` dùng giấy phép MPL-2.0 | S16 | Hoãn tới FE-10; cần PO xem xét trước khi thêm |
| D-27 | Hành vi của `next build` và `register()` khi cấu hình sai chưa biết; hành vi `create-next-app` trong thư mục không rỗng không được tài liệu mô tả | S18 | TP-22 đo; TD-6 tránh phụ thuộc vào nó |
| D-28 | Phiên bản Next.js mới nhất (16.4.6) đã phát hành 2026-11-09; bản gắn thẻ `backport` là 15.5.29 | S16 | Chọn dòng 16. Không có quyết định PO nào ghi dòng Next cụ thể ngoài "App Router" |
| D-30 | **ESLint 9.39.5 đã EOL** (mục 0.1). Toolchain lint dùng dòng không còn hỗ trợ; không có bản vá bảo mật mới | `eslint.org/version-support`, npm `deprecated` | Giữ, ghi rủi ro; chuyển ESLint 10 là việc riêng khi hệ sinh thái hỗ trợ. Cần PO biết |
| D-29 | Thay đổi BE-19 và 13 ảnh mockup vẫn chưa commit; `README.md` hiện chỉ một dòng | `git status` | Giữ nguyên. T7 thay README (chỉ README của chính FE-01) |

## 4. Câu hỏi PO thật sự cần quyết định

Không có câu nào lặp lại quyết định đã duyệt. Mỗi câu có đề xuất xử lý để PO chỉ cần xác nhận hoặc sửa.

| ID | Câu hỏi | Chặn | Đề xuất xử lý |
| --- | --- | --- | --- |
| **Q-01** | **i18n**: website V2A có hỗ trợ VI/EN không? Nếu có: (a) locale mặc định; (b) chấp nhận nội dung khách sạn do PMS cung cấp chỉ có một ngôn ngữ và hiển thị nguyên văn ở cả hai locale; (c) tiền tố URL cho locale mặc định | T2, T2i (cấu trúc `app/`) | Có VI/EN với `next-intl 4.16.2`; mặc định `vi`; `localePrefix: 'as-needed'`; nội dung PMS nguyên văn; lỗi PMS ánh xạ theo `code`. Chi tiết [02 mục 9](02-technical-design.md#9-i18n-khuyến-nghị-cho-po-chưa-duyệt). Nếu PO chọn một ngôn ngữ, bỏ T2i, không cài `next-intl` |
| **Q-02** | **Node**: Node 24 (Krypton, Maintenance LTS, hết hạn 2028-04-30) hay 26 (Lithium, Active LTS từ 2026-10-28, hết hạn 2029-04-30)? | T1, FE-11 (hình ảnh Docker) | **Node 24.22.3.** Đã khai báo tương thích với mọi công cụ trong bảng, là LTS từ 2025-10-28 (lịch phát hành, S17); hạn hỗ trợ vượt tầm V2A. Không xác minh được bằng thực chạy việc Next 16, Turbopack và `sharp` trên Node 26, nên không chọn nó khi chưa có bằng chứng. Chọn 26 là chấp nhận được nếu PO ưu tiên hạn hỗ trợ dài hơn; khi đó dùng `@types/node` 26.x |
| **Q-03** | **Duyệt ma trận công nghệ** ([02 mục 3](02-technical-design.md#3-ma-trận-công-nghệ-đề-xuất)), gồm các điểm lệch khỏi "mới nhất" (TypeScript 6.0.3, ESLint 9.39.5) và pnpm 12.23.0 | T1 | Duyệt toàn bộ nhóm FE-01. Các gói hoãn (React Hook Form, Lucide, jest-dom, user-event, axe, next-intl khi chưa có Q-01) sẽ xin duyệt riêng ở task cần chúng |
| **Q-04** | **`cacheComponents`**: tạo mặc định của Next.js 16 bật Cache Components, đổi mô hình cache sang chọn bật (`use cache`). Cơ chế này chưa được duyệt và chạm nguyên tắc `no-store` đã duyệt | T1 | **Không bật** ở FE-01. Mở ADR riêng nếu FE-04 hoặc FE-05 cần |
| **Q-05** | **Tên biến môi trường** (D-20): `PMS_ORIGIN`, `PMS_PUBLIC_SERVICE_KEY`, `CANONICAL_ORIGIN`, `ALLOWED_HOSTS`; quy tắc origin (https, ngoại lệ loopback); không `ALLOWED_ORIGINS` riêng ở FE-01 | T5 | Duyệt như đề xuất. Giữ tên `PMS_PUBLIC_SERVICE_KEY` trùng tên bên PMS để vận hành một tên duy nhất |
| **Q-06** | **Nguồn ảnh**: V2A không có nguồn ảnh từ xa (ảnh phòng qua route cùng origin). Đồng ý bỏ biến nguồn ảnh và để `images.remotePatterns` trống? Issue #2 có nhắc "nguồn ảnh" trong schema cấu hình | T5 | Đồng ý. Nếu sau này có nguồn ảnh ngoài, thêm ở task đó, vì cấu hình ảnh được cố định lúc build |
| **Q-07** | **Thư viện schema runtime cho FE-02**: Zod 4 (viết tay) hay `ajv` kiểm tra thẳng JSON Schema canonical | FE-02, không chặn FE-01 | Quyết ở FE-02 bằng bản thử nhỏ. FE-01 chỉ dùng Zod cho cấu hình, nên không khóa quyết định này. Dù chọn gì, phải có test chống lệch với `fixtures/` và `negative/negative-controls.json` |

Không cần PO trả lời nhưng cần biết: D-18 (nâng Node trên máy), D-22 (trình duyệt tối thiểu), D-25, D-26.

## 5. Điều không giải quyết ở FE-01

| Nội dung | Thuộc |
| --- | --- |
| Duyệt mockup, quy ước đặt tên mockup, mockup thiếu | GOV-05 (#1) |
| D-01, D-06 và cập nhật README hợp đồng | Chủ sở hữu GOV-04 (#126), trước nghiệm thu FE-02 |
| Cập nhật `client-specs.md` cho đặt cọc (D-05 của chuẩn bị frontend) | PO và đặc tả client; ngoài FE-01 |
| Đồng bộ nội dung Issue PAY-F1/F2 (#13, #14) | PO; ngoài FE-01 |
| Header an toàn, kiểm tra origin, giới hạn body, chuyển tiếp IP | FE-09 (#10) |
| Docker, Caddy, domain, staging | FE-11 (#12) |

## 6. Truy vết

| Yêu cầu | Nguồn | Trạng thái | Subtask |
| --- | --- | --- | --- |
| R-01 đến R-03 | S01, S14 | ĐÃ DUYỆT | T1, T2 |
| R-04 | S07, S12 | TÀI LIỆU ĐỀ XUẤT | T3 |
| R-05 | S07, S09, S12 | TÀI LIỆU ĐỀ XUẤT; công cụ UNRESOLVED (Q-03) | T4, T6 |
| R-06 | S06, S12 | TÀI LIỆU ĐỀ XUẤT | T2, T8 |
| R-07, R-08 | S12, S08 | TÀI LIỆU ĐỀ XUẤT; tên biến UNRESOLVED (Q-05) | T5 |
| R-09, R-11 | S12 | TÀI LIỆU ĐỀ XUẤT | T7 |
| R-10 | S12 | UNRESOLVED (Q-03, Q-07) | T5 |
| R-12 | S12, S10 | TÀI LIỆU ĐỀ XUẤT | T5, T6 |
| R-20 đến R-28 | Xem [01 mục 2.2](01-business-spec.md#22-yêu-cầu-từ-baseline-và-chỉ-thị-po-không-mở-lại) | ĐÃ DUYỆT | Toàn bộ |
| R-30 đến R-34 | M0 | ĐỀ XUẤT M0 | T1, T5, T6 |
| i18n | S03 D-02 | UNRESOLVED (Q-01) | T2i |

Yêu cầu nào trong bộ này không tìm được nguồn đều đã ghi **ĐỀ XUẤT M0** hoặc **UNRESOLVED**; không có yêu cầu nào được thêm để lấp khoảng trống mà không gắn nhãn.

## 7. Phát hiện khi triển khai (2026-11-27)

| ID | Nội dung | Xử lý |
| --- | --- | --- |
| D-31 | `next dev` tự ghi khối chỉ dẫn vào `AGENTS.md` khi phát hiện agent (đã xảy ra một lần trong phiên triển khai) | Đã gỡ khối đó, đặt `agentRules: false`, xác nhận không tái diễn. Vẫn ghi để người dùng công cụ khác (Codex) biết |
| D-32 | `instrumentation.ts` chỉ ném lỗi thì `next start` vẫn sống và trả 500 | Thoát mã 1 ở production (02 mục 11, I-1). Đo lại khi nâng Next.js |
| D-33 | pnpm 12 chặn script cài đặt dependency (`ERR_PNPM_IGNORED_BUILDS`) | `allowBuilds` tường minh cho `@swc/core` và `@parcel/watcher` (đều = `false`; chỉ đến từ next-intl) |
| D-34 | Liên kết sang `vi` có `href="/vi"` rồi 307 về `/` | Giới hạn đã biết (I-5); sửa ở bộ chuyển ngôn ngữ thật (FE-03) |
| D-35 | `next build` không kiểm tra cấu hình | Có chủ đích (PO: không đòi bí mật lúc build). Hệ quả: lỗi cấu hình chỉ lộ khi khởi động, không lộ ở bước build/CI |
| D-36 | Kho gói pnpm dùng đường dẫn mặc định `~/Library/pnpm/store/v11`, dùng chung với các dự án pnpm khác của người dùng | Không đổi cấu hình hệ thống; ghi để biết |

Không có sai lệch nào đòi hỏi đổi major, framework hay quyết định kiến trúc đã duyệt.

## 8. Nghiệm thu FE-01 và xử lý các phát hiện (PO, 2026-11-27)

**FE-01 ĐÃ ĐƯỢC PO NGHIỆM THU: nền tảng dự án hoàn tất** (2026-11-27). Nghiệm thu T0 đến T8 gồm T2i, phiên bản đã cài, kiến trúc, nền VI/EN, cấu hình môi trường và `server-only`, và các kết quả kiểm chứng đã báo cáo. Nghiệm thu dựa trên báo cáo triển khai và kiểm chứng; không có lần chạy kiểm thử bổ sung sau đó.

| ID | Trạng thái sau nghiệm thu |
| --- | --- |
| **D-30** ESLint 9.39.5 đã EOL | **Nợ kỹ thuật được chấp nhận, CHƯA được giải quyết.** Giữ ESLint 9.39.5 tạm thời; chỉ nâng khi hệ sinh thái (`eslint-config-next` và các plugin) chính thức hỗ trợ bản mới tương thích. Không dùng override dependency không được hỗ trợ |
| D-34 liên kết `/vi` rồi 307 | Hoãn: bộ chuyển ngôn ngữ thật thuộc FE-03 |
| Kiểm chứng Linux và CI | Hoãn tới FE-10 và FE-11. **Chưa được kiểm chứng** |
| D-01, D-06 | Vẫn mở, thuộc GOV-04, ngoài FE-01; phải xử lý trước khi nghiệm thu FE-02 |
| D-31, D-32, D-33, D-35, D-36 | Đã xử lý hoặc chấp nhận như mô tả ở mục 7 (D-31 đã gỡ khối ghi vào `AGENTS.md` và đặt `agentRules: false`; D-32 thoát mã 1 ở production; D-33 `allowBuilds` tường minh; D-35 và D-36 là hành vi có chủ đích hoặc ghi chú) |

Không còn câu hỏi PO nào mở của FE-01. FE-02 chưa bắt đầu và chưa được cho phép.