# FE-02 — Trạng thái task và bàn giao

**Ngày:** 2026-11-27 · **Trạng thái:** **FE-02 đã được PO nghiệm thu chính thức** ([mục 5](#5-nghiệm-thu-chính-thức)). Chưa stage, chưa commit.

## 1. Trạng thái task

Thứ tự thực hiện đúng chỉ thị: T1, T2, T3a, T3b, T10a, T4, T5, T6, T7, T8, T9, T10, T11.

| Task | Nội dung | Trạng thái | Tệp chính | Bằng chứng ([04](04-test-plan.md)) |
| --- | --- | --- | --- | --- |
| T0 | Đặc tả và đối chiếu | Đã nghiệm thu | `docs/specs/FE-02/` | — |
| T1 | Transport | Xong | `lib/pms/transport/*`, `config.ts` | TP-F2-01…09 |
| T2 | Xác thực, `server-only`, ESLint, `boundary-check` | Xong | `eslint.config.mjs`, `e2e/boundary-check.mjs`, `temp-project.mjs` | TP-F2-22, 80, 81 |
| T3a | `ajv`, 20 schema, kiểm hai chiều | Xong | `contract/{schemas,validator}.ts` | TP-F2-10…19 |
| T3b | Sinh kiểu, drift | Xong | `scripts/pms-contract-types.mjs`, `contract/generated/` | TP-F2-20, 21 |
| T10a | Mock server | Xong | `e2e/support/mock-pms/` | TP-F2-85, 86 |
| T4 | Kết quả và 25 mã lỗi | Xong | `result.ts`, `errors.ts`, `operations/execute.ts` | TP-F2-30…33 |
| T5 | Nội dung công bố, loại phòng, ảnh, preview | Xong | `operations/{site-config,website-content,room-types,room-type-image,published}.ts` | `reads.test.ts` |
| T6 | Tìm phòng, báo giá | Xong | `operations/{availability,quote}.ts` | TP-F2-34 |
| T7 | Submit, đối soát | Xong | `operations/booking.ts`, `idempotency.ts` | TP-F2-40…52 |
| T8 | Manage Booking, tự hủy | Xong | `operations/manage-booking.ts` | TP-F2-70…73 |
| T9 | ETag, khử trùng, chính sách cache và idempotency | Xong | `etag-store.ts` | TP-F2-60…64, kiểm build |
| T10 | Xác minh: fixture, bí mật, bản build, PMS cục bộ | Xong | `e2e/pms-build-check.mjs`, `e2e/pms-live/` | TP-F2-70, 82, 87, 90…93 |
| T11 | Tài liệu, bàn giao | Xong | `docs/` | TP-F2-99 |

### Closeout

| Việc | Trạng thái | Tệp | Bằng chứng |
| --- | --- | --- | --- |
| Cách ly môi trường E2E khỏi `.env.local` | Xong, 27/27 | `e2e/config-failure.spec.ts`, `e2e/support/temp-project.mjs`, `temp-project.d.mts` | [04 mục 6.1](04-test-plan.md#61-closeout-chạy-mới-sau-báo-cáo-triển-khai) |
| `pnpm install --frozen-lockfile` | Đạt | không đổi tệp | [04 mục 6.1](04-test-plan.md#61-closeout-chạy-mới-sau-báo-cáo-triển-khai) |
| Cập nhật tài liệu | Xong | `docs/` | — |

## 2. Bàn giao cho review

- **Phạm vi diff:** `src/lib/pms/**`, `scripts/`, `e2e/**` (mới, `boundary-check.mjs` và `config-failure.spec.ts`), `eslint.config.mjs`, `package.json`, `pnpm-lock.yaml`, `vitest.live.config.mts`, tài liệu. Cây làm việc còn thay đổi tài liệu GOV-04 và FE-02 M0 chưa commit từ trước; chúng được giữ nguyên và chỉ bổ sung.
- **Base:** `develop` `a58fc63`.
- **Không có UI**, nên không có màn hình, viewport hay mockup để xem.
- **Điểm nên soi:** phân loại `sent` và `unknown` (`transport/failure.ts`, `operations/booking.ts`, `manage-booking.ts`); bộ nhớ ETag; kiểm `clientIp`; nhận diện redirect theo thông điệp lỗi của Node; bản sao tạm của `config-failure.spec.ts`.

## 3. Điều kiện còn mở

| Điều kiện | Chặn | Chủ trì |
| --- | --- | --- |
| Chỉ thị commit (review độc lập đã xong, [mục 5](#5-nghiệm-thu-chính-thức)) | Commit | Chủ repo |
| **OPS-2**: xác minh địa chỉ khách và giới hạn tần suất trên staging (PO-C5) | **Phát hành production** | FE-09, FE-11 |
| Sinh, lưu, vòng đời khóa idempotency và ý định đặt phòng; lịch đối soát; xử lý `unknown`, cọc `unknown` | Luồng đặt phòng | FE-07 |
| Xác định địa chỉ khách tin cậy, chống giả mạo `X-Forwarded-For` tại ingress, header an toàn, origin, giới hạn body và tần suất | Phát hành production (phần OPS-2) | FE-09 |
| Docker build context gồm `docs/development/contracts/`; cấu hình Caddy và proxy tin cậy; khóa dịch vụ; xác minh OPS-2 trên staging | Đóng gói và phát hành | FE-11 |
| Bằng chứng PMS thật cho gửi đặt phòng, đối soát, Manage Booking, hủy (ngoài phạm vi FE-02, PO-C4) | Mở đặt phòng thật | FE-07, FE-08, FE-10 |

## 4. Kết luận

**FE-02 FINAL CLOSEOUT COMPLETE.** Mã, test và kiểm chứng trong phạm vi đã đạt (AC-F2-01…16); `pnpm test:e2e` đạt 27/27 trong cây làm việc bình thường và `pnpm install --frozen-lockfile` đạt. PO đã chấp nhận phạm vi xác minh (PO-C3, PO-C4). Điều kiện **phát hành production** còn mở: **OPS-2** (FE-09, FE-11). Các trách nhiệm hoãn ở mục 3 và [06 mục 4](06-reconciliation-and-open-questions.md#4-giới-hạn-đã-biết-và-việc-hoãn). Commit chờ chỉ thị của chủ repo.

## 5. Nghiệm thu chính thức

Nguồn: chỉ thị "FE-02 Final Acceptance & GOV-05" của Product Owner (2026-11-27).

| Mục | Ghi nhận |
| --- | --- |
| Quyết định | **FE-02 được nghiệm thu chính thức** |
| Review độc lập (Codex) | **APPROVE**, theo thông báo của PO; báo cáo review không lưu trong repo |
| BLOCKER, MAJOR | Không |
| MINOR được chấp nhận hoãn | **F2-MN-1** (test thay `ETag` phải chứng minh thân đổi): FE-10. **F2-MN-2** (kiểm giới hạn tần suất khi proxy không tin cậy phải đếm thành công, bị giới hạn và loại lỗi lạ): FE-09 và OPS-2. Chi tiết: [04 mục 9](04-test-plan.md#9-cải-tiến-test-được-hoãn-ghi-nhận-khi-nghiệm-thu) |
| Không đổi | OPS-2 vẫn chặn phát hành production; trách nhiệm hoãn ở mục 3; không sửa mã, không chạy lại test khi ghi nhận |
