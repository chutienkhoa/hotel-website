# FE-01 — Subtask triển khai và độ sẵn sàng (M0)

**Ngày:** 2026-11-27 · **Trạng thái:** **T0 đến T8 và T2i đã hoàn tất** (bằng chứng ở [04 mục 6](04-test-plan.md#6-kết-quả-thực-thi-fe-01); sai khác ở [02 mục 11](02-technical-design.md#11-kết-quả-triển-khai-và-sai-khác-so-với-m0)). **Đã được PO nghiệm thu (2026-11-27).** Nhãn và nguồn: [01](01-business-spec.md#quy-ước-nguồn-và-trạng-thái).

Quy tắc chung cho mọi subtask (R-27, [workflow.md](../../development/workflow.md)): làm trên `develop`; kiểm tra `git branch --show-current` và `git status --short` trước khi ghi; để thay đổi **chưa stage**; không commit, push, PR khi chưa có chỉ thị riêng; giữ nguyên thay đổi chưa commit sẵn có (hợp đồng BE-19, mockup); không sửa mockup, hợp đồng, backend; cài dependency chỉ theo bảng đã duyệt ở [02 mục 3](02-technical-design.md#3-ma-trận-công-nghệ-đề-xuất). Sau mỗi subtask: chạy kiểm tra liên quan ở [04](04-test-plan.md) và ghi kết quả thật.

## Thứ tự

```text
T0 (cổng) → T1 → T2 → [T2i nếu Q-01 xác nhận] → T3 → T4 → T5 → T6 → T7 → T8
```

T3 đến T6 có thể đổi thứ tự cho nhau sau T2, trừ T5 cần T4 (test cho cấu hình) và T6 cần T5 (bí mật mẫu và cấu hình hợp lệ để build).

## T0 — Cổng điều kiện (không phải mã)

| Mục | Nội dung |
| --- | --- |
| Việc | PO trả lời 06 Q-01 đến Q-05 và duyệt ma trận công nghệ; Codex review bộ M0; máy phát triển nâng Node lên phiên bản khóa |
| Phụ thuộc | Không |
| Sản phẩm | Quyết định ghi lại (cập nhật 06 và 02 mục 2). Phiên bản Node thực tế trên máy |
| Nghiệm thu | Các câu hỏi chặn có đáp án; `node --version` đạt ngưỡng ở 04 mục 1 |
| AC | Điều kiện của mọi AC |

## T1 — Chuỗi công cụ và khung dự án

| Mục | Nội dung |
| --- | --- |
| Phụ thuộc | T0 |
| Phạm vi | Khóa Node (cơ chế chọn ở đây: `.nvmrc`, trường `engines`, hay cả hai) và cách cố định phiên bản pnpm (xác minh theo tài liệu pnpm 12; Corepack không đi kèm Node ≥ 25). Tạo `package.json` và cài **chỉ** các gói nhóm FE-01 ở 02 mục 3.1 và 3.2 bằng cài đặt thủ công (không `create-next-app` ở thư mục gốc). Script `dev`, `build`, `start`, `lint`, `typecheck`, `format`, `format:check`, `test`, `test:e2e`. `tsconfig.json` (`strict`, alias `@/*`). `next.config.ts` tối thiểu, **không** bật `cacheComponents`. `.gitignore`. Kiểm tra cơ chế chặn script cài đặt của dependency trong pnpm 12 (chưa xác minh), ghi cách xử lý cho `sharp`, SWC, esbuild nếu cần |
| Sản phẩm | `package.json`, `pnpm-lock.yaml`, `tsconfig.json`, `next.config.ts`, `.gitignore`, tệp khóa Node |
| Nghiệm thu | TP-12, TP-90 đến TP-94, TP-97, TP-42 (phần `.gitignore`). Phiên bản đúng bảng. Không gói thừa. Không cảnh báo peer chưa giải thích |
| AC | AC-7, AC-8, AC-9, AC-11 |

## T2 — Vỏ ứng dụng và Tailwind

| Mục | Nội dung |
| --- | --- |
| Phụ thuộc | T1 |
| Phạm vi | `src/app/layout.tsx`, `src/app/page.tsx` (trang giữ chỗ, **không** nội dung sản phẩm, không màu hay bố cục Modern Tropical), `src/app/globals.css` với `@import "tailwindcss"`, `postcss.config.mjs`. Server Component mặc định; không `'use client'` |
| Sản phẩm | Bốn tệp trên |
| Nghiệm thu | `pnpm dev` hiển thị trang; `pnpm build` và `pnpm start` phục vụ `/`; Tailwind áp dụng (kiểm chứng đầy đủ ở TP-51 sau T6) |
| AC | AC-1 (phần build), AC-13, AC-14 |

## T2i — i18n (có điều kiện)

Chỉ thực hiện nếu PO xác nhận VI/EN (06 Q-01). Nếu không, bỏ qua và không cài `next-intl`.

| Mục | Nội dung |
| --- | --- |
| Phụ thuộc | T2; Q-01 trả lời gồm locale mặc định và cách xử lý nội dung PMS đơn ngữ |
| Phạm vi | Cài `next-intl`. `src/i18n/routing.ts`, `src/i18n/request.ts`, `messages/vi.json`, `messages/en.json` (chỉ khóa tối thiểu cho vỏ), `src/proxy.ts` (Next.js 16), chuyển `app/layout` và `page` vào segment `[locale]`, `<html lang>` theo locale, loại trừ `/api`, `/media`, `_next` khỏi matcher. Không dịch nội dung PMS, không thêm trường vào `site-config` |
| Nghiệm thu | Hai locale render; locale mặc định không tiền tố (nếu PO chọn `as-needed`); locale lạ về mặc định; khóa thiếu làm test thất bại. Bổ sung ca vào [04](04-test-plan.md) |
| AC | Mở rộng AC-10; AC-9 (gói `next-intl` đã trong bảng) |

## T3 — ESLint và Prettier

| Mục | Nội dung |
| --- | --- |
| Phụ thuộc | T1, T2 |
| Phạm vi | `eslint.config.mjs` (flat config, `eslint-config-next/core-web-vitals` và `/typescript`, `globalIgnores` theo tài liệu Next). Đặt tường minh `@typescript-eslint/no-explicit-any: error`. Quy tắc `no-restricted-properties` cấm `process.env`, với `overrides` cho `src/lib/config/server.ts` và các tệp cấu hình công cụ. `.prettierrc.*`. Không cài thêm plugin ngoài bảng |
| Sản phẩm | `eslint.config.mjs`, `.prettierrc.*` |
| Nghiệm thu | TP-01 đến TP-05 |
| AC | AC-1 (lint), AC-9 |

## T4 — Hạ tầng unit và component test

| Mục | Nội dung |
| --- | --- |
| Phụ thuộc | T1, T2 |
| Phạm vi | `vitest.config.ts` (môi trường `jsdom`, plugin React, alias `@/*`). Quyết định có cần `vite-tsconfig-paths` không bằng cách thử alias trước, ghi lý do. Tệp thiết lập test nếu cần. Một component test cho trang giữ chỗ |
| Sản phẩm | `vitest.config.ts`, test của trang giữ chỗ |
| Nghiệm thu | `pnpm test` xanh; TP-40. Test chạy được trên Node đã khóa (không thất bại vì `jsdom`) |
| AC | AC-1 (test), AC-8 |

## T5 — Cấu hình môi trường và xử lý bí mật

| Mục | Nội dung |
| --- | --- |
| Phụ thuộc | T3, T4 (cần lint để kiểm quy tắc `process.env`, cần Vitest cho test) |
| Phạm vi | `src/lib/config/schema.ts` (thuần, Zod), `src/lib/config/server.ts` (`import 'server-only'`), `src/instrumentation.ts`, `.env.example`, và test TP-30 đến TP-39, TP-41 đến TP-43. Quy tắc theo [02 mục 7](02-technical-design.md#7-cấu-hình-môi-trường). Đo và ghi hành vi của `next build` khi cấu hình sai (TP-22) |
| Sản phẩm | Ba tệp mã, `.env.example`, các tệp test |
| Nghiệm thu | TP-30 đến TP-43; lint xanh với quy tắc `process.env` |
| AC | AC-3, AC-4 |

## T6 — Hạ tầng E2E và kiểm chứng nền tảng

| Mục | Nội dung |
| --- | --- |
| Phụ thuộc | T2, T5 |
| Phạm vi | `playwright.config.ts` (hai dự án Chromium và WebKit; `webServer` chạy `build` rồi `start` trên bản production). `e2e/` với smoke TP-50 đến TP-53. Quét rò bí mật TP-60 đến TP-62. Test âm ranh giới TP-70, TP-71 trên bản sao tạm. Test tiến trình cấu hình sai TP-80 đến TP-88. Ghi chú CI (chưa thêm CI) |
| Sản phẩm | `playwright.config.ts`, các tệp test và script hỗ trợ trong `e2e/` |
| Nghiệm thu | TP-50 đến TP-53, TP-60 đến TP-62, TP-70, TP-71, TP-80 đến TP-88 |
| AC | AC-4, AC-5, AC-6, AC-10 |

## T7 — Tài liệu và README

| Mục | Nội dung |
| --- | --- |
| Phụ thuộc | T1 đến T6 |
| Phạm vi | Thay `README.md` bằng lệnh thật, yêu cầu Node và pnpm, cách tạo `.env` từ `.env.example`, ghi chú hành vi `next build` khi cấu hình sai. Cập nhật `docs/development/environment-variables.md` (tên biến, kiểu, bắt buộc, nơi cấp, thời điểm đọc, mặc định) và `docs/testing/test-strategy.md` (lệnh thật, loại bằng chứng). Cập nhật `docs/coding-rules/client-architecture.md` và `frontend.md` **chỉ** khi cây thư mục hay quy tắc thực tế khác văn bản (không thay quyết định đã duyệt) |
| Sản phẩm | README và hai tài liệu cập nhật |
| Nghiệm thu | TP-103, TP-104 |
| AC | AC-2, AC-12 |

## T8 — Kiểm chứng toàn bộ và bàn giao

| Mục | Nội dung |
| --- | --- |
| Phụ thuộc | T1 đến T7 |
| Phạm vi | Chạy lại toàn bộ [04](04-test-plan.md) từ cây sạch (`rm -rf node_modules .next`, cài lại). Lập báo cáo kết quả theo S09 (Đạt, Lỗi, Chưa xác minh). Chuẩn bị gói bàn giao cho Codex theo [workflow.md](../../development/workflow.md) mục 7: phạm vi, AC, trạng thái diff, file liên quan, kết quả kiểm tra, mục còn mở. Báo cáo khoảng trống còn lại cho FE-02 (D-01, D-06) |
| Sản phẩm | Báo cáo kiểm chứng; gói bàn giao. **Không commit** |
| Nghiệm thu | Mọi TP có kết quả thật. TP-100 đến TP-102 xác nhận phạm vi và cây làm việc |
| AC | Tất cả |

Sau T8: Codex review độc lập (bước 7), Claude sửa phát hiện (bước 8), Codex re-review khi cần (bước 9), PO quyết định commit, push, PR, merge (bước 10).

## Bảng AC → subtask

| AC | Subtask |
| --- | --- |
| AC-1 | T2, T3, T4 |
| AC-2 | T7 |
| AC-3 | T5 |
| AC-4 | T5, T6 |
| AC-5 | T6 |
| AC-6 | T6 |
| AC-7 | T1 |
| AC-8 | T1, T4 |
| AC-9 | T1, T3 |
| AC-10 | T6 (và T2i nếu có) |
| AC-11 | T1 |
| AC-12 | T7 |
| AC-13, AC-14 | T2, T8 |

## Độ sẵn sàng

| Điều kiện | Trạng thái (2026-11-27) |
| --- | --- |
| Phụ thuộc GOV-03 (#125) | Đã đóng 2026-11-12; FE-01 không có D-xx riêng (S13) |
| Mockup | Không cần cho FE-01 (vỏ không có UI sản phẩm). Đối chiếu mockup thuộc GOV-05 |
| Hợp đồng API | Không chặn FE-01; D-01 và D-06 chặn nghiệm thu FE-02 |
| Quyết định PO | **Chưa**: 06 Q-01 đến Q-05 |
| Phiên bản công cụ | Đã lấy từ registry; chưa chạy thử |
| Máy phát triển | **Chưa đạt**: Node `v22.19.0` thấp hơn mức `jsdom` yêu cầu; pnpm chưa cài |
| Codex review bộ M0 | Chưa |

## Trạng thái hoàn tất (2026-11-27)

| Subtask | Trạng thái | Ghi chú |
| --- | --- | --- |
| T0 | Hoàn tất | Quyết định PO ghi ở 06 mục 0; xác minh phiên bản; Node 24.22.3 qua nvm; pnpm 12.23.0 |
| T1 | Hoàn tất | `package.json`, lockfile, `tsconfig.json`, `next.config.ts`, `.gitignore`, `pnpm-workspace.yaml`; cài đặt thủ công |
| T2 | Hoàn tất | Vỏ ứng dụng và Tailwind 4 (`@tailwindcss/postcss`) |
| T2i | Hoàn tất | `next-intl`: `vi` mặc định, `en`; routing, request, navigation, `proxy.ts`, `messages/` |
| T3 | Hoàn tất | ESLint flat config, Prettier; ca dương và âm đã chạy |
| T4 | Hoàn tất | Vitest, RTL, jsdom; 63 test |
| T5 | Hoàn tất | `schema.ts`, `server.ts`, `instrumentation*.ts`, `.env.example`; đã đo hành vi thật |
| T6 | Hoàn tất | Playwright (Chromium, WebKit, node-checks), kiểm tra ranh giới và rò bí mật |
| T7 | Hoàn tất | README, `environment-variables.md`, `test-strategy.md`, `client-architecture.md`, `frontend.md`, bộ FE-01, baseline và lộ trình |
| T8 | Hoàn tất | Chạy lại toàn bộ từ cây sạch; kết quả ở 04 mục 6. **Chưa commit** |

Còn lại cho FE-02 và các task sau: D-01, D-06 (GOV-04), đánh giá `ajv`, giao diện (GOV-05).

## Nghiệm thu của PO (2026-11-27)

**FE-01 ĐÃ ĐƯỢC PO NGHIỆM THU: nền tảng dự án hoàn tất** (2026-11-27). Nghiệm thu T0 đến T8 gồm T2i, phiên bản đã cài, kiến trúc, nền VI/EN, cấu hình môi trường và `server-only`, và các kết quả kiểm chứng đã báo cáo. Nghiệm thu dựa trên báo cáo triển khai và kiểm chứng; không có lần chạy kiểm thử bổ sung sau đó.

Quyết định kèm theo: giữ ESLint 9.39.5 tạm thời (D-30, nợ kỹ thuật được chấp nhận), không dùng override dependency không được hỗ trợ; hoãn kiểm chứng Linux và CI tới FE-10 và FE-11; hoãn bộ chuyển ngôn ngữ thật tới FE-03. FE-02 **chưa được cho phép bắt đầu**; chờ chỉ thị tường minh của PO.