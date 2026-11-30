# Frontend — Baseline đã duyệt (Issue #30 / PMS-0034, V2A)

**Ngày lập:** 2026-11-27 · **Người lập:** Claude Code (theo chỉ thị của chủ repo) · **Trạng thái:** tổng hợp đã được PO chấp nhận. **FE-01 đã được PO nghiệm thu (2026-11-27).** **Cập nhật 2026-11-27 sau FE-01:** mục 2 và 7 phản ánh quyết định PO và triển khai nền tảng; các mục còn lại là hiện trạng lúc lập (trước FE-01).
**Repo:** `hotel-website`, branch `develop`, HEAD `d485a45`. Cây làm việc có thay đổi chưa commit của phiên khác (hợp đồng BE-19, 13 ảnh mockup) và được giữ nguyên.
**Đối chiếu chỉ đọc:** `hotel-system`, branch `develop-v2`, HEAD `6510031f`.
**Phạm vi:** chỉ tổng hợp và đối chiếu. Không chọn công nghệ thay thế, không cài hay đổi dependency, không sửa hợp đồng API.

> **Mọi task frontend của Issue #30 phải dẫn tới tài liệu này** và tới [lộ trình triển khai](01-implementation-roadmap.md). Tài liệu này không thay thế đặc tả; khi hai nơi khác nhau, đặc tả và ADR là nguồn gốc.

