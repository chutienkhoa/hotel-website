# FE-08 — Thiết kế kỹ thuật

**Ngày:** 2026-12-01 · **Trạng thái:** M0 và M1 được PO chấp nhận; giao diện M2, M3 đã triển khai, **chờ PO nghiệm thu**. Quyết định về liên kết, phiên và hủy: [ADR 035](../../decisions/035-manage-booking-session.md).

Bộ tài liệu: [01](01-business-spec.md) · **02** · [03](03-api-integration.md) · [04](04-test-plan.md) · [05](05-tasks-and-readiness.md) · [06](06-reconciliation-and-open-questions.md) · [07](07-design-gate6-requirements.md) · [08 nghiệm thu](08-po-acceptance.md).

## 1. Mã

| Thành phần | Nơi | Trạng thái |
| --- | --- | --- |
| Bốn adapter PMS, union kết quả hủy | `src/lib/pms/operations/manage-booking.ts` | có từ FE-02, dùng nguyên |
| Kiểu giữa trình duyệt và website, view model | `src/features/manage-booking/model.ts` | M1 |
| Kiểm đầu vào tra cứu | `…/input.ts` (quy tắc email của `booking/guest.ts`) | M1 |
| Cookie phiên | `…/session.ts` (mã hóa của `booking/seal.ts`, mục đích riêng) | M1 |
| View model từ PMS | `…/view.ts` | M1 |
| Biên chung, giới hạn | `…/api.ts`, `…/limit.ts` (lõi `lib/request/rate-limit.ts`, dùng chung với đặt phòng) | M1 |
| Năm cửa | `…/{lookup,exchange,detail,cancel,close}.ts`, `src/app/api/manage-booking/*/route.ts` | M1 |
| Trình duyệt: gọi API, giữ token | `…/client/api.ts`, `…/client/link-token.ts`, `src/instrumentation-client.ts` | M1 |
| Header `Referrer-Policy` cho trang | `next.config.ts`, `features/seo/public-routes.ts` | M1 |
| Bộ điều khiển giao diện (tệp thuần) và bản dùng chung của trang | `…/client/controller.ts`, `…/client/use-manage.ts` | M2, M3 |
| Trang, template, chuỗi VI/EN (`manageBooking`) | `src/app/[locale]/manage-booking/`, `src/templates/modern-tropical/manage-booking/`, `messages/` | M2, M3 |

Thay đổi ở mã FE-06, FE-07: bộ đếm của `booking/limit.ts` chuyển sang lõi dùng chung (cùng hành vi, test cũ giữ nguyên); `booking/seal.ts` thêm hai mục đích (nhãn cũ không đổi, có test vector); `booking/guest.ts` xuất `emailError`.

## 2. Route trang

