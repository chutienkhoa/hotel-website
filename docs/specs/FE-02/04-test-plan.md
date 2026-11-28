# FE-02 — Kế hoạch kiểm thử và bằng chứng

**Ngày:** 2026-11-27 · **Trạng thái:** đã thực thi trên cây làm việc chưa commit. AC và kết quả ở [01 mục 5](01-business-spec.md#5-tiêu-chí-nghiệm-thu-và-kết-quả).

## 1. Tầng, công cụ, dữ liệu

| Tầng | Công cụ | Dữ liệu | Chứng minh |
| --- | --- | --- | --- |
| Đơn vị và hợp đồng | Vitest 5, `// @vitest-environment node` | `fixtures/`, `negative/`, `corpus/` đọc trực tiếp | Hành vi adapter |
| Tích hợp với mock | Vitest + mock server | manifest, kịch bản lỗi | Biên HTTP của website |
| Ranh giới | `pnpm test:boundary` | build thật trên bản sao tạm | `server-only` |
| Bản build chạy thật | `pnpm test:pms-build` | build production + `next start` + mock | Hành vi trong runtime Next.js, không rò bí mật |
| PMS thật cục bộ | `pnpm test:pms-live` | PMS test cô lập, dữ liệu giả lập | Hợp đồng đúng với PMS chạy thật |

Kết quả mock **không** chứng minh hành vi ghi booking (W5). Không ca nào dùng khóa thật hay dữ liệu thật.

## 2. Truyền tải và xác thực (T1, T2)

| ID | Ca | Tệp test | Kết quả |
| --- | --- | --- | --- |
| TP-F2-01, 02 | Timeout trước header; khi đang đọc body | `transport/send.test.ts` | Đạt |
| TP-F2-03 | Người gọi hủy (trước, trong; tín hiệu timeout của người gọi); timeout vẫn áp dụng khi có tín hiệu người gọi | như trên | Đạt |
| TP-F2-04 | Từ chối kết nối (IP và `localhost`); DNS không phân giải | như trên | Đạt; ca DNS dùng lỗi `fetch` **giả lập** `ENOTFOUND`/`EAI_AGAIN` |
| TP-F2-05 | `301/302/303/307/308` sang origin khác, POST, cùng origin; đối chứng `fetch` mặc định làm lộ khóa | như trên; `pms-build-check` | Đạt |
| TP-F2-06 | Đúng method, path, query, tập header, body, timeout cho 14 operation; `X-Forwarded-For` | `operations/inventory.test.ts` | Đạt |
| TP-F2-07, 08 | Quá trần; UTF-8 sai; lỗi không chứa URL, header, khóa | `send.test.ts` | Đạt |
| TP-F2-09 | `slug`, `imageId`, `variant`, header, `clientIp` sai không được gửi | `inventory.test.ts` | Đạt |

## 3. Schema và kiểu (T3)

| ID | Ca | Tệp test | Kết quả |
| --- | --- | --- | --- |
| TP-F2-10 | 20 schema import đúng tệp canonical và compile; strict mặc định lỗi đúng 3 | `contract/validator.test.ts` | Đạt |
| TP-F2-11 | 77/77 dòng manifest hợp lệ, không bị sửa | như trên | Đạt |
| TP-F2-12 | 81/81 negative control bị từ chối, cả ở validator và **qua adapter** (request không gửi; response `invalid-response/schema`) | như trên; `operations/search-quote.test.ts` | Đạt |
| TP-F2-13 | 26/26 corpus; mã rỗng, 65 ký tự, có khoảng trắng | cả hai | Đạt |
| TP-F2-14…18 | Request sai; số thay chuỗi tiền, enum lạ, thuộc tính thừa; 2xx lạ; HTML, JSON hỏng; lỗi trong thân 201; quá 2 MiB | `search-quote.test.ts` | Đạt |
| TP-F2-19 | Đường dẫn lỗi không chứa giá trị | `validator.test.ts` | Đạt |
| TP-F2-20 | Kiểu khớp schema; đổi schema, sửa tay, thừa, thiếu tệp đều đỏ | `contract/generated.test.ts` | Đạt |
| TP-F2-21 | `tsc --noEmit` | `pnpm typecheck` | Đạt |
| TP-F2-22 | Lint chặn `as`, `!`, `any`, `fetch`, import ranh giới | `generated.test.ts` | Đạt |

## 4. Lỗi, đặt phòng, cache, Manage (T4…T9)

| ID | Ca | Tệp test | Kết quả |
| --- | --- | --- | --- |
| TP-F2-30…33 | 25 mã qua adapter; mã lạ; status lệch; `Retry-After`; không lộ `message` | `errors.test.ts` | Đạt |
| TP-F2-34 | Tìm phòng, báo giá nguyên văn; lỗi; timeout không phải từ chối; không retry | `search-quote.test.ts` | Đạt |
| TP-F2-40…44 | Bốn trạng thái cọc, `unknown` khi vắng khối (submit và đối soát) | `operations/booking.test.ts` | Đạt |
| TP-F2-45, 46 | `unknown` (đúng một request) và `not-processed` | như trên | Đạt |
| TP-F2-47…50 | Replay theo header; 9 trạng thái đối soát; đối soát lỗi; gửi lại cùng khóa cùng byte | như trên | Đạt |
| TP-F2-51, 52 | Khóa đúng mẫu; thiếu khóa lỗi biên dịch và lúc chạy | như trên | Đạt |
| TP-F2-60…64 | ETag/304, đổi nội dung, không bản cũ, không cache giao dịch, 304 không bản lưu, đua giữa hai lời gọi | `operations/reads.test.ts` | Đạt |
| (bổ sung) | Khử trùng `cache()` trong một render | `pms-build-check` | Đạt |
| TP-F2-70, 71 | 14 operation × mọi kiểu lỗi với giá trị đánh dấu: không ở log, kết quả lỗi, URL | `secrecy.test.ts` | Đạt |
| TP-F2-72, 73 | Lookup, exchange, 9 chi tiết, cancel và replay, timeout rồi replay | `operations/manage-booking.test.ts` | Đạt |

## 5. Ranh giới, mock, bản build

| ID | Ca | Tệp | Kết quả |
| --- | --- | --- | --- |
| TP-F2-80 | Quét mã: PMS chỉ trong `lib/pms`; `fetch` chỉ ở `send.ts`; `server-only` | `boundary.test.ts` | Đạt |
| TP-F2-81 | Đối chứng; Server Component import `lib/pms` đạt; Client Component import `server.ts`, `@/lib/pms`, operation sâu đều thất bại vì `server-only` | `e2e/boundary-check.mjs` | Đạt (5 build) |
| TP-F2-82 | Build production + mock: 14 operation, redirect, phân loại lỗi; khóa, schema không ở `.next/static`; khóa không bị nhúng; phản hồi HTTP, HTML, RSC và log không chứa bí mật | `e2e/pms-build-check.mjs` | Đạt (53 kiểm) |
| TP-F2-85, 86 | Mock kiểm đầu vào và replay; chạy bằng dòng lệnh | `mock-pms.test.ts` | Đạt |
| TP-F2-87 | Bản build không chứa mã mock | `pms-build-check`, `boundary.test.ts` | Đạt |

## 6. Kết quả cổng chất lượng (2026-11-27, macOS, Node 24.22.3, pnpm 12.23.0)

Bảng dưới là **lần chạy lúc triển khai** (khoảng 09:27–09:33 UTC), giữ nguyên làm bằng chứng. Kết quả chạy mới ở [mục 6.1](#61-closeout-chạy-mới-sau-báo-cáo-triển-khai).

| Lệnh | Kết quả |
| --- | --- |
| `pnpm lint` | Đạt |
| `pnpm format:check` | Đạt |
| `pnpm typecheck` | Đạt |
| `pnpm test` | **806/806** đạt, 0 bỏ qua (18 tệp): 63 test FE-01, 743 test FE-02 |
| `pnpm build` | Đạt, không cần biến cấu hình |
| `pnpm test:boundary` | Đạt |
| `pnpm test:pms-build` | Đạt |
| `pnpm test:e2e` (trong cây làm việc) | **25 đạt, 2 lỗi** (mục 7) |
| E2E trên bản sao không có `.env*` | **27/27** đạt |
| `pnpm test:pms-live` không cấu hình | Thất bại rõ ràng, không test nào chạy (đúng thiết kế) |
| Baseline trước khi sửa | `lint`, `typecheck`, `format:check` đạt; `test` 63/63 |

Kiểm đột biến (độ nhạy của test): cố ý phá 17 hành vi quan trọng, từng cái một (đi theo redirect, bỏ `no-store`, bỏ timeout, thiếu cọc thành `not-required`, `unknown` thành `not-processed` ở submit và đối soát, mất cờ replay, trả bản cũ, `coerceTypes`, `removeAdditional`, bỏ kiểm status/mã, bỏ kiểm request, tin mọi `clientIp`, đổi timeout, log đầu vào, chấp nhận mọi 2xx, tự retry). Lần đầu 16/17 làm test đỏ; ca còn lại (timeout khi có tín hiệu người gọi) đã bổ sung test và nay đỏ. Mã nguồn được khôi phục sau mỗi lần.

### 6.1 Closeout (chạy mới sau báo cáo triển khai)

Chạy ngày 2026-11-27, khoảng 12:29–12:33 UTC, trong cây làm việc bình thường **có `.env.local`**, cùng Node và pnpm như trên.

| Lệnh | Kết quả |
| --- | --- |
| `pnpm install --frozen-lockfile` (cây làm việc) | **Đạt**; "Lockfile passes supply-chain policies" (dùng kết quả kiểm đã lưu 1 phút trước đó) |
| `pnpm install --frozen-lockfile` (thư mục tạm, cache và store rỗng) | **Đạt**; 574/574 mục đạt chính sách, cài mới 459 gói |
| `pnpm test:e2e` trước khi sửa | 25 đạt, 2 lỗi (tái hiện đúng hai ca ở mục 7) |
| `playwright test --project=node-checks config-failure` sau khi sửa | 8/8 đạt |
| `pnpm test:e2e` sau khi sửa | **27/27** đạt |
| `pnpm lint`, `pnpm format:check`, `pnpm typecheck` | Đạt |
| `pnpm test:boundary` | Đạt (5 build; cây làm việc không đổi) |

- **Không chạy lại** (kết quả ở bảng mục 6 và mục 8 là của lần trước): `pnpm test`, `pnpm test:pms-build`, `pnpm test:pms-live`, kiểm đột biến. `pnpm build` không chạy riêng; E2E build bản production trước khi test. Closeout không đổi mã trong `src/`.
- **Cách sửa E2E:** hai ca "thiếu biến" chạy `next start` ở gốc repo nên Next nạp `.env.local` và điền lại biến bị bỏ. Nay `config-failure.spec.ts` chạy trong bản sao tạm do `createRuntimeProject()` dựng, không có tệp `.env*`, và xóa bản sao khi xong. Danh sách ca, biến môi trường, assertion và kiểm tra cấu hình lúc khởi động **không đổi**; không bỏ qua ca nào. Ca đối chứng dương chạy cùng bản sao nên chứng minh bản sao khởi động được.
- `.env.local` không bị xóa, đổi tên hay ghi: checksum SHA-256 và thời điểm sửa trước và sau trùng nhau. `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml` cũng không đổi trong closeout; không thêm ngoại lệ cài đặt.

## 7. Lỗi và giới hạn khi chạy

| Mục | Chi tiết |
| --- | --- |
| 2 ca E2E lỗi trong cây làm việc (**đã sửa ở closeout**) | Lúc triển khai: `config-failure.spec.ts`, ca "thiếu PMS_ORIGIN" và "không có biến nào", vì `next start` nạp `.env.local` của máy nên server khởi động và test chờ hết giờ. Không do mã FE-02. Cách sửa và kết quả 27/27: [mục 6.1](#61-closeout-chạy-mới-sau-báo-cáo-triển-khai) |
| `pnpm install --frozen-lockfile` (**đã hết ở closeout**) | Lúc triển khai bị chính sách `minimumReleaseAge` của pnpm từ chối cho `vite@8.4.0` (phát hành 2026-11-26T10:59:36Z, đã có trong lockfile từ trước FE-02); hạn chế hết lúc 2026-11-27T10:59:36Z và lần chạy mới đạt. Khi cài gói mới lúc triển khai, pnpm tự thêm `minimumReleaseAgeExclude` vào `pnpm-workspace.yaml`; thay đổi đó **đã được hoàn lại** |
| Chưa chạy | Linux, CI, staging, Firefox; hồi quy PMS đầy đủ (ngoài phạm vi); log của `next dev` |

## 8. Bằng chứng với PMS thật cục bộ

**Môi trường:** bản sao mã `hotel-system` `32091c75` (`src/main` sạch) build bằng Maven offline, Java 21, trong thư mục tạm; PostgreSQL 17 trong container riêng dùng một lần; chỉ nghe loopback; hồ sơ `dev` (dữ liệu demo giả lập); khóa dịch vụ sinh ngẫu nhiên. Nội dung được thiết lập qua luồng quản trị thật: nguồn `HOTEL_WEBSITE`, giá gốc, hai loại phòng công bố (một có ảnh), chính sách hủy, nội dung website xuất bản, mở đặt phòng, bản nháp mới và token preview do PMS phát. Container và tiến trình đã dừng; `git status` của repo PMS không đổi. Không dùng cơ sở dữ liệu phát triển đang chạy, không dùng production. Log PMS và log adapter không chứa khóa, mật khẩu hay token.

Chạy trọn trên mã cuối cùng: **17/17 ca đạt** qua 6 pha, mọi phản hồi đã qua chính adapter (schema canonical).

| Pha | TP | Kết quả quan sát |
| --- | --- | --- |
| `unpublished` (4) | 91 | `site-config`, `website-content`: `404 NOT_FOUND`; `room-types` rỗng; preview token giả `404`; tìm phòng `503 BOOKING_UNAVAILABLE` `BOOKING_DISABLED` |
| `published` (9) | 90…93 | `site-config` 200 rồi 304; `website-content` 200 rồi 304 (`ETag "website-content-v1"`), sáu trường `null`; preview `draftVersion=2`, token sai 404; 2 loại phòng, chi tiết 200 rồi 304, slug lạ 404; ảnh WebP card 794 B, detail và hero 2934 B, rồi 304; ảnh lạ 404; tìm phòng VND 3 đêm; báo giá `201` tổng `1500000`, `INSTANT`, cọc `NONE`; lỗi thật `422 ROOM_TYPE_NOT_PUBLISHED`, `409 SOLD_OUT` (`roomTypeCode`), `422 CAPACITY_EXCEEDED`, `400 INVALID_INPUT` (`checkInDate: PAST_DATE`); khóa sai `401` |
| `request-mode` (1) | 93 | Báo giá `REQUEST`, `required=false`, số tiền `0` |
| `deposit-required` (1) | 93 | Báo giá `PERCENTAGE` 30, cọc `450000` trên `1500000` |
| `client-ip-untrusted` (1) | PO-2 | Không cấu hình proxy tin cậy: 65 địa chỉ khách khác nhau vẫn chung bộ đếm, 5 lời gọi bị `429` kèm `Retry-After` |
| `client-ip-trusted` (1) | PO-2 | `LOGIN_THROTTLE_TRUSTED_PROXIES=127.0.0.1`: địa chỉ 1 bị `429` đúng 2/62, địa chỉ 2 vẫn đạt |

Một lần chạy trung gian có pha `deposit-not-operational` thất bại vì giả định sai của người viết test (báo giá không kiểm bộ lập lịch, chỉ submit kiểm); pha đã gỡ, ghi nhận ở [03 mục 1](03-api-integration.md#1-kiểm-kê-operation).

**Không chạy với PMS thật** (theo PO-6): submit, đối soát, lookup, exchange, chi tiết, hủy. Các luồng này mới chỉ được chứng minh với fixture và mock. Closeout: PO **chấp nhận** phạm vi xác minh cục bộ ở trên (PO-C3) và việc kiểm các luồng này bằng fixture, mock (PO-C4). Chấp nhận này không thay cho bằng chứng PMS test trước khi mở đặt phòng thật ([chiến lược kiểm thử](../../testing/test-strategy.md#báo-cáo-và-điều-kiện-nghiệm-thu)) và không đóng OPS-2.

### Chạy lại

Chuẩn bị một PMS test cục bộ với dữ liệu giả lập, rồi:

```bash
PMS_LIVE_ORIGIN=http://127.0.0.1:<cổng> PMS_LIVE_SERVICE_KEY=<khóa môi trường test> \
PMS_LIVE_PHASE=published PMS_LIVE_PREVIEW_TOKEN=<token> PMS_LIVE_UNPUBLISHED_CODE=<mã chưa công bố> \
PMS_LIVE_REPORT=<tệp bằng chứng> pnpm test:pms-live
```

Suite từ chối origin không phải loopback. Script dựng PMS và seed dữ liệu nằm trong thư mục tạm của phiên, **không** lưu trong repo; tệp bằng chứng cũng vậy.

## 9. Cải tiến test được hoãn (ghi nhận khi nghiệm thu)

Review độc lập của Codex: **APPROVE**, không BLOCKER hay MAJOR ([05 mục 5](05-tasks-and-readiness.md#5-nghiệm-thu-chính-thức)). Hai điểm MINOR được PO chấp nhận hoãn. **Kết quả đã ghi ở các mục trên giữ nguyên**; test FE-02 không được sửa hay chạy lại khi ghi nhận.

| ID | Test hiện có | Khoảng trống | Việc cần làm | Theo dõi |
| --- | --- | --- | --- | --- |
| F2-MN-1 | TP-F2-61, `operations/reads.test.ts` | Phản hồi thay thế dùng lại cùng thân với `ETag` mới, assertion chỉ kiểm `ETag`: chưa chứng minh thân được thay | Trả thân **khác**, kiểm dữ liệu trả về là thân mới và lần `304` kế tiếp trả đúng thân mới | FE-10 |
| F2-MN-2 | Pha `client-ip-untrusted`, `e2e/pms-live/verify.live.test.ts` | Chỉ đếm lời gọi bị `429`, đòi lớn hơn 0; lỗi ngoài dự kiến không làm test đỏ; không kiểm số lời gọi thành công | Kiểm số thành công và số `RATE_LIMITED`, cộng đủ tổng số gọi; mọi kết quả khác làm test đỏ | FE-09 và xác minh OPS-2 |
