# FE-06 — Kế hoạch kiểm thử

**Ngày:** 2026-11-30 · **Trạng thái:** kết quả 06.1 ở [mục 6](#6-kết-quả-fe-061-2026-11-30) (PO nghiệm thu 2026-12-01), 06.2–06.8 ở [mục 7](#7-kết-quả-fe-062068-2026-12-01); **PO ACCEPTED** 2026-12-01 ([bản nghiệm thu](10-fe-06-acceptance-record.md)) · [Đặc tả](01-business-spec.md)

## 1. Baseline

Commit `abcda33`, 2026-11-30: format, lint, typecheck, 1415 unit test (50 tệp) đạt. E2E chạy trên bản build ở bản sao ngoài repo (Node 24); không chạy `pnpm build` trong repo khi dev server của PO đang chạy.

Đã làm ở M0 (không phải test của sản phẩm): đo lời gọi và gọi thử API Local ([03 mục 6, 8](03-api-integration.md#6-ngân-sách-lời-gọi)); mở bản nháp thiết kế bằng Chromium, không tràn khung, không lỗi tải; thử `react-day-picker` v10 trong bản sao ([02 mục 6](02-technical-design.md#6-bộ-chọn-ngày)).

## 2. Ca kiểm

### Thuần và server (Vitest)

| ID | Nội dung | AC |
| --- | --- | --- |
| TP6-01 | Tiêu chí URL: hợp lệ; thiếu, sai định dạng, ngày không tồn tại, đảo ngày, > 366 đêm, khách ngoài giới hạn; tham số lạ; sai thì không gọi PMS | 01, 02 |
| TP6-02 | Lựa chọn trên URL: đọc, ghi, trùng slug, vượt `maxSelectable`, slug lạ | 06 |
| TP6-03 | Ghép kết quả: thứ tự PMS, loại không ghép được, `soldOut`, `maxSelectable = 0`; không phép cộng nhân giá | 04, 05 |
| TP6-04 | Định dạng tiền từ chuỗi; ngày, số đêm, ngày vô hiệu ở nhiều `TZ`, quanh đổi giờ | 03, 13, 17 |
| TP6-05 | Ánh xạ mọi mã lỗi, `details`, `fields`, `Retry-After`; không lộ `message`, `requestId`, `roomTypeCode` | 10, 12 |
| TP6-06 | Hai Route Handler: phương thức, `Origin`, cỡ thân, schema, slug → code, `no-store`, số lời gọi PMS mỗi request | 12, 18 |
| TP6-07 | Báo giá: `secondsLeft`, hết hạn, `REQUEST` không cọc phải trả, cọc có và không; chữ EN theo revision và dự phòng | 08, 09 |
| TP6-08 | Log không có thân hay dữ liệu khách | 12 |
| TP6-23 | Giới hạn website theo khách, theo giờ, trần hệ thống, `Retry-After` (RL-01, 02 ở [08 mục 8](08-client-ip-and-rate-limit.md#8-kiểm-thử-nhiều-khách-đồng-thời)) | 14, 20, 23, 24 |

### Component

| ID | Nội dung | AC |
| --- | --- | --- |
| TP6-09 | Biểu mẫu tìm: nhãn, lỗi cạnh trường, focus, bộ chọn khách bằng bàn phím | 02, 13 |
| TP6-24 | Bộ chọn ngày: chọn khoảng, đổi ngày nhận, ngày vô hiệu, mọi phím ở S2, Esc trả focus, nhãn VI và EN, tuần bắt đầu Thứ Hai | 17 |
| TP6-10 | Lựa chọn: tăng giảm tới giới hạn, bỏ dòng; đổi lựa chọn xóa báo giá; không gọi mạng | 06, 07 |
| TP6-11 | Báo giá: chặn bấm đúp; phản hồi cũ bị bỏ; đếm ngược; thông báo trạng thái | 07, 09 |
| TP6-25 | Tiêu chí đã đổi chưa tìm lại; bốn quy tắc lưu trú hiện đúng giới hạn, mất khi đổi tiêu chí hoặc lựa chọn, không chặn lần gửi sau | 07, 19 |
| TP6-12 | Khối chi tiết: còn, hết, vắng trong kết quả, lỗi, đóng | 05, 10, 11 |

### E2E (build production, PMS giả lập)

| ID | Nội dung | AC |
| --- | --- | --- |
| TP6-13 | Tìm từ trang chủ, danh mục, chi tiết; đổi ngôn ngữ, Back, Forward, tải lại giữ tiêu chí và lựa chọn; 0 tải tài liệu khi chuyển trang, 0 tải trước | 01 |
| TP6-26 | Tìm tại chỗ: URL, popstate, phục hồi từ bộ đệm router; không hiện tồn phòng cũ | 01, 07 |
| TP6-14 | Hai lượt tìm, lượt đầu trả chậm: chỉ hiện kết quả lượt sau; tương tự với báo giá | 07 |
| TP6-15 | Múi giờ trình duyệt `Pacific/Kiritimati`, `America/Los_Angeles`, giờ khách sạn: cùng ngày, cùng giá, cùng ô lịch | 03, 17 |
| TP6-16 | Mọi dòng ở [đặc tả mục 7](01-business-spec.md#7-trạng-thái) | 05, 10 |
| TP6-17 | Đóng đặt phòng bằng `site-config` và bằng `BOOKING_UNAVAILABLE`: 0 lời gọi tìm, báo giá khi đã biết đóng | 11 |
| TP6-18 | Báo giá hết hạn (fixture hạn ngắn); không lời gọi tự động | 09 |
| TP6-19 | Quét HTML, response, URL: không khóa, origin, `roomTypeCode`; header cache; `noindex`, sitemap | 12 |
| TP6-20 | 320–1440 gồm 1280, tên dài, giá lớn, kỳ 366 đêm, 20 phòng; thanh dính đáy không che nội dung và focus; tấm trượt, lịch toàn màn hình; bàn phím; tương phản chữ mới | 13, 16 |
| TP6-21 | Đếm lời gọi PMS từng dòng của bảng ngân sách | 18 |
| TP6-27 | Không có JavaScript: gửi biểu mẫu bằng ô ngày của trình duyệt tới kết quả | 17 |
| TP6-22 | Regression: trang chủ, danh mục, chi tiết, vỏ, điều hướng, chính sách, liên hệ | 16 |

PMS giả lập thêm: tìm phòng khớp phòng trình diễn, giá khác đêm, một loại hết phòng, chế độ `REQUEST`, đặt cọc, mọi mã lỗi, độ trễ. Fixture canonical không sửa. Chromium và WebKit.

### Địa chỉ khách và nhiều khách đồng thời

RL-01…RL-09 ở [08 mục 8](08-client-ip-and-rate-limit.md#8-kiểm-thử-nhiều-khách-đồng-thời): unit, E2E với PMS giả lập, PMS cô lập có database thử riêng; RL-09 trên Staging do PO thực hiện ở FE-11.

## 3. Trực tiếp trên localhost (PMS thật)

| ID | Việc | Ghi dữ liệu |
| --- | --- | --- |
| TL6-01 | Tìm phòng ở `/` và `/en`, đối chiếu giá đêm và tồn với PMS Admin | không |
| TL6-02 | Giá khác đêm, một loại hết phòng | PO nhập qua PMS Admin |
| TL6-03 | Báo giá một và nhiều loại phòng, quá sức chứa | **tạo bản ghi `public_booking_quote`** (PO đã cho phép trên Local); đối chiếu bằng truy vấn chỉ đọc |
| TL6-04 | Chờ hết hạn thật (15 phút) | như trên |
| TL6-05 | Khối chi tiết; số lời gọi; không lỗi console hay API | không |
| TL6-06 | Quy tắc lưu trú, `REQUEST`, đặt cọc, đóng đặt phòng | chỉ khi PO tự đổi cấu hình thử rồi trả về; không thì ghi "chỉ kiểm bằng mock" |

Giãn nhịp để không chạm 60 lời gọi/phút. **Không** gửi đặt phòng; không tự đổi giá, công tắc, chính sách; không đụng Staging.

## 4. Lệnh khi bàn giao

`pnpm lint`, `typecheck`, `format:check`, `test`, `build`, `test:e2e`, `test:boundary`; `test:pms-live` chỉ khi PO cho phép. Ghi số ca, ca bỏ qua, phần không chạy.

## 5. Không kiểm được trong FE-06

Tạo reservation, giữ tồn, chống gửi trùng (FE-07, WEB-05, 06, 08); `PRICE_CHANGED`, `MODE_CHANGED`, `POLICY_CHANGED` thật; tải thật và giới hạn qua proxy (FE-09, FE-11); Firefox, thiết bị thật, trình đọc màn hình (FE-10) nếu không được bổ sung.

## 6. Kết quả FE-06.1 (2026-11-30)

Diff chưa commit trên `develop` (gốc `abcda33`). Không đổi giao diện, nên không có kiểm thử giao diện mới.

### Kiểm tự động

| Lệnh, phạm vi | Kết quả |
| --- | --- |
| `format:check`, `lint`, `typecheck` | đạt |
| `pnpm test` | 1.482 ca, 53 tệp đạt |
| E2E trên bản build (bản sao ngoài repo, Node 24, PMS giả lập): `chromium` + `node-checks` | 328 đạt, 1 bỏ qua có sẵn, 1 lỗi do chính test mới (đọc đường dẫn ảnh); sửa test rồi `node-checks` chạy lại 17/17 |
| E2E `webkit` (chạy riêng, `.next` sạch) | 311 đạt, 1 bỏ qua, 1 lỗi: `loading.spec` spinner tablet so `0` với `-0`. Lặp 8 lần: 4 lỗi; **trên `HEAD` chưa có thay đổi cũng lỗi 3/8**. Lỗi chập chờn có sẵn, chưa sửa; F10-14 ở FE-10 |
| `test:boundary` | đạt, thêm ca client import ngữ cảnh địa chỉ khách bị chặn |
| `test:pms-build` | đạt |
| PMS (bản sao repo, không đổi Java): `ClientIpResolverTest`, `PublicApi*` (7 lớp) | 46/46 đạt |
| `test:pms-live` | không chạy |

### Chuỗi thật cô lập

Docker trên máy phát triển: client → Caddy 2.11.7 → website (bản build production, Linux) → Caddy → PMS `c0457cbf` → Postgres tạm (bản sao chỉ đọc của DB Local, đã xóa sau khi kiểm). Dùng đúng hai tệp mẫu của repo PMS; thêm riêng cho kiểm: mạng "internet" IPv4 + IPv6, CA nội bộ, mail trỏ vào địa chỉ không gửi được. Mỗi khách là một container có địa chỉ riêng. Bộ kiểm nằm ngoài repo.

| Kịch bản | Kết quả |
| --- | --- |
| PMS nhận gì (đứng thay PMS bằng máy ghi header) | IPv4 và IPv6: `<địa chỉ khách>, <địa chỉ website>`; `X-Forwarded-For`, `X-Client-IP` giả không xuất hiện |
| Đối chứng: Caddy không tin website | PMS chỉ nhận địa chỉ website (khách bị thay) |
| 10 khách đồng thời (8 IPv4, 2 IPv6), mỗi khách 25 lời gọi (tổng 250) | 50/50 trang đủ, **0** `429` (RL-04) |
| 1 khách mở 16 trang danh mục, 9 khách thường | chỉ khách đó bị chặn (7 trang gián đoạn, 10 `429` `scope=CLIENT`); khách mới sau đó bình thường (RL-05) |
| 14 khách × 49 lời gọi (686) | đúng 600 được nhận, 14 `429` `scope=SERVICE`, 0 `scope=CLIENT` (RL-06). `429` đầu tiên của một trang khiến trang dừng gọi tiếp nên số bị chặn nhỏ hơn 86 |
| Header giả đổi liên tục qua website | vẫn bị chặn; khách có địa chỉ bị mạo không ảnh hưởng |
| `X-Forwarded-For` giả gọi thẳng tên miền PMS, 70 lần | 60 `401` rồi 10 `429`; khách bị mạo bình thường |
| 3 người chung một địa chỉ (12 trang) | chia một mức, 3 trang gián đoạn; địa chỉ khác bình thường |
| IPv6 vượt mức | khách IPv6 khác và IPv4 cùng máy bình thường |
| Cấu hình sai, mỗi trường hợp 3 khách (84 lời gọi): Caddy không tin website · PMS chỉ tin Caddy · PMS không tin gì · sai tên header | cả bốn: chung một bộ đếm (6 `429`). PMS cảnh báo chỉ khi không tin gì; website cảnh báo `client_ip_unavailable` chỉ khi sai tên header. Đúng cấu hình lại: 0 `429` (RL-07) |
| Website thiếu `TRUSTED_CLIENT_IP_HEADER` | không khởi động, log nêu tên biến |
| Đường vòng | website không publish cổng; từ mạng ngoài, `app` và mạng `backend` không tới được; website không tới được `app`, `postgres` |
| Liên hệ | 5 lời nhắn `202`, lần 6 `429` `Retry-After: 60`, PMS chỉ nhận 5; không thư nào được gửi |
| Ảnh | 12/12 `200`, header cache như trước |
| Log website và PMS | không có địa chỉ khách, không có khóa |
| Log Caddy | **phát hiện:** lỗi upstream làm Caddy ghi khóa dịch vụ, header và địa chỉ khách. Sửa bằng khối `log` trong tệp mẫu; tái hiện lại: dòng lỗi chỉ còn `host`, `method`, `proto`, `tls`, `uri` |

### Số lời gọi PMS đo được

| Trang | Đo qua chuỗi | Ngân sách ([03 mục 6](03-api-integration.md#6-ngân-sách-lời-gọi)) |
| --- | --- | --- |
| Trang chủ · danh mục · chi tiết | 6 · 7 · 3 | 6 · 7 · 3 |
| Liên hệ · Thư viện ảnh · `/en/rooms` · sitemap | 2 · 2 · 7 · 3 | chưa có dòng riêng; không đổi do 06.1 |

Phần lớn lời gọi lặp trả `304` (`ETag` giữ nguyên giữa các khách). Một lượt bị `429` không có lời gọi lặp lại.

### Chưa kiểm

Giới hạn đặt phòng của website qua route thật (chưa có route; AC-F6-23 phần route và RL-08 đã chuyển 06.4, 06.6); Staging, VPS, DNS, chứng chỉ thật, NAT và IPv6 của máy chủ (RL-09, FE-11); đăng nhập quản trị sau khi đổi danh sách tin cậy; nhiều instance; tải kéo dài.

## 7. Kết quả FE-06.2–06.8 (2026-12-01)

Diff chưa commit trên `develop` (gốc `abcda33`).

### Kiểm tự động

| Lệnh, phạm vi | Kết quả |
| --- | --- |
| `format:check`, `lint`, `typecheck` | đạt |
| `pnpm test` | 1.566 ca, 56 tệp đạt |
| E2E bản build (bản sao ngoài repo, Node 24, PMS giả lập), toàn bộ `chromium` + `node-checks` | 363 đạt, 1 bỏ qua có sẵn |
| E2E toàn bộ `webkit` (chạy riêng, `.next` sạch) | 345 đạt, 1 bỏ qua có sẵn, 1 lỗi: `loading.spec` spinner tablet, lỗi chập chờn có sẵn (F10-14) |
| `test:boundary` | đạt, thêm ca client import thân cửa báo giá bị chặn |
| `test:pms-build` | đạt |
| `test:pms-live` | không chạy |

Ca component TP6-09…12, 24, 25 được kiểm bằng E2E trên bản build (`e2e/booking.spec.ts`) thay cho test component riêng.

### Lỗi tìm thấy khi kiểm, đã sửa

| Lỗi | Tìm bằng |
| --- | --- |
| Chi tiết phòng: hai khối anh em trùng khóa React | console trên Local |
| Safari: bộ chọn ngày và số khách tự đóng khi bấm nút bên trong | E2E WebKit |
| Safari, mobile: focus không trở về ô đã mở sau khi đóng hộp thoại | E2E |
| URL được chuẩn hóa ngay khi mở trực tiếp làm Back không dựng lại trang | tự rà soát, E2E tái hiện |
| Lỗi trường do PMS trả khi tìm tại chỗ không đưa focus tới ô sai | tự rà soát |
| Nút báo giá không ở trạng thái bận khi đang lấy | E2E |
| Bỏ phòng trong lúc đang tìm có thể hủy lượt tìm mới | tự rà soát |
| Lịch: hàng thứ dồn trái, ngày nhận đã chọn bị gạch; hàng giá tablet khác khung T1 | xem trên trình duyệt |

### Trên PMS Local

Bản build production ở bản sao ngoài repo (cổng 3100) trỏ PMS `:8080`; đếm theo log `pms_call`. Xem trực tiếp thêm trên `localhost:3000`.

| Thao tác | `vi` | `en` | Ngân sách |
| --- | --- | --- | --- |
| Mở trang chủ | 6 | 6 | 6 |
| Tìm từ trang khác (mở kết quả) | 8 | 8 | 8 |
| Chọn hai loại phòng | 0 | 0 | 0 |
| Lấy báo giá | 2 | 3 | 2 · 3 |
| Đổi số khách, tìm tại chỗ | 2 | 2 | 2 |
| Back · Forward | 2 · 2 | 2 · 2 | 2 |
| Đổi ngôn ngữ ở kết quả | 8 | 8 | 8 |
| Mở chi tiết · kiểm tra tại chỗ | 3 · 2 | 3 · 2 | 3 · 2 |

| Kiểm | Kết quả |
| --- | --- |
| TL6-01 giá | phòng đôi 01→04/12: 1.000.000, 1.200.000, 1.200.000, cả kỳ 3.400.000, trùng giá cơ bản và ngoại lệ trong database; tổng đôi + gia đình 7.900.000 là số của PMS |
| TL6-02 | giá khác theo đêm: đạt. **Hết trọn một loại: chưa kiểm trên PMS thật** (200 ngày tới không loại nào hết) |
| TL6-03 | báo giá một và nhiều loại phòng, quá sức chứa: đạt (`INSTANT`, không cọc) |
| TL6-04 hết hạn thật | đạt: hết hạn sau 904 giây, tổng gạch ngang, nút liên hệ vô hiệu, không tự tạo báo giá mới |
| Giới hạn trên route thật (AC-F6-23, RL-08) | báo giá: 6 lượt được nhận, lượt 7 `429` `Retry-After: 60` (dùng slug không tồn tại nên không tạo báo giá); tìm: 20 lượt, lượt 21 `429` `Retry-After: 60`; lượt bị từ chối 0 lời gọi PMS |
| Cache, rò rỉ | HTML kết quả `private, no-cache, no-store`; API `no-store`, `noindex`; không khóa, origin PMS, `roomTypeCode` trong HTML, response, log; canonical `/rooms` |
| Console, API | lượt đo cuối không lỗi console, trang hay HTTP; xem lại `/` và `/en` trên `localhost:3000` bằng mã cuối: không lỗi. Khi PMS từ chối báo giá (ví dụ quá sức chứa) trình duyệt tự ghi một dòng `422` |
| Khả năng tiếp cận tự động | axe (WCAG 2 A, AA) ở kết quả, báo giá, chọn số khách, chọn ngày, chi tiết: **0 vi phạm**; tương phản của phần tử trên ảnh hoặc lớp phủ "chưa kết luận", **không ghi là đạt** (FE-10) |
| Responsive | xem 1440, 1280, 768, 390 trên Local; E2E 320…1440 không cuộn ngang |
| Dữ liệu | các lượt kiểm tạo 7 báo giá thử trên Local; `reservation` giữ 125, `outbox_event` giữ 6 (không đặt phòng, không email). Cùng buổi còn 7 báo giá kỳ 03→12/12 không do các lượt kiểm này tạo |

### Chưa kiểm

Trên PMS thật: chế độ `REQUEST`, đặt cọc khác `NONE`, bốn quy tắc lưu trú, đặt phòng đóng, hết phòng (đã kiểm bằng PMS giả lập; kiểm thật cần PO đổi cấu hình thử). Firefox, thiết bị thật, trình đọc màn hình (FE-10). Staging và giới hạn theo khách qua proxy (FE-11).

### PO Acceptance, Bug Fix 01 (2026-12-01)

Lỗi: thông báo của ngày nhận và ngày trả cùng nằm dưới ô ngày nhận. Sửa ở `SearchForm` dùng chung. Kiểm có chọn lọc, không chạy lại toàn bộ regression: unit template 183/183; E2E liên quan 32/32 trên Chromium và WebKit; `localhost:3000` `/` và `/en` (trang chủ, danh mục, chi tiết, kết quả) ở 1440 và 390, không lỗi console hay API.

### PO Acceptance, Bug Fix 02 (2026-12-01)

Lỗi: mới chọn ngày nhận thì ô ngày không có nền (thư viện chỉ đánh dấu đầu khoảng khi đủ hai ngày); nền ngày đã chọn mất khi rê chuột lên ngày không chọn được. Thêm: Enter như "Xong". Sửa ở bộ chọn ngày dùng chung. Kiểm có chọn lọc: unit booking và template 290/290; E2E bộ chọn ngày 40/40 trên Chromium và WebKit (cổng riêng vì một phiên khác đang chạy E2E); `localhost:3000` bốn nơi, `vi` 1440 Chromium và `en` 390 WebKit, không lỗi console hay API. Không chạy lại toàn bộ regression.

## 8. Thẻ phòng: giá trung bình đêm (2026-12-01)

| ID | Nội dung | Tệp |
| --- | --- | --- |
| TP6-28 | Phép chia và làm tròn (một đêm, nhiều đêm, giá đổi theo đêm, USD, số lớn); không trả đêm thì ẩn | `features/booking/views.test.ts` |
| TP6-29 | Thẻ phòng: nhãn, đơn vị, số đúng, không còn "Giá từng đêm"; một đêm, bảy đêm, giá đổi theo đêm, hai loại phòng; 320, 390, 768, 1440 không tràn, không đè; VI, EN | `e2e/booking.spec.ts` |
| TP6-30 | Báo giá vẫn đủ giá từng đêm; tổng là số PMS, không tính từ giá trung bình đã làm tròn | `e2e/booking.spec.ts` |

Cây làm việc chưa commit trên `aa362a4`, Node 24, kiểm có chọn lọc.

| Lệnh | Kết quả |
| --- | --- |
| `pnpm lint`, `pnpm typecheck`, `prettier --check` tệp đã đổi | đạt |
| `vitest run src/features/booking src/templates src/features/manage-booking src/i18n` | 683/684; ca trượt có sẵn ở `theme.test.ts` (mã màu trong chú thích `editorial.ts`) |
| `playwright test booking.spec` — `chromium`, `webkit` (bản sao tách biệt, PMS giả lập) | 55/55 mỗi trình duyệt |

Một lượt Chromium trước đó trượt ca cỡ chữ báo giá ở khung 768: ca thử đọc kiểu chữ đúng lúc khối báo giá dựng lại sau khi đổi khung. Đã sửa ca thử để chờ; chạy lặp 30/30. Bản mã trước thay đổi chạy lặp 30/30, nên không khẳng định lỗi chập chờn có từ trước; giao diện báo giá không đổi.

**Trên localhost với PMS Local** (`vi` 1440, 768; `en` 390, 1440; 1, 3 và 7 đêm; năm loại phòng): số trên thẻ bằng tổng của PMS chia số đêm; không còn bảng hay "Giá từng đêm" ở thẻ; không cuộn ngang; không lỗi console hay HTTP; báo giá `en` 1440 vẫn đủ giá từng đêm. Giá đổi theo từng đêm chỉ kiểm bằng PMS giả lập (giá Local của các ngày đã thử bằng nhau). Ảnh chụp tạm đã xóa. Không chạy full regression.