| Đường dẫn (và `/en/…`) | Nội dung | Banner |
| --- | --- | --- |
| `/manage-booking` | S01, S02, S03 và lỗi liên quan | chỉ S01 (ADR 027); S02, S03 theo mockup Cổng 6, không banner |
| `/manage-booking/booking` | S04–S09 | **không** (Q8-6) |
| `/manage` (và `/en/manage`, `/vi/manage`) | đường dẫn cũ của liên kết email: `proxy` trả `307` sang `/manage-booking` đúng ngôn ngữ ([mục 5](#5-liên-kết-từ-email)) | — |

Trang là Server Component chỉ đọc cấu hình công bố. **Server không đọc cookie phiên và không dựng dữ liệu đặt phòng vào HTML**; trình duyệt hỏi qua cửa `detail`. Cấu hình site không đọc được thì hiện khối gián đoạn trong vỏ. Mở được cả khi khách sạn đóng đặt trực tuyến.

## 3. Cửa API

Chỉ `POST` (`GET`, `HEAD` nhận `405`), JSON, cùng origin, thân ≤ 4 KB, schema chặt, kiểm bí mật rồi giới hạn **trước** khi gọi PMS. Mọi phản hồi: `Cache-Control: no-store`, `X-Robots-Tag: noindex, nofollow, noarchive`, `Referrer-Policy: no-referrer`. Không log thân hay cookie.

| Cửa | Vào | `status` (HTTP) |
| --- | --- | --- |
| `lookup` | `reference`, `email` | `sent` (202) · `invalid` (400) · `limited` (429) · `unavailable` · `unknown` (502) |
| `exchange` | `token` | `ok` + cookie · `link-invalid` · `limited` · `unavailable` · `unknown` |
| `detail` | `locale` | `ok` + `viewId`, `expiresInSeconds`, `booking`, `cancelUnresolved` · `none` · `expired` · `limited` · `unavailable` |
| `cancel` | `viewId`, `confirm: true` | `cancelled` · `refused{reason}` · `pending` · `unknown` · `superseded` · `none` · `expired` · `limited` · `unavailable` |
| `close` | `{}` | `closed` + cookie xóa |

`unavailable`: chắc chắn chưa thực hiện. `unknown`: không biết PMS đã xử lý hay chưa. Biên từ chối: sai origin `403`, không JSON `415`, quá cỡ `413`, thiếu bí mật `503`, thân sai hình dạng `400`.

`detail` không có cookie trả `none` mà **không gọi PMS**; cookie sai hoặc hỏng trả `none` và xóa; quá hạn trả `expired` và xóa.

## 4. Phiên và cookie

| Thuộc tính | Giá trị |
| --- | --- |
| Tên | `hb_manage` |
| Nội dung (AES-256-GCM) | `kind`, `viewId`, phiên PMS, `expiresAt`, `cancel{nonce, unresolved}`; schema chặt |
| Thuộc tính | `HttpOnly`; `SameSite=Strict`; `Path=/api/manage-booking`; không `Domain`; `Secure` khi canonical là HTTPS (bắt buộc ngoài loopback); `Max-Age` = thời gian còn lại, làm tròn xuống |
| Hạn | `min(hạn PMS, lúc bắt đầu đổi liên kết + 20 phút)`; server kiểm lại mỗi lần |
| Khóa | HKDF từ `BOOKING_ATTEMPT_SECRET`, nhãn `manage-booking:session:v1` (không thêm biến môi trường) |

`viewId` là mã ngẫu nhiên không bí mật của phiên đang xem. `close` chỉ xóa cookie ở trình duyệt; PMS không có thao tác thu hồi nên phiên phía PMS tự hết hạn.

## 5. Liên kết từ email

1. `instrumentation-client` chạy trước React: `captureLinkToken()` đọc `#token=` trên `/manage-booking*`, **gỡ fragment** bằng `history.replaceState`, giữ token trong biến của module. Nghe thêm `hashchange` cho liên kết mở ngay trong tab.
2. Mở trang không gọi mạng. Giao diện (M2) hiện nút; khách bấm → `openLink()` → một `POST exchange`.
3. Bấm lặp khi đang chờ dùng chung một lời gọi. `ok`, `link-invalid`, `unknown`: bỏ token. `limited`, `unavailable`: giữ, khách bấm lại được.
4. Token không vào router state, query, `localStorage`, `sessionStorage`, cookie, log hay phân tích; chỉ rời trang trong thân `POST`.
5. **Đường dẫn chuẩn là `/manage-booking`** (PO 2026-12-01). Đường dẫn cũ `/manage`, theo ví dụ cấu hình của PMS, được `src/proxy.ts` chuyển tạm thời (`307`, `no-store`, `no-referrer`, `noindex`) sang `/manage-booking`; `/en/manage` sang `/en/manage-booking`. `Location` không kèm `#` nên trình duyệt giữ nguyên `#token=` (RFC 9110 mục 10.2.2); server không nhận, không ghi và không chuyển token sang query. Chuyển hướng không gọi PMS và không dùng liên kết. Mã: `features/manage-booking/legacy-link.ts`.

## 6. Tải lại, Back, đổi ngôn ngữ, nhiều tab

| Tình huống | Hành vi |
| --- | --- |
| Tải lại trước khi bấm mở liên kết | token mất theo trang; chưa bị dùng; khách mở lại liên kết trong email |
| Đổi ngôn ngữ trước khi bấm (chuyển trang client-side) | token còn trong bộ nhớ |
| Tải lại trang chi tiết | `detail` đọc lại bằng cookie |
| Back/Forward | địa chỉ không còn token; còn phiên thì đọc lại; bfcache hiện lại thì bỏ dữ liệu cũ rồi gọi `detail` |
| Đổi ngôn ngữ khi đang xem | cùng phiên; `detail` định dạng theo ngôn ngữ |
| Hai tab | chung một cookie; mở liên kết khác thay phiên; tab cũ đọc lại thấy `viewId` mới |
| Hủy ở tab cũ sau khi tab khác đổi phiên | `superseded`, không gọi PMS |
| Đóng phiên ở một tab | mọi tab nhận `none` ở lần gọi kế tiếp |
| Hết 20 phút | trang tự bỏ dữ liệu đang hiện theo `expiresInSeconds` (đang gửi lệnh hủy thì chờ câu trả lời); lần gọi kế tiếp `expired` |
| Phản hồi muộn của phiên cũ | có thể ghi đè hoặc xóa cookie mới; không dẫn tới hủy nhầm (kiểm `viewId`), khách mở lại liên kết |

## 7. View model và hiển thị

`view.ts` đổi chi tiết của PMS thành trường liệt kê ở [07 mục 3](07-design-gate6-requirements.md#3-trường-dữ-liệu-có-thể-dùng); định dạng tiền, ngày lịch, số đêm; `presentation` là cách trình bày ([01 mục 5](01-business-spec.md#5-vòng-đời-và-trạng-thái-hiển-thị)), `status` giữ nguyên của PMS; `switch` đầy đủ nên thêm trạng thái hợp đồng làm typecheck lỗi.

- `request-overdue` so `request.expiresAt` với giờ server website (hai mốc UTC).
- **Giờ (Q8-2, P1 xong bằng PMS-WEB-08):** mốc cọc theo `deposit.timeZone`; hạn hủy (`freeUntil`), hạn Request (`expiresAt`) và lúc xử lý (`decidedAt`) theo `booking.timeZone` (tùy chọn trong hợp đồng), qua `formatHotelTime`, kèm chú thích "giờ khách sạn" và tên múi giờ. Múi giờ vắng (PMS cũ) hoặc không nhận ra thì **các hạn đó không đi ra trình duyệt**, như trước. Không múi giờ của trình duyệt, không mặc định, không tự tính hạn. Hạn hủy chỉ viết khi `status = CONFIRMED` và `cancellation.available`; hạn xử lý khi `PENDING_APPROVAL`; lúc xử lý khi `REJECTED`, `EXPIRED`, `CONFIRMED`.
- Hướng dẫn chuyển khoản chỉ khi đặt phòng `CONFIRMED` và cọc đang chờ hoặc gia hạn.
- `policyText` nguyên văn; điều khoản gắn `lang="vi"`.
- **Loại phòng (PMS-WEB-05):** `detail.ts` đọc `GET /room-types?locale=` **nhiều nhất một lần** cho mỗi lần đọc chi tiết, chỉ khi có dòng mang `roomTypeCode`; lời gọi không mang phiên. `view.ts` ghép đúng mã (không theo tên): tên công bố, `slug`, sức chứa, diện tích, ảnh bìa qua route ảnh cùng origin. Không khớp hoặc đọc lỗi: chỉ `roomTypeName`, `quantity`; trang không lỗi. Mã không ra trình duyệt.

## 8. Hủy

1. Kiểm biên, cookie, `viewId`, giới hạn.
2. Đọc chi tiết mới. Không đọc được: chưa gửi lệnh hủy (`unavailable`, hoặc `unknown` nếu lần trước còn chưa rõ).
3. Chỉ gửi khi `cancellation.available = true`, hoặc lần trước còn chưa rõ (gửi lại cùng khóa). Còn lại `refused{not-available}`.
4. Khóa = HMAC(`nonce`, phiên) với nhãn `manage-booking:cancel-key:v1`; không rời server. Một lời gọi hủy mỗi request.

| Kết quả adapter | Website | Cookie |
| --- | --- | --- |
| `cancelled` (kể cả replay) | `cancelled` | `unresolved = false` |
| `refused` | `refused{not-cancellable, not-available, window-passed}` | **đổi `nonce`** |
| `session-invalid` | `expired` | xóa |
| `in-progress` | `pending` | `unresolved = true` |
| `unknown`, `key-conflict` | `unknown` | `unresolved = true` |
| `not-processed`, `invalid-*` | `limited` hoặc `unavailable` | không đổi |

**Quy tắc gửi lại (PO 2026-12-01):** khi lần trước chưa xác định, được gửi lại cùng khóa dù `cancellation.available` không còn `true`, **chỉ** cho đúng thao tác hủy, đúng đặt phòng và đúng phiên ban đầu; **không tự động**. Mã đáp ứng bằng cấu trúc: cờ `unresolved` nằm trong cookie của phiên (một phiên một đặt phòng), liên kết mới tạo phiên với `unresolved = false`, `viewId` phải khớp, mỗi lần gửi cần một `POST` do khách thực hiện. Ca test "phiên mới không thừa hưởng quyền gửi lại" có từ M3 (route, bộ điều khiển, E2E). Chi tiết trả `cancelUnresolved` để trang tải lại vẫn cho kiểm tra hoặc gửi lại đúng thao tác đó.

Sau `cancelled`, `refused`, `unknown`, `pending`, `superseded`, giao diện đọc lại `detail`. Mất phản hồi giữa website và trình duyệt: trình duyệt nhận `unknown`, đọc lại `detail`; trạng thái PMS là kết luận. PMS còn chặn lần hai theo đặt phòng.

### Giao diện (M2, M3)

| Việc | Cách làm |
| --- | --- |
| Trạng thái trang | một bộ điều khiển trong bộ nhớ trang; server không ghi vào. Rời trang thì bỏ mã, email đã nhập và dữ liệu đặt phòng; đổi ngôn ngữ giữ lại |
| Thao tác ghi | mỗi lần bấm một lời gọi; đang chạy thì lần bấm sau không làm gì; không tự gửi lại. Đang hủy: khóa hộp thoại, "Cập nhật", "Đóng phiên" |
| Nút hủy | chỉ khi `status = CONFIRMED` và `cancellation.available`; ẩn khi đang chưa rõ hoặc vừa hủy thành công |
| Chưa rõ | giữ tới khi PMS cho biết trạng thái khác `CONFIRMED`, có câu trả lời xác định, hoặc phiên đổi (`viewId`) |
| Báo thành công | chỉ khi cửa `cancel` trả `cancelled`; đọc lại thất bại thì chỉ hiện mã đang hiển thị |
| Phản hồi muộn | lần đọc hay hủy của phiên cũ bị bỏ |
| Trang tra cứu | còn phiên thì một lần `detail` để hiện "Xem đặt phòng đang mở"; đang giữ liên kết thì không gọi |

## 9. Bảo mật và riêng tư

| Yêu cầu | Cách làm | Kiểm |
| --- | --- | --- |
| Mã một mình không đủ; chống dò | luồng email; mọi `202` thành cùng một phản hồi; không nhánh phụ thuộc đặt phòng | route test |
| Không PII, token, mã ở URL | chỉ thân `POST`; token ở fragment rồi gỡ | route, E2E |
| Không lưu bền phía trình duyệt | cookie `HttpOnly` mã hóa chỉ chứa phiên | unit, E2E |
| Không log PII, token, phiên, khóa | cách log có sẵn của adapter | route test bắt log |
| Không cache công khai; không dữ liệu trong HTML | `no-store`; trang không đọc phiên | route, E2E |
| `noindex`, `no-referrer` | header route và trang | unit, E2E |
| CSRF | kiểm origin, bắt buộc JSON, `SameSite=Strict`; hủy cần `confirm` và `viewId` | route test |
| Khóa dịch vụ chỉ ở server | `server-only`, lint, kiểm ranh giới build, quét bản build | build |

**Để FE-09, FE-11:** CSP và header toàn cục; kiểm Host ở proxy; chống bot (`hotel-system#154`); giới hạn nhiều instance; lọc header phiên khỏi log Caddy (F11-IP-2); TLS, kiểm Staging.

### Rủi ro còn lại và phân bổ

PO ghi nhận các rủi ro và phân bổ theo phạm vi (2026-12-01).

| ID | Rủi ro | Giảm thiểu | Phân bổ |
| --- | --- | --- | --- |
| R8-1 | Người đọc được hộp thư của khách mở được đặt phòng | liên kết một lần, hạn ngắn | chấp nhận theo mô hình đã duyệt |
| R8-2 | Máy dùng chung xem được trong 20 phút | hết theo phiên | **M2 đã làm**: nút "Đóng phiên", xóa dữ liệu đang hiện khi hết hạn hoặc rời trang |
| R8-3 | Người biết mã và email làm đầy trần 5 liên kết/ngày | thư chỉ tới chủ đặt phòng | **M2 đã làm**: câu hướng dẫn liên hệ; **FE-09**: chống lạm dụng (`hotel-system#154`) |
| R8-4 | Giới hạn ở bộ nhớ một instance | một instance (Q7-3) | **FE-09**: nhiều instance; **FE-11**: triển khai một instance |
| R8-5 | Lịch sử trình duyệt có thể đã ghi địa chỉ kèm token trước khi gỡ | token một lần, hạn ngắn | **M4**: kiểm trên trình duyệt và ứng dụng thư thật; không thêm script bên thứ ba trên trang (**FE-09**) |
| R8-6 | Tắt JavaScript: token ở lại trên địa chỉ và không dùng được | — | **M2 đã làm**: biểu mẫu và câu báo cần JavaScript, chưa có ca test riêng; kiểm tiếp ở FE-10 (F10-10) |
| R8-7 | Phản hồi muộn của phiên cũ làm mất cookie mới | `viewId`, không hủy nhầm | **M2, M3 đã làm**: khóa thao tác khi đang chạy, bỏ câu trả lời muộn, báo khi `viewId` đổi |
| R8-8 | Mất phản hồi `exchange` sau khi PMS xử lý: phải xin liên kết mới | không tự gửi lại | **M2 đã làm**: thông báo S10; **M4**: kiểm thật |
| R8-9 | "Đóng phiên" không thu hồi phiên ở PMS | cookie là bản duy nhất ở trình duyệt; tự hết hạn | chấp nhận (Q8-5); **M2 đã làm**: chữ chỉ nói đóng trên trình duyệt này |
| R8-10 | Cookie `Secure` mới kiểm qua header ở test, chưa trên trình duyệt qua HTTPS | cấu hình bắt buộc HTTPS ngoài loopback | **M4** nếu có HTTPS, bắt buộc ở **FE-11** (Staging) |
| R8-11 | Log reverse proxy ghi header phiên | mẫu lọc của ADR 032 | **FE-11** (F11-IP-2) |
| R8-12 | Chưa có CSP và chống bot | giới hạn tần suất | **FE-09** |

## 10. Giới hạn tần suất và ngân sách

| Thao tác | PMS (mỗi địa chỉ, mỗi phút) | Website: mỗi khách | Website: cả website | Lời gọi PMS mỗi lượt |
| --- | --- | --- | --- | --- |
| lookup | 5 (và 5 liên kết/đặt phòng/ngày) | 5/phút, 20/giờ | 30/phút | 1 |
| exchange | 10 | 10/phút | 30/phút | 1 |
| detail | chung 60 | 20/phút | 30/phút | 1 |
| cancel | 10 | 5/phút | 15/phút | 2 (đọc rồi hủy) |

Cả website tối đa 120 lời gọi PMS mỗi phút cho quản lý đặt phòng, cộng 395 của đặt phòng là 515, dưới trần 600 của khóa dịch vụ; còn 85 cho xem trang. `close` không gọi PMS nên không giới hạn. Chưa cấu hình `TRUSTED_CLIENT_IP_HEADER` thì mọi khách chung bộ đếm (chỉ chấp nhận ở Local).

## 11. Nối với FE-07 (M4)

Liên kết phụ "Quản lý đặt phòng" tới `/manage-booking` ở trang kết quả (Q8-11): không điền sẵn, không bỏ xác minh, không thêm vào màn "chưa rõ kết quả". Không đụng cookie `hb_attempt`.

## 12. Cấu hình vận hành

| Biến | Phía | Cần cho |
| --- | --- | --- |
| `BOOKING_ATTEMPT_SECRET` | website | cookie phiên, khóa hủy; thiếu thì các cửa trả `503` |
| `HOTEL_MAIL_MANAGE_LINK_TEMPLATE` = `"<origin website>/manage-booking#token={token}"` (đặt trong dấu nháy ở `.env`) | PMS | liên kết đúng trang chuẩn; PMS chỉ kiểm dạng URL, **không** kiểm đường dẫn ([việc cho phiên PMS](05-tasks-and-readiness.md#7-việc-cho-phiên-pms-mẫu-liên-kết-trong-email)) |
| `HOTEL_MAIL_ENABLED`, SMTP, `HOTEL_MAIL_ASSET_BASE_URL`, `HOTEL_MAIL_RECIPIENT_OVERRIDE` (Local, Staging) | PMS | gửi liên kết |
| `HOTEL_SCHEDULING_ENABLED` và job `outbox-email-dispatch` | PMS | gửi liên kết |

Không bật mail hay scheduler ở M1. Chưa phát hành được quản lý đặt phòng nếu mail chưa chạy.

## Mã QR trong thẻ thanh toán (PMS-WEB-03, 2026-12-03)

`ManageTransfer.qrPayload` lấy từ `deposit.instruction.qr.payload` của phản hồi `detail` hiện tại, chỉ khi đặt phòng đã xác nhận và cọc `AWAITING_DEPOSIT`/`GRACE`; `DepositCard` vẽ `VietQrCode` dưới thông tin chuyển khoản với số `outstanding` của PMS. "Cập nhật" thay hoặc bỏ mã theo phản hồi mới; đọc lại không được, bị giới hạn hoặc hết phiên thì bỏ cả đặt phòng (BR8-08) nên không còn mã cũ. Phiên, token, hủy không đổi. Chi tiết và kiểm thử: [PMS-WEB-03-VIETQR/02](../PMS-WEB-03-VIETQR/02-m5b-integration-and-local-acceptance.md).
