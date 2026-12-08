# FE-02 — Đặc tả nghiệp vụ: lớp tích hợp PMS phía server

**Ngày:** 2026-11-27 · **Người soạn:** Claude Code · **Issue:** `hotel-website#3` (FE-02), cha `hotel-system#30` · **Phụ thuộc:** FE-01 (đã nghiệm thu), GOV-04 (đã nghiệm thu 2026-11-27)
**Trạng thái:** **FE-02 đã được PO nghiệm thu chính thức (2026-11-27)** sau review độc lập của Codex ([05 mục 5](05-tasks-and-readiness.md#5-nghiệm-thu-chính-thức)). M0, triển khai T1…T11 và closeout đã xong. Chưa commit.
**Căn cứ mã:** `hotel-website` `develop`, nền `a58fc63` cộng thay đổi chưa commit · `hotel-system` (thư mục cục bộ `hotel`) `develop-v2` `32091c75`, chỉ đọc; mã `src/main` không có thay đổi chưa commit.

Bộ tài liệu: **01** (đặc tả) · [02](02-technical-design.md) (thiết kế và cấu trúc đã triển khai) · [03](03-api-integration.md) (operation, lỗi, cache, retry) · [04](04-test-plan.md) (test và bằng chứng) · [05](05-tasks-and-readiness.md) (task, bàn giao) · [06](06-reconciliation-and-open-questions.md) (nguồn, sai khác, giới hạn, việc hoãn, Issue #3).

## Quy ước nguồn và trạng thái

| Mã | Nguồn |
| --- | --- |
| W1 | [client-specs](../client-specs.md) |
| W2 | [client-architecture](../../coding-rules/client-architecture.md) |
| W3 | [quy tắc frontend](../../coding-rules/frontend.md) |
| W4 | [bảo mật](../../security/README.md) |
| W5 | [chiến lược kiểm thử](../../testing/test-strategy.md), [ca nghiệm thu](../../requirements/acceptance-criteria.md) |
| W6 | ADR [003](../../decisions/003-pms-booking-authority.md), [008](../../decisions/008-public-api-security.md), [018](../../decisions/018-po-decisions-round3-q3-q10.md) |
| W7 | [`docs/specs/FE-01/`](../FE-01/01-business-spec.md), [biến môi trường](../../development/environment-variables.md) |
| W8 | [Hợp đồng canonical](../../development/contracts/public-api-v1/README.md) |
| W9 | [`docs/specs/GOV-04/`](../GOV-04/01-reconciliation-report.md) |
| W10 | Mã website: `src/lib/config/*`, `src/instrumentation*.ts`, `src/proxy.ts`, `eslint.config.mjs`, `vitest.config.mts`, `tsconfig.json`, `e2e/boundary-check.mjs`, `package.json`, `pnpm-lock.yaml` |
| P1 | `hotel-system/docs/specs/PMS-0034-public-api-contract.md` |
| P2 | `hotel-system` `config/PublicApiSecurityConfig`, `security/PublicApi*Filter`, `PublicServiceKeyFilter`, `PublicApiErrorEnvelope`, `ClientIpResolver`, `application.yml` |
| P3 | `hotel-system` controller `controller/common/Public*`, DTO, `PublicAvailabilityService`, `PublicQuoteWriter`, `PublicBookingService`, `PublicRoomTypeImageService` |
| P4 | `hotel-system` `PublicIdempotencyService`, `PublicIdempotentExecutor`, `PublicBookingReconcileService` |
| P5 | `hotel-system/docs/specs/BE-17` … `BE-22` |
| I3 | Issue `hotel-website#3` (đọc 2026-11-27; lỗi thời một phần, xem 06) |
| PO | Chỉ thị "GOV-04 Acceptance & FE-02 M0", "FE-02 — Full Implementation Authorization", "FE-02 — Final Closeout" và "FE-02 Final Acceptance & GOV-05" (2026-11-27) |
| SP | Kiểm chứng M0 trong thư mục tạm ([06 mục 5](06-reconciliation-and-open-questions.md#5-bằng-chứng-kiểm-chứng-m0)) |

Nhãn: **ĐÃ DUYỆT** (PO, ADR hoặc đặc tả đã chốt) · **HỢP ĐỒNG** (PMS đã triển khai và hợp đồng canonical) · **UNRESOLVED** (thiếu nguồn hoặc nguồn mâu thuẫn).

## 1. Mục tiêu

**Một ranh giới tích hợp duy nhất** giữa ứng dụng Next.js và Public API v1 của PMS: `src/lib/pms/`, chỉ chạy phía server. Mọi lời gọi PMS đi qua lớp này (PO; W2, W3; ADR 008). Lớp này giữ HTTP, timeout, xác thực dịch vụ, kiểm schema hai chiều, ánh xạ lỗi có kiểu, chính sách cache và quy tắc idempotency. Nó **không** tính giá, không suy ra tồn phòng hay trạng thái booking (ADR 003).

## 2. Phạm vi

### 2.1 Trong phạm vi FE-02 (đã làm)

- HTTP client tới PMS: URL, header, timeout, hủy, giới hạn phản hồi, chặn redirect, phân loại lỗi truyền tải.
- Xác thực dịch vụ và ranh giới `server-only` (lint, build).
- Kiểm request và response bằng **JSON Schema canonical** qua `ajv`; kiểu TypeScript sinh từ chính schema, có test drift.
- Mô hình kết quả có kiểu cho mọi operation, gồm union kết quả đặt phòng, đối soát và tự hủy.
- Hàm adapter cho **14 operation** ([03 mục 1](03-api-integration.md#1-kiểm-kê-operation)).
- Chính sách cache, không retry, idempotency; trợ giúp tạo khóa.
- Mock server dựng từ fixture canonical cho dev, test, E2E.
- Test hợp đồng, test đơn vị, kiểm ranh giới và bản build; xác minh với PMS thật cục bộ.

### 2.2 Ngoài phạm vi

| Nội dung | Thuộc |
| --- | --- |
| Route Handler, Server Action, trang, UI, mockup | FE-03 … FE-08 |
| Route ảnh `/media/room-types/{slug}/{imageId}` và `images.localPatterns` | FE-05 |
| **Trang và route xem trước (preview)** | **Việc riêng trong tương lai, chưa có chủ sở hữu** (PO-5). Không được mở route preview không xác thực |
| Lưu khóa idempotency, ý định đặt phòng và vòng đời của chúng | FE-07 (PO-7) |
| Trang trao đổi token (đọc `#token=`), cookie phiên Manage | FE-08 |
| Xác định địa chỉ khách từ request đến, chống giả mạo tại ingress, header an toàn, kiểm origin, giới hạn body/tần suất phía website | FE-09 (PO-2) |
| Cấu hình triển khai (proxy tin cậy, Docker, Caddy, staging), CI drift hợp đồng | FE-10, FE-11 (PO-2) |
| Thay đổi mã PMS, hạ tầng production hoặc hợp đồng canonical | Cấm (PO) |

## 3. Quyết định PO đã chốt (2026-11-27)

| ID | Quyết định | Thể hiện trong mã |
| --- | --- | --- |
| **PO-1** | Duyệt `ajv` **8.20.0** (runtime) và `json-schema-to-typescript` **16.0.0** (dev). Chỉ tắt `strictTypes`, `strictRequired`; giữ mọi kiểm tra strict khác; không ép kiểu, không bỏ thuộc tính thừa, không chèn mặc định. Không thêm dependency trực tiếp khác. Zod giữ trách nhiệm FE-01 | `contract/validator.ts`, `package.json` |
| **PO-2** | Duyệt kiến trúc chuyển tiếp địa chỉ khách tin cậy. FE-02 làm giao diện adapter và hành vi chuyển tiếp; không tin header do trình duyệt gửi; kiểm hợp đồng header và proxy tin cậy thật của PMS; không bịa tên header, quy tắc tin cậy hay địa chỉ. FE-09 giữ an toàn ingress; FE-11 giữ cấu hình triển khai. **OPS-2 vẫn chặn phát hành production cho tới khi xác minh trên staging** | `PmsRequestContext.clientIp`, `transport/headers.ts`; [04 mục 8](04-test-plan.md#8-bằng-chứng-với-pms-thật-cục-bộ) |
| **PO-3** | Đọc: 5 s. Tìm phòng và báo giá: 10 s. Submit và hủy: 20 s. Operation không thuộc hạng mục dùng thiết kế M0. Timeout của thao tác ghi không được hiểu là từ chối | `config.ts`, `operations/catalog.ts`; [03 mục 5](03-api-integration.md#5-timeout) |
| **PO-4** *(thay một phần bởi STG-WEB-BUG-03, PO 2026-12-02: TTL 60 giây, bản cũ có giới hạn khi `429`; [STG-WEB/05](../STG-WEB/05-pms-call-reduction.md))* | Hỏi lại có điều kiện bằng `ETag` cho operation công bố thật sự hỗ trợ; không TTL tự đặt; không trả bản cũ khi PMS lỗi; giữ hợp đồng ảnh bất biến; preview và giao dịch `no-store`; không bịa khả năng ETag | `etag-store.ts`, `operations/published.ts` |
| **PO-5** | Làm adapter preview; không làm trang, không mở route | `getWebsiteContentPreview` |
| **PO-6** | Xác minh với PMS cục bộ bằng dữ liệu giả lập; không dùng production. Submit, Manage, hủy kiểm bằng fixture và mock | `e2e/pms-live/` |
| **PO-7** | Nhận và chuyển khóa idempotency của người gọi; không retry tự động; không sinh khóa mới để thử lại một thao tác chưa rõ kết quả. Lưu và vòng đời khóa thuộc FE-07 | `submitBooking`, `cancelManageBooking` |

### 3.1 Quyết định ở closeout

Chỉ thị "FE-02 — Final Closeout" (2026-11-27), sau khi PO xem báo cáo triển khai.

| ID | Quyết định | Tham chiếu |
| --- | --- | --- |
| **PO-C1** | Giữ timeout **10 s** cho chi tiết Manage Booking (`GET /manage-booking/detail`) | [03 mục 5](03-api-integration.md#5-timeout) |
| **PO-C2** | Duyệt **toàn bộ** ma trận timeout đã báo cáo (14 operation) | [03 mục 5](03-api-integration.md#5-timeout) |
| **PO-C3** | Chấp nhận phạm vi xác minh với PMS cục bộ | [04 mục 8](04-test-plan.md#8-bằng-chứng-với-pms-thật-cục-bộ) |
| **PO-C4** | Chấp nhận xác minh bằng fixture và mock cho gửi đặt phòng, đối soát, Manage Booking và hủy | [04 mục 8](04-test-plan.md#8-bằng-chứng-với-pms-thật-cục-bộ) |
| **PO-C5** | **OPS-2 giữ là điều kiện chặn phát hành production**, thuộc FE-09 và FE-11 | [05 mục 3](05-tasks-and-readiness.md#3-điều-kiện-còn-mở) |
| **PO-C6** | Chấp nhận các sai khác nhỏ so với M0 đã báo cáo | [06 mục 1](06-reconciliation-and-open-questions.md#1-sai-khác-so-với-m0-đã-nghiệm-thu) |

## 4. Yêu cầu

| ID | Yêu cầu | Nguồn | Trạng thái |
| --- | --- | --- | --- |
| R-F2-01 | Chỉ `lib/pms` gọi PMS; trình duyệt không bao giờ gọi PMS | W2, W3, ADR 008, PO | Đạt |
| R-F2-02 | Khóa dịch vụ chỉ ở server; không ở bundle, props Client Component, URL, log | W3, W4, I3 | Đạt |
| R-F2-03 | Client Component import adapter phải làm build thất bại; kiểm bằng lint/test | I3, PO, W7 | Đạt |
| R-F2-04 | Timeout có hủy request; kiểm HTTP status | W3, I3, PO-3 | Đạt |
| R-F2-05 | JSON Schema canonical là **nguồn hợp đồng runtime duy nhất**; không viết lại bằng Zod | PO | Đạt |
| R-F2-06 | Không ép kiểu để bỏ qua kiểm tra; không âm thầm sửa phản hồi sai | PO, W3, I3 | Đạt |
| R-F2-07 | Kiểm cả payload lỗi; ánh xạ theo `code`; không đưa `message` thô ra khỏi adapter | W3, P1 mục 2, W7 | Đạt |
| R-F2-08 | `CONFIRMED` và `PENDING_APPROVAL` là hai kết quả khác nhau; phân nhánh theo `outcome` | W1 AC-10/11, P1 mục 5.1 | Đạt |
| R-F2-09 | **Thiếu `deposit` ở `CONFIRMED` không bao giờ được hiểu là "không cần cọc"** | PO | Đạt |
| R-F2-10 | Kết quả chưa rõ: đối soát bằng **cùng khóa**; không tự retry, không khóa mới | W1 mục 7.2, W3, W4, P1 mục 5.2–5.3, PO-7 | Đạt ở adapter; điều phối thuộc FE-07 |
| R-F2-11 | Replay nhận biết qua header `Idempotency-Replayed: true` | P1 mục 5.2, I3 | Đạt |
| R-F2-12 | Dữ liệu giao dịch `no-store`; không tự đặt thời lượng cache | W2, W3, W6, PO-4 | Đạt |
| R-F2-13 | Nội dung công bố: hỏi lại có điều kiện bằng `ETag` | P1 mục 3.1a, 3.3, PO-4 | Đạt |
| R-F2-14 | Không log PII, token, phiên, khóa idempotency, khóa dịch vụ | W3, W4 | Đạt |
| R-F2-15 | `roomTypeCode` đúng schema canonical; không đặt vào URL; mã sai bị chặn trước khi gọi | I3, W8 | Đạt |
| R-F2-16 | Mock server theo `fixtures/manifest.json` | I3, W8 | Đạt |
| R-F2-17 | Đối soát xử lý theo `state` | P1 mục 5.2, I3 | Đạt |
| R-F2-18 | Xác minh phản hồi `website-content` thật | PO, PO-6 | Đạt trên PMS cục bộ |
| R-F2-19 | Quyết định quan trọng chỉ rõ nguồn; không bịa endpoint, trường, mã lỗi, header | PO | Đạt |
| R-F2-20 | Chuyển tiếp địa chỉ khách tin cậy khi có | P2, PO-2 | Đạt ở adapter và đã đối chiếu PMS cục bộ; nguồn địa chỉ (FE-09), cấu hình và staging (FE-11, OPS-2) còn mở |

## 5. Tiêu chí nghiệm thu và kết quả

| ID | Tiêu chí | Kiểm bằng ([04](04-test-plan.md)) | Kết quả 2026-11-27 |
| --- | --- | --- | --- |
| AC-F2-01 | Ngoài `src/lib/pms/**` không mã ứng dụng nào gọi PMS | TP-F2-80 | **Đạt** |
| AC-F2-02 | Build thất bại khi Client Component import `lib/pms`; build đối chứng đạt | TP-F2-81 | **Đạt** |
| AC-F2-03 | Khóa dịch vụ không xuất hiện trong bundle client, HTML, log, URL | TP-F2-82, 70 | **Đạt** |
| AC-F2-04 | Redirect từ upstream không được đi theo; khóa không tới origin khác | TP-F2-05 | **Đạt** (cả trong runtime Next.js) |
| AC-F2-05 | Timeout, hủy, từ chối kết nối, phản hồi cắt cho đúng loại lỗi; không ném lỗi thô | TP-F2-01…04, 08 | **Đạt** (ca DNS không phân giải dùng lỗi `fetch` giả lập) |
| AC-F2-06 | 20 schema compile; 77/77 manifest được chấp nhận; 81/81 negative control bị từ chối; 26/26 corpus đúng | TP-F2-10…13 | **Đạt** |
| AC-F2-07 | Request sai không được gửi; phản hồi sai ⇒ `invalid-response`; dữ liệu không bị sửa | TP-F2-14…19 | **Đạt** |
| AC-F2-08 | Kiểu sinh từ canonical; test thất bại khi lệch; không ép kiểu `as`/`!` | TP-F2-20…22 | **Đạt** |
| AC-F2-09 | 25 mã lỗi ánh xạ đúng nhóm và bước tiếp theo; mã lạ hoặc status lệch ⇒ `invalid-response` | TP-F2-30…33 | **Đạt** |
| AC-F2-10 | Union đặt phòng đủ nhánh; thiếu `deposit` ⇒ `unknown` | TP-F2-40…44 | **Đạt** |
| AC-F2-11 | Submit và cancel không tự sinh khóa, không tự retry; `replayed` từ header | TP-F2-45…52 | **Đạt** |
| AC-F2-12 | Cache đúng từng operation; preview và giao dịch không cache | TP-F2-60…64 | **Đạt** |
| AC-F2-13 | Token Manage, phiên, token preview không ở URL hay log | TP-F2-70…72 | **Đạt** |
| AC-F2-14 | Mock chạy từ manifest, kiểm khóa và header, trả replay; không có trong bản build | TP-F2-85…87 | **Đạt** |
| AC-F2-15 | Đọc thật với PMS (gồm `website-content`, preview) hợp lệ, có bằng chứng | TP-F2-90…93 | **Đạt trên PMS cục bộ**; staging chưa xác minh |
| AC-F2-16 | `lint`, `typecheck`, `format:check`, `test`, `build`, `test:boundary` đạt; tài liệu cập nhật | TP-F2-99 | **Đạt** |
