# GOV-04 — Tệp đã đổi, kiểm chứng, điểm còn mở và độ sẵn sàng FE-02

Thuộc [báo cáo đối chiếu](01-reconciliation-report.md); sai lệch và truy vết ở [02](02-discrepancy-resolution.md).

## 1. Hướng đồng bộ và nguồn chuẩn

Không thiết lập nguồn chuẩn mới. Canonical: `hotel-website/docs/development/contracts/public-api-v1/`. Bản sao chỉ đọc: `hotel-system/src/test/resources/contracts/public-api-v1/canonical/` (tập con 68 tệp mà test của PMS dùng; tệp mới của canonical không có test PMS nào đọc nên **không** được chép sang, đúng tiền lệ của BE-08/BE-13/BE-14/BE-19). Cây làm việc canonical đang ở HEAD `89c421c` cộng thay đổi GOV-04 chưa commit; README của bản sao PMS ghi nguồn đúng như vậy.

## 2. Tệp đã đổi

**hotel-website** (không đổi mã ứng dụng, dependency hay mockup):

| Loại | Tệp |
| --- | --- |
| Schema sửa (6) | `common`, `quote-response`, `booking-submit-request`, `booking-submit-response`, `error-envelope`, `reconcile-response` (`*.schema.json`) |
| Schema mới (2) | `website-content-response`, `website-content-preview-response` |
| Fixture sửa (3) | `quote.ok`, `booking-submit.request`, `booking-submit.request-mode-request` (thêm trường bắt buộc mới; vẫn hợp lệ) |
| Fixture mới (13) | `quote.ok.deposit-required`, `quote.ok.mode-request`, `booking-submit.confirmed.deposit-{none,awaiting,grace}`, `error.deposit-policy-changed`, `error.booking-unavailable-deposit-{account-not-configured,auto-cancel-not-operational}`, `reconcile.succeeded.deposit`, `reconcile.rejected.deposit-policy-changed`, `website-content.{ok,sparse,preview}` |
| Manifest | `fixtures/manifest.json`: 64 → 77 dòng (13 dòng mới, không dòng nào bị đổi hay xóa) |
| Negative control | `negative/negative-controls.json`: 39 → 81 (`NC-40`…`NC-81`; 39 mục cũ nguyên văn) |
| Tài liệu | `…/public-api-v1/README.md` (cập nhật trạng thái, bảng operation, bảng header, mục GOV-04), `docs/development/api-integration.md` (một đoạn cập nhật), `docs/specs/frontend/00-approved-baseline.md` và `01-implementation-roadmap.md` (trạng thái D-01, D-06, D-14, D-15 và mục 10), `docs/specs/GOV-04/` (ba tệp này) |
| **Giữ nguyên** | 58 fixture cũ không đổi, `reconcile.succeeded` và `booking-submit.confirmed` (có chủ đích, G4-12), toàn bộ thay đổi BE-19, `corpus/`, mọi mockup, `src/`, `package.json`, `e2e/`, các thay đổi của phiên khác (`.gitignore`, `README.md` gốc, `.vscode/`) |

**hotel-system** (không đổi mã nguồn ứng dụng `src/main`):

| Tệp | Thay đổi |
| --- | --- |
| `src/test/resources/contracts/public-api-v1/canonical/` (7 tệp: `common`, `quote-response`, `booking-submit-response`, `error-envelope`, `reconcile-response`, `quote.ok`, `manifest`) | làm mới từng byte; số tệp vẫn 68 |
| `src/test/resources/contracts/public-api-v1/PROVENANCE.sha256` | tái sinh theo quy trình README (chỉ 7 dòng đổi) |
| `src/test/resources/contracts/public-api-v1/README.md` | thêm mục "GOV-04 reconciliation" (nguồn, bảng thay đổi) |
| `src/test/resources/contracts/public-api-v1/be17/*.schema.json` (2 tệp) | **xóa**: lớp phủ BE-17 chỉ tồn tại vì canonical chưa có khối cọc; nay canonical có và chặt hơn |
| `src/test/java/com/pms/hotel/contract/PublicApiContractAssertions.java` | **gỡ cơ chế lớp phủ** (−30/+2 dòng): không tách `deposit` trước khi kiểm schema/so hình dạng nữa. Đây là keo test, không phải mã ứng dụng |
| `docs/specs/PMS-0034-public-api-contract.md` | cập nhật có chọn lọc: banner GOV-04, mục 3.3 (schema đã thêm), mục 5.2 (10 lỗi), mục 9 (đã triển khai; `site-config` không có `depositPolicy`; UTC) |

