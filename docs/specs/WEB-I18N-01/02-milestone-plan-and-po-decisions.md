# WEB-I18N-01 — Kế hoạch milestone và quyết định PO

Ngày: 2026-12-07. Trạng thái: **PO đã nghiệm thu M3B; M4, M5 và phần kiểm thử LOCAL của M6 đã triển khai trong một task (PO, 2026-12-08), [chờ nghiệm thu LOCAL](09-local-acceptance.md)**. Căn cứ: [issue #189](https://github.com/chutienkhoa/hotel-system/issues/189), [đặc tả M1](01-m1-architecture-and-spec.md), [tài liệu M2](03-m2-implementation-and-api-contract.md). Không phải lệnh cho phép commit, push hay deploy.

## 1. Quyết định PO

### 1.1 Đã duyệt (2026-12-07)

| ID | Quyết định | Thể hiện ở đặc tả |
| --- | --- | --- |
| PO-1 | Locale `vi`, `en`, `ja`, `zh-CN`, `ko` | 3.1 |
| PO-2 | Giữ URL VI/EN hiện có, không tạo redirect làm đổi link cũ | 3.1, 9.3 |
| PO-3 | Nội dung thông thường fallback: locale yêu cầu → EN → VI | 3.2 |
| PO-4 | Pháp lý: bản dịch đã duyệt của đúng revision; thiếu thì VI gốc kèm thông báo bằng ngôn ngữ khách chọn; khách chủ động chấp thuận thì được đặt tiếp | 6.2, 6.3 |
| PO-5 | Không fallback pháp lý qua bản EN chưa được duyệt cho đúng revision | 4.2, 6.2 |
| PO-6 | Lưu locale lúc booking; booking cũ không có locale dùng VI | 4.3 |
| PO-7 | Email nghiệp vụ dùng locale đã lưu của booking | 7 |
| PO-8 | Không gửi lại email lịch sử; không đổi hợp đồng tài chính đã đóng băng | 4.3, 7, 10 |
| PO-9 | PMS Admin tiếp tục VI/EN | 7 |
| PO-10 | Không dịch runtime, không đa tiền tệ, không Trung phồn thể | 1 |

Yêu cầu PO trước M2: xác định revision hiển thị/chấp thuận (6.1); cách thể hiện cảnh báo pháp lý (6.3); kiểm backward compatibility và rollback (9); giữ idempotency, snapshot, timezone, VND, FE-09 (10); không dịch hay phát hành pháp lý chưa duyệt (4.2, 6.2).

### 1.2 Đã trả lời (2026-12-07, lượt chốt M1)

| ID | Quyết định |
| --- | --- |
| Q1 | Fallback locale yêu cầu → EN → VI, áp dụng cả tên phòng |
| Q2 | Rà bản EN pháp lý hiện có và trình PO duyệt trước khi phát hành; không tự đánh dấu đã duyệt ([báo cáo rà soát](04-en-legal-review.md)) |
| Q3 | Bản dịch đã duyệt còn hiệu lực nếu nội dung nguồn và bản dịch không đổi |
| Q4 | Điều khoản thực sự đổi giữa quote và submit thì xem và đồng ý lại; publish lại không đổi thì không. Không làm mất booking attempt, idempotency key, không đặt trùng |
| D04 | Người duyệt: PO hoặc quản trị khách sạn được phân quyền (`PUBLISH_WEBSITE`); không workflow nhiều cấp |
| D09 | Alt text đa ngôn ngữ, fallback như nội dung thường |
| D10 | Reddit Sans (VI/EN), Noto Sans JP/SC/KR theo locale, chỉ tải font cần dùng; switcher tên bản địa; cảnh báo pháp lý cạnh checkbox, luôn thấy; cho phép VI gốc kèm cảnh báo |
| D11 | Chỉ index và khai báo hreflang cho phiên bản đủ điều kiện SEO |
| M2-UI | Một màn hình 5 tab cho nội dung website và loại phòng; VI/EN chung nguồn với màn cũ; Claude dịch và điền JA/ZH-CN/KO trên LOCAL, nội dung thường ở Draft, pháp lý chưa duyệt |
| D12 | FE-09 đã hoàn thành phạm vi phát triển; cho phép M2. Commercial gate và hạng mục NOT VERIFIED của FE-09 không coi là PASS |

## 2. Các milestone và dependency

| Milestone | Sản phẩm bàn giao | Phụ thuộc / gate hoàn tất | Ước lượng kỹ thuật |
| --- | --- | --- | --- |
| I18N-M1 | Hai tài liệu audit, kiến trúc/data/API/fallback/legal/email, rollback, test plan, xung đột và quyết định | Hướng kiến trúc đã duyệt; PO xem bản cập nhật, trả lời Q1–Q4 | 0,75–1 ngày |
| I18N-M2 (**triển khai local 2026-12-07, chờ review**) | PMS migration forward-only; `translations`, `legal_translation` và thao tác duyệt trên Admin; quote presentation, `guest_locale`, acceptance; resolver/provenance/readiness; API v2; kiểm binary cũ trên schema mới | PO cho phép; D12 xác nhận; Q1, Q3, Q4, D09; contract và DDL được review trước phần phụ thuộc | 2–3 ngày |
| I18N-M3 | Website registry/routing/switcher, ba bộ UI, formatting/calendar, font CJK, SEO, schema adapter, cấu hình chế độ hợp đồng và danh sách locale công bố | Contract M2; D10, D11. Chưa công bố locale khi booking/email chưa đủ | 1,5–2 ngày |
| I18N-M4 | Booking/recovery/manage/payment/contact/Turnstile năm locale; legal presentation, cảnh báo và đồng ý; giữ trạng thái khi đổi ngôn ngữ | M2 + lõi M3; PO duyệt vị trí cảnh báo cạnh ô đồng ý | 1,5–2 ngày |
| I18N-M5 ([đặc tả bổ sung 2026-12-08](08-m5-multilingual-email-spec.md)) | 10 loại email guest × 5 locale; producers dùng stored locale; Manage/payment links theo locale; màn Mẫu email 5 tab và staff contact pageLanguage | M2 lưu locale và constraints; M4 gửi locale ở báo giá (cần cho nghiệm thu hành trình); reviewer cung cấp wording. Test pin/retry/legacy/fallback/bundled; recipient override, không gửi khách thật. | 1,5–2 ngày |
| I18N-M6 | Focused regression, diễn tập rollback, bàn giao chữ, PO nghiệm thu LOCAL; kế hoạch STAGING có gate riêng | M2–M5 đạt; UI, chuỗi cảnh báo/đồng ý và email được duyệt (bản dịch pháp lý thiếu không chặn, theo PO-4); Q2 trước cutover. STAGING chỉ theo chỉ thị riêng | 1,5–2 ngày |

Tổng cập nhật: **8,75–12 ngày công kỹ thuật**, gồm M1; chưa gồm thời gian chờ PO, dịch/hiệu đính, nhập lượng lớn nội dung khách sạn hoặc deploy. Ước lượng issue 4–7,5 ngày là sơ bộ, không phải cam kết. Phần tăng do khoảng thiếu booking locale/email producers, pin/trigger VARCHAR(2), pháp lý theo revision và API tương thích schema chặt. Chưa đổi ước lượng sau cập nhật: bớt thay đổi ở submit và cookie, thêm bảng duyệt pháp lý và diễn tập rollback. Nếu PO thêm gate ở Q4 hoặc yêu cầu tên/địa chỉ đa ngôn ngữ, cần ước lượng lại.

Thứ tự: M1 xem lại → M2 → M3 → M4 → M5 → M6. Có thể chia công việc M3 UI message và M5 nội dung khi đã chốt glossary/contract, nhưng không tự chạy agent/phiên triển khai song song. M8 được giữ riêng; không sửa file của nhau. Không mở locale mới từng phần làm guest thấy trang booking hoặc email chưa hỗ trợ.

**Thuộc phạm vi M4 (PO, 2026-12-08; không lập bug riêng).** Trên STAGING, các bước đặt phòng (chính sách hủy, điều kiện cọc) và Manage Booking hiện chính sách bằng tiếng Việt kèm cảnh báo ở mọi ngôn ngữ, kể cả khi bản dịch đã được duyệt: `features/booking/quote-view.ts` và `features/manage-booking/view.ts` đang đặt cố định `lang: 'vi'` vì báo giá chưa gửi `locale`. Nghiệm thu M4 phải gồm: sau khi duyệt, các màn này hiện bản dịch đúng ngôn ngữ; chưa duyệt thì giữ tiếng Việt kèm cảnh báo; Manage Booking theo quyết định ở mục 2.1.

### 2.1 Tiêu chí nghiệm thu M4: chính sách theo ngôn ngữ khách (PO, 2026-12-08)

Phát hiện bổ sung của PO: ở bước chọn phòng, chính sách hủy trong tóm tắt đặt phòng bên trái vẫn là tiếng Việt khi dùng tiếng Hàn. Xử lý trong M4; không lập issue riêng, không hotfix ngoài M4.

| ID | Tiêu chí |
| --- | --- |
| M4-L1 | Rà toàn bộ luồng Booking, Payment và Manage Booking |
| M4-L2 | Chính sách hủy và chính sách đặt cọc hiển thị theo ngôn ngữ khách đang sử dụng |
| M4-L3 | Dùng bản dịch pháp lý đã được duyệt từ PMS |
| M4-L4 | Bản dịch tương ứng đúng policy revision hoặc snapshot áp dụng cho booking |
| M4-L5 | Website không hardcode nội dung chính sách tiếng Việt hay bản dịch |
| M4-L6 | Chỉ dùng tiếng Việt kèm cảnh báo khi thực sự không có bản dịch hợp lệ đã được duyệt |
| M4-L7 | Giữ nguyên số tiền, tỷ lệ phí, deadline và toàn bộ logic nghiệp vụ |
| M4-L8 | Kiểm đủ `vi`, `en`, `ja`, `zh-CN`, `ko` |

Kịch bản bắt buộc: khi bản dịch đã duyệt, chọn phòng bằng `ko` thì tóm tắt đặt phòng hiện chính sách hủy và điều kiện cọc tiếng Hàn, không có cảnh báo; làm tương tự ở bước thông tin khách, xác nhận và Manage Booking, cho cả năm locale. Chưa duyệt thì tiếng Việt kèm cảnh báo bằng ngôn ngữ trang.

**Rà soát mã 2026-12-08 (chỉ đọc, chưa sửa):**

| Nơi hiển thị | Hiện trạng | Việc M4 |
| --- | --- | --- |
| Tóm tắt ở bước chọn phòng (`QuoteSummary`), tóm tắt ở các bước checkout (`BookingSummary`) | Báo giá không gửi `locale` (`features/booking/quote.ts`); `quote-view.ts` đặt cố định `lang: 'vi'` | Gửi `locale` + `localizationVersion: 2`, dùng `textLocale` của PMS; đổi ngôn ngữ thì lấy báo giá mới |
| Manage Booking và hộp thoại hủy | `features/manage-booking/view.ts` đặt cố định `lang: 'vi'` | Gọi hợp đồng v2, dùng `policyTextLocale` |
| Bản sao hợp đồng của Website | Thiếu `locale`, `localizationVersion` (quote request); `documents`, `deposit.textLocale` (quote response); `policyTextLocale` (Manage detail) | Chỉ thêm các trường này từ hợp đồng `web-i18n-01` của PMS; không chép đè, vì bản PMS đó cũ hơn ở `bankCode` và mã chuyển khoản |
| Trang chính sách hủy, tab Chính sách của chi tiết phòng | Đã theo ngôn ngữ (M3B) | Chỉ kiểm hồi quy |
| Kết quả đặt phòng, Payment/VietQR | Không thấy chỗ hiện văn bản chính sách | Chỉ kiểm hồi quy |

PMS local ngày 2026-12-08: chính sách hủy đã có bản duyệt `ja`, `zh-CN`, `ko`; `en` chưa duyệt nên `en` hiện tiếng Việt là đúng cho tới khi PO duyệt ([rà soát EN](04-en-legal-review.md)). Bản dịch điều kiện cọc chưa kiểm (cần tạo báo giá).

**PO đã chốt (2026-12-08), thay mọi đề xuất trước:** Manage Booking hiện bản dịch đã duyệt theo locale đang dùng, đúng revision/snapshot của booking, bằng chứng chấp thuận không đổi; Booking Request không cần đổi (C2 đã loại bỏ vì Website chỉ hiện câu cố định đủ năm ngôn ngữ); Manage Booking không thêm văn bản điều kiện cọc. Chi tiết, hợp đồng và quyền sửa file ở [đặc tả M4](07-m4-booking-localization.md).

## 3. Ma trận acceptance/test có trọng tâm

Các mục dưới đây là **kế hoạch**, chưa chạy trong M1. Lệnh cụ thể lấy cấu hình thực tế tại milestone; không chạy full suite không lọc khi chưa được PO cho phép.

### Routing, UI và SEO

| Kiểm tra | Tiêu chí đạt | Milestone |
| --- | --- | --- |
| URL năm locale | `/`, `/en`, `/ja`, `/zh-CN`, `/ko` và từng page đúng lang; VI/EN không đổi; locale/alias lạ không lách guard hoặc thành trang được index | M3/M6 |
| Đổi ngôn ngữ | Cùng pathname/slug/query công khai; không prefetch, không document reload ngoài flow có chủ ý; Back/Forward đúng | M3/M6 |
| UI keys/ICU | Đủ mọi key; placeholders/plural/rich text tương thích; không key thô, nội suy lỗi hoặc fallback tiếng VI ở critical CJK UI | M3 |
| Glyph/layout | Font local đúng script; tên dài, mixed-script, số/VND/ngày; 320/390/768/desktop, focus, keyboard, screen-reader labels | M3/M6 |
| Metadata | Canonical self đúng origin; five-locale OG map; alternate self/reciprocal chỉ URL eligible, x-default VI; không duplicate prefix | M3 |
| Sitemap/readiness | Bỏ unpublished/primary content chưa review theo D11; không legacy multiply locale mù; metadata/HTTP Link header/sitemap thống nhất; đo PMS call budget | M3 |
| Private pages | Booking/result/manage/preview/API/error không lọt sitemap/hreflang; noindex/noarchive/no-referrer và no-store theo flow cũ ở cả prefix mới | M3/M4 |

### Nội dung động, Admin và API

| Kiểm tra | Tiêu chí đạt | Milestone |
| --- | --- | --- |
| Fallback thường | Exact locale; thiếu CJK → EN; thiếu EN → VI; null/blank; fieldLocales đúng từng trường và list item, lang markup đúng | M2/M3 |
| Phòng | Name theo PO-3 (hoặc Q1) ở v2, hợp đồng cũ không đổi; description/detail/bed/view, amenity labels và alt text được kiểm riêng | M2/M3 |
| Draft/publication | Save VI/EN không xóa `translations`; reorder/xóa mục không gán nhầm bản dịch; sửa VI làm bản dịch cũ hết khớp; public không đọc draft; publication cũ bất biến | M2 |
| Admin VI/EN | Giao diện staff không đổi locale do chọn tab nội dung JA/KO/ZH-CN; validation/permission/audit giữ nguyên | M2 |
| API legacy/v2 | Old client/old request với PMS mới vẫn parse; v2 schema strict và provenance đầy đủ; invalid/lặp locale/version là 400, không silent default | M2 |
| ETag/cache | Tách locale/include/path/version/status; conditional 304 không dùng thân sai locale; không chia sẻ transaction/preview/PII | M2/M3 |
| Migration | Clean chain và upgrade có dữ liệu VI/EN; zh-CN qua CHECK/column/function pin; không chèn dòng duyệt nào; job dọn quote xóa được quote có presentation; **binary hiện tại chạy, đọc/ghi nội dung và đặt phòng được trên schema mới** | M2 |

### Booking locale, pháp lý, Manage và payment

| Kiểm tra | Tiêu chí đạt | Milestone |
| --- | --- | --- |
| Chính sách theo ngôn ngữ khách | M4-L1…L8 và kịch bản ở mục 2.1 | M4 |
| Quote legal | Đúng cancellation/deposit revision và publication version; chỉ dùng bản dịch có dòng duyệt; EN chưa duyệt không bao giờ hiện; thiếu thì VI + cảnh báo | M2/M4 |
| Consent/presentation | Đổi locale trước gửi giữ guest/basket, hủy đồng ý, lấy quote mới; acceptance khớp presentation của quote đã đặt; Request không ghi deposit | M4 |
| Cảnh báo pháp lý | Mỗi locale khác VI, mỗi văn bản: cảnh báo đúng ngôn ngữ; thu gọn tóm tắt dưới `xl` vẫn thấy cảnh báo cạnh ô đồng ý; thiếu khóa bắt buộc làm hỏng build; thiếu `textLocale` không hiển thị điều khoản | M3/M4 |
| Retry/idempotency | Request submit, fingerprint, key và cookie không đổi; replay trước/sau upgrade cho cùng kết quả; đổi ngôn ngữ sau khi gửi vẫn lưu locale của quote | M2/M4 |
| Rollback | Diễn tập mục 9.3: ẩn locale, về hợp đồng cũ, link Manage CJK còn dùng, outbox CJK sạch trước khi lùi PMS | M6 |
| Hành trình | Instant không cọc, Instant có cọc, Request received/approved/rejected/expired; lỗi availability/price/policy-change/429/timeout bằng năm locale | M4/M6 |
| Manage link/session | Email link locale đúng; legacy redirect còn dùng; token ở fragment không rò; lookup/exchange, refresh, expiry, cancel success/unknown vẫn cùng phiên/nonce/TTL | M4/M5 |
| Payment/VietQR | Số tiền, hạn, bank/payee/reference và QR payload không thay theo locale; pending/partial/paid/grace/cancel-pending/timeout; không tự đánh dấu đã trả | M4 |
| Refresh budget | Đổi locale/remount/tab không cấp lại absolute deadline/call budget; stale response bị bỏ, không chồng poll; 429 obey Retry-After | M4 |
| Contact | Năm locale vượt qua cả Website và PMS validation; idempotency vẫn giữ; lời khách không dịch; email staff có nhãn pageLanguage chính xác | M2/M4/M5 |
| Turnstile | JA/KO/ZH-CN widget đúng map; auto-pass ẩn, interactive hiện; missing/expired/used/invalid token vẫn fail-closed; đổi locale reset token an toàn | M4 |

### Email

| Kiểm tra | Tiêu chí đạt | Milestone |
| --- | --- | --- |
| Locale mọi producer | Mỗi event trong 10 guest events lấy stored booking locale; không còn producer VI cố định ngoài legacy resolver | M5 |
| Nguồn locale | Guest đặt JA, staff EN, webhook/job VI, khách mở trang KO: email vẫn JA; null legacy vẫn VI; locale invalid không fallback lặng lẽ | M5 |
| Template matrix | 10 events × 5 locale đủ subject/HTML/text/bundled/messages/placeholder; kiểm CJK interpolation, escaping tên khách và Unicode | M5 |
| Pin/retry | Đúng event + language + published version; retirement/hash-invalid fallback bundled cùng locale; DB unavailable vẫn retry; không sửa queued pin/payload cũ | M2/M5 |
| Payment mail | Localized labels/time/VND, managed link đúng locale; snapshot vs send-time payment checks/QR/anti-duplicate semantics giữ nguyên | M5 |
| Staff inquiry | Chỉ gửi người nhận cấu hình, VI như baseline; pageLanguage có đủ năm nhãn; không thêm auto-reply/địa chỉ do khách điều khiển | M5 |

### Công cụ và môi trường

Website hiện có `pnpm lint`, `pnpm typecheck`, `pnpm build`, `pnpm exec vitest run <file liên quan>`, `pnpm exec playwright test <spec liên quan>`, `pnpm contract:types`. Đây là lệnh dự kiến sau implementation, không phải kết quả M1. PMS chọn unit/contract/migration tests theo module đã sửa và testing standards; không chạy Maven toàn bộ không lọc. Không tạo test chỉ kiểm lại nội dung tài liệu M1.

Test ghi booking/contact/email dùng fixture/PMS test cô lập, SMTP giả hoặc recipient override; không gọi provider thật, SePay LIVE hoặc tạo tiền/giao dịch thật. LOCAL acceptance với dữ liệu PO cần chỉ thị cho chuẩn bị dữ liệu, backup/migration/start theo phạm vi được duyệt; không tự restart instance đang chạy. Kết quả fake-PMS không thay nghiệm thu LOCAL của PO. Bàn giao bằng chữ, không tạo screenshot evidence trong repo.

## 4. Conflict register

### 4.1 Quyết định PO khác thiết kế đã viết

| # | Bản trước viết | Quyết định / thực tế | Đã xử lý |
| --- | --- | --- | --- |
| C1 | Giữ ngoại lệ fallback tên phòng, CJK bỏ qua tên VI | PO-3: yêu cầu → EN → VI | Theo PO-3; hỏi Q1 vì đổi hiển thị EN |
| C2 | Bản dịch pháp lý của locale mới là điều kiện phát hành | PO-4: thiếu thì VI + cảnh báo, vẫn đặt được | Bỏ điều kiện đó; UI, cảnh báo, email vẫn phải duyệt |
| C3 | Giữ EN pháp lý hiện có qua hợp đồng cũ, tránh bị thay bằng VI | PO-4/PO-5: chỉ dùng bản đã duyệt | v2 hiện VI nếu chưa duyệt; Q2 |
| C4 | Phương án B (chặn booking khi thiếu bản dịch) | PO-4 chọn cho tiếp tục | Bỏ phương án B |
| C5 | "Không tự thêm consent privacy/terms nếu chưa có" | **Bản trước sai:** ô đồng ý hiện đã bao gồm cả hai, nhưng không kiểm và không lưu version | Mục 6.1; Q4 |

PO-5 nói về EN "chưa được duyệt"; đặc tả hiểu cùng PO-4 là locale thiếu bản dịch đi thẳng về VI, kể cả khi EN đã duyệt.

### 4.2 Thiết kế cũ không đạt kiểm tra tương thích/rollback

| # | Thiết kế cũ | Vấn đề tìm thấy | Thay bằng |
| --- | --- | --- | --- |
| T1 | Bản dịch nằm trong item JSONB hiện có | PMS cũ nhiều khả năng không đọc được dòng có khóa lạ | Cột `translations` riêng |
| T2 | `POST /bookings` thêm `guestLocale`, `termsPresentationId`, đưa vào fingerprint; niêm phong vào cookie | PMS cũ trả 400 cho field lạ; lùi Website làm cookie attempt bị coi là không có (quên lần đặt chưa rõ, nguy cơ đặt trùng); fingerprint lệch qua rollback | Gắn locale vào quote; submit và cookie không đổi |
| T3 | Bản dịch và trạng thái duyệt nằm trên revision | Revision cấm UPDATE nên không duyệt sau được | Bảng `legal_translation` chỉ chèn |
| T4 | Rollback = lùi Website về VI/EN | Link Manage CJK trong email đã gửi sẽ hỏng | Ẩn locale bằng cấu hình, giữ route |
| T5 | Không nêu outbox khi lùi PMS | Email CJK đang chờ thành lỗi vĩnh viễn | Xả outbox trước khi lùi |

### 4.3 Rủi ro khác còn mở

| Rủi ro | Xử lý | Gate |
| --- | --- | --- |
| Commercial gate / NOT VERIFIED của FE-09 còn mở | Không tính là PASS | Trước phát hành |
| M8 đang sửa security/deployment/FE-09 | Chỉ sửa thư mục WEB-I18N-01; không stage chung | Kiểm status trước khi ghi |
| Tài liệu BE-15 cũ nói locale đã lưu, source chưa có | `guest_locale` và sửa mọi producer | M2/M5 |
| Mã hiện tại sẽ giấu cảnh báo cho CJK nếu chỉ thêm locale | Mục 6.3 | M3/M4 |
| Bản dịch chưa được người duyệt phê duyệt | Không đánh dấu đã duyệt, không tự dịch | Trước cutover |

Các file đang thay đổi của M8 được liệt kê ở mục 11 của đặc tả và không thuộc diff #189.

## 5. Exit gate và việc được phép sau review

M2 chờ PO review theo hướng dẫn nghiệm thu ở [tài liệu M2](03-m2-implementation-and-api-contract.md). M3 chỉ bắt đầu khi PO cho phép riêng. STAGING, commit, push và deploy đều cần phê duyệt riêng. Không đóng issue #189.