> **Cập nhật sau FE-01 (2026-11-27).** Repo nay **có** mã nền tảng: `package.json`, `pnpm-lock.yaml`, `src/`, Next.js 16.4.6, React 19.3.1, TypeScript 6.0.3, Tailwind 4.3.5, `next-intl` 4.16.2, Zod 4.6.7, Vitest 5.1.2, Playwright 1.65.1, Node 24.22.3, pnpm 12.23.0 (bảng đầy đủ: [FE-01/02 mục 11](../FE-01/02-technical-design.md#11-kết-quả-triển-khai-và-sai-khác-so-với-m0)). Chưa có tính năng sản phẩm. Các câu hỏi Q-01 (i18n), Q-02 (đặt cọc) và Q-06 (công nghệ) của baseline này đã được PO quyết định (xem bảng cuối mục 7); Q-03, Q-04, Q-05 (mockup) vẫn mở. D-02 (i18n) đã được quyết định; D-18 (Node cục bộ) đã xử lý. Các sai lệch hợp đồng D-01 và D-06 vẫn mở và thuộc GOV-04.

> **Cập nhật sau GOV-04 (2026-11-27, `hotel-system#126`).** Hợp đồng canonical đã được đối chiếu với backend đã nghiệm thu: **D-01** (đặt cọc BE-17) và **D-06** (`website-content`) đã xử lý ở schema, fixture, manifest và negative control; D-14 (README) đã cập nhật; D-15 đã xử lý ở website (thay đổi BE-19 ở `89c421c`, thay đổi GOV-04 ở `a58fc63`; bản sao ở `hotel-system` còn chưa commit). **GOV-04 đã được PO nghiệm thu (2026-11-27).** FE-02: M0 đã soạn, [`docs/specs/FE-02/`](../FE-02/01-business-spec.md), đã được nghiệm thu; xem cập nhật sau FE-02 ngay dưới. Chi tiết: [`docs/specs/GOV-04/`](../GOV-04/01-reconciliation-report.md). Các mục khác của tài liệu giữ hiện trạng lúc lập.

> **Cập nhật sau FE-02 (2026-11-27).** FE-02 **đã được PO nghiệm thu chính thức** (review Codex APPROVE; hai điểm MINOR hoãn sang FE-09, FE-10), chưa commit: `src/lib/pms` (server-only), 14 operation, mock server, test. PO duyệt thêm `ajv` 8.20.0 (runtime) và `json-schema-to-typescript` 16.0.0 (dev), và chốt timeout, cache `ETag` không bản cũ, chuyển tiếp địa chỉ khách tin cậy, idempotency ([FE-02/01 mục 3](../FE-02/01-business-spec.md#3-quyết-định-po-đã-chốt-2026-11-27)). Còn mở: OPS-2 trên staging (chặn phát hành), trang preview chưa có chủ. GOV-05: [hồ sơ chuẩn bị duyệt](../GOV-05/05-approval-and-fe03-readiness.md), chưa mockup nào được duyệt.

> **Cập nhật sau Cổng 1 và FE-03 (2026-11-27).** Baseline hiện hành cho UI, thay các dòng tương ứng bên dưới:
> - **Mockup:** đúng [12 ảnh `-approved`](../../designs/README.md#thiết-kế-được-duyệt) là thiết kế được duyệt; ảnh chi tiết đặt phòng là bản nháp, không dùng. Chỉ PO duyệt thiết kế mới và sai khác đáng kể; sáu cổng theo [ADR 019](../../decisions/019-website-visual-baseline-and-staged-mockup-gates.md). Cổng 1 đã chấp nhận ([bản ghi](../GOV-05/07-gate-1-acceptance-record.md)); cổng 2–6 chưa.
> - **Kiểm tra trực quan** bắt buộc cho mọi task UI; ảnh chụp chỉ dùng tạm, không lưu trong repo ([quy tắc frontend](../../coding-rules/frontend.md#độ-trung-thực-với-mockup-bắt-buộc)).
> - **Công nghệ:** UI tự viết, Tailwind 4, `next/font/local` (phông đóng gói; từ ADR 021 chỉ Reddit Sans), icon `lucide-react` 1.81.0.
> - **FE-03** (`hotel-website#4`): đã triển khai cục bộ, chưa commit, **READY WITH CONDITIONS**, chờ PO duyệt thiết kế của các trạng thái không có mockup và nghiệm thu ([FE-03/05](../FE-03/05-tasks-and-readiness.md)).

> **Cập nhật FE-04 (2026-11-29).** Chữ: một phông Reddit Sans (phông thanh menu) cho toàn template, không serif, kể cả khi mockup vẽ serif ([ADR 021](../../decisions/021-single-menu-font.md)). Mép ảnh giữ nguyên bản, không thêm hiệu ứng làm mềm giữa các mục. Banner trang chủ ([ADR 022](../../decisions/022-homepage-banner-header-and-overlay.md)): header gradient kem 14%, lớp tối cục bộ sau chữ, bậc cỡ tiêu đề dài; tương phản header chưa đạt AA ở một số mục (backlog).

> **Cập nhật 2026-11-29, nghiệm thu UI-01…UI-03 và nhóm GN.** PO đã nghiệm thu UI-01, UI-02, UI-03 và chỉnh sửa PMS Admin, bỏ qua Codex review cho đợt đó; PMS đã deploy Staging, Website Settings đã cấu hình và xuất bản. Nội dung công bố song ngữ theo [ADR 023](../../decisions/023-bilingual-published-content.md) (thay phần "nguyên văn" của Q-01); phông viết tay chỉ cho Slogan theo [ADR 024](../../decisions/024-hero-slogan-script-font.md); quy tắc điều hướng của nhóm GN (FE-05) đã được chấp nhận.

> **Cập nhật 2026-11-29, chuẩn banner ảnh** ([ADR 027](../../decisions/027-photo-banner-standard.md)): chữ giới thiệu trên banner dùng phông viết tay với bảng cỡ mới; header trong suốt trên ảnh ở mọi trang có banner; trang con chung chiều cao theo Thư viện ảnh; banner trang chủ thấp hơn, một lớp tối nhẹ, chữ trên ảnh trang chủ chưa đạt AA ở vùng sáng. **PO đã nghiệm thu ngày 2026-11-30**; mục chưa đạt AA thuộc [backlog FE-10](01-implementation-roadmap.md#22-backlog-fe-10-tương-phản-và-khả-năng-tiếp-cận). Thay các câu về phông chỉ cho Slogan, bậc cỡ tiêu đề và lớp tối cục bộ ở trên.

## 1. Tình trạng repo (bằng chứng) — lúc lập baseline, trước FE-01

| Hạng mục | Kết quả |
| --- | --- |
| Mã ứng dụng | **Không có.** Không có `src/`, `package.json`, lockfile, `tsconfig`, cấu hình build hay test. Cây repo chỉ gồm `docs/`, `.claude/`, `.agents/`, `AGENTS.md`, `CLAUDE.md` và `README.md` (một dòng) |
| Lịch sử | 3 commit: `1cd7827` first commit, `8b35b58` doc for client, `d485a45` hợp đồng public API v1 (BE-08) |
| Đồng bộ với `origin/develop` | Local trước 1 commit (`0` phía sau, `1` phía trước) |
| Thay đổi chưa commit | 8 file hợp đồng `public-api-v1` (thay đổi BE-19, 2026-11-26), 5 fixture `manage-detail.*` mới, 13 ảnh trong `docs/designs/mockups/` |

Hệ quả: **không có phiên bản thật của bất kỳ công nghệ nào**. Cột "Thực tế" ở mục 2 đều là "chưa có".

## 2. Baseline công nghệ

Nhãn duyệt: **Đã duyệt** = có trong đặc tả client (`Business scope approved`, 2026-11-10), ADR "Đã chốt", hoặc AGENTS.md. **Đề xuất** = tài liệu tự ghi là đề xuất (`frontend.md`, `client-architecture.md`, implementation plan). **Chưa quyết định** = không tài liệu nào chốt. Không mục nào ở đây dựa trên việc "đã được cài", vì chưa có gì được cài.

| Hạng mục | Quyết định | Thực tế | Phiên bản | Nguồn | Trạng thái | Sai lệch |
| --- | --- | --- | --- | --- | --- | --- |
| Framework | Next.js App Router | Chưa có | Chưa chốt | [client-specs §1](../client-specs.md#1-mục-tiêu-và-phạm-vi), [AGENTS.md](../../../AGENTS.md), [frontend.md](../../coding-rules/frontend.md) | **Đã duyệt** (framework). Phiên bản **chưa quyết định**: kiến trúc ghi "chọn khi khởi tạo ứng dụng" | Không |
| Ngôn ngữ | TypeScript `strict`, cấm `any` | Chưa có | Chưa chốt | client-specs §1, frontend.md ("TypeScript và schema API"), FE-01 (#2) | **Đã duyệt** (TS). Mức `strict` và cấm `any` ở `frontend.md` tự ghi **đề xuất** | Không |
| Runtime | Node, SSR + Route Handler, **không static export** | Chưa có | Chưa chốt | [FE-11 trong plan](../../development/issue-30-implementation-plan.md), Issue #12 | **Đề xuất** | Phiên bản Node chưa chốt ở đâu |
| Thư viện UI (component) | Không có quyết định. Chỉ có thư mục `components/ui/` dùng chung | Chưa có | — | [client-architecture](../../coding-rules/client-architecture.md) | **Chưa quyết định** | Không tài liệu nào chọn thư viện component, headless hay icon set |
| Styling | Tailwind CSS, mobile-first, token ngữ nghĩa theo theme | Chưa có | Chưa chốt (v3 hay v4 chưa ghi) | client-specs §1, frontend.md ("Tailwind CSS, responsive…") | **Đã duyệt** (Tailwind). Quy ước token ở frontend.md là **đề xuất** | Không |
| Template | Modern Tropical – Bright & Fresh; registry mã template → module tĩnh | Chưa có | — | [ADR 012](../../decisions/012-mockup-gate.md), [ADR 002](../../decisions/002-shared-booking-engine.md), client-specs §3.2 | **Đã duyệt** | Không |
| Routing / cấu trúc | `app/` (route, layout, metadata) · `features/` · `templates/` · `components/ui/` · `lib/pms/` | Chưa có | — | client-architecture "Cấu trúc source dự kiến" | **Đề xuất** ("đề xuất kỹ thuật cho V2A") | Cây dự kiến có `rooms/`, `gallery/`, `booking/`, `manage-booking/` nhưng **thiếu** các trang trong mockup: About, Location, Contact, My Booking (xem roadmap §2) |
| State | Không có thư viện. Quy tắc: state ở component/feature sở hữu; một nguồn cho tiêu chí tìm phòng; hủy/bỏ qua phản hồi cũ | Chưa có | — | frontend.md "Giữ triển khai gọn", "Trạng thái giao diện" | **Chưa quyết định** thư viện (quy tắc là **đề xuất**) | Không |
| Form và validation | Validate ở form (UX) và ở Route Handler, validate response PMS bằng **schema runtime**, kể cả payload lỗi | Chưa có | — | frontend.md; FE-01 "Chọn thư viện schema runtime với ghi chú nhu cầu" | **Đề xuất** nguyên tắc. Thư viện form và schema runtime **chưa quyết định** (FE-01 giao việc chọn) | Không |
| API client | `lib/pms/` server-only: HTTP client, timeout có hủy, adapter theo khả năng. Server Component gọi trực tiếp, trình duyệt qua Route Handler cùng origin. Xác thực service-to-service, header `X-PMS-Service-Key` | Chưa có | — | [ADR 008](../../decisions/008-public-api-security.md), [ADR 003](../../decisions/003-pms-booking-authority.md), `PMS-0034-public-api-contract.md` mục 1 | **Đã duyệt** (ADR 008 "Đã chốt"). Chi tiết adapter là **đề xuất** | Không |
| Ảnh phòng | Qua Route Handler `/media/room-types/{slug}/{imageId}?v={contentVersion}`, `next/image` allowlist origin của website | Chưa có | — | Hợp đồng mục 3.2, Issue #6 (FE-05) cập nhật Round 3 | **Đề xuất** theo hợp đồng | Không |
| Cache | Nội dung công bố: cache có điều kiện (`ETag`). Tồn, quote, submit, kết quả, manage: `no-store` | Chưa có | — | client-architecture, [ADR 008](../../decisions/008-public-api-security.md), hợp đồng mục 3.3 | **Đã duyệt** nguyên tắc | Không |
| i18n | **Mâu thuẫn**, xem D-02 ở mục 6 | Chưa có | — | client-specs §9; mockup (EN/VI); Issue #13, #14; `PMS-0034-manual-bank-transfer-payment-policy.md` | **Chưa quyết định** | **Có** |
| Test | Unit (schema, lỗi, định dạng), component (form, bàn phím), E2E (luồng booking), responsive 320/390/768/1440, Chromium + WebKit, accessibility | Chưa có | — | frontend.md "Kiểm tra khi thay đổi mã", [test-strategy](../../testing/test-strategy.md), FE-10 (#11) | **Đề xuất** ("áp dụng khi ứng dụng được khởi tạo"). **Công cụ test chưa quyết định** (kể cả Playwright cho website) | Playwright chỉ được nêu cho PMS Admin trong plan, không có quyết định cho website |
| Lint | ESLint, `@typescript-eslint/no-explicit-any` | Chưa có | — | frontend.md, FE-01 | **Đề xuất** | Không |
| Build và triển khai | Docker, Caddy, HTTPS, canonical, staging cô lập, một instance/khách sạn | Chưa có | — | client-specs §1, §9; [ADR 001](../../decisions/001-one-hotel-per-instance.md); Issue #12 (FE-11) | **Đã duyệt** (hai repo độc lập, Docker/Caddy, một instance/khách sạn). Chi tiết vận hành **đề xuất** | Không |
| Quy ước code | PascalCase component, kebab-case thư mục nghiệp vụ, DTO/view model có tên rõ, union phân biệt kết quả booking | Chưa có | — | frontend.md | **Đề xuất** | Không |
| Quy trình | Chỉ `develop`; không tự commit, push, PR; Codex review độc lập | — | — | [workflow.md](../../development/workflow.md), [CLAUDE.md](../../../CLAUDE.md) | **Đã duyệt** (chỉ thị chủ repo 2026-11-11) | Không |

**Kết luận mục 2:** chỉ có framework, ngôn ngữ, Tailwind, template, ranh giới server/adapter và nguyên tắc cache là quyết định thật sự. Phiên bản, thư viện UI, form, schema runtime, state, i18n, công cụ test và package manager **chưa được quyết định**. Đây là nội dung công việc của FE-01 (xem roadmap), không phải việc để tự chọn ở lượt chuẩn bị này.

## 3. Quyết định kiến trúc đã duyệt ảnh hưởng frontend

Nguồn: [`docs/decisions/`](../../decisions/). "Đã chốt" theo chính ADR.

| ADR | Quyết định | Tác động lên frontend |
| --- | --- | --- |
| 001 | Một khách sạn cho mỗi instance, không multi-tenant | Một PMS origin, một canonical origin; host chỉ để đối chiếu allowlist |
| 002 | Booking Engine dùng chung, template chỉ bố cục và theme | Một luồng trong `features/booking` cho mọi template |
| 003 | PMS quyết định giá, tồn, chế độ, kết quả | Không tự tính giá hay suy ra tồn; chỉ hiển thị dữ liệu PMS |
| 004 | Booking Request có trạng thái riêng `PENDING_APPROVAL`, `REJECTED`, `EXPIRED`; không giữ tồn; hết hạn 24 giờ | UI phải nói phòng chưa được đảm bảo; `EXPIRED` khác `REJECTED` |
| 005, 017 | Snapshot giá theo đêm; chế độ `DAILY` cho đặt phòng công khai; giá trung bình không tồn tại | Hiển thị giá từng đêm từ `nightlyBreakdown`; không có "giá/đêm" suy ra |
| 006 | Sức chứa công khai tính `adults + children` | Form tìm phòng nhập hai trường; PMS kiểm tra |
| 007 | Gán phòng vật lý lúc xác nhận (Instant) hoặc lúc duyệt (Request) | Không có chọn phòng vật lý |
| 008 | Next.js gọi PMS qua client server-side, xác thực service-to-service | Khóa service không bao giờ tới trình duyệt |
| 009 | Quy tắc thời gian theo `hotel_setting.time_zone` | Ngày lưu trú, hạn hủy, hạn Request theo giờ khách sạn, không theo trình duyệt |
| 011 | Outbox email trong PMS | Website không gửi email |
| 012 | Modern Tropical là template V2A; **không implement UI khi mockup chưa duyệt** | Cổng mockup cho mọi task UI |
| 013 | Chỉ ADMIN/MANAGER duyệt Request qua permission riêng | Không có UI duyệt trên website |
| 014 | Giá Request được bảo đảm từ lúc gửi | Hiển thị giá khách đã chấp nhận |
| 016 | Booking legacy (V1) không tự hủy qua website | Hiển thị hướng dẫn liên hệ khách sạn |
| 018 | PO-Q3…Q10: mã tham chiếu công khai riêng, `public_reference`; mã một mình không đủ quyền; Request chờ duyệt không tự hủy; chính sách hủy là snapshot đã chấp nhận | Manage Booking luôn qua email, token một lần, phiên ngắn; không có nút hủy cho `PENDING_APPROVAL`, `REJECTED`, `EXPIRED` |

Ghi chú: ADR 010 xác nhận Issue #30 là Epic và đặt đặc tả PMS-0034 ở `hotel-system/docs/specs/`. ADR 015 (gia hạn, đổi ngày) và ADR 011 không có tác động UI trong V2A.

## 4. Quy tắc nghiệp vụ V2A áp dụng cho UI (không đổi)

Nguồn: [client-specs](../client-specs.md), ADR trên. Tóm tắt, không thay thế đặc tả.

- Hai chế độ Instant và Request; kết quả chỉ hiển thị `Confirmed` khi PMS xác nhận. `POST /bookings` trả `201` cho cả hai `outcome`, UI phân nhánh theo `outcome`.
- Một reservation chứa nhiều Room Type, mỗi loại một quantity, cùng kỳ lưu trú. Không thanh toán online, không thu dữ liệu thẻ, không tài khoản khách.
- Quote có hạn và gắn basket, occupancy, chế độ, revision chính sách hủy. Submit gửi `quoteId`, trường khách và `acceptedCancellationPolicyRevision`. Lỗi `PRICE_CHANGED`, `MODE_CHANGED`, `POLICY_CHANGED`, `SOLD_OUT` buộc khách xác nhận lại. Kết quả chưa rõ đối soát bằng `GET /bookings/reconcile`.
- Manage Booking: tra cứu luôn trả `202 ACCEPTED` trung tính, email chứa liên kết một lần, trao đổi lấy phiên (`X-Manage-Session`), mọi lỗi token là `410 MANAGE_TOKEN_INVALID`. Chỉ hủy khi `cancellation.available`.
- Không PII trong URL, log, analytics, `localStorage`, cache chia sẻ.

## 5. Cổng phê duyệt hiện hành

1. **Mockup** (ADR 012): chưa có bản ghi duyệt nào hợp lệ cho từng màn hình, xem roadmap §2.
2. **Hợp đồng trước, mã sau**: hợp đồng canonical từng thiếu phần BE-17 và `website-content` (roadmap §3); **đã bổ sung ở GOV-04, PO nghiệm thu 2026-11-27**, xem roadmap §10.
3. **Quy trình Git** theo [workflow.md](../../development/workflow.md).

## 6. Sai lệch đã xác nhận

| ID | Sai lệch | Bằng chứng | Hệ quả |
| --- | --- | --- | --- |
| D-01 | Hợp đồng canonical **thiếu phần đặt cọc của BE-17**. PMS đã triển khai `quote.deposit`, `acceptedDepositPolicyRevision` (bắt buộc ở submit theo spec BE-17), `DEPOSIT_POLICY_CHANGED`, `deposit` trong response đặt phòng. Canonical: `quote-response` chỉ có `quote`, `booking-submit-request` không có `acceptedDepositPolicyRevision`, `error-envelope` không có `DEPOSIT_POLICY_CHANGED` | `PublicBookingSubmitRequest.java`, `PublicQuoteResponse.java`, `docs/specs/BE-17/03-api.md`, schema canonical | Mock và adapter dựng từ canonical sẽ lệch PMS thật: submit thật sẽ bị từ chối `400` nếu spec BE-17 đúng. Chặn FE-02 và FE-07 **Cập nhật 2026-11-27 (GOV-04): đã xử lý ở hợp đồng canonical, PO đã nghiệm thu; xem [GOV-04/02](../GOV-04/02-discrepancy-resolution.md).** |
| D-02 | **Ngôn ngữ**: mockup có chuyển EN/VI; Issue #13 và #14 và đặc tả thanh toán PMS yêu cầu "VI/EN"; nhưng client-specs §9 ghi "không tự giả định ngôn ngữ", `site-config` không có trường locale, và không có quyết định i18n nào (thư viện, định tuyến theo locale, nguồn bản dịch cho nội dung PMS) | client-specs §9, `site-config.schema.json`, mockup, Issue #13/#14 | Cần quyết định PO trước FE-01/FE-03 (Q-01) |
| D-03 | **Tên khái niệm thanh toán lệch**: Issue #14 (PAY-F2) dùng `detail.payment`; Issue #13 dùng `acceptedPaymentPolicyRevision`, `PAYMENT_POLICY_CHANGED`, `PAYMENT_ACCOUNT_NOT_CONFIGURED`. PMS thực tế và canonical (BE-19) dùng `deposit`, `acceptedDepositPolicyRevision`, `DEPOSIT_POLICY_CHANGED`, `DEPOSIT_ACCOUNT_NOT_CONFIGURED` | Issue #13, #14; BE-17 `03-api.md`; `manage-detail-response.schema.json` | Issue PAY-F1/F2 mô tả hợp đồng không còn đúng |
| D-04 | **Trạng thái PAY-F1/F2**: ghi "ĐỀ XUẤT, chưa được phép implement" (2026-11-11), nhưng BE-17 (đóng 2026-11-26) đã triển khai đặt cọc chuyển khoản trong quote/submit/manage | Issue #13, #14; `docs/specs/BE-17/06-…md` mục "Đã triển khai" | Phạm vi đặt cọc đã vào backend; Issue frontend chưa đồng bộ |
| D-05 | **client-specs lệch với đặt cọc**: đặc tả ghi "Không thanh toán online; không thu thẻ; không phí hủy/hoàn tiền tự động" (vẫn đúng) nhưng không nêu đặt cọc chuyển khoản thủ công, hướng dẫn chuyển khoản, trạng thái cọc trong Manage Booking | [client-specs](../client-specs.md) §2, §8; `PMS-0034-manual-bank-transfer-payment-policy.md` | Đặc tả client cần cập nhật theo quyết định PO về đặt cọc (Q-02). Không tự sửa ở lượt này |
| D-06 | **`website-content` thiếu schema và fixture** trong hợp đồng canonical. Endpoint đã triển khai (BE-05): `GET /website-content`, `GET /website-content/preview`. Hợp đồng PMS ghi schema/fixture thuộc repo này nhưng "chưa được thêm" | `PublicWebsiteContentController.java`, `PMS-0034-public-api-contract.md` mục 3.3 | Trang chủ, About, Location, Privacy/Terms không có hợp đồng máy đọc. Chặn FE-04 và FE-05 **Cập nhật 2026-11-27 (GOV-04): đã xử lý ở hợp đồng canonical, PO đã nghiệm thu; xem [GOV-04/02](../GOV-04/02-discrepancy-resolution.md).** |
| D-07 | **Mockup dùng dữ liệu không có nguồn trong hợp đồng**: giá "From … / night" ở Room Catalog và trang chủ, diện tích m², loại giường, hướng nhìn, bộ lọc Room Type/giá/tiện nghi, sắp xếp, danh mục ảnh Gallery, điểm tham quan và đường đi ở Location, form Contact "Send Inquiry", mạng xã hội, ảnh logo | Mockup đối chiếu `room-type-list`, `room-type-detail`, `site-config`, `website-content` | Xem roadmap §2: chi tiết theo từng màn hình |
| D-08 | **Mockup My Booking mâu thuẫn quy tắc đã duyệt**: danh sách nhiều booking với tab trạng thái, hiển thị chi tiết ngay sau khi nhập mã + email, nút Change Request, Cancel Request và Add to Calendar. ADR 018, PO-Q8: không hủy `PENDING_APPROVAL`, tra cứu phải trung tính và qua email + token | Mockup `my-booking-*`; ADR 018 | Cần mockup thay thế theo luồng đã duyệt (Q-04) |
| D-09 | **Trạng thái duyệt mockup không có bản ghi**: 12 ảnh tên `-approved`, 1 ảnh `-draft`; không ghi nhận duyệt ở Issue #1 (GOV-05, vẫn OPEN, không comment), không ở `mockup-requirements-issue-30.md`. 13 ảnh chưa commit. Tên file không theo quy ước `designs/README.md` (thiếu viewport và phiên bản `v0X`) | Issue #1; `git status`; `designs/README.md` | Cần PO xác nhận duyệt (Q-03) |
| D-10 | **Mockup chỉ có một viewport** (khoảng desktop); thiếu mobile 390 và tablet 768 mà `mockup-requirements-issue-30.md` yêu cầu | Ảnh mockup | AC-21 (responsive) không có chuẩn đối chiếu |
| D-11 | **Đặc tả mockup lệch phạm vi**: "Cancel or modify your booking" ở bước Booking Information. V2A không có sửa booking | Mockup `booking-information`; client-specs §1 | Sửa chữ trên mockup, không tự đổi |
| D-12 | **Mã tham chiếu trong mockup** (`BK-20260920-001`) khác hợp đồng: `reservationReference` là Crockford base32 10 ký tự (`7K3M9Q2XDA`) | Mockup; `common.schema.json`; ADR 018 PO-Q6 | Đổi dữ liệu mẫu; ảnh hưởng placeholder và validation |
| D-13 | **Trạng thái Issue backend chưa đồng bộ với nghiệm thu**: chủ repo xác nhận BE-18, BE-19, BE-20 đã nghiệm thu, nhưng #145, #146, #147 vẫn OPEN trên GitHub, không comment nghiệm thu. #126 (GOV-04) và #124 (GOV-02) cũng OPEN | `gh issue view` | Không đổi quyết định; cần đồng bộ trạng thái phía PMS |
| D-14 | **README hợp đồng đã cũ**: ghi "Đề xuất, chờ Codex targeted re-review (Round 4, 2026-11-11)", trong khi sau đó đã có thay đổi BE-08 và BE-19 được PO duyệt | `public-api-v1/README.md` | Trạng thái hợp đồng khó đọc; chủ sở hữu hợp đồng (GOV-04) cập nhật **Cập nhật 2026-11-27 (GOV-04): đã xử lý ở hợp đồng canonical, PO đã nghiệm thu; xem [GOV-04/02](../GOV-04/02-discrepancy-resolution.md).** |
| D-15 | **Hợp đồng canonical chưa commit**: thay đổi BE-19 nằm trong cây làm việc của repo này; bản sao PMS (`canonical/`) đã trùng byte với cây làm việc nhưng ghi nguồn là commit `d485a45` cộng thay đổi chưa commit | PROVENANCE ở `hotel/src/test/resources/contracts/public-api-v1/README.md` | Quyết định commit thuộc PO; test drift của PMS phụ thuộc cây làm việc này **Cập nhật 2026-11-27: thay đổi BE-19 đã được commit (`89c421c`) và thay đổi GOV-04 đã được commit ở `a58fc63`; bản sao ở `hotel-system` còn chưa commit (xem [GOV-04/03 mục 7](../GOV-04/03-verification-and-readiness.md#7-nghiệm-thu-của-product-owner-2026-11-27)).** |
| D-16 | **Cây thư mục dự kiến thiếu route** cho About, Location, Contact, My Booking và trang chính sách | client-architecture; mockup | Cập nhật khi FE-03/FE-05 có mockup duyệt |

## 7. Quyết định thật sự cần PO

Không có mục nào dưới đây là quyết định đã duyệt.

| ID | Câu hỏi | Chặn |
| --- | --- | --- |
| Q-01 | **i18n**: website V2A hỗ trợ VI/EN hay một ngôn ngữ? Nếu hai ngôn ngữ: nguồn bản dịch nội dung (PMS chỉ có một bộ `website-content`), chuẩn định tuyến theo locale, ngôn ngữ mặc định, thư viện | FE-01, FE-03 |
| Q-02 | **Đặt cọc chuyển khoản trong V2A**: xác nhận BE-17 là phạm vi V2A và cập nhật đặc tả client; hợp nhất PAY-F1/F2 với thực tế `deposit` | FE-02, FE-07, FE-08, Issue #13/#14 |
| Q-03 | **Duyệt mockup**: xác nhận 12 ảnh `-approved` là bản đã duyệt cho GOV-05, và quy ước đặt tên | FE-03…FE-08 |
| Q-04 | **My Booking**: duyệt mockup thay thế phù hợp ADR 018 (tra cứu trung tính, chi tiết sau xác thực, không hủy Request) và bộ mockup còn thiếu (roadmap §2.2) | FE-08 |
| Q-05 | **Phần mockup không có dữ liệu** (D-07): bỏ khỏi V2A hay mở rộng PMS/hợp đồng. Không tự mở rộng phạm vi | FE-04, FE-05 |
| Q-06 | **Công nghệ chưa chọn** (mục 2): thư viện schema runtime, form, test, UI, package manager, phiên bản Next/React/Node/Tailwind. FE-01 giao việc chọn kèm ghi chú nhu cầu; cần PO duyệt lựa chọn đó | FE-01 |

### Quyết định của PO sau baseline (2026-11-27)

| Câu hỏi | Quyết định | Tài liệu |
| --- | --- | --- |
| Q-01 i18n | VI và EN, mặc định `vi`, `next-intl`, nội dung PMS nguyên văn | [FE-01/06 mục 0](../FE-01/06-reconciliation-and-open-questions.md#0-quyết-định-của-po-2026-11-27) |
| Q-02 đặt cọc | Thuộc phạm vi V2A qua BE-17 | Chỉ thị PO |
| Q-03 (duyệt mockup), Q-04 (My Booking), Q-05 (phần mockup không có dữ liệu) | **Vẫn mở**, thuộc GOV-05 và các task UI | Roadmap mục 2 |
| Q-06 công nghệ | Ma trận được duyệt (Node 24, pnpm, Zod, next-intl, Vitest, RTL, Playwright, ESLint, Prettier, custom UI); Lucide, React Hook Form, axe cho task sau | FE-01/02 |
| Q-07 (của FE-01) | Zod cho cấu hình; đánh giá `ajv` ở FE-02 | FE-01/06 |

### Nghiệm thu FE-01 (PO, 2026-11-27)

PO chấp nhận phiên bản đã cài, kiến trúc, nền VI/EN, cấu hình môi trường và `server-only`, và kết quả kiểm chứng của FE-01 (`docs/specs/FE-01/`). Các phiên bản ở bảng [FE-01/02 mục 11](../FE-01/02-technical-design.md#11-kết-quả-triển-khai-và-sai-khác-so-với-m0) là baseline hiện hành. **ESLint 9.39.5 đã EOL: nợ kỹ thuật được chấp nhận (FE-01/06, D-30), chưa giải quyết;** chỉ nâng khi hệ sinh thái hỗ trợ, không dùng override không được hỗ trợ. Linux và CI hoãn tới FE-10 và FE-11; bộ chuyển ngôn ngữ thật hoãn tới FE-03. D-01 và D-06 vẫn mở dưới GOV-04. FE-02 chưa được cho phép bắt đầu.