# FE-01 — Đặc tả nghiệp vụ và kỹ thuật cấp nền tảng (M0)

**Issue:** [hotel-website#2](https://github.com/chutienkhoa/hotel-website/issues/2) · **Task:** FE-01 · **Epic:** `chutienkhoa/hotel-system#30` (PMS-0034) · **Mốc Epic:** M1 · **Giai đoạn task:** M0, đặc tả và sẵn sàng
**Ngày lập:** 2026-11-27 · **Người lập:** Claude Code · **Branch:** `develop`
**Trạng thái:** **M0 đã được PO chấp nhận và cho phép triển khai T0 đến T8, gồm T2i (2026-11-27).** Ghi nhận ở [06 mục 0](06-reconciliation-and-open-questions.md#0-quyết-định-của-po-2026-11-27). Các AC-4 đến AC-14 đã được xét lại với Issue #2 và được **áp dụng làm tiêu chí kiểm chứng kỹ thuật** (không thêm tính năng sản phẩm, không mở rộng phạm vi). Kết quả triển khai ghi ở [05](05-tasks-and-readiness.md) và [04](04-test-plan.md).

Bộ tài liệu: 01 (tài liệu này) · [02 thiết kế kỹ thuật](02-technical-design.md) · [03 tích hợp API](03-api-integration.md) · [04 kế hoạch kiểm thử](04-test-plan.md) · [05 subtask và sẵn sàng](05-tasks-and-readiness.md) · [06 đối chiếu và câu hỏi mở](06-reconciliation-and-open-questions.md).

## Quy ước nguồn và trạng thái

Mọi yêu cầu và quyết định trong bộ tài liệu mang một nhãn trạng thái và một mã nguồn. Không có nhãn nghĩa là tài liệu chưa đạt chuẩn.

| Nhãn | Ý nghĩa |
| --- | --- |
| **ĐÃ DUYỆT** | Có trong nguồn được ghi là đã chốt: ADR "Đã chốt", đặc tả client "Business scope approved", `AGENTS.md`/`CLAUDE.md`, hoặc chỉ thị của PO trong phiên giao việc này |
| **TÀI LIỆU ĐỀ XUẤT** | Tài liệu hiện có tự ghi là "đề xuất" |
| **ĐỀ XUẤT M0** | Do tài liệu M0 này đề xuất. Chưa ai duyệt |
| **UNRESOLVED** | Không nguồn nào xác nhận được; cần PO hoặc bằng chứng mới |

| Mã nguồn | Tài liệu |
| --- | --- |
| S01 | [AGENTS.md](../../../AGENTS.md) |
| S02 | [CLAUDE.md](../../../CLAUDE.md) |
| S03 | [00-approved-baseline.md](../frontend/00-approved-baseline.md) |
| S04 | [01-implementation-roadmap.md](../frontend/01-implementation-roadmap.md) |
| S05 | [issue-30-implementation-plan.md](../../development/issue-30-implementation-plan.md), mục 7 (FE-01) |
| S06 | [client-architecture.md](../../coding-rules/client-architecture.md) |
| S07 | [frontend.md](../../coding-rules/frontend.md) |
| S08 | [environment-variables.md](../../development/environment-variables.md) |
| S09 | [test-strategy.md](../../testing/test-strategy.md) |
| S10 | [security/README.md](../../security/README.md) |
| S11 | ADR 001, 002, 003, 008, 009, 012 trong [docs/decisions/](../../decisions/) |
| S12 | GitHub Issue `hotel-website#2` (đọc 2026-11-27, không comment, cập nhật lần cuối 2026-11-10) |
| S13 | GOV-03 `hotel-system#125` (CLOSED 2026-11-12) và `hotel-system/docs/specs/PMS-0034-hotel-website-direct-booking-v2a.md` mục 2 |
| S14 | [client-specs.md](../client-specs.md) |
| S15 | `hotel-system/docs/specs/BE-22/02-configuration-reference.md` |
| S16 | npm registry, truy vấn 2026-11-27 (metadata `dist-tags`, `engines`, `peerDependencies`) |
| S17 | `nodejs.org/dist/index.json` và `nodejs/Release/schedule.json`, truy vấn 2026-11-27 |
| S18 | Tài liệu chính thức: nextjs.org/docs, tailwindcss.com/docs, next-intl.dev/docs, zod.dev, pnpm.io, nodejs.org/api (đọc 2026-11-27) |
| P | Chỉ thị của PO trong các phiên giao việc FE-01 (M0 và triển khai, 2026-11-27) |

## 1. Mục tiêu

Khởi tạo ứng dụng Next.js App Router cho website với công cụ lint, typecheck, build và test chạy được trên một ứng dụng rỗng, theo cấu trúc thư mục của kiến trúc client. Nền tảng này là điều kiện để các task sau (FE-02 trở đi) xây tính năng mà không phải quyết định lại công cụ. [S05 FE-01, S12]

FE-01 **không** có giá trị nghiệp vụ trực tiếp với khách. Giá trị là: lặp lại được, an toàn bí mật, và đã kiểm chứng ranh giới server/client trước khi có mã tính năng.

## 2. Yêu cầu

### 2.1 Yêu cầu từ Issue #2

| ID | Yêu cầu | Nguồn | Trạng thái |
| --- | --- | --- | --- |
| R-01 | Next.js App Router | S01, S14 mục 1, S12 | ĐÃ DUYỆT |
| R-02 | TypeScript `strict` | S14 mục 1, S12; mức `strict` ở S07 | ĐÃ DUYỆT (TypeScript); `strict` TÀI LIỆU ĐỀ XUẤT |
| R-03 | Tailwind CSS | S01, S14 mục 1, S12 | ĐÃ DUYỆT |
| R-04 | ESLint, cấm `any` | S12, S07 | TÀI LIỆU ĐỀ XUẤT |
| R-05 | Công cụ test unit/component và E2E | S12, S07, S09 | TÀI LIỆU ĐỀ XUẤT; công cụ cụ thể UNRESOLVED (xem 06 Q-03) |
| R-06 | Cấu trúc thư mục theo kiến trúc client; chỉ tạo thư mục khi có mã | S12, S06 | TÀI LIỆU ĐỀ XUẤT |
| R-07 | `.env.example` chỉ chứa tên biến thật | S12 | TÀI LIỆU ĐỀ XUẤT |
| R-08 | Schema cấu hình khởi động: PMS origin, canonical origin, allowlist host/origin, nguồn ảnh; báo lỗi theo tên biến, không lộ giá trị | S12, S08, S10 | TÀI LIỆU ĐỀ XUẤT |
| R-09 | `README` với lệnh thật | S12 | TÀI LIỆU ĐỀ XUẤT |
| R-10 | Chọn thư viện schema runtime, ghi nhu cầu theo "Giữ triển khai gọn" | S12, S07 | UNRESOLVED (lựa chọn chờ PO, xem 02 mục 3) |
| R-11 | Cập nhật `environment-variables.md` và `test-strategy.md` bằng lệnh và biến thật | S12 | TÀI LIỆU ĐỀ XUẤT |
| R-12 | Không có `NEXT_PUBLIC_*` chứa bí mật | S12, S10 | TÀI LIỆU ĐỀ XUẤT |

### 2.2 Yêu cầu từ baseline và chỉ thị PO (không mở lại)

| ID | Yêu cầu | Nguồn | Trạng thái |
| --- | --- | --- | --- |
| R-20 | Server Components mặc định; Client Components chỉ cho phần tương tác | S01, S07, P | ĐÃ DUYỆT |
| R-21 | Adapter PMS và cấu hình bí mật chỉ chạy phía server (`server-only`); xác thực service | S01, S11 (ADR 008), P | ĐÃ DUYỆT |
| R-22 | Runtime SSR; không static export | S05 FE-11, P | ĐÃ DUYỆT (SSR); chi tiết triển khai thuộc FE-11 |
| R-23 | Dữ liệu giao dịch `no-store` | S01, S06, S11 (ADR 008), P | ĐÃ DUYỆT |
| R-24 | Docker và Caddy; một instance cho một khách sạn | S14 mục 1, S11 (ADR 001), P | ĐÃ DUYỆT; triển khai thuộc FE-11 |
| R-25 | Template Modern Tropical – Bright & Fresh; không implement UI khi mockup chưa duyệt | S11 (ADR 012), P | ĐÃ DUYỆT |
| R-26 | Không PII, bí mật trong URL, log, bundle | S01, S10 | ĐÃ DUYỆT |
| R-27 | Chỉ phát triển trên `develop`; không tự commit, push, PR | S02, [workflow.md](../../development/workflow.md), P | ĐÃ DUYỆT |
| R-28 | Đặt cọc chuyển khoản thuộc phạm vi V2A qua BE-17; không đề xuất gỡ | P | ĐÃ DUYỆT (Q-02 của chuẩn bị frontend đã giải quyết) |

### 2.3 Yêu cầu bổ sung do M0 đề xuất

| ID | Yêu cầu | Lý do | Trạng thái |
| --- | --- | --- | --- |
| R-30 | Cấu hình được kiểm tra khi server khởi động và ứng dụng không phục vụ nếu sai | Sai cấu hình là lỗi vận hành nghiêm trọng; phù hợp cách PMS làm với khóa dịch vụ ([S15](#quy-ước-nguồn-và-trạng-thái) mục 2 dòng `PMS_PUBLIC_SERVICE_KEY`) | ĐỀ XUẤT M0 |
| R-31 | Ranh giới server/client được bảo đảm bằng build (`server-only`) và có test âm | Nguyên tắc ranh giới đã duyệt (R-21) cần cơ chế thực thi, chứ không chỉ quy ước | ĐỀ XUẤT M0 |
| R-32 | Phiên bản Node, trình quản lý gói và dependency được khóa; cài đặt tái lập được | AC "xanh trên app rỗng" cần môi trường lặp lại | ĐỀ XUẤT M0 |
| R-33 | Mọi dependency có ghi nhu cầu, phiên bản và bằng chứng tương thích | S07 "Giữ triển khai gọn" yêu cầu ghi nhu cầu | TÀI LIỆU ĐỀ XUẤT |
| R-34 | Test E2E chạy trên bản build production, trên Chromium và WebKit | S07, S09 (Chromium + WebKit); Playwright guide của Next.js khuyên chạy trên production code | TÀI LIỆU ĐỀ XUẤT |

## 3. Phạm vi

**Trong phạm vi** (chi tiết kỹ thuật ở 02, chia việc ở 05):

1. Khởi tạo Next.js App Router, TypeScript `strict`, Tailwind CSS.
2. Cấu hình ESLint, Prettier, trình quản lý gói và lockfile.
3. Cấu trúc thư mục chỉ gồm những gì có mã.
4. Cấu hình môi trường: schema, kiểm tra khi khởi động, module cấu hình `server-only`, `.env.example`, `.gitignore`.
5. Vỏ ứng dụng tối thiểu (root layout và một trang giữ chỗ không có nội dung sản phẩm) để kiểm chứng nền tảng.
6. Hạ tầng test unit/component và E2E, kèm test kiểm chứng nền tảng.
7. Script `lint`, `typecheck`, `build`, `test`, `test:e2e` và README.
8. Cập nhật `environment-variables.md`, `test-strategy.md` và bổ sung hướng dẫn phát triển.

**Ngoài phạm vi** (thuộc Issue khác đã đăng ký):

| Hạng mục | Thuộc |
| --- | --- |
| UI sản xuất Modern Tropical, token theme, font, registry template | FE-03 (#4) |
| Trang chủ, SEO, sitemap, robots | FE-04 (#5) |
| Catalog, chi tiết phòng, gallery, chính sách, ảnh qua proxy | FE-05 (#6) |
| Adapter PMS, schema runtime của hợp đồng, fixture, mock server | FE-02 (#3) |
| Booking Engine, review, submit | FE-06, FE-07 (#7, #8) |
| Manage Booking | FE-08 (#9) |
| Giao diện đặt cọc (PAY-F1, PAY-F2) | #13, #14 |
| Header an toàn, kiểm tra origin, giới hạn body | FE-09 (#10) |
| Bộ test E2E nghiệp vụ, accessibility, bằng chứng | FE-10 (#11) |
| Dockerfile, Caddy, staging, rollback | FE-11 (#12) |
| i18n: chỉ khi PO xác nhận (06 Q-01); khi đó thuộc nhóm FE-01 hoặc FE-03 theo quyết định | UNRESOLVED |
| Sửa mockup, hợp đồng canonical, backend, GitHub Issue | Không thuộc FE-01 |

Không tạo component, trang hoặc thư mục giữ chỗ không cần thiết. Không có `lib/pms`, `features/`, `templates/`, `components/ui/` cho tới khi có mã thật (S06, S12).

## 4. Tham chiếu GitHub

| Issue | Vai trò | Trạng thái (2026-11-27) |
| --- | --- | --- |
| `hotel-website#2` FE-01 | Task này | OPEN, không comment |
| `hotel-system#125` GOV-03 | Phụ thuộc duy nhất của FE-01 | **CLOSED** 2026-11-12. Comment đóng ghi: "FE-01 không có D-xx riêng … chỉ phụ thuộc GOV-03", mockup gate D-09 vẫn áp dụng cho giao diện. Bằng chứng mở khóa FE-01: S13 |
| `hotel-system#30` | Epic | OPEN |
| `hotel-website#3` FE-02 | Task kế tiếp. D-01 và D-06 phải xử lý trước khi nghiệm thu FE-02 | OPEN |
| `hotel-website#1` GOV-05 | Đối chiếu mockup. FE-01 không phụ thuộc | OPEN |

## 5. Tiêu chí nghiệm thu

### 5.1 Từ Issue #2 (nguyên văn nội dung, S12)

| ID | Tiêu chí |
| --- | --- |
| AC-1 | `lint`, `typecheck`, `build`, `test` chạy xanh trên app rỗng |
| AC-2 | Cập nhật `environment-variables.md` và `test-strategy.md` bằng lệnh và biến thật |
| AC-3 | Không có `NEXT_PUBLIC_*` chứa bí mật |

### 5.2 Bổ sung do M0 đề xuất (ĐỀ XUẤT M0, cần PO duyệt)

Các tiêu chí này làm AC của Issue kiểm chứng được. Không mở rộng phạm vi nghiệp vụ.

| ID | Tiêu chí | Truy về |
| --- | --- | --- |
| AC-4 | Khởi động server hoặc build với cấu hình sai hay thiếu thì thất bại, thông báo nêu **tên biến** và quy tắc, không chứa giá trị | R-08, R-30 |
| AC-5 | Import module cấu hình server từ một Client Component làm `next build` thất bại (test âm) | R-21, R-31 |
| AC-6 | Bản build production không chứa giá trị bí mật mẫu trong HTML, file tĩnh `.next/static` hay phản hồi | R-12, R-26 |
| AC-7 | `pnpm install --frozen-lockfile` trên Node đã khóa cho cùng cây phụ thuộc; lockfile được commit khi PO cho phép | R-32 |
| AC-8 | Phiên bản cài đặt trùng bảng đã duyệt ở 02 mục 3 | R-33 |
| AC-9 | Không có dependency ngoài bảng đã duyệt | R-33 |
| AC-10 | Smoke E2E chạy xanh trên Chromium và WebKit với bản build production | R-34 |
| AC-11 | `.gitignore` loại `.env*` (trừ `.env.example`), `node_modules`, `.next`, báo cáo test | S08 (cảnh báo `.env`), R-26 |
| AC-12 | README ghi lệnh thật, đã chạy được | R-09 |
| AC-13 | Không có mã adapter PMS, trang sản phẩm hay component Modern Tropical | Phạm vi |
| AC-14 | Cấu trúc thư mục không có thư mục rỗng hay file giữ chỗ ngoài danh sách ở 02 mục 6 | R-06 |

Chi tiết lệnh và kết quả mong đợi: [04](04-test-plan.md). **Ma trận AC đã thực thi: [04 mục 6.3](04-test-plan.md#63-ma-trận-ac).** Gán AC cho subtask: [05](05-tasks-and-readiness.md).

## 6. Điều kiện bắt đầu M1 (implement) — đã thỏa 2026-11-27

1. PO duyệt bộ M0 này và trả lời các câu hỏi chặn ở [06](06-reconciliation-and-open-questions.md): Q-01 (i18n), Q-02 (Node), Q-03 (ma trận công nghệ), Q-04 (`cacheComponents`), Q-05 (tên biến).
2. Máy phát triển và CI dùng Node đúng phiên bản khóa. Máy hiện tại chạy Node `v22.19.0`, thấp hơn mức `jsdom` yêu cầu, xem 02 mục 4.
3. Codex review độc lập bộ tài liệu này (workflow, bước 7).
