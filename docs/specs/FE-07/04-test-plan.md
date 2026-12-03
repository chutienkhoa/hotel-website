# FE-07 — Kế hoạch kiểm thử

**Ngày:** 2026-12-01 · Mức tương ứng rủi ro ([chiến lược](../../testing/test-strategy.md)). Kiểm theo mốc; **regression đầy đủ chỉ ở M6** và cần PO cho phép. Không lưu ảnh chụp.

Bộ tài liệu: [01](01-business-spec.md) · [02](02-technical-design.md) · [03](03-api-integration.md) · **04** · [05](05-tasks-and-readiness.md) · [06](06-reconciliation-and-open-questions.md) · [07](07-design-gate5-requirements.md) · [08](08-content-vi-en.md) · [09](09-acceptance-record.md).

## 1. Ca của M1

| ID | Nội dung | Tệp | Tiêu chí |
| --- | --- | --- | --- |
| TP7-01 | Kiểm thông tin khách khớp PMS | `features/booking/guest.test.ts` (79 sau [STG-WEB-BUG-01](#7-stg-web-bug-01-kiểm-thông-tin-khách-2026-12-02)) | AC-F7-04; D1, D2 |
| TP7-02 | Máy trạng thái, bộ nhớ trang, xóa dữ liệu khách, server không ghi | `flow/reducer.test.ts` (21) | AC-F7-07, 10, 13, 15, 16 |
| TP7-03 | Biên ba cửa: origin, JSON, cỡ, schema, thiếu bí mật, lỗi theo ô | `checkout-routes.test.ts` (46, gồm TP7-03…08, 12) | AC-F7-16 |
| TP7-04 | Bàn giao báo giá, cookie: cờ, mã hóa, hết hạn, sửa đổi, cỡ; không lộ khóa và thông tin khách trong trả lời, log | như trên | AC-F7-16 |
| TP7-05 | Gửi trùng, đồng thời, mất cookie, sau khi đã đặt | như trên | AC-F7-09 |
| TP7-06 | Mất phản hồi, quá hạn, gửi lại cùng khóa và nội dung, giới hạn lượt | như trên | AC-F7-09, 13 |
| TP7-07 | Khôi phục: "không thấy" trước và sau hạn, quá 47 giờ, khởi động lại, request cũ tới muộn | như trên | AC-F7-13 |
| TP7-08 | Ánh xạ mọi mã từ chối, cọc ba trạng thái, Request, lỗi PMS | như trên | AC-F7-10, 11, 12, 14 |
| TP7-09 | Sổ lần gửi | `recovery.test.ts` (21, gồm TP7-10) | — |
| TP7-10 | Quy tắc kết luận và ghi sổ theo kết quả | như trên | AC-F7-13 |
| TP7-11 | Bộ điều khiển: một khóa, mạng hỏng, quá hạn, tự hỏi 5 lần, không tự gửi lại | `client/checkout.test.ts` (10) | AC-F7-13 |
| TP7-12 | Giới hạn tần suất; bộ điều khiển chạy cùng ba cửa thật | `limit.test.ts`, `checkout-routes.test.ts` | AC-F7-14 |
| TP7-13 | Cấu hình bí mật đặt phòng, khởi động thiếu cấu hình | `lib/config/*.test.ts`, `e2e/config-failure.spec.ts` | — |
| TP7-14 | Ranh giới server/client, quét lộ bí mật trong bản build | `e2e/boundary-check.mjs`, `e2e/secret-leak.spec.ts` | AC-F7-16 |
| TP7-15 | Không hồi quy FE-06 sau khi đổi bàn giao báo giá | `e2e/booking.spec.ts` (Chromium) | — |

Các ca ba cửa chạy tới PMS giả lập dựng từ fixture canonical. Thời gian hết hạn được giả lập bằng đồng hồ, không chờ 15 phút.

## 2. Kết quả M1 (2026-12-01, Node 24, cây làm việc chưa commit trên `3db2726`)

| Lệnh | Phạm vi | Kết quả |
| --- | --- | --- |
| `pnpm lint`, `pnpm typecheck`, `prettier --check` tệp đã đổi | repo | đạt |
| `vitest run` có chọn lọc: `features/booking`, `lib`, `features/contact`, `features/seo`, ảnh phòng, `i18n`, cấu hình khởi động | 36 tệp | 1330 đạt |
| `playwright test secret-leak config-failure client-ip booking.spec` (`node-checks`, `chromium`), bản sao tách biệt, build production | 60 ca | 60 đạt |
| `pnpm test:boundary` trong bản sao | 7 vi phạm cố ý | build thất bại đúng ở cả 7; đối chứng đạt |
| Chạy thử qua HTTP trên `next start` với PMS giả lập | báo giá → mở → gửi mất phản hồi → báo giá khác → kiểm tra | `unknown` → `previous-booked` (1 đối soát) → `booked`; 1 lần gửi; log không có thông tin khách hay bí mật |
| Cú pháp ICU của chuỗi `booking.checkout` (VI, EN) | 91 khóa mỗi ngôn ngữ | không lỗi |

Playwright và kiểm ranh giới chạy trước lần sửa cuối ở `status.ts` và lượt hỏi khi mở lại trang; sau lần sửa đó đã chạy lại lint, typecheck, Vitest chọn lọc, build production và chạy thử HTTP.

**Không chạy:** regression đầy đủ, WebKit, E2E ngoài danh sách trên, PMS thật. Không có ảnh chụp.

### Kiểm cấu hình cục bộ khi nghiệm thu M1 (2026-12-01)

Sau khi thêm `BOOKING_ATTEMPT_SECRET` vào `.env.local`, server `next dev` đang chạy tự nạp (không khởi động lại). Trên server đó, với PMS Local: tìm phòng → báo giá có `token` → `attempt` `ready` (cookie đúng cờ, gọi lại ra cùng lần đặt) → `status` không `attemptId` trả `not-booked` → `attempt` lại trả `new-quote` → `submit` không cookie trả `none`. Tạo **một báo giá** ở PMS Local; **không** gọi gửi đặt phòng hay đối soát; không tạo đặt phòng. Đây không phải kiểm tích hợp PMS (thuộc M4).

## 3. Ca theo thiết kế Cổng 5

TP7-16…20 và TP7-25 (phần M2) đã chạy ở M2 ([mục 3.1](#31-kết-quả-m2-2026-12-01)); TP7-16…18 (S3) và TP7-21 ở M3 ([mục 3.2](#32-kết-quả-m2-follow-up-và-m3-2026-12-01)); phần còn lại thêm khi triển khai.

| ID | Nội dung | Màn | Mốc |
| --- | --- | --- | --- |
| TP7-16 | Bố cục 1440, 768, 390, không cuộn ngang 320; đích chạm ≥ 44; bàn phím, focus lỗi, thông báo trạng thái; Chromium và WebKit | S1–S11 | M2–M5 |
| TP7-17 | Không banner; vỏ, đường dẫn, thanh bước đúng bước (S8, S9 ở bước 2) | S2–S10 | M2–M5 |
| TP7-18 | Không có nội dung cấm ([07 mục 4](07-design-gate5-requirements.md#4-không-được-bổ-sung)); chữ lấy từ `booking.checkout`, VI và EN | S1–S11 | M2–M5 |
| TP7-19 | S1: nút theo trạng thái báo giá và đặt phòng; D4 | S1 | M2 |
| TP7-20 | S2: kiểm ô, bộ đếm, tóm tắt nhiều loại phòng, hiệu lực khi thu gọn, không gọi PMS | S2 | M2 |
| TP7-21 | S3: ba biến thể, đồng ý, khóa khi hết hạn | S3, S7 | M3 |
| TP7-22 | S4, S8, S9: khóa khi gửi; so sánh chỉ từ PMS; đúng một nguyên nhân | S4, S8, S9 | M4 |
| TP7-23 | S5, S6: năm trạng thái cọc, sao chép, rút gọn; không "đã xác nhận" ở Request | S5, S6 | M5 |
| TP7-24 | S10: mọi biến thể, không hành động đặt mới khi chưa rõ, sau tải lại không có dữ liệu | S10 | M5 |
| TP7-25 | S11: từng trạng thái, đếm giây, không tự gửi lại | S11 | M2–M5 |

### 3.1 Kết quả M2 (2026-12-01)

Node 24, cây làm việc chưa commit trên `3db2726`.

| Lệnh | Phạm vi | Kết quả |
| --- | --- | --- |
| `pnpm lint`, `pnpm typecheck` | repo | đạt |
| Vitest: `booking` (feature và template), `lib`, `app`, `seo`, `i18n`, `components/ui`, vỏ | 37 tệp | 1360 đạt |
| `playwright test checkout.spec` — `chromium`, `webkit`; bản sao tách biệt, build production, PMS giả lập | 14 ca mỗi trình duyệt | 28 đạt |
| Ca FE-06 liên quan (`booking`, `navigation`, `home`, lọc theo tên) — `chromium`, `webkit` | 32 ca mỗi trình duyệt | 64 đạt. Chạy trước lần sửa cuối ở bố cục cột phải và thanh bước của `/booking`, không đụng trang kết quả |
| Server Local của PO (`:3000`, PMS `:8080`), Chromium headless: `vi` 1440 và 768, `en` 390 | báo giá → `/booking` → lỗi ô → hợp lệ → quay lại; `/booking`, `/en/booking` vào thẳng | ảnh phòng hiện đủ, focus ô sai, giữ báo giá, không cuộn ngang, mỗi lượt một lời gọi báo giá, không lỗi console hay API |

Ca FE-06 "trang phục hồi từ bộ đệm router" được sửa theo D4 (báo giá còn hạn được giữ). Hết hạn kiểm bằng đồng hồ giả của Playwright và của test đơn vị, không chờ 15 phút. **Không chạy:** regression đầy đủ, Firefox, thiết bị thật, trình đọc màn hình. **Chưa kiểm trên PMS Local:** hết hạn, đóng đặt phòng, giới hạn, gián đoạn (không đổi cấu hình hay dữ liệu của PO). Không gửi đặt phòng. Ảnh chụp tạm đã xóa.

### 3.2 Kết quả M2 follow-up và M3 (2026-12-01)

Node 24, cây làm việc chưa commit trên `3db2726`. Playwright chạy trên bản sao tách biệt, build production, PMS giả lập.

| Lệnh | Phạm vi | Kết quả |
| --- | --- | --- |
| `pnpm lint`, `pnpm typecheck`, `prettier --check` tệp đã đổi | repo | đạt |
| `vitest run src/features src/templates src/app src/i18n src/components src/lib src/instrumentation-node.test.ts` (trước hai điều chỉnh chữ) | 63 tệp, 1764 ca | 1763 đạt; 1 ca trượt có sẵn ở HEAD: `theme.test.ts` bắt mã màu trong chú thích của `editorial.ts` |
| `vitest run src/components src/templates/modern-tropical/booking` (sau cùng) | 3 tệp | 75 đạt |
| `playwright test checkout.spec` — `chromium` (sau điều chỉnh cỡ chữ) | 26 ca | 26 đạt |
| `playwright test checkout.spec` — `webkit` | 26 ca | 25 đạt, 1 ca cỡ chữ trượt do chạy đua trong test (đo trước khi khối mở); đã sửa test |
| Sau điều chỉnh ô đồng ý: lọc ca đồng ý, cỡ chữ, bố cục, đường đi S1→S3 — `chromium`, `webkit` | 11 ca mỗi trình duyệt | 22 đạt |
| `playwright test booking.spec` (FE-06) — `chromium`, `webkit` | 42 ca mỗi trình duyệt | 84 đạt; `chromium` chạy lại sau điều chỉnh cỡ chữ: 42 đạt |
| `secret-leak`; ca `navigation`, `home` liên quan đặt phòng (`chromium`) | 3 và 15 ca | đạt |
| Server Local của PO (`:3000`, PMS `:8080`), Chromium: `vi` 1440, 768, 390; `en` 390, 1440 | `/rooms` → `/booking` → `/booking/review` → chỉnh sửa → quay lại; Back/Forward; đổi ngôn ngữ; hết hạn (đồng hồ giả, 768) | không lỗi console hay API; chỉ gọi `/api/booking/quote`; không dữ liệu khách trong bộ nhớ trình duyệt |
| Như trên, Chromium và WebKit | mở trực tiếp `/booking/review`, `/en/booking/review`, `/en/booking`, `/rooms`, `/en/rooms` | 200, `noindex` ở trang đặt phòng, không lỗi |

PMS Local không có đặt cọc, nên biến thể có cọc và Request chỉ kiểm bằng PMS giả lập. **Không chạy:** regression đầy đủ, Firefox, thiết bị thật, trình đọc màn hình. Không gửi đặt phòng, không đối soát. Ảnh chụp tạm đã xóa.

Trong lúc kiểm, server `next dev` của PO (tiến trình khởi động lại giữa phiên sửa mã, không do Claude Code) còn giữ HTML phía server bản cũ của khối báo giá và báo lệch hydration; một lần sửa tệp làm nó biên dịch lại và hết lỗi. Bản build production không có lỗi này.

### 3.3 Điều chỉnh giao diện FE-06 và Room Detail (2026-12-01)

Cùng cây làm việc, sau mục 3.2. Playwright trên bản sao tách biệt.

| Lệnh | Phạm vi | Kết quả |
| --- | --- | --- |
| `pnpm lint`, `pnpm typecheck`, `prettier --check` | repo, tệp đã đổi | đạt |
| `vitest run src/features src/templates src/app src/i18n src/components` | 44 tệp, 784 ca | 783 đạt; ca trượt có sẵn ở HEAD như mục 3.2 |
| `playwright test rooms.spec booking.spec` — `chromium`, `webkit` (sau bố cục Room Detail và bỏ ảnh rộng) | 62 ca mỗi trình duyệt | 124 đạt. Gồm cỡ chữ báo giá và kiểm tra lưu trú; chưa chọn ngày, 1, 5, 10, 30 đêm; tab đứng yên; thứ tự một cột dưới 1280 |
| `playwright test checkout.spec` — `chromium`, `webkit` (sau ẩn thanh cuộn) | 30 ca mỗi trình duyệt | 60 đạt. Ca xin báo giá chờ khi chạm trần 30 báo giá mỗi phút của website |
| Server Local của PO, Chromium **có thanh cuộn thật** | `vi` 1440, `en` 390: báo giá; Room Detail `vi` 1440 (1, 5, 10, 30 đêm), `en` 390 (10 đêm), `en` 1440; bốn loại phòng còn lại ở 768 | không thanh cuộn và không chừa chỗ ở vùng báo giá, cuộn bằng bánh xe và `PageDown`; không ảnh trong khối tab; tổng đủ cả kỳ; không lỗi console hay API |

**Chưa kiểm:** Firefox và Edge (chưa cài trình duyệt thử), Safari thật, cảm ứng trên thiết bị thật. Phím mũi tên: WebKit chạy không giao diện không cuộn vùng con dù có thanh cuộn hay không, nên kiểm bằng `PageDown`.

### 3.4 Kết quả M4 và M5 (2026-12-01)

Node 24, cây làm việc chưa commit trên `3db2726`. Playwright chạy trên bản sao tách biệt, build production, PMS giả lập.

Ca mới: `e2e/result.spec.ts` (TP7-22…25), `checkout/outcome.test.tsx`, `features/booking/result-format.test.ts`; bổ sung `flow/reducer.test.ts`, `client/checkout.test.ts`. Sửa ca M3 theo hành vi mới trong `checkout.spec.ts` và `checkout.test.tsx` (bấm gửi mở lượt gửi; báo giá mới khác thì hiện bảng so sánh).

| Lệnh | Phạm vi | Kết quả |
| --- | --- | --- |
| `pnpm lint`, `pnpm typecheck`, `prettier --check` tệp đã đổi | repo | đạt |
| `vitest run src/features src/templates src/app src/i18n src/components src/lib src/instrumentation-node.test.ts` | 65 tệp, 1810 ca | 1809 đạt; 1 ca trượt có sẵn ở HEAD (`theme.test.ts`, P4) |
| `playwright test result.spec` (mới) — `chromium`, `webkit` | 23 ca mỗi trình duyệt | 46 đạt |
| `playwright test checkout.spec` — `chromium`, `webkit` | 30 ca mỗi trình duyệt | 60 đạt |
| `playwright test booking.spec shell.spec navigation.spec` (hồi quy FE-06 và header) — `chromium`, `webkit` | 113 ca mỗi trình duyệt | 226 đạt |
| `playwright test` — `node-checks` (`secret-leak`, `config-failure`, `client-ip`) | 18 ca | 18 đạt |
| `pnpm test:boundary` trong bản sao | 7 vi phạm cố ý | build thất bại đúng ở cả 7 |

Tình huống khó tái hiện dùng PMS giả lập (trễ, mất phản hồi, ngắt kết nối, từ chối) và đồng hồ giả. Website nhận tối đa 15 lượt gửi mỗi phút cho cả server nên `result.spec` giãn các lượt gửi 4 giây. Đường kết luận sau "hạn báo giá cộng 2 phút" chỉ kiểm ở mức đơn vị (đồng hồ server).

**PMS thật Local** (`:3000` → `:8080`, Chromium; chỉ đọc database để đối chiếu):

| Đặt phòng thử | Do ai | Reservation ID | Trạng thái |
| --- | --- | --- | --- |
| `EX159DZ30A` / `R20261201-000001`, Single Room × 2, 01/12 → 20/12/2026, 38.000.000 VND | PO | `20f7419c-9949-44a1-bd3f-1d68148bf8e1` | `CONFIRMED` |
| `48MYYFRMVA` / `R20261201-000002`, "FE07 TEST Recovery", Single Room 101, 16/03 → 17/03/2027, 1.000.000 VND | Claude Code (tối đa một, PO cho phép) | `92d66ebc-9ba8-4a38-af87-1f122e09a6c6` | `CONFIRMED` |

Trạng thái trong bảng là lúc kiểm; lúc ghi nghiệm thu (16:09) `EX159DZ30A` đã là `CHECKED_IN` ([09 mục 3](09-acceptance-record.md#3-nghiệm-thu-tích-hợp-với-pms-thật)).

Ca khôi phục (`48MYYFRMVA`): trình duyệt chặn phản hồi lượt gửi và cửa trạng thái → S10, nút header khóa, không mã; tự hỏi dừng, không gửi lại; tải lại → kết quả rút gọn đúng mã; tải lại lần nữa, đổi sang EN, mở thẳng `/en/booking/result` → cùng mã; một lượt gửi; bộ nhớ trình duyệt không có dữ liệu khách; không lỗi console (không lệch hydration). Mở thẳng `/booking`, `/booking/review`, `/booking/result` và bản EN (Chromium 1440, 390; WebKit 768): `200`, `noindex`, không cuộn ngang, không lỗi. **Không tự xóa dữ liệu thử.**

**Không chạy:** regression đầy đủ, Firefox, thiết bị thật, trình đọc màn hình. Instant có cọc và Request chỉ kiểm bằng PMS giả lập. Ảnh chụp tạm đã xóa.

## 4. Các mốc sau

PO 2026-12-01: kiểm tích hợp với PMS thật làm **từ M4**; kiểm **WebKit** làm khi có giao diện luồng đặt phòng.

| Mốc | Kiểm |
| --- | --- |
| M2, M3 | component, bàn phím, VI/EN, 320…1440; E2E theo màn hình mới trên Chromium **và WebKit** |
| M4 | smoke ghi với PMS thật trên môi trường tách riêng ([06 mục 7](06-reconciliation-and-open-questions.md#7-d12-pms-tách-riêng-và-database-tạm-chưa-thực-hiện)); hợp đồng [03 mục 7](03-api-integration.md#7-cần-kiểm-với-pms-thật-m4-m6) |
| M5 | kết quả, cọc, chưa rõ, tải lại, Back |
| M6 | F7-F6-1…7, AC-F7-01…18, regression đầy đủ |

### F7-F6 cần chuẩn bị (M6)

| ID | Việc | Cách chuẩn bị |
| --- | --- | --- |
| F7-F6-1 | Request | PO đổi chế độ trong PMS Admin ([cách làm](#bật-instant-có-cọc-và-request-trên-pms-local-po-thực-hiện)) |
| F7-F6-2 | Cọc | đặt chính sách và tài khoản nhận qua API, bật scheduler ([cách làm](#bật-instant-có-cọc-và-request-trên-pms-local-po-thực-hiện)) |
| F7-F6-3 | Quy tắc lưu trú | đặt qua API |
| F7-F6-4 | Đóng đặt phòng | PMS Admin |
| F7-F6-5 | Hết phòng | dữ liệu thử |
| F7-F6-6 | Giá đổi, `429` | đổi bảng giá; gửi vượt mức bằng script |
| F7-F6-7 | Bàn giao báo giá | qua trang chính sách và đổi ngôn ngữ |

### Bật Instant có cọc và Request trên PMS Local (PO thực hiện)

Chỉ làm trên PMS Local. Mỗi đặt phòng thử vẫn ở lại database; email đi về địa chỉ override.

**Request:** PMS Admin `http://localhost:8080/website-settings/booking` → đổi chế độ sang Request → đặt thử trên website → đổi lại Instant. PMS chưa có màn duyệt (P6): yêu cầu giữ `PENDING_APPROVAL`, job hết hạn chuyển `EXPIRED` sau 24 giờ.

**Instant có cọc:** PMS chưa có màn cấu hình, dùng API. Cần tài khoản ADMIN; job tự hủy đang bật ở Local (`HOTEL_SCHEDULING_ENABLED=true`). Đặt phòng không chuyển cọc sẽ **tự hủy** sau hạn và thời gian gia hạn. Chạy trong Terminal (zsh) của bạn; mật khẩu chỉ gõ vào Terminal.

```bash
PMS=http://localhost:8080
read -r "U?Tài khoản ADMIN: "; read -rs "P?Mật khẩu: "; echo
TOKEN=$(U="$U" P="$P" python3 -c 'import json,os;print(json.dumps({"username":os.environ["U"],"password":os.environ["P"]}))' \
  | curl -s -H 'Content-Type: application/json' --data-binary @- $PMS/api/auth/login \
  | python3 -c 'import json,sys;print(json.load(sys.stdin)["accessToken"])'); unset P
api() { curl -s -w '\nHTTP %{http_code}\n' -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' "$@"; }

api $PMS/api/deposit-policy          # xem revision hiện tại (đang là 1, NONE)
api $PMS/api/hotel-bank-account      # 404 nếu chưa có tài khoản nhận

# 1. Tài khoản nhận (dữ liệu thử)
api -d '{"bankName":"Ngân hàng FE07 TEST","accountNumber":"0000000000","accountHolder":"FE07 TEST","enabled":true,"expectedCurrentRevision":0}' $PMS/api/hotel-bank-account
# 2. Chính sách cọc 30%
api -d '{"type":"PERCENTAGE","percentage":30,"depositDeadlineHours":24,"graceMinutes":30,"policyText":"FE07 TEST: đặt cọc 30% bằng chuyển khoản trong 24 giờ.","expectedCurrentRevision":1}' $PMS/api/deposit-policy
```

Thử trên website: báo giá mới phải hiện khối đặt cọc, kết quả phải hiện tài khoản và nội dung chuyển khoản. Xong thì trả lại:

```bash
api -d '{"type":"NONE","depositDeadlineHours":24,"graceMinutes":30,"policyText":"Không yêu cầu đặt cọc.","expectedCurrentRevision":2}' $PMS/api/deposit-policy
api -d '{"bankName":"Ngân hàng FE07 TEST","accountNumber":"0000000000","accountHolder":"FE07 TEST","enabled":false,"expectedCurrentRevision":1}' $PMS/api/hotel-bank-account
unset TOKEN
```

Số `expectedCurrentRevision` phải khớp số đang xem được; khác thì PMS trả `409` và không đổi gì.

**Không kỳ vọng** thấy "còn gia hạn" hay "chờ hủy" ở trang kết quả: PMS hiện tại trả lại trạng thái cọc lúc đặt ([02 mục 11, L9](02-technical-design.md#11-giới-hạn-đã-biết-và-phương-án-tối-thiểu)).

## 5. Kết quả tích hợp PMS-WEB-04 (2026-12-01, Node 24.22.3, cây chưa commit trên `aa362a4`)

Chỉ kiểm mục tiêu theo chỉ thị; không full regression, không Codex audit.

| Kiểm | Kết quả |
| --- | --- |
| typecheck, lint tệp liên quan, `format:check` | đạt |
| Vitest `features/booking`, `lib/pms`, `templates/…/booking` | 1318/1318; gồm `booking-status.test.ts` (adapter, ánh xạ trạng thái và cọc, cửa `status`), màn kết quả, đọc lại khi đổi ngôn ngữ |
| Vitest `features/manage-booking`, `templates`, `seo`, `i18n` | 525/526; một ca trượt có sẵn `theme.test.ts` (P4) |
| E2E Chromium `result`, `checkout` (bản sao ngoài repo, PMS giả lập) | 57/57 |
| E2E WebKit `result` (build sạch) | 27/27 |
| `node-checks secret-leak`, kiểm ranh giới | 3/3, đạt |
| PMS Local `:8080`, adapter thật, khóa ngẫu nhiên (chỉ đọc) | `200 NOT_AVAILABLE`, đúng schema |
| `:3000` `/booking/result`, `/en/booking/result` | hiện trạng thái trống, không lỗi console. Dựng các màn mới bằng câu trả lời giả ở trình duyệt (VI, EN, 1440 và 390): không lỗi console, không cuộn ngang. **Không phải dữ liệu PMS** |

**Chưa kiểm với PMS thật:** trạng thái của một đặt phòng thật trên trang kết quả (cần phiên trình duyệt đã gửi đặt phòng).

## 6. Trang kết quả v02 (2026-12-01, Node 24.22.3, cây chưa commit trên `aa362a4`)

Chỉ kiểm mục tiêu theo chỉ thị; không full regression, không Codex audit.

| Kiểm | Kết quả |
| --- | --- |
| E2E `result.spec.ts`, Chromium và WebKit (bản sao ngoài repo, PMS giả lập) | 54/54 |
| `:3000` trang kết quả, câu trả lời giả trong trình duyệt: 18 trạng thái tiếng Anh ở 320–1440, một phần tiếng Việt, WebKit hai trạng thái | không cuộn ngang, không lỗi console (kiểm trước ba chỉnh bố cục cuối; ba trạng thái bị ảnh hưởng đã kiểm lại) |
| `:3000` đường API thật, không phiên đặt phòng, `/booking/result` và `/en/booking/result` | trạng thái trống, không lỗi console hay API |
| Liên kết sang Quản lý đặt phòng, `/` và `/en` | không tải tài liệu, không tải trước, biểu mẫu trống, Back hiện lại kết quả |

**Chưa kiểm với PMS thật:** kết quả của một đặt phòng thật trên giao diện mới (cần phiên trình duyệt đã gửi đặt phòng).

### Xem từng trạng thái trên `localhost:3000` (PO)

Dữ liệu giả chỉ trong tab đang mở: không gọi PMS cho trạng thái, không tạo đặt phòng; tải lại trang là hết.

1. Mở `http://localhost:3000/booking/result`.
2. DevTools → Console, dán đoạn mã dưới (Chrome có thể đòi gõ `allow pasting`).
3. Gõ `xem('grace')`, rồi bấm đổi ngôn ngữ (VI/EN) để trang đọc lại. Tên: `confirmed`, `awaiting`, `grace`, `cancelpending`, `paid`, `unknown`, `pending`, `rejected`, `expired`, `cancelled`, `timeout`, `checkedin`, `checkedout`, `noshow`, `unverified`.

```js
;(() => {
  const real = window.fetch
  const base = { reference: '7K3M9Q2XDA', total: '1.200.000 ₫' }
  const open = {
    state: 'required', status: 'AWAITING_DEPOSIT', amount: '600.000 ₫', received: '0 ₫', outstanding: '600.000 ₫',
    deadlineAt: '2027-03-01T07:00:00Z', graceEndsAt: '2027-03-01T07:30:00Z', timeZone: 'Asia/Ho_Chi_Minh',
    transferReference: '7K3M9Q2XDA4B',
    recipient: { bankName: 'Ngân hàng Thử', accountNumber: '0000000000', accountHolder: 'KHACH SAN THU' },
  }
  const confirmed = (deposit) => ({ kind: 'confirmed', ...base, deposit })
  const life = (status, deposit = { state: 'hidden' }) => ({ kind: 'lifecycle', status, ...base, deposit })
  const states = {
    confirmed: confirmed({ state: 'none' }),
    awaiting: confirmed(open),
    grace: confirmed({ ...open, status: 'GRACE' }),
    cancelpending: confirmed({ ...open, status: 'CANCEL_PENDING' }),
    paid: confirmed({ state: 'paid', amount: '600.000 ₫', received: '600.000 ₫' }),
    unknown: confirmed({ state: 'unknown' }),
    pending: { kind: 'request-received', ...base },
    rejected: life('REJECTED'),
    expired: life('EXPIRED'),
    cancelled: life('CANCELLED'),
    timeout: life('CANCELLED', { state: 'timed-out', amount: '600.000 ₫', received: '300.000 ₫', refund: { amount: '300.000 ₫', status: 'PENDING' } }),
    checkedin: life('CHECKED_IN', { state: 'none' }),
    checkedout: life('CHECKED_OUT', { state: 'none' }),
    noshow: life('NO_SHOW'),
    unverified: { kind: 'unverified', reference: base.reference },
  }
  let shown = 'confirmed'
  window.fetch = (input, init) =>
    String(input).includes('/api/booking/status')
      ? Promise.resolve(Response.json({ status: 'booked', result: states[shown] }))
      : real(input, init)
  window.xem = (name) => {
    if (!states[name]) return 'Tên trạng thái: ' + Object.keys(states).join(', ')
    shown = name
    return 'Đã chọn ' + name + '. Bấm đổi ngôn ngữ (VI/EN) trên header để đọc lại.'
  }
  return 'Sẵn sàng. Gõ xem("grace") rồi đổi ngôn ngữ.'
})()
```

## 7. STG-WEB-BUG-01: kiểm thông tin khách (2026-12-02)

Node 24.22.3, cây chưa commit trên `6b85375`. Quy tắc: [01 mục 4.1](01-business-spec.md#41-kiểm-thông-tin-khách-stg-web-bug-01-po-2026-12-02). Không chạy regression đầy đủ.

**Nguyên nhân** (dò trên mã `6b85375`):

| Hiện tượng | Nguyên nhân |
| --- | --- |
| Gõ `123123123123aaa` không thấy báo gì | biểu mẫu chỉ kiểm khi bấm tiếp tục. Giá trị này **đã bị chặn** ở bước đó và ở server, không sang được bước xem lại |
| `0912--345-678-`, `((0912)345678`, `0912345678)` được nhận | bỏ dấu ngăn **trước** khi kiểm nên dạng sai bị xóa mất |
| Họ tên, email 101 ký tự được nhận | giới hạn cũ là 200 và 254 |

| Lệnh | Kết quả |
| --- | --- |
| `vitest run` bốn tệp: `guest`, `reducer`, `checkout-routes`, `checkout.test.tsx` | 79, 37, 56, 45 đạt |
| `vitest run` thư mục booking và manage-booking (feature, template) | 755/755 đạt |
| `vitest run src/lib/pms/contract` | 304/304 đạt |
| `typecheck`, `lint`, `format:check` | đạt |
| E2E `checkout.spec.ts`, `result.spec.ts`, Chromium, bản build production, PMS giả lập, bản sao ngoài repo | 59/59 đạt |
| E2E ca kiểm ô của `checkout.spec.ts`, WebKit | 4/4 đạt |
| Đối chứng trên bản sao: bỏ giữ focus ở vùng nút | ca desktop vi thất bại (lượt bấm "Quay lại chọn phòng" bị trượt); khôi phục bản sao sau đó |

Ca mới: `guest.test.ts` (rỗng, Unicode, 99/100/101, `+` trong email, số Việt Nam và quốc tế, dạng sai, 8/9/14/15 chữ số), `reducer.test.ts` (rời ô, sửa đúng), `checkout.test.tsx` (thuộc tính ô nhập, lỗi en), `checkout-routes.test.ts` (gọi thẳng cửa gửi, không tới PMS), `checkout.spec.ts` (vi desktop, en mobile).

**Chưa kiểm:** PMS thật, STAGING, thiết bị iOS/Android thật, tự điền của trình duyệt.


## 8. M6 (2026-12-02): kiểm với PMS Local thật và P4

Node 24.22.3, cây chưa commit trên `cae4c45`. PMS Local `:8080` (`develop-v2`, `39d8b9a5`), chế độ đặt phòng **REQUEST** (PO đã đổi), chính sách cọc `NONE` (revision 1), không đăng nhập Admin. Website chạy ở bản sao ngoài repo, `next dev` cổng 3300, `.env.local` thật; không đụng `:3000`. Chỉ kiểm mục tiêu; không full regression.

| Kiểm | Kết quả |
| --- | --- |
| P4: `theme.test.ts`; `vitest run src/templates` (15 tệp); prettier và eslint trên `editorial.ts` | 36/36; 272/272; đạt. Sửa: chú thích `editorial.ts` dùng tên token `primary` thay mã màu (không đổi hành vi) |
| **F7-F6-1 Request** qua giao diện, `/en` rồi VI, Chromium 1440: `/rooms` → `/booking` → `/booking/review` → gửi | Một đặt phòng `R20261202-000001`, mã `N9NPNFMYHT`, `PENDING_APPROVAL`, nguồn `HOTEL_WEBSITE`, hạn 24 giờ. Trang kết quả hiện "Awaiting hotel confirmation" và "Đã tiếp nhận yêu cầu đặt phòng", tổng 1.200.000 ₫, không nói "đã xác nhận". Tải lại và sang VI: trạng thái đọc lại qua `status` (200, `PENDING_APPROVAL`). Không lỗi console. Gọi API: `quote`, `attempt`, `submit`, `status` ×2, đều 200 |
| M6-C9 (một phần) | Đọc lại trạng thái hiện tại khi tải lại và đổi ngôn ngữ: đạt cho `PENDING_APPROVAL`. **Chưa kiểm** chuyển sang `CONFIRMED`/`REJECTED`: cần nhân viên duyệt trên PMS Admin |
| M6-C5 (một phần) | Cột `public_reference` của đặt phòng website có đủ ở DB (định dạng, duy nhất). Màn tìm theo mã trong PMS Admin chưa kiểm (cần đăng nhập, PO) |
| F7-F6-5 hết phòng (báo giá 8 phòng khi còn 7) | `409 SOLD_OUT` với `details.roomTypeCode` |
| F7-F6-6 `429` (70 lời gọi đọc liên tiếp, địa chỉ khách thử riêng) | `429 RATE_LIMITED`, `Retry-After: 59`, sau 50 lời gọi |
| M6-C4 gửi trùng đồng thời cùng khóa | một `201`, một `409 REQUEST_IN_PROGRESS` (`retryable`); gửi lại: `201`, `Idempotency-Replayed: true`; một đặt phòng |
| M6-C4 cùng khóa, nội dung khác | `409 IDEMPOTENCY_KEY_REUSED` |
| M6-C4 biên khách | điện thoại 15 chữ số: `400` (PMS từ chối; website nhận tối đa 14, giữ nguyên theo PO 2026-12-02); `+84901234567`: `201`; email 101 ký tự, tên 101 ký tự: `201` (PMS lỏng hơn website; website chặn trước, giữ nguyên theo PO 2026-12-02, không đồng bộ sang PMS) |
| **P3 xác nhận bằng thực nghiệm** | **cùng một báo giá, bốn khóa khác nhau → bốn đặt phòng** (`R20261202-000002…000005`). PMS chưa phát hiện đặt trùng giữa các khóa; website chỉ chặn trong một trình duyệt (L-C2). Giữ P3 **trước production** |
| P7 hydration | không tái hiện: toàn bộ luồng trên `next dev` sạch lỗi console. Giữ kết luận ở [06 mục 13](06-reconciliation-and-open-questions.md#13-backlog-sau-m4-m5): hiện tượng của dev server sau khi sửa mã nhiều lần, bản production sạch; không có lỗi mã để sửa |

Các số liệu gọi trực tiếp PMS dùng script ngoài repo với khóa dịch vụ từ `.env.local` (không in ra).

**Đặt phòng thử vừa tạo ở PMS Local (giữ nguyên, không xóa; PO quyết):**

| Mã website | Mã PMS | Ghi chú |
| --- | --- | --- |
| `N9NPNFMYHT` | `R20261202-000001` | qua giao diện, "FE07 M6 TEST Request", 20/06 → 21/06/2027 |
| `XD21XYJ920` | `R20261202-000002` | script, gửi đồng thời, 02/07/2027 |
| `VSMZK8ZX67`, `3T74AM9S6D`, `DS669HTCA0` | `…000003…000005` | script, ca biên (cùng báo giá: bằng chứng P3) |

Cả năm ở `PENDING_APPROVAL`, không giữ phòng; hết hạn sau 24 giờ khi scheduler bật. Dùng được để thử duyệt/từ chối ở PMS-WEB-02 và đọc lại `CONFIRMED`/`REJECTED` ở website.

**Chưa kiểm (cần PO hoặc PMS):** Instant có cọc (M6-C1; cần quyền ADMIN đặt chính sách, mục "Bật Instant có cọc" ở trên); duyệt/từ chối Request rồi đọc lại; đóng đặt phòng (F7-F6-4), quy tắc lưu trú (F7-F6-3), giá đổi (F7-F6-6, phần đổi bảng giá); báo giá hết hạn (cần `quote-ttl` ngắn); WebKit và 320…1440 trên PMS thật; AC-F7-19 trên PMS Admin.
