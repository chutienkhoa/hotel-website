# FE-02 — Sai khác, mâu thuẫn, giới hạn, việc hoãn và Issue #3

**Ngày:** 2026-11-27 · **Trạng thái:** FE-02 đã được PO nghiệm thu ([05 mục 5](05-tasks-and-readiness.md#5-nghiệm-thu-chính-thức)).

## 1. Sai khác so với M0 đã nghiệm thu

**PO chấp nhận các sai khác nhỏ dưới đây (PO-C6, 2026-11-27).**

| # | M0 | Đã làm | Lý do |
| --- | --- | --- | --- |
| D-1 | Cây module | Thêm `operations/{catalog,execute,published}.ts`; công cụ test `e2e/support/{temp-project.mjs,pms-contract.ts,pms-harness.ts}`, `e2e/pms-build-check.mjs`, `e2e/pms-live/`, `vitest.live.config.mts` | Một đường đi chung cho 14 operation; tách kiểm build và kiểm PMS thật |
| D-2 | `pms-error` không có `category`, `next`, `replayed`; `invalid-response` không có `status` | Thêm; `meta.requestId` luôn có | Giữ ngữ nghĩa replay của từ chối đã lưu; feature không phải tra bảng lại |
| D-3 | Union submit không có `invalid-request`; union cancel chỉ nêu 5 nhánh | Thêm `invalid-request` (submit, đối soát); cancel thêm `key-conflict`, `invalid-request`, `invalid-input`, `not-processed` | Không gộp "chưa gửi" hay "chắc chắn chưa hủy" vào `unknown` |
| D-4 | Không quy định `clientIp` sai | `invalid-request`, không gửi | PO-2: không tin giá trị chưa kiểm; lỗi ghép nối ở FE-09 lộ ra ngay |
| D-5 | Đối soát "khoảng chờ 2 s, tối đa 5 lần" | Adapter gửi đúng một request; khoảng chờ là gợi ý cho FE-07 | PO-7: không retry tự động |
| D-6 | Sửa `secret-leak.spec.ts` và cho `playwright.config.ts` khởi động mock | Không đổi hai tệp; kiểm trong `test:pms-build` | Chưa có route nào gọi PMS trong bản build chính, kiểm ở đó sẽ rỗng nghĩa |
| D-7 | `boundary-check` sao chép `docs/development/contracts` và thêm một ca | Thêm đối chứng dương Server Component và hai ca vi phạm `lib/pms`; **không** sao chép `.env*` vào bản sao tạm | Chứng minh lỗi do ranh giới; không chép bí mật cục bộ |
| D-8 | ESLint: cấm ép kiểu, cấm `fetch` | Thêm cấm dùng cấu hình PMS ngoài `lib/pms`; tắt `no-empty-object-type` cho tệp sinh | AC-F2-01 |
| D-9 | PO-3 thay đề xuất timeout | Đọc công bố 5 s, tìm phòng/báo giá 10 s, submit/hủy 20 s; còn lại theo M0 | PO duyệt toàn bộ ma trận, `detail` giữ 10 s (PO-C1, PO-C2): [03 mục 5](03-api-integration.md#5-timeout) |

## 2. Mâu thuẫn và khoảng trống

| ID | Nội dung | Trạng thái |
| --- | --- | --- |
| U-1 | `client-architecture` và implementation plan FE-04 nêu "dùng nội dung công bố đã cache hợp lệ" khi PMS lỗi, trái `no-cache` của hợp đồng | **Đã quyết (PO-4): không bản cũ.** `client-architecture` đã cập nhật; implementation plan giữ nguyên văn, FE-04 phải theo PO-4 |
| U-2 | Giới hạn tần suất theo địa chỉ khách | Kiến trúc đã quyết (PO-2), đã xác minh cục bộ; **OPS-2 trên staging còn mở, chặn phát hành** |
| U-3 | Timeout | Đã quyết (PO-3); toàn bộ ma trận được duyệt (PO-C1, PO-C2) |
| U-4 | Preview: đặc tả đòi xem trước có bảo vệ, không task nào nhận route | Adapter xong; **trang xem trước là việc riêng tương lai, chưa có chủ** (PO-5) |
| U-5 | Môi trường PMS để xác minh thật | Đã giải quyết bằng PMS cục bộ (PO-6) |
| U-6 | Lưu khóa idempotency qua nhiều request | FE-07 (PO-7) |
| U-7 | PMS trả `500` mãi cho khóa hết 5 lần chiếm lại (suy từ mã) | Adapter cho `unknown`; FE-07 giới hạn số lần và xác nhận |
| U-8 | Schema request lỏng hơn PMS (G4-14) | Chấp nhận; xử lý `INVALID_INPUT` |
| U-9 | `boundary-check` bỏ qua `docs/` | Đã sửa |
| U-10 | Build cần `docs/development/contracts/` | Đã ghi cho FE-11 (mục 4) |
| U-11 | Tài liệu lỗi thời: Issue #3, #126; tài liệu phía PMS | Issue: mục 6. PMS: mục 3 |
| U-13 | Lý do `DEPOSIT_*` của `BOOKING_UNAVAILABLE` chỉ xuất hiện ở submit trên PMS thật | Quan sát, không trái hợp đồng; FE-06/FE-07 lưu ý |

## 3. Việc đóng GOV-04 (closeout)

**GOV-04-CO-1:** bản sao hợp đồng ở `hotel-system/src/test/resources/contracts/public-api-v1/` (README, bảng nguồn) vẫn ghi nguồn là "HEAD `89c421c` cộng thay đổi GOV-04 chưa commit". Canonical nay **đã commit ở `a58fc63`**. Kiểm ngày 2026-11-27: 68/68 tệp JSON của bản sao trùng byte với canonical hiện tại. Cần cập nhật commit nguồn khi chủ repo commit `hotel-system` (bản sao đó vẫn chưa commit). **FE-02 không sửa tệp PMS nào.**

## 4. Giới hạn đã biết và việc hoãn

### Giới hạn

- Submit, đối soát, Manage và hủy **chưa chạy với PMS thật** (PO-6); mock không chứng minh hành vi ghi. PO chấp nhận phạm vi này cho FE-02 (PO-C4).
- Chưa kiểm trên Linux, CI hay staging; drift hợp đồng không chạy trong CI của PMS.
- Nhận diện redirect dựa trên thông điệp lỗi của Node 24.22.3; có test sẽ đỏ nếu đổi.
- Log của `next dev` chưa kiểm (chỉ kiểm `next start`).
- Kiểu sinh ra không thể hiện `if/then`; schema là phán quyết. Ràng buộc chéo trường (tiền, hạn cọc) do PMS thực thi.
- Bộ nhớ ETag nằm trong từng tiến trình, không giới hạn số mục (chỉ giữ tài nguyên PMS trả `200`; `NOT_FOUND` bị bỏ).
- Ảnh được truyền theo luồng, adapter không đặt trần kích thước; người gọi phải đọc hết hoặc hủy.
- `OpenAPI YAML` hoãn (GOV-04). `BOOKING_NOT_FOUND` giữ để tương thích, PMS không sinh.
- Hai mục từng ghi ở đây (2 ca E2E phụ thuộc `.env.local`; `pnpm install --frozen-lockfile` bị chặn tạm) **đã hết ở closeout** ([04 mục 6.1](04-test-plan.md#61-closeout-chạy-mới-sau-báo-cáo-triển-khai)).

### Việc thuộc task sau

| Task | Trách nhiệm |
| --- | --- |
| **FE-04** | Trang đọc PMS phải chịu được `pms-error`/`transport` (không có bản cũ); nếu bật render tĩnh thì đo lại build |
| **FE-05** | Route ảnh cùng origin, header bất biến, `images.localPatterns` |
| **FE-06** | Hủy phản hồi tìm phòng cũ (truyền `signal`); báo giá thành công không bảo đảm submit được |
| **FE-07** | Sinh, **lưu** và vòng đời khóa idempotency cùng ý định (gửi lại đúng nội dung); lịch đối soát và giới hạn số lần; xử lý `unknown`; hiển thị cọc `unknown` mà không nói "không cần cọc" |
| **FE-08** | Trang đọc `#token=`, cookie phiên, `no-store`, `noindex`; cảnh báo chuyển khoản đến sau khi hủy; `deposit: null` không nghĩa là không cần cọc |
| **FE-09** | Xác định địa chỉ khách **tin cậy** từ request đến và truyền vào `context.clientIp`; chống giả mạo `X-Forwarded-For` tại ingress; header an toàn, origin, giới hạn body và tần suất; **F2-MN-2** khi xác minh OPS-2 ([04 mục 9](04-test-plan.md#9-cải-tiến-test-được-hoãn-ghi-nhận-khi-nghiệm-thu)) |
| **FE-10** | E2E luồng ghi với PMS test; drift hợp đồng trong CI; **F2-MN-1** ([04 mục 9](04-test-plan.md#9-cải-tiến-test-được-hoãn-ghi-nhận-khi-nghiệm-thu)) |
| **FE-11** | Docker build context gồm `docs/development/contracts/`; cấu hình Caddy và `LOGIN_THROTTLE_TRUSTED_PROXIES` (cũng ảnh hưởng giới hạn đăng nhập nhân viên); xác minh **OPS-2** trên staging; cấp và quay vòng khóa dịch vụ |
| *(chưa có chủ)* | **Trang xem trước (preview)** có bảo vệ |

## 5. Bằng chứng kiểm chứng M0

Chạy ngày 2026-11-27, Node 24.22.3, thư mục tạm của phiên (không lưu trong repo). Đã được thay bằng test trong repo cho SP-1, SP-1b, SP-2, SP-3.

| ID | Việc | Kết quả |
| --- | --- | --- |
| SP-0 | `npm view`; cài thử `ajv@8.20.0`, `json-schema-to-typescript@16.0.0` ở thư mục riêng; `npm audit` | 0 lỗ hổng, không script cài đặt |
| SP-1 | `Ajv2020` trên 20 schema | Strict mặc định 3 schema lỗi; tắt hai cờ 20/20; 77/77, 81/81, 26/26 |
| SP-1b | Sinh kiểu, `tsc --strict` | Đạt |
| SP-2 | `next build` với schema import từ `docs/` | Đạt; thiếu `docs/` thì lỗi |
| SP-3 | `fetch` của Node với hai server loopback | Mặc định lộ `X-PMS-Service-Key` qua redirect; `redirect: 'error'` chặn |

## 6. Nguồn đã đọc khi triển khai

Sáu tài liệu M0; 20 schema, `manifest.json`, negative control, corpus và README hợp đồng; mã FE-01 (`lib/config`, instrumentation, proxy), cấu hình công cụ; `hotel-system` `32091c75` chỉ đọc: `ClientIpResolver`, các `PublicApi*Filter`, `PublicServiceKey*`, `PublicApiSecurityConfig`, controller `Public*`, `PublicCachedResponder`, `PublicRequestBodyReader`, `PublicRoomTypeImageService`, `application.yml`, BE-22/02, /03, /06; thêm các lớp quản trị cần để seed dữ liệu thử.

## 7. Issue #3: yêu cầu lỗi thời và mô tả đề xuất

**Không cập nhật GitHub.** Điểm lỗi thời:

| Trong Issue #3 | Hiện trạng |
| --- | --- |
| "fixture dựa trên … `PMS-0034-public-api-contract.md`" | Nguồn máy đọc là `docs/development/contracts/public-api-v1/` |
| "bảng 24 mã" | 25 mã |
| Không nêu `website-content`, preview, `manage-*`, ảnh | 14 operation |
| Không nêu đặt cọc | `quote.deposit`, `acceptedDepositPolicyRevision`, `deposit` tùy chọn ở `CONFIRMED` (thiếu ≠ không cần cọc) |
| "schema runtime" chưa chọn công nghệ | `ajv` 8.20.0; Zod chỉ cho cấu hình |
| "nội dung công bố có thể cache" | Hỏi lại bằng `ETag`, không TTL, không bản cũ |
| "Mọi negative control bị adapter từ chối khi parse response" | Negative control của request bị chặn trước khi gửi |
| Không nêu redirect, rate limit, xác minh PMS thật | Đã làm |

Mô tả đề xuất (dán thay nội dung Issue #3 khi chủ repo muốn):

```markdown
**Task ID:** FE-02 · **Parent:** chutienkhoa/hotel-system#30 · **Repo:** hotel-website · **Milestone:** M1 · **Gap:** G-26
**Phụ thuộc:** FE-01 (đã nghiệm thu), GOV-04 (đã nghiệm thu 2026-11-27)

## Mục tiêu
`src/lib/pms` (chỉ server) là ranh giới tích hợp duy nhất giữa website và PMS `/api/public/v1`.
Đặc tả: `docs/specs/FE-02/`. Hợp đồng: `docs/development/contracts/public-api-v1/`.

## Phạm vi
- Transport: xác thực dịch vụ, timeout có hủy, chặn redirect, phân loại lỗi, log không PII/bí mật.
- Kiểm request/response bằng JSON Schema canonical (ajv); kiểu TypeScript sinh từ schema.
- Adapter cho 14 operation; kết quả có kiểu cho 25 mã lỗi; union đặt phòng và đối soát.
- Không tự retry, không tự đổi khóa; replay qua header `Idempotency-Replayed`.
- Thiếu khối `deposit` ở CONFIRMED không bao giờ nghĩa là không cần cọc.
- ETag cho nội dung công bố; mock server theo manifest.
- Ngoài phạm vi: UI, route, cookie phiên, lưu khóa qua request, trang preview.

## Acceptance Criteria
- [ ] AC-F2-01…16 trong `docs/specs/FE-02/01-business-spec.md` mục 5.
```

## 8. Sai khác so với chỉ thị triển khai

| Nội dung | Ghi chú |
| --- | --- |
| pnpm tự thêm `minimumReleaseAgeExclude: vite@8.4.0` khi cài gói | Đã hoàn lại `pnpm-workspace.yaml` về nguyên trạng |
| Xác minh PMS cục bộ dùng bản sao mã PMS và container PostgreSQL riêng; đã tạo dữ liệu thử (gồm tài khoản ngân hàng giả, báo giá) trong cơ sở dữ liệu dùng một lần | Container và tiến trình do phiên tạo đã dừng; repo PMS và cơ sở dữ liệu đang chạy sẵn không bị đụng |
| Cần sửa tạm mã nguồn khi kiểm đột biến | Mỗi lần đều khôi phục; test cuối chạy trên mã đã khôi phục |
| Không có | Không UI, không FE-03, không đổi mockup, hợp đồng canonical, mã PMS, GitHub; không stage, commit, push, merge, rebase; không triển khai |
