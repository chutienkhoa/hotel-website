# FE-08 — Kế hoạch kiểm thử

**Ngày:** 2026-12-01 · **Trạng thái:** M1 Accepted; M2, M3 đã chạy ([mục 5](#5-kết-quả-m2-và-m3-2026-12-01)), chờ PO nghiệm thu ([08](08-po-acceptance.md)); M4 là kế hoạch. Chưa kiểm với PMS thật.

Bộ tài liệu: [01](01-business-spec.md) · [02](02-technical-design.md) · [03](03-api-integration.md) · **04** · [05](05-tasks-and-readiness.md) · [06](06-reconciliation-and-open-questions.md) · [07](07-design-gate6-requirements.md) · [08 nghiệm thu](08-po-acceptance.md).

Phạm vi theo mốc, chỉ test thay đổi và hồi quy liên quan; regression đầy đủ thuộc FE-10 hoặc khi PO cho phép. Lệnh lấy từ `package.json`. Dữ liệu giả lập; ảnh chụp chỉ dùng tạm ngoài repo.

## 1. Tự động (PMS giả lập)

| ID | Lớp | Nội dung | Tiêu chí | Mốc |
| --- | --- | --- | --- | --- |
| T8-01 | unit | chuẩn hóa mã (chữ hoa, khoảng trắng), email | AC-F8-01 | M1 |
| T8-02 | route | sai origin, không JSON, quá cỡ, trường lạ, thiếu bí mật: từ chối, **không gọi PMS** | AC-F8-11 | M1 |
| T8-03 | route | `lookup`: mọi `202` ra cùng thân và header; `429`, mất kết nối | AC-F8-02 | M1 |
| T8-04 | route | `exchange`: cookie đúng thuộc tính, mã hóa; `410`; mất phản hồi không gửi lại | AC-F8-03 | M1 |
| T8-05 | route | `detail`: không cookie thì không gọi PMS; cookie sửa đổi; `410` xóa cookie | AC-F8-04 | M1 |
| T8-06 | unit | view model cho cả 9 fixture `manage-detail.*` và biến thể thiếu fixture (`GRACE`, `CANCEL_PENDING`, `CHECKED_*`, `NO_SHOW`, quá hạn Request, `instruction: null`, `refund`) | AC-F8-06, 07 | M1 |
| T8-07 | route | `cancel`: mọi nhánh bảng [02 mục 8](02-technical-design.md#8-hủy); giữ và đổi khóa đúng chỗ; đúng một lời gọi | AC-F8-09, 10 | M1 |
| T8-08 | bí mật | token, phiên, email, mã, khóa không có trong log, phản hồi lỗi, HTML, bundle | AC-F8-11 | M1 |
| T8-09 | component | biểu mẫu, lỗi ô, focus, thông báo trạng thái, hộp xác nhận (bàn phím, Esc, trả focus) | AC-F8-12 | M2, M3 |
| T8-10 | E2E | tra cứu → đã gửi; liên kết → chi tiết; fragment bị gỡ; tải lại, Back, đổi ngôn ngữ; vào thẳng; hết phiên | AC-F8-03…05 | M2 |
| T8-11 | E2E | từng biến thể trạng thái; không nút hủy ngoài `available` | AC-F8-06…08 | M2, M3 |
| T8-12 | E2E | hủy thành công, từ chối, chưa rõ rồi gửi lại, bấm lặp: số lời gọi PMS đúng | AC-F8-09, 10 | M3 |
| T8-13 | E2E | 320, 390, 768, 1440; VI và EN; chuỗi và chính sách dài; không tràn ngang; Chromium và WebKit | AC-F8-12 | M2, M3 |
| T8-14 | hồi quy | `navigation`, `shell`, `home` (đang kỳ vọng `/manage-booking` là trang chưa có: cập nhật), `result` khi thêm liên kết | — | M2, M4 |
| T8-15 | điều hướng | chuyển trang client-side, không prefetch; ghi số lời gọi PMS của trang mới | quy tắc điều hướng | M2 |

## 2. Kiểm trực tiếp trên localhost

Theo AGENTS: trước khi báo READY FOR PO ACCEPTANCE, chức năng hiện thật ở `:3000` với PMS `:8080`, cả `/` và `/en`, không lỗi console hay API.

## 3. Nghiệm thu với PMS thật

Chạy R8-01…R8-09 ([03 mục 6](03-api-integration.md#6-cần-kiểm-với-pms-thật-m4)). Mock không thay nghiệm thu này.

| Điều kiện (PO hoặc phiên PMS thực hiện) | Cho |
| --- | --- |
| Mail và scheduler bật, template liên kết đúng, địa chỉ override | mọi ca |
| PMS-WEB-02 (duyệt, từ chối Request) hoặc API `/api/booking-requests` hiện có | R8-05 |
| PMS-WEB-03 hoặc cách cấu hình cọc, tài khoản nhận và ghi nhận tiền | R8-06, R8-07 |
| Đặt phòng thử còn trong hạn hủy miễn phí | R8-07, R8-08 |

**Cảnh báo trước khi bật:** `HOTEL_SCHEDULING_ENABLED=true` chạy **mọi** job (hết hạn Request, **tự hủy do quá hạn cọc**, dọn và xóa dữ liệu hết hạn) trừ job được tắt riêng bằng `hotel.scheduling.jobs.<key>.enabled=false`; bật mail sẽ gửi các thư đang chờ trong hàng đợi (tới địa chỉ override ở Local). Chỉ PO quyết bật; nên dùng bản PMS tách riêng và database tạm (FE-07 D12) nếu không muốn chạm dữ liệu Local. Phiên website không đổi cấu hình PMS.

## 4. Kết quả M1 (2026-12-01)

Trên `develop` `aa362a4` cộng thay đổi chưa commit. Chạy trong **bản sao tách biệt** của repo (không đụng `.next` của dev server), Node 24.22.3. PMS là **mock** dựng từ fixture canonical; không gọi PMS Local, không gửi email.

| Lệnh | Phạm vi | Kết quả |
| --- | --- | --- |
| `pnpm typecheck`, `pnpm lint`, `pnpm format:check` | toàn repo | đạt |
| `vitest run` | `features/{manage-booking,booking,seo,contact}`, `lib`, `app`, `instrumentation-node` | **1489/1489**, 40 tệp (gồm 143 ca quản lý đặt phòng) |
| `playwright --project=chromium` | `manage-booking`, `navigation`, `shell`, `booking`, `checkout`, `result` (bản build production) | **171/171** |
| `playwright --project=webkit` | như trên | **171/171** |
| `playwright --project=node-checks` | rò bí mật, cấu hình sai, địa chỉ khách | **18/18** |
| `playwright manage-booking` (chromium, webkit), chạy lại sau khi siết ca kiểm token | spec mới | **10/10** |
| `pnpm test:boundary` | build đối chứng và 9 vi phạm ranh giới, gồm 2 mới | đạt |
| quét `.next/static` | nhãn khóa FE-08, tên cookie, `X-Manage-Session`, đường dẫn API | không có |

| Yêu cầu của chỉ thị M1 | Bằng chứng |
| --- | --- |
| Chống dò ở tra cứu; kiểm đầu vào; giới hạn | `routes.test.ts` "tra cứu" |
| `GET`, `HEAD` không dùng liên kết; không tự đổi | `routes.test.ts` "biên chung", `client.test.ts`, E2E |
| Dùng lại, hết hạn, sai liên kết; kết quả chưa rõ, không tự gửi lại | `routes.test.ts` "đổi liên kết", `client.test.ts` |
| Hết hạn phiên; cookie bị sửa; đóng phiên | `routes.test.ts` "chi tiết", "đóng phiên"; E2E |
| Tách miền FE-07/FE-08; định dạng FE-07 không đổi | `session.test.ts` (vector tạo từ mã `aa362a4` trước khi sửa) |
| Tải lại, đổi ngôn ngữ, vào thẳng khi chưa có phiên | `routes.test.ts`, E2E |
| `no-store`, riêng tư, không rò khóa dịch vụ | `routes.test.ts` "riêng tư", E2E, node-checks, boundary |
| Hủy: chống lặp, chưa rõ kết quả | `routes.test.ts` "hủy" |
| Hồi quy FE-07 | test đơn vị và E2E đặt phòng ở trên |

**Chưa chạy:** regression đầy đủ (các spec và test đơn vị ngoài phạm vi trên); PMS thật (R8-01…R8-09); kiểm cookie `Secure` trên trình duyệt qua HTTPS (chỉ kiểm header ở test); giao diện (chưa có).

## 5. Kết quả M2 và M3 (2026-12-01)

Trên `develop` `aa362a4` cộng thay đổi chưa commit (gồm FE-08 M1, FE-07 và task Room Card của phiên khác). Build, E2E chạy trong **bản sao tách biệt**, Node 24.22.3, PMS là **mock** từ fixture canonical. Không gọi thao tác quản lý đặt phòng nào của PMS thật, không gửi email, không tạo hay hủy đặt phòng. Sau lượt chạy này một phiên khác bắt đầu thêm phần FE-07 (PMS-WEB-04) vào cùng cây làm việc; kết quả dưới đây không gồm các thay đổi đó.

| Lệnh | Phạm vi | Kết quả |
| --- | --- | --- |
| `pnpm typecheck`, `pnpm lint`, `pnpm format:check` | toàn repo | đạt |
| `vitest run` | `features/{manage-booking,booking,seo,contact}`, `lib`, `app`, `templates`, `i18n`, `instrumentation-node` | **1860/1861**, 59 tệp. Một ca trượt có sẵn: `theme.test.ts`, mã màu trong chú thích của `editorial.ts` (tệp không đổi so với `aa362a4`) |
| trong đó `features/manage-booking` | 6 tệp | **232/232** |
| `playwright --project=chromium` | `manage-booking` (21), `navigation`, `shell` | **86/86** |
| `playwright --project=webkit` | như trên | **86/86** |
| `playwright --project=node-checks` | rò bí mật, cấu hình sai, địa chỉ khách | **18/18** |
| `pnpm test:boundary` | ranh giới server/client | đạt |
| `pnpm build`, quét `.next/static` | khóa, tên cookie, `X-Manage-Session`, đường dẫn PMS, tên biến bí mật | build đạt; không có |

| Yêu cầu của chỉ thị | Bằng chứng |
| --- | --- |
| Tra cứu, kiểm đầu vào, chống dò | `screens.test.tsx` "tra cứu", `controller.test.ts`, E2E VI/EN |
| Đổi liên kết chủ động | `screens.test.tsx` "mở liên kết"; E2E: mở trang không gọi `exchange` |
| Hết hạn, tải lại, đổi ngôn ngữ, đóng phiên | `controller.test.ts` "chi tiết và phiên"; E2E |
| Tám trạng thái; biến thể cọc và Booking Request | `screens.test.tsx` "chi tiết", "đặt cọc" (dữ liệu từ fixture qua view model thật) |
| Điều kiện hủy; bấm lặp; thành công, bị từ chối, chưa rõ | `screens.test.tsx` "hủy"; `controller.test.ts`; E2E (một lời gọi PMS, gửi lại cùng khóa) |
| Phiên mới không gửi lại lệnh hủy cũ | `routes.test.ts` (2 ca), `controller.test.ts`, E2E |
| VI/EN; 320, 390, 768, 1440; vùng chạm; hộp thoại cuộn; bàn phím, Esc, trả focus | E2E "responsive (S11)" (chuỗi và điều khoản dài không khoảng trắng) và ca bàn phím |
| Riêng tư, ranh giới | E2E (không token, phiên trong địa chỉ, `Referer`, bộ nhớ; HTML không có dữ liệu), node-checks, boundary, quét bản build |
| Điều hướng | E2E `navigation`: chuyển trang client-side, không prefetch; mở `/manage-booking` tốn một lời gọi PMS (`getSiteConfig`); sang trang chi tiết sau khi mở liên kết không đọc thừa |

**Kiểm trên `localhost:3000` của PO** (dev server, PMS Local `:8080`), VI và EN ở 1440 và 390: S01, lỗi ô và S10 "chưa xác minh" chạy thật (cửa `detail` không có phiên nên không gọi thao tác quản lý của PMS); các màn và trạng thái còn lại (23 điểm kiểm mỗi lượt) dùng đoạn mã dữ liệu giả của [08](08-po-acceptance.md). Không cuộn ngang, không lỗi console hay HTTP. Một lượt (VI, 390) không thấy tiêu đề trong 60 giây ở lần tải đầu, chạy lại đạt; chưa xác định nguyên nhân (log dev server không ghi lỗi). Cùng kịch bản trên một dev server riêng với PMS giả lập: đạt cả bốn lượt. Trong lúc đang viết mã, dev server `:3000` từng trả 500 và 404 ở trang mới vì giữ bản cũ; sau đó trả 200. Ảnh chụp chỉ dùng tạm ngoài repo, đã xóa.

**Chưa chạy:** regression đầy đủ; PMS thật (R8-01…R8-09); trình duyệt tắt JavaScript; thiết bị thật và trình đọc màn hình (FE-10); cookie `Secure` trên HTTPS.

## 6. Sửa liên kết email `/manage` (2026-12-01)

**Lỗi PO gặp:** liên kết trong email mở `localhost:3000/manage#token=…` và nhận 404. **Nguyên nhân:** `.env` của PMS Local đặt `HOTEL_MAIL_MANAGE_LINK_TEMPLATE="http://localhost:3000/manage#token={token}"` (theo ví dụ ở `.env.example` và runbook của PMS, BE-19 CF-5), còn website chỉ có `/manage-booking` và chỉ gỡ, giữ token ở đường dẫn đó. Liên kết chưa tới PMS nên chưa bị dùng; trang 404 để token lại trên thanh địa chỉ.

| Lệnh hoặc cách kiểm | Kết quả |
| --- | --- |
| `pnpm typecheck`; `eslint` trên tệp đổi | đạt |
| `vitest run features/{manage-booking,seo}, app` (gồm `legacy-link.test.ts`) | 296/296 |
| `playwright manage-booking`, Chromium và WebKit, bản build production, PMS giả lập | 28/28 và 28/28. Ca mới: `307` và header; `/manage`, `/en/manage`, `/vi/manage`, `/manage/` giữ token tới thân `POST` của PMS; chỉ đổi khi bấm; token không vào địa chỉ, `Referer`, bộ nhớ; liên kết hết hạn và đã dùng ở VI, EN |
| `playwright shell navigation`, Chromium | 65/65 |
| `localhost:3000` với PMS Local, Chromium và WebKit, token **giả** | `/manage` và `/en/manage` sang trang chuẩn; không gọi gì trước khi bấm; bấm thì PMS trả `410`, trang báo liên kết không dùng được; token giả không có trong request hay log dev |

Log dev của website cũng ghi một lượt đổi liên kết thành công và đọc chi tiết thành công với PMS Local lúc 18:33 (không do lượt kiểm này thực hiện; không đọc dữ liệu). Liên kết **hợp lệ** và **đã dùng** với PMS thật qua đường dẫn `/manage` chờ PO kiểm bằng email của PO. Một lượt WebKit trên `:3000` không thấy màn xác nhận trong lúc phiên khác đang sửa mã (dev server nạp lại); chạy lại đạt; chưa chứng minh nguyên nhân. Phần đầu trang chi tiết do phiên khác đổi sau lượt chạy này, không nằm trong kết quả trên.

## 7. Ảnh loại phòng (PMS-WEB-05, 2026-12-01)

| Lệnh hoặc cách kiểm | Kết quả |
| --- | --- |
| `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, kiểm kiểu sinh từ 28 schema | đạt |
| `vitest run features/manage-booking, lib/pms` (view model, một lời gọi danh sách, PMS cũ, mã không khớp, danh sách lỗi `429`/`500`/mất kết nối/sai hợp đồng, `roomTypeCode` `null` hoặc sai mẫu) | 1174/1174 |
| `playwright manage-booking`, bản build production, PMS giả lập, **mỗi trình duyệt một lượt riêng** | Chromium 29/29, WebKit 29/29 |
| `localhost:3000`, dữ liệu chi tiết giả lập trong trình duyệt, ảnh phòng thật; 320, 390, 820, 1280, 1536 px, VI/EN | ảnh 240 × 180 từ 768 px, dưới đó ảnh trên; không tràn ngang, không lỗi console |

Chạy Chromium và WebKit chung một server làm hết trần lời gọi mỗi phút của các cửa quản lý đặt phòng (lượt WebKit sau bị `limited`), nên chạy riêng. Chưa kiểm với đặt phòng thật của PMS: cần liên kết email của PO.