> **Lưu ý cho chủ repo (mở rộng phạm vi nhỏ, cần chấp thuận):** chỉ thị cho phép sửa tệp hợp đồng, bản sao đồng bộ và tài liệu liên quan; hai thay đổi `be17/` và `PublicApiContractAssertions.java` là test/keo của chính cơ chế đồng bộ. Không làm thì hợp đồng canonical mới không thể được test PMS dùng (`assertSameShape("fixtures/quote.ok.json")` so khối `deposit` của fixture với phản hồi đã bị gỡ khối). Hoàn tác độc lập: khôi phục hai tệp `be17/` và hàm `withoutBe17Extension` bằng `git checkout` (chưa commit).

## 3. Kiểm chứng (T6)

Mọi lệnh chạy cục bộ, ngày 2026-11-27. Script kiểm hợp lệ nằm **ngoài repo** (thư mục tạm của phiên; `jsonschema` 4.25.1 và `referencing` trong virtualenv tạm; không thêm phụ thuộc vào dự án), chạy trên chính các tệp canonical.

| # | Kiểm tra | Lệnh / cách chạy | Kết quả |
| --- | --- | --- | --- |
| 1 | Schema hợp lệ meta-schema | `verify_contract.py <canonical>` | 20/20 hợp lệ |
| 2 | Fixture dương theo manifest | cùng script | 77/77 dòng hợp lệ; 74 tệp fixture, 74 trong manifest, 0 dòng treo |
| 3 | Negative control bị từ chối | cùng script | 81/81 bị từ chối (39 cũ + 42 mới); 42 mới đã kiểm **từng cái đúng lý do dự định** |
| 4 | Manifest đầy đủ | cùng script | mọi tệp `fixtures/*.json` (trừ manifest) có dòng; mọi dòng có tệp |
| 5 | Phản hồi thật với schema mới | `--real hotel/target/public-api-responses` | 509 tệp: **508 hợp lệ, 1 không** (xem dưới). Riêng 189 tệp được ghi hoặc ghi đè trong lần chạy GOV-04: **189/189 hợp lệ** (exit 0) |
| 6 | Mẫu `website-content` từ DTO thật | chương trình Java tạm nạp `hotel/target/classes` + `ObjectMapper` mặc định | 3/3 hợp lệ (đủ trường, thưa, preview) |
| 7 | Đồng bộ bản sao | `cmp` từng tệp + `shasum -a 256 -c PROVENANCE.sha256` | 68/68 giống từng byte; 68/68 `OK` |
| 8 | Test hợp đồng PMS (đơn vị) | `python3 scripts/test/pms_test.py --size small --tests 'PublicApiContractDriftTest,PublicIdempotencyResponseRulesContractTest,JsonSchemaSubsetValidatorTest,PublicApiExceptionHandlerBusinessTest,PublicRoomTypeCodeRulesDriftTest'` | **TEST PASSED**, exit 0: 6 + 3 + 5 + 3 + 3 = 20 test, **0 skipped**. `PublicApiContractDriftTest` 3/3 không bị bỏ qua (kho `../hotel-website` có mặt); chạy hai lần: sau khi làm mới bản sao (trước khi sửa keo) và sau khi sửa keo |
| 9 | Test tích hợp PMS dùng hợp đồng | `python3 scripts/test/pms_test.py --size large --tests 'PublicReadApiIntegrationTest,PublicAvailabilityQuoteIntegrationTest,Be17InstantBookingIntegrationTest,Be18BookingRequestIntegrationTest,PublicIdempotencyHttpIntegrationTest,Be19ManageBookingIntegrationTest,Be20GuestCancellationIntegrationTest,Be21DirectBookingJourneyIntegrationTest,WebsitePublicContentHttpIntegrationTest'` | **TEST PASSED**, exit 0, 92 giây: 31 + 43 + 37 + 47 + 15 + 27 + 27 + 6 + 15 = **248 test, 0 failure, 0 error, 0 skipped**. Các test này kiểm phản hồi HTTP thật bằng **validator của PMS** với schema mới (gồm `if/then`, `maxProperties`) |

