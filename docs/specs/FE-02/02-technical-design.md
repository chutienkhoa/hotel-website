# FE-02 — Thiết kế kỹ thuật (đã triển khai)

**Ngày:** 2026-11-27 · **Trạng thái:** mô tả mã **đã tồn tại** (chưa commit). Chỗ khác thiết kế M0 đã nghiệm thu được ghi ở [06 mục 1](06-reconciliation-and-open-questions.md#1-sai-khác-so-với-m0-đã-nghiệm-thu). Mã nguồn tham chiếu (W, P, SP, PO) ở [01](01-business-spec.md#quy-ước-nguồn-và-trạng-thái).

## 1. Nguyên tắc

1. Một cửa duy nhất tới PMS, chỉ server, runtime Node.js (không Edge; `proxy.ts` không import) (W2, ADR 008).
2. Adapter **trả kết quả**, không ném lỗi cho tình huống dự kiến; lỗi thô (có thể chứa URL, header) không rời lớp transport (W3, W4). Ngoại lệ duy nhất còn ném là lỗi cấu hình (`ConfigError`, đã kiểm lúc khởi động) và lỗi lập trình.
3. Không dữ liệu PMS nào được dùng trước khi qua schema canonical; không dữ liệu gửi đi nào khác bản đã kiểm (PO).
4. Không tự retry, không tự sinh khóa cho một ý định, không tự đặt thời lượng cache (PO-4, PO-7).
5. Giữ gọn: không thư viện HTTP, mock hay retry (W3).

## 2. Cấu trúc module thực tế

```text
src/lib/pms/                          # mọi tệp không phải test có `import 'server-only'`
├── index.ts                          # cửa public: operation và kiểu
├── config.ts                         # getPmsConnection(), '/api/public/v1', TIMEOUT_MS, trần 2 MiB
├── result.ts                         # PmsRequestContext, PmsResult, PmsFailure
├── errors.ts                         # bảng 25 mã, ErrorDetails và type guard
├── idempotency.ts                    # newIdempotencyKey()
├── etag-store.ts                     # hỏi lại có điều kiện, không TTL
├── transport/
│   ├── send.ts                       # nơi DUY NHẤT gọi fetch; đọc thân; luồng ảnh
│   ├── headers.ts                    # dựng và kiểm header
│   ├── failure.ts                    # phân loại lỗi truyền tải
│   └── log.ts                        # bản ghi an toàn
├── contract/
│   ├── schemas.ts                    # import 20 JSON canonical từ docs/
│   ├── validator.ts                  # Ajv2020, bảng tên schema → kiểu, mảnh schema cho tham số
│   └── generated/*.ts                # 20 tệp sinh tự động, được commit, không sửa tay
└── operations/
    ├── catalog.ts                    # kiểm kê 14 operation: method, path, status, timeout
    ├── execute.ts                    # đường đi chung: kiểm đầu vào → gửi → phân loại → log
    ├── published.ts                  # đọc nội dung công bố: ETag và khử trùng một lần render
    ├── site-config.ts · website-content.ts · room-types.ts · room-type-image.ts
    ├── availability.ts · quote.ts · booking.ts
    └── manage-booking.ts

scripts/pms-contract-types.mjs        # sinh kiểu và --check (chỉ lúc phát triển, test)
e2e/support/mock-pms/server.mjs(.d.mts)  # mock node:http, ngoài src/
e2e/support/{pms-contract,pms-harness}.ts, temp-project.mjs(.d.mts)
e2e/boundary-check.mjs · e2e/pms-build-check.mjs
e2e/pms-live/verify.live.test.ts · vitest.live.config.mts
```

| Module | Trách nhiệm | Không làm |
| --- | --- | --- |
| `transport` | HTTP, header, timeout, hủy, redirect, kích thước, phân loại lỗi, log | Không biết nghiệp vụ |
| `contract` | Compile schema, kiểm request/response, kiểu | Không đổi dữ liệu |
| `result`, `errors` | Union kết quả, ánh xạ mã | Không dịch chuỗi |
| `operations` | Một hàm cho mỗi operation: đầu vào có kiểu → kết quả có kiểu | Không retry; không cache ngoài [03 mục 4](03-api-integration.md#4-ma-trận-cache-và-retry) |

Feature chỉ import `@/lib/pms`, nhận kết quả và **tự lọc** trường cần cho UI trước khi đưa vào Client Component (W3, W4).

## 3. Transport (T1)

| Chủ đề | Triển khai | Nguồn |
| --- | --- | --- |
| HTTP | `fetch` của Node 24, `cache: 'no-store'` ở mọi lời gọi | W3, W7 |
| URL | `new URL('/api/public/v1' + path, pmsOrigin)`; đoạn động chỉ là `slug`, `imageId` (kiểm bằng mảnh schema canonical rồi `encodeURIComponent`); `variant` và `idempotencyKey` ở query | W8 |
| Redirect | **`redirect: 'error'`**. Mọi 3xx redirect ⇒ `invalid-response/redirect`, origin đích không nhận request. Nhận diện qua `cause.message === 'unexpected redirect'` của Node 24.22.3 (có test); nếu bản Node sau đổi thông điệp, redirect vẫn bị chặn và được xếp `connection` + `unknown` | SP-3 |
| Timeout và hủy | `AbortSignal.any([người gọi, AbortSignal.timeout(ms)])`, phủ cả lúc đọc thân. Phân biệt bằng `combined.reason === timeout.reason` | SP-3 |
| Phân loại lỗi | `timeout`, `aborted`, `connection`. `sent: 'no'` chỉ khi đã hủy trước khi gửi, hoặc `ECONNREFUSED`/`ENOTFOUND` (kể cả lỗi gộp nhiều địa chỉ khi **mọi** lần thử đều vậy); mọi trường hợp khác `sent: 'unknown'` | SP-3 |
| Thân JSON | Trần 2 MiB (theo `Content-Length` và theo byte thực đọc); UTF-8 `fatal` (byte sai không bị thay thế); yêu cầu `Content-Type` JSON | M0 |
| Thân ảnh | Truyền theo luồng, không đọc vào bộ nhớ, không đặt trần; lỗi giữa chừng thành `PmsStreamError` thông điệp cố định | M0 |
| Mã theo dõi | Gửi `X-Request-Id` là UUID mới; dùng giá trị PMS trả chỉ khi khớp `[A-Za-z0-9._~-]{1,64}` | P2 |
| Địa chỉ khách | `context.clientIp` tùy chọn. Chỉ gửi `X-Forwarded-For` khi là **đúng một** địa chỉ IP (`node:net`, không zone, không danh sách, không cổng, không tên). Giá trị khác ⇒ `invalid-request`, không gửi. Adapter không đọc header của request đến | P2 `ClientIpResolver`, PO-2 |
| Header bí mật | Kiểm ASCII nhìn thấy được **trước** khi tạo request, để `fetch` không ném lỗi chứa giá trị | W4 |
| Log | Một bản ghi JSON mỗi lời gọi adapter: `event`, `operation`, `requestId`, `outcome`, `status`, `durationMs`; từ FE-04 (CL-1) thêm `invalidPaths` khi payload sai schema (chỉ JSON path). Mức `error`: cấu hình, lập trình, xung đột khóa, phản hồi sai, đầu vào sai; `warn`: truyền tải, giới hạn tần suất, tạm ngừng, lỗi nội bộ; còn lại `info` | W3, W4 |
| Log của Next | Không bật `logging.fetches`; đã kiểm log của `next start` không chứa URL gọi PMS. `next dev` chưa kiểm | M0 |

### Hợp đồng proxy tin cậy của PMS (đã đối chiếu)

PMS dựng `ClientIpResolver` từ `security.login-throttle.trusted-proxies` (`LOGIN_THROTTLE_TRUSTED_PROXIES`, mặc định rỗng). PMS chỉ đọc `X-Forwarded-For` khi **địa chỉ TCP** của người gọi nằm trong danh sách đó; đọc từ phải sang trái, lấy địa chỉ đầu tiên không tin cậy; giá trị hỏng thì dùng địa chỉ người gọi. Hệ quả cho website: gửi một địa chỉ khách là đủ, **nhưng chỉ có tác dụng khi máy chủ website được PMS tin**. Cùng biến này cũng chi phối giới hạn đăng nhập nhân viên. Đã xác nhận trên PMS cục bộ ([04 mục 8](04-test-plan.md#8-bằng-chứng-với-pms-thật-cục-bộ)); chuỗi website → Caddy → PMS ở staging chưa xác minh (OPS-2, **chặn phát hành**).

## 4. Xác thực và ranh giới server (T2)

- `X-PMS-Service-Key` lấy từ `getServerConfig()` qua `lib/pms/config.ts`; `process.env` vẫn chỉ ở `src/lib/config/server.ts`.
- Ranh giới được thực thi ba lớp: `import 'server-only'` (build thất bại), ESLint, test quét mã `boundary.test.ts`.
- ESLint thêm: `src/lib/pms/**` cấm ép kiểu (`assertionStyle: 'never'`, `as const` vẫn được) và `!`; cấm `fetch` ngoài `transport/send.ts`; ngoài `lib/pms` và `lib/config` cấm dùng `pmsOrigin`/`pmsServiceKey`. Tắt `no-empty-object-type` riêng cho tệp sinh.
- `401`/`403` là lỗi cấu hình (`category: 'configuration'`, log mức `error`).

## 5. Hợp đồng runtime (T3)

### 5.1 Nguồn schema và đóng gói

`contract/schemas.ts` import trực tiếp 20 tệp trong `docs/development/contracts/public-api-v1/schemas/` (không sao chép). Hệ quả bắt buộc:

- **Build cần `docs/development/contracts/`.** FE-11: Docker build context phải gồm thư mục này (không được `.dockerignore` loại `docs/` toàn bộ).
- `e2e/support/temp-project.mjs` sao chép đúng thư mục đó vào bản sao tạm của kiểm tra ranh giới. Closeout thêm `createRuntimeProject()` (bản sao trên cộng bản build `.next`, trừ `cache` và `dev`) để `e2e/config-failure.spec.ts` chạy `next start` mà không nạp `.env*` của máy ([04 mục 6.1](04-test-plan.md#61-closeout-chạy-mới-sau-báo-cáo-triển-khai)).
- Schema chỉ vào bundle server; đã kiểm `.next/static` không chứa chuỗi schema.

### 5.2 Cấu hình Ajv

`Ajv2020`, `strict: true`, **`strictTypes: false`, `strictRequired: false`** (PO-1; test tái hiện: strict mặc định có đúng 3/20 schema không compile, tắt hai cờ thì 20/20), `coerceTypes: false`, `useDefaults: false`, `removeAdditional: false`, `ownProperties: true`, `allErrors: false`. Đăng ký đủ 20 schema theo `$id`; compile lười một lần mỗi tiến trình. Không `ajv-formats`.

### 5.3 Chiều kiểm

| Chiều | Quy tắc đã triển khai |
| --- | --- |
| Request JSON | `JSON.stringify` trước, kiểm **bản đã tuần tự hóa**, gửi đúng chuỗi đó; sai hoặc không tuần tự hóa được ⇒ `invalid-request` |
| Tham số | `slug` (mẫu của `room-type-list`), `imageId` (`common#/$defs/uuid`), khóa idempotency (`common#/$defs/idempotencyKey`), `variant` (3 giá trị theo hợp đồng) |
| Response thành công | Đúng status thành công → content-type → UTF-8 → JSON → schema. `304` chỉ chấp nhận khi đã gửi `If-None-Match` |
| Response lỗi | `error-envelope` → mã trong enum → status khớp bảng. Không khớp ⇒ `invalid-response` |
| Đường dẫn lỗi | `invalid-request.fields` chỉ gồm tên do schema định nghĩa và chỉ số mảng; không bao giờ chứa giá trị hay tên thuộc tính lạ |

### 5.4 Kiểu TypeScript

`pnpm contract:types` sinh 20 tệp bằng `json-schema-to-typescript` (`$ref` giải **chỉ từ tệp cục bộ**, `http` và `file` tắt), định dạng bằng Prettier của repo. `--check` so với tệp đã commit, phát hiện lệch, thiếu, thừa; test `generated.test.ts` chạy nó và có đối chứng âm. `validator.ts` giữ bảng duy nhất `tên schema → kiểu`; kiểu gắn qua `ajv.getSchema<T>()`. Kiểu không diễn đạt `if/then` (ví dụ `error.details` là `{}`): `readErrorDetails` đọc bằng type guard. **Schema là phán quyết.** Các tập enum phản chiếu trong `errors.ts` có test đối chiếu schema.

## 6. Mô hình kết quả và lỗi (T4)

```ts
type PmsRequestContext = { clientIp?: string; signal?: AbortSignal }

type PmsResult<T> =
  | { ok: true; data: T; meta: { requestId: string; status: number; replayed: boolean; etag?: string } }
  | { ok: false; failure: PmsFailure }

type PmsFailure =
  | { kind: 'invalid-request'; fields: string[] }                       // chưa gửi
  | { kind: 'pms-error'; code; status; category; next; retryable;
      fields: { field; code }[]; details: ErrorDetails;
      retryAfterSeconds?; requestId; replayed }
  | { kind: 'invalid-response'; reason: 'status' | 'content-type' | 'json' | 'schema' | 'too-large' | 'redirect';
      status?; requestId? }
  | { kind: 'transport'; reason: 'timeout' | 'aborted' | 'connection'; sent: 'no' | 'unknown' }
```

`message` của PMS (cả cấp phong bì và cấp trường) không rời adapter. `category` và `next` theo [03 mục 3](03-api-integration.md#3-phân-loại-lỗi).

### 6.1 Kết quả đặt phòng (`submitBooking`, `reconcileBooking`)

| `outcome` | Khi nào | Hệ quả |
| --- | --- | --- |
| `confirmed` | `201 CONFIRMED`, hoặc đối soát `SUCCEEDED` | `deposit`: `not-required` \| `required` (đủ trường) \| **`unknown` khi khối vắng** |
| `request-received` | `PENDING_APPROVAL` | Chỉ `reservationReference`, `expiresAt` |
| `refused` | 10 mã từ chối, hoặc đối soát `REJECTED` | `code`, `details`, `next`. Ý định mới ⇒ báo giá mới và khóa mới |
| `invalid-request` | Đầu vào không qua kiểm, **chưa gửi** | Sửa mã gọi hoặc dữ liệu |
| `invalid-input` | `400 INVALID_INPUT` | Sửa `fields` |
| `not-processed` | `rate-limited`, `configuration`, `payload-too-large`, `not-sent`; đối soát `failed-retryable`, `not-found` | Chắc chắn chưa tạo; gửi lại **cùng khóa, cùng nội dung** |
| `unavailable` | `503 BOOKING_UNAVAILABLE` | Cùng khóa chạy lại được |
| `in-progress` | `409 REQUEST_IN_PROGRESS`, đối soát `PROCESSING` | Chờ rồi đối soát |
| `key-conflict` | `409 IDEMPOTENCY_KEY_REUSED` | Lỗi lập trình; không đổi khóa |
| `unknown` | Mọi trường hợp còn lại: timeout, hủy hoặc đứt sau khi gửi, `500`, phản hồi sai, redirect, mã lạ cho submit; **mọi lỗi của đối soát** | Đối soát cùng khóa; không báo thất bại, không khóa mới |

### 6.2 Tự hủy (`cancelManageBooking`)

`cancelled` (+`replayed`) · `refused` (`RESERVATION_NOT_CANCELLABLE`, `CANCELLATION_NOT_AVAILABLE`, `CANCELLATION_WINDOW_PASSED`) · `session-invalid` · `in-progress` · `key-conflict` · `invalid-request` · `invalid-input` · `not-processed` · `unknown`. Không có đối soát cho hủy: khi `unknown`, gửi lại **cùng khóa** (PMS replay an toàn).

`requestManageLink`, `exchangeManageToken`, `getManageBooking` trả `PmsResult`; `410` hiện ra là `category: 'session-invalid'`. Exchange dùng token một lần: mất phản hồi thì không gửi lại. `getManageBooking` trả nguyên văn; `deposit: null` không được hiểu là "không cần cọc".

### 6.3 Idempotency (PO-7)

`newIdempotencyKey()`: 32 byte ngẫu nhiên, base64url (43 ký tự). Adapter không tự gọi hàm này. `submitBooking(request, key)` và `cancelManageBooking(session, key)` bắt buộc nhận khóa; thiếu khóa là lỗi biên dịch và `invalid-request` lúc chạy. Lưu khóa và ý định giữa các request: FE-07.

## 7. Operation đặc thù

- **Ảnh:** `getRoomTypeImage({slug, imageId, variant, ifNoneMatch?})` → `{status: 200, body, contentType: 'image/webp', etag?}` \| `{status: 304, etag?}` \| lỗi. Adapter không cache byte. Header `public, max-age=31536000, immutable` cho URL có `v=contentVersion` là việc của route FE-05 (P1 mục 3.2). Người gọi phải đọc hết hoặc hủy luồng.
- **Preview:** `getWebsiteContentPreview(token)`; gửi `X-Preview-Token`; không cache; kiểu riêng (`preview: true`, `draftVersion`). Không có route (PO-5).
- **Cancel:** `POST` không thân, không `Content-Type`.

## 8. Cache (T5, T9)

- Mọi `fetch` `no-store`; không `revalidate`, không `use cache`.
- **Đã đổi bởi STG-WEB-BUG-03 (PO, 2026-12-02), xem [STG-WEB/05](../STG-WEB/05-pms-call-reduction.md):** bản lưu còn tươi 60 giây (không hỏi PMS), hết hạn thì hỏi lại có điều kiện, request đồng thời dùng chung một lời gọi, `429` ⇒ không hỏi lại trong `Retry-After` và phục vụ bản cũ tối đa 5 phút. Các dòng sau là thiết kế gốc (PO-4); dòng nào mâu thuẫn thì bị thay.
- Bốn đọc công bố (site-config, website-content, room-types, room-type): giữ trong bộ nhớ tiến trình `{etag, thân đã kiểm}`; **mỗi lần đọc đều hỏi PMS** với `If-None-Match`; `304` ⇒ trả bản sao của đúng bản đã gửi kèm ETag (chụp trước khi gửi, tránh đua). `200` không có `ETag` hoặc `NOT_FOUND` ⇒ bỏ bản lưu. Lỗi khác ⇒ **trả lỗi, không trả bản cũ**. Người gọi nhận bản sao, sửa không ảnh hưởng bản lưu.
- Khử trùng trong một lần render bằng `cache()` của React, khóa theo `(tài nguyên, clientIp)`; lời gọi có `signal` đi thẳng. Đã đo trên bản build: 3 lời gọi mỗi loại trong một render ⇒ 1 request.
- Mỗi lần hỏi lại, kể cả `304`, vẫn tính vào giới hạn tần suất PMS.

**Lưu ý cho FE-04:** hiện route dưới `[locale]` là dynamic nên build không gọi PMS (đã đo). Nếu bật render tĩnh cho trang đọc PMS thì phải đo lại hành vi lúc build.

## 9. Mock server (T10a)

`e2e/support/mock-pms/server.mjs`, `node:http`, chỉ nghe `127.0.0.1`. `pnpm mock:pms` với `MOCK_PMS_SERVICE_KEY` (cổng `MOCK_PMS_PORT`, mặc định 3999); test gọi `startMockPms()`. Thân và status đọc từ `fixtures/` theo `manifest.json`; kiểm khóa dịch vụ, `Content-Type`, schema request, kích thước body, `Idempotency-Key`; replay cùng status và thân kèm header theo dòng `REPLAY`; `ETag`/`304` cho đọc công bố và ảnh; header `X-Robots-Tag` cho preview và Manage. Kịch bản qua `POST /__mock/scenarios` (fixture, negative control, raw, đứt kết nối, thân cắt, trễ, thân treo, redirect), `GET /__mock/requests`, `POST /__mock/reset`. Ảnh mock chỉ có chữ ký WebP, không hiển thị được. **Kết quả mock không chứng minh hành vi ghi của PMS.**

## 10. Dependency

| Gói | Loại | Phiên bản | Giấy phép, phụ thuộc gián tiếp mới | Trạng thái |
| --- | --- | --- | --- | --- |
| `ajv` | `dependencies` | **8.20.0** | MIT; `fast-uri` 3.1.9, `json-schema-traverse` 1.0.0, `require-from-string` 2.0.2 | Đã duyệt (PO-1) |
| `json-schema-to-typescript` | `devDependencies` | **16.0.0** | MIT; `@apidevtools/json-schema-ref-parser` 11.9.3, `@jsdevtools/ono` 7.1.3, `@types/lodash` 4.17.27, `lodash` 4.18.1, `js-yaml` 5.5.0 (MIT), `argparse` 3.0.4 (PSF-2.0) | Đã duyệt (PO-1) |

Không gói mới nào có script cài đặt; `pnpm audit` (2026-11-27) không báo lỗ hổng. Không dependency trực tiếp nào khác; `pnpm-workspace.yaml` không đổi.

## 11. Thay đổi cấu hình dự án

| Tệp | Thay đổi |
| --- | --- |
| `package.json` | Hai dependency; script `contract:types`, `mock:pms`, `test:pms-build`, `test:pms-live` |
| `pnpm-lock.yaml` | Chỉ thêm gói mới |
| `eslint.config.mjs` | Luật ở mục 4 |
| `e2e/boundary-check.mjs` | Sao chép `docs/development/contracts/`, không sao chép `.env*`; giữ đối chứng và ca `server.ts`; thêm đối chứng dương Server Component và hai ca vi phạm `lib/pms` |
| `vitest.config.mts`, `playwright.config.ts`, `.env.example`, `next.config.ts` | Không đổi |

Không biến môi trường mới cho ứng dụng. `PMS_LIVE_*` và `MOCK_PMS_*` chỉ dùng cho công cụ test.