**Một tệp không hợp lệ ở mục 5:** `quote-response-13.json` (sửa lần cuối 14:27, trước lần hồi quy BE-21 bắt đầu 14:31 và không bị lần chạy GOV-04 ghi đè) mang `freeCancellationHours: 0`. Chuỗi văn bản chính sách của nó chỉ xuất hiện trong `AbstractBe20GuestCancellationTest` và `Be21…` (fixture nền BE-20 dùng `0`, ngoài enum `24/48/72`; BE-21/02 mục "Ghi nhận bảo lưu" đã ghi nhận). Lần chạy GOV-04 chạy lại cả `Be20` và `Be21` với validator PMS và đều đạt, nghĩa là test hiện tại không còn sinh quote như vậy; vì thế đây là tệp cũ của một lần chạy trước, **không tái hiện**, không phải sai lệch hợp đồng. Chốt chặn PD-3 ngăn chính sách `0` ở sản phẩm thật.

**Chưa chạy, không khẳng định:** toàn bộ hồi quy PMS (không cần, ngoài phạm vi); `RoomTypeImagePublicHttpIntegrationTest` (ảnh: chỉ đối chiếu mã); `lint`, `typecheck`, `build`, `vitest`, `playwright` của website (không đổi mã ứng dụng; `pnpm` không có trong môi trường phiên này); CI (workflow `Build and Test` của PMS không checkout `hotel-website`, nên `PublicApiContractDriftTest` **bị bỏ qua trong CI**; BE-21/02 mục 6 đã ghi, GOV-04 không thay đổi điều này); staging và PMS thật (không có). Test hợp đồng của PMS chưa dùng schema `website-content` (không có bản sao tương ứng).

## 4. Điểm còn mở

> Bảng dưới là hiện trạng **trước** nghiệm thu. Quyết định của PO cho từng điểm ở [mục 7](#7-nghiệm-thu-của-product-owner-2026-11-27).

| ID | Nội dung | Tác động | Cần |
| --- | --- | --- | --- |
| G4-12 | `deposit` của `CONFIRMED` tùy chọn ở schema, luôn có ở đặt phòng mới | FE-02 không được suy "không cọc" khi vắng khối | PO có muốn một task sửa lỗi nhỏ siết lớp kiểm câu trả lời đã lưu rồi bắt buộc trong schema không |
| G4-13 | `BOOKING_NOT_FOUND` thừa trong enum | Không có | Quyết định gỡ hay giữ |
| G4-14 | Schema request của khách lỏng hơn PMS | FE xử lý `INVALID_INPUT` + `fields[]` | Không |
| Q-OA | Có cần OpenAPI YAML ngoài JSON Schema + fixture (mục 7, điểm 2 của hợp đồng PMS; từ GOV-04 gốc) | Không chặn FE-02 | PO; chưa quyết định, không làm |
| CI | Drift bị bỏ qua trong CI của PMS | Hợp đồng lệch chỉ lộ khi chạy cục bộ | Cấu hình CI (BE-21/02 mục 6), ngoài GOV-04 |
| Commit | Thay đổi hợp đồng canonical + bản sao PMS + keo test + tài liệu hai repo đều chưa commit; hai repo cần cùng lên | Provenance PMS dựa trên cây làm việc | Chủ repo quyết định commit hai repo cùng lượt |
| Issue | #126 và #3 lỗi thời so với hợp đồng hiện tại (số schema/fixture/mã, thiếu `manage-*`, `website-content`, `deposit`) | Hiểu lầm khi đọc Issue | Chủ repo cập nhật; GOV-04 không sửa Issue |
| BE-22 | Kiểm chứng staging hoãn | Không có phản hồi thật từ môi trường triển khai | Sau BE-22 |

## 5. Độ sẵn sàng FE-02

**Sẵn sàng về hợp đồng, kèm điều kiện.** FE-02 (`hotel-website#3`) **chưa được bắt đầu**; chờ chỉ thị tường minh của PO.

Đã đạt: cả 14 operation đã có schema máy đọc (hoặc mô tả riêng cho ảnh) khớp triển khai; mock server dựng được từ `fixtures/manifest.json` (77 dòng, biến thể `REPLAY` giữ `responseHeaders`); 81 negative control và corpus `roomTypeCode` cho test adapter; bảng header/cache theo operation có trong README; baseline D-01 và D-06 đã xử lý ở phía hợp đồng.

Điều kiện:

1. **PO nghiệm thu GOV-04 và quyết định commit** canonical + bản sao PMS + keo test cùng lượt; trước đó FE-02 nên đọc cây làm việc.
2. **FE-02 xử lý `deposit` của `CONFIRMED` là tùy chọn** (G4-12) và phản hồi `PENDING_APPROVAL` không có khối này.
3. **Union kết quả** theo `outcome`, không theo status (cả hai là `201`); mã lỗi 25 giá trị, `DEPOSIT_POLICY_CHANGED` đưa khách về báo giá mới, `acceptedDepositPolicyRevision` luôn lấy từ `quote.deposit.policyRevision` (kể cả `NONE` và chế độ Request).
4. **Công cụ schema runtime (Q-07):** hợp đồng dùng JSON Schema 2020-12 có `$ref` giữa các tệp, `oneOf`, `if/then`, `const`, `maxProperties`. Việc chọn `ajv` hay dịch sang Zod là quyết định của FE-02/PO; GOV-04 không chọn công nghệ.
5. **Không có bằng chứng HTTP thật** cho `website-content` (chỉ mẫu từ DTO thật + test HTTP của PMS); cần kiểm lại ở staging sau BE-22.
6. FE-02 không phụ thuộc mockup; các cổng mockup (D-09, GOV-05) thuộc FE-03 trở đi.
7. Danh sách cập nhật Issue #3 cho chủ repo: "25 mã" (không phải 24), fixture `manage-*`, `error.manage-token-invalid`, `website-content` và `deposit`, `acceptedDepositPolicyRevision`, negative control mới.

## 6. Xác nhận giới hạn Git và phạm vi

Làm cục bộ; branch giữ nguyên (`hotel-website`: `develop`; `hotel-system`: `develop-v2`); **không** stage, commit, push, merge, rebase, tạo PR; **không** sửa GitHub Issue (chỉ đọc `hotel-system#126`, `hotel-website#3`); **không** truy cập VPS, triển khai, staging; **không** đổi mã ứng dụng của cả hai repo (chỉ keo test của PMS như mục 2); **không** thêm dependency; **không** sửa mockup; **không** bắt đầu FE-02. Phiên khác đồng thời sửa `.gitignore`, `README.md` gốc và `.vscode/` ở `hotel-website` (không liên quan); các thay đổi đó được giữ nguyên. Việc chạy test PMS tạo thêm tệp trong `hotel-system/target/` (đầu ra build, bị bỏ qua bởi git); nhật ký và script kiểm nằm ở thư mục tạm của phiên.

## 7. Nghiệm thu của Product Owner (2026-11-27)

**GOV-04 được PO nghiệm thu.** Nguồn: chỉ thị "GOV-04 Acceptance & FE-02 M0" ngày 2026-11-27. Nghiệm thu dựa trên kết quả kiểm chứng ở mục 3; không chạy thêm test nào cho GOV-04.

| Quyết định đã duyệt | Điểm liên quan |
| --- | --- |
| Đối chiếu D-01 và D-06 | G4-01…G4-07 |
| Tương thích hợp đồng BE-18, BE-19, BE-20 | [02 mục 4](02-discrepancy-resolution.md#4-be-18-be-19-be-20) |
| Gỡ schema lớp phủ BE-17 và phần keo test liên quan ở `hotel-system` | Mục 2, lưu ý "mở rộng phạm vi nhỏ": **đã được chấp thuận** |
| Giữ khối `deposit` của `CONFIRMED` là tùy chọn trong schema canonical. **Thiếu thông tin cọc không bao giờ được hiểu là "không cần cọc"** | G4-12 |
| Giữ `BOOKING_NOT_FOUND` để tương thích | G4-13 |
| Hoãn OpenAPI YAML | Q-OA |
| Hoãn cải tiến hạ tầng drift hợp đồng trong CI tới FE-10/FE-11 | Dòng "CI" ở mục 4 |
| Kiểm phản hồi `website-content` thật trong lúc tích hợp FE-02 | Mục 5 điều kiện 5 |
| Không cần thêm hồi quy PMS đầy đủ cho GOV-04 | Mục 3 |
| `ajv` được duyệt **về nguyên tắc** cho FE-02 (kiểm JSON Schema canonical); Zod giữ nguyên cho cấu hình ứng dụng và môi trường | [FE-02](../FE-02/02-technical-design.md) |

**Hiện trạng lúc đóng (kiểm chỉ đọc, 2026-11-27):** `hotel-website` đã commit và đẩy toàn bộ thay đổi GOV-04 ở `a58fc63` (`develop` trùng `origin/develop`). `hotel-system` còn 13 tệp **chưa commit**; 68/68 bản sao vẫn trùng byte với canonical đã commit và 68/68 khớp `PROVENANCE.sha256`.

**Giới hạn còn lại, giữ nguyên:**

- README bản sao của `hotel-system` vẫn ghi nguồn là "HEAD `89c421c` cộng thay đổi chưa commit"; nay canonical đã ở `a58fc63`. Cần cập nhật khi chủ repo commit `hotel-system` (GOV-04 không sửa thêm PMS ở bước đóng này).
- Nhật ký test PMS và script kiểm hợp lệ của mục 3 nằm trong thư mục tạm của phiên và **đã mất** khi máy khởi động lại ngày 2026-11-27 (khoảng 17:01). Các phản hồi thật ở `hotel-system/target/public-api-responses/` cũng không còn. Kết quả ghi ở mục 3 là kết quả đã chạy thật, nhưng không xem lại được nhật ký; muốn có bằng chứng mới phải chạy lại.
- Chưa chạy: hồi quy PMS đầy đủ, test ảnh, CI, staging. Drift hợp đồng vẫn bị bỏ qua trong CI của PMS.
- Issue `hotel-system#126` và `hotel-website#3` chưa được cập nhật (đề xuất nội dung mới cho #3: [FE-02/06](../FE-02/06-reconciliation-and-open-questions.md)).


**Việc đóng còn mở (ghi nhận khi triển khai FE-02, 2026-11-27) — GOV-04-CO-1:** README của bản sao hợp đồng ở `hotel-system` vẫn ghi commit nguồn lỗi thời (`89c421c` cộng thay đổi chưa commit); canonical đã commit ở `a58fc63` và 68/68 tệp JSON vẫn trùng byte. Cần cập nhật khi chủ repo commit `hotel-system`; chưa sửa tệp PMS nào ([FE-02/06 mục 3](../FE-02/06-reconciliation-and-open-questions.md#3-việc-đóng-gov-04-closeout)).
