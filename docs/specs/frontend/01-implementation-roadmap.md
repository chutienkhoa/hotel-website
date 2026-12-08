# Frontend — Lộ trình triển khai (Issue #30 / PMS-0034, V2A)

**Ngày lập:** 2026-11-27 · **Người lập:** Claude Code · **Trạng thái:** đề xuất, PO đã chấp nhận chuẩn bị frontend. **Cập nhật 2026-11-27:** FE-01 đã triển khai (xem mục 9); hợp đồng đã được đối chiếu ở GOV-04 (xem mục 10); các mục 1 đến 8 giữ hiện trạng lúc lập.
**Căn cứ:** [baseline đã duyệt](00-approved-baseline.md) (mã sai lệch `D-xx`, câu hỏi PO `Q-xx`), [implementation plan](../../development/issue-30-implementation-plan.md), [client-specs](../client-specs.md), GitHub Issues của `chutienkhoa/hotel-website` (#1 đến #14) và `chutienkhoa/hotel-system` (#30 và các Issue con).
**Không làm:** không tạo hay sửa GitHub Issue, không sửa hợp đồng API, không đổi backend, không thiết kế lại mockup, không chọn công nghệ.

> **Hiện hành (2026-12-07, WEB-FINAL-A1):** các mục 1 đến 8 giữ hiện trạng lúc lập (2026-11-27) và **không còn đúng**. FE-01 đến FE-08 đã triển khai; trạng thái hiện hành, backlog P0/P1/P2 và phạm vi đóng băng nằm ở [mục 52](#52-web-final-a1-đối-chiếu-và-đóng-băng-phạm-vi-website-v1-2026-12-07) và [WEB-FINAL/01](../WEB-FINAL/01-gap-reconciliation-and-scope-freeze.md). Nhiều ghi chú "chưa commit" ở các mục sau cũng là lịch sử: cây làm việc đã sạch và HEAD là `b8d0d4f`.

## 1. Hiện trạng triển khai

**Repo chưa có mã ứng dụng** (xem baseline mục 1). Phân loại theo bằng chứng mã nguồn:

| Tính năng | Phân loại | Ghi chú |
| --- | --- | --- |
| Khởi tạo ứng dụng, lint, test, build | NOT IMPLEMENTED | Không có `package.json` |
| Client PMS server-only, schema runtime, fixture, mock | NOT IMPLEMENTED | Fixture và schema nguồn đã có ở `docs/development/contracts/public-api-v1/` (tài liệu, không phải mã) |
| Template Modern Tropical, vỏ giao diện, design system | NOT IMPLEMENTED | Có mockup, xem mục 2 |
| Trang chủ, SEO | NOT IMPLEMENTED | BLOCKED một phần: D-06 |
| Catalog, chi tiết, gallery, chính sách | NOT IMPLEMENTED | BLOCKED một phần: D-06, D-07 |
| Tìm phòng, chọn phòng, báo giá | NOT IMPLEMENTED | NEEDS RECONCILIATION: D-01, D-07 |
| Guest info, review, submit, kết quả | NOT IMPLEMENTED | BLOCKED: D-01, thiếu mockup Review, Instant, Unknown outcome |
| Manage Booking | NOT IMPLEMENTED | NEEDS RECONCILIATION: D-08 |
| Đặt cọc chuyển khoản (PAY-F1/F2) | NOT IMPLEMENTED | NEEDS RECONCILIATION: D-01, D-03, D-04, D-05 |
| Localization, error/loading/empty state, responsive, test | NOT IMPLEMENTED | i18n chưa quyết định (D-02) |

Không có gì để tái sử dụng ở phía mã. Phần tái sử dụng được là **schema, fixture, negative control và corpus** của hợp đồng v1, và bộ mockup.

## 2. Mockup

### 2.1 Danh mục hiện có (`docs/designs/mockups/`, 13 ảnh, chưa commit)

Cột "Trạng thái duyệt" chỉ lấy từ tên file. **Không có bản ghi duyệt của PO** (D-09). Tất cả chỉ một viewport (khoảng desktop, D-10). Không ảnh nào có trạng thái loading, lỗi hay sold-out.

| Màn hình | File | Mục đích | Trạng thái duyệt (theo tên) | Issue FE | API cần | Thiếu hoặc lệch so với quy tắc đã duyệt |
| --- | --- | --- | --- | --- | --- | --- |
| Trang chủ | `PMS-0034-homepage-approved.png` | Hero, form tìm phòng, 3 phòng nổi bật, tiện nghi, gallery, vị trí | approved | FE-04 (#5) | `site-config`, `website-content`, `room-types`, `availability/search` | Giá "From … / night" không có trong `room-types` (cần tìm phòng, ADR 017 cấm giá trung bình). Logo và favicon không thuộc V2A (BE-08, PO). Chuyển EN/VI (D-02). Mạng xã hội, "Electric cart rental", tiện nghi cấp khách sạn không có nguồn |
| Room Catalog / Find Your Room | `…-room-search-approved.png` | Danh sách phòng, bộ lọc, giá, "Select Room" | approved | FE-05 (#6), FE-06 (#7) | `room-types`, `availability/search`, `quotes` | Bộ lọc Room Type, giá, tiện nghi, sắp xếp: không có trong hợp đồng (Q-05). Diện tích m²: không có trường. Chưa có Sold Out |
| Room Type Detail | `…-room-detail-approved.png` | Gallery, mô tả, tiện nghi, panel "Check Your Stay", tab Policies | approved | FE-05, FE-06 | `room-types/{slug}`, ảnh `/images/{id}`, `availability/search` | Loại giường, hướng nhìn, diện tích: không có trường. "Price Details 800,000 × 3 nights" ngụ ý giá phẳng; hợp đồng trả `nightlyBreakdown` theo từng đêm. Tab Policies cần `cancellationPolicy` (có thể `null`) |
| Booking Information | `…-booking-information-approved.png` | Form khách, tóm tắt, nút "Submit Booking Request" | approved | FE-07 (#8) | `quotes`, `bookings` | Chỉ có chế độ Request; chưa có Instant. Thanh bước có 3 bước nhưng không có mockup bước 2 (Review). Trường Special Request (500 ký tự) và "within 24 hours" không có trong `booking-submit-request`. Dòng "Taxes & service fee: Included": đặc tả (mục 6) cấm giả định thuế đã gồm hay chưa. "cancel or modify": V2A không có sửa booking (D-11). Thiếu khối đặt cọc, `acceptedCancellationPolicyRevision` và lỗi trường |
| Booking Request Submitted | `…-booking-confirmation-approved.png` | Kết quả Request chờ xác nhận | approved | FE-07 | `bookings` (`PENDING_APPROVAL`) | Mã `BK-20260920-001` sai định dạng (D-12). "within 24 hours" (hạn Request do PMS quyết định). Nút "View Booking Status" cần luồng email, không mở thẳng. Thiếu khối cọc |
| Check Your Booking Status | `…-booking-status-approved.png` | Tra cứu và danh sách booking, tab trạng thái | approved | FE-08 (#9) | `manage-booking/*` | **Mâu thuẫn** (D-08): danh sách nhiều booking, tab, "Add to Calendar", chi tiết ngay sau tra cứu. Không phù hợp tra cứu trung tính + email + phiên |
| Manage Your Booking (lookup) | `…-my-booking-lookup-approved.png` | Form tra cứu, giải thích 5 trạng thái | approved | FE-08 | `manage-booking/lookup` | Khớp luồng form. Cần thông báo trung tính sau gửi ("nếu khớp, chúng tôi đã gửi email"). Trạng thái hiển thị `Pending/Confirmed/Rejected/Cancelled/Expired` khớp ADR 004 |
| My Booking (empty) | `…-my-booking-empty-state-approved.png` | Trạng thái chưa tra cứu | approved | FE-08 | — | Khớp. Hero và footer khác các trang còn lại (bộ nav có "My Booking" thay cho "Book Now"): cần thống nhất vỏ giao diện |
| My Booking (chi tiết) | `…-my-booking-detail-draft.png` | Chi tiết booking, Change/Cancel Request | **draft** | FE-08 | `manage-booking/detail`, `cancel` | **Không được dùng làm nguồn.** Hiển thị điện thoại, email, nút Change Request và Cancel Request cho Request chờ duyệt (trái PO-Q8, và V2A không có sửa). Thiếu cọc, chính sách hủy, hạn, trạng thái không hủy được |
| Gallery | `…-gallery-approved.png` | Lưới ảnh, bộ lọc danh mục | approved | FE-05 | `room-types/{slug}` (ảnh phòng) | Ảnh khách sạn và danh mục (Resort, Pool, Dining…) không có nguồn: hợp đồng chỉ có ảnh theo Room Type (Q-05) |
| About | `…-about-approved.png` | Câu chuyện, điểm mạnh | approved | FE-04/FE-05 | `website-content` (`aboutText`) | Một đoạn `aboutText` duy nhất, không có 3 cột "The House/Design/Experience" hay danh sách ưu điểm có cấu trúc. Không có Issue FE riêng cho trang About |
| Contact | `…-contact-approved.png` | Thông tin liên hệ, form "Send Inquiry" | approved | FE-05 | `site-config.contact`, `website-content.receptionHours` | **Form liên hệ không có API và không thuộc V2A** (không có endpoint, không có xử lý PII). Giờ lễ tân có nguồn |
| Location | `…-location-approved.png` | Bản đồ, đường đi, điểm tham quan | approved | FE-05 | `website-content` (`mapUrl`, `highlights`) | Khoảng cách, phương tiện, điểm tham quan có ảnh không có nguồn. Bản đồ tương tác cần quyết định (script bên thứ ba trên trang, ảnh hưởng CSP ở FE-09) |

### 2.2 Mockup còn thiếu so với [mockup-requirements-issue-30.md](../../designs/mockup-requirements-issue-30.md)

Mobile 390 và tablet 768 cho **mọi** màn hình · Room Type Detail một ảnh · Search: loading, Sold Out, lỗi tải · Guest Info: lỗi validate · Review & Confirm: giá đổi cần đồng ý lại, chế độ đổi cần xác nhận lại · Booking Result Instant · Booking Result Unknown outcome · Manage Booking chi tiết còn hạn hủy và quá hạn (bản duyệt) · Privacy/Terms/Cancellation Policy · 404 và trạng thái tạm gián đoạn · loading/empty/error chung. Mockup bổ sung cho cọc (Issue #13, #14).

## 3. Hợp đồng API

Hợp đồng canonical: `docs/development/contracts/public-api-v1/` trong repo này (chủ sở hữu: GOV-04, `hotel-system#126`). Bản sao chỉ đọc nằm ở `hotel-system/src/test/resources/contracts/public-api-v1/canonical/`, có `PROVENANCE.sha256` và test chống lệch. Tôi so sánh từng byte các file dùng chung: **khớp**. Mô tả hành vi: `hotel-system/docs/specs/PMS-0034-public-api-contract.md` (vẫn ghi "Đề xuất" ở đầu tài liệu; D-14).

| Khả năng | Operation | Schema và fixture canonical | PMS đã có mã | Mức sẵn sàng |
| --- | --- | --- | --- | --- |
| Cấu hình website | `GET /site-config` | Có, 3 fixture | Có (BE-08) | **Sẵn sàng.** `cancellationPolicy` có thể `null` |
| Nội dung trình bày | `GET /website-content`, `/website-content/preview` | **Không có** | Có (BE-05) | **Thiếu schema và fixture** (D-06) |
| Room Type, gallery | `GET /room-types`, `/room-types/{slug}`, `/room-types/{slug}/images/{id}` | Có | Có | **Sẵn sàng.** Không có giá, diện tích, danh mục ảnh |
| Availability | `POST /availability/search` | Có | Có (BE-13) | **Sẵn sàng** |
| Quy tắc đặt (min/max stay, lead time) | Qua lỗi `STAY_RULE_VIOLATION` | Có | Có (BE-03) | **Sẵn sàng** |
| Quote | `POST /quotes` | Có, **không có `deposit`** | Có, **có `deposit`** (BE-17) | **Lệch** (D-01) |
| Instant | `POST /bookings` | Có, **không có `acceptedDepositPolicyRevision`, `DEPOSIT_POLICY_CHANGED`** | Có (BE-17) | **Lệch** (D-01) |
| Booking Request | `POST /bookings` (`PENDING_APPROVAL`) | Có | Có (BE-18) | **Sẵn sàng** về luồng. Lệch về cọc |
| Đối soát kết quả | `GET /bookings/reconcile` | Có, 7 fixture | Có (BE-14) | **Sẵn sàng.** `SUCCEEDED` mang khối cọc ở PMS, chưa có ở canonical |
| Hướng dẫn chuyển khoản và cọc | Trong quote, submit, `manage-detail.deposit` | Chỉ `manage-detail.deposit` có (BE-19) | Có | **Một phần** (D-01, D-03) |
| Lookup | `POST /manage-booking/lookup` | Có | Có (BE-19) | **Sẵn sàng** |
| Token exchange | `POST /manage-booking/exchange` | Có | Có (BE-19) | **Sẵn sàng.** Phiên ở header `X-Manage-Session` |
| Booking detail | `GET /manage-booking/detail` | Có, 9 fixture | Có (BE-19) | **Sẵn sàng.** Thay đổi BE-19 **chưa commit** ở repo này (D-15) |
| Tự hủy | `POST /manage-booking/cancel` | Có, `{outcome: CANCELLED}` | Có (BE-20) | **Sẵn sàng.** BE-20 xác nhận không đổi hợp đồng |
| Phong bì lỗi | Mọi non-2xx | Có, 24 mã | Có | **Sẵn sàng.** Thiếu `DEPOSIT_POLICY_CHANGED` và các lý do `DEPOSIT_*` của `BOOKING_UNAVAILABLE` |

Nguồn: canonical và PMS trùng nhau cho phần đã có. Hai khoảng trống thật là D-01 (đặt cọc ở quote/submit/reconcile/error) và D-06 (`website-content`). Hợp đồng chỉ được sửa bởi chủ sở hữu GOV-04 theo quyết định PO, **không** trong lượt này. Hệ quả: FE-02 có thể dùng ngay 11 operation đã khớp, nhưng không nên đóng băng adapter quote/submit trước khi D-01 được xử lý.

## 4. Backlog GitHub frontend

Repo `chutienkhoa/hotel-website`: 14 Issue, **tất cả OPEN**, không comment, không Issue nào đóng. Epic: `chutienkhoa/hotel-system#30` (OPEN, Backlog). Mã FE lấy nguyên văn từ tiêu đề Issue.

| Issue | Mã | Trạng thái | Phụ thuộc đã ghi | Phân loại |
| --- | --- | --- | --- | --- |
| #1 | GOV-05 Mockup đã duyệt | OPEN | Không | **Đang dở**: 13 ảnh đã có nhưng chưa có bản duyệt, thiếu mobile/tablet và nhiều trạng thái |
| #2 | FE-01 Khởi tạo | OPEN | GOV-03 (#125, **CLOSED**) | **Còn lại, làm ngay được** |
| #3 | FE-02 Client PMS, schema, fixture | OPEN | GOV-04 (#126, OPEN), FE-01 | Còn lại. GOV-04 là Issue hợp đồng vẫn OPEN |
| #4 | FE-03 Template, vỏ giao diện | OPEN | GOV-05, FE-01 | Còn lại, chặn bởi mockup |
| #5 | FE-04 Trang chủ, SEO | OPEN | FE-02, FE-03 | Còn lại, chặn bởi mockup |
| #6 | FE-05 Catalog, chi tiết, gallery, chính sách | OPEN | FE-04 | Còn lại, chặn bởi mockup |
| #7 | FE-06 Tìm, chọn phòng, báo giá | OPEN | FE-02, FE-05 | Còn lại |
| #8 | FE-07 Khách, review, submit, kết quả | OPEN | FE-06, BE-17 (#144, CLOSED), BE-18 (#145, OPEN) | Còn lại |
| #9 | FE-08 Manage Booking | OPEN | FE-07, BE-19 (#146, OPEN), BE-20 (#147, OPEN) | Còn lại |
| #10 | FE-09 Bảo mật và vận hành Next.js | OPEN | FE-07 | Còn lại |
| #11 | FE-10 Bộ test và bằng chứng | OPEN | FE-07, FE-08 | Còn lại |
| #12 | FE-11 Triển khai | OPEN | FE-09, BE-22 (#148, OPEN) | Còn lại |
| #13 | PAY-F1 Báo giá và review: chính sách thanh toán | OPEN | #159, #157, FE-06, FE-07, FE-05, FE-02 | Còn lại, **mô tả lỗi thời** |
| #14 | PAY-F2 My Booking: thanh toán | OPEN | #164, #13, FE-08, FE-02 | Còn lại, **mô tả lỗi thời** |

**Task hoàn thành:** không có. **Task trùng:** không có Issue trùng. PAY-F1/F2 mở rộng FE-07/FE-08 cho cùng màn hình; ranh giới phải ghi rõ khi hợp nhất (Q-02).

**Tiêu chí nghiệm thu lỗi thời** (chỉ ghi, không sửa Issue):

| Issue | Điểm lỗi thời |
| --- | --- |
| #5 FE-04 | "favicon và logo từ branding": V2A không có logo, favicon (BE-08, PO). Chưa nêu `website-content` và preview qua `X-Preview-Token` |
| #6 FE-05 | "giá tham khảo khi hợp lệ": `room-types` không có giá. Các trang Gallery, Contact, Location, About chưa có Issue hay AC riêng |
| #7 FE-06 | Chưa nêu bộ lọc, sắp xếp trong mockup (Q-05) |
| #8 FE-07 | Thiếu `acceptedDepositPolicyRevision`, `DEPOSIT_POLICY_CHANGED`, `deposit` trong kết quả. Kết quả Instant và Unknown outcome chưa có mockup |
| #9 FE-08 | Chưa nêu `X-Manage-Session`, `410 MANAGE_TOKEN_INVALID`, khối `deposit`, `guestName`, `request.expiresAt`. Mockup đã duyệt mâu thuẫn (D-08) |
| #13, #14 | Dùng `payment`, `PAYMENT_POLICY_CHANGED`, `detail.payment`; thực tế là `deposit`, `DEPOSIT_POLICY_CHANGED`, `detail.deposit` (D-03). Ghi "chưa được phép implement" trong khi BE-17 đã triển khai (D-04) |
| #3 FE-02 | Chưa nêu các fixture `manage-*` (lookup, exchange, detail, cancel), `error.manage-token-invalid` và `website-content` |

## 5. Phụ thuộc vào BE-21, BE-22 và PMS Admin UI

Trạng thái lấy từ GitHub tại 2026-11-27; BE-21 và BE-22 đang hoàn tất độc lập, không can thiệp.

| Phụ thuộc | Issue | Trạng thái | Chặn task FE nào |
| --- | --- | --- | --- |
| BE-21 bộ test đồng thời, hợp đồng, bảo mật | #149 | OPEN | Không chặn phát triển. FE-10 cần bằng chứng PMS test cho hành vi ghi; hợp đồng **không** thay đổi bởi BE-21 |
| BE-22 vận hành, secrets, runbook, domain | #148 | OPEN | **FE-11** (#12) dựa trực tiếp. FE-09 dùng cấu hình service key và allowlist từ tài liệu của BE-22 (`docs/specs/BE-22/02-configuration-reference.md`) |
| BE-04 Website Settings UI | #131 | OPEN | Dữ liệu thật cho FE-04, FE-05 (hero, about, map, privacy, terms) chỉ có khi nhân viên nhập được. Với fixture thì không chặn |
| BE-16 M5 UI chính sách hủy | #175 | OPEN | Cấu hình `cancellationPolicy` bằng UI cho E2E trên PMS test. Qua API/seed thì không chặn |
| BE-18 UI duyệt Request | #145 | OPEN | E2E luồng Request từ đầu đến cuối trên PMS test (duyệt bằng UI) |
| PAY-U1, PAY-U2, PAY-G2 | #166, #167, #158 | OPEN | Cấu hình tài khoản và chính sách cọc bằng UI cho E2E (PAY-F1/F2) |
| BE-15 (15B quản lý mẫu email) | #142 | OPEN | Không chặn FE |

Quyết định đã được PO nghiệm thu cho BE-18, BE-19, BE-20 (lời của chủ repo). Phía GitHub chưa phản ánh (D-13); tôi không coi trạng thái OPEN là bằng chứng chưa nghiệm thu.

## 6. Lộ trình đề xuất

Nguyên tắc: giữ thứ tự phụ thuộc của plan; tái sử dụng hợp đồng và mockup có sẵn; không tái cấu trúc kiến trúc; mọi task UI chờ cổng mockup (ADR 012). "Cổng" là điều kiện cần trước khi bắt đầu.

| Thứ tự | Issue | Mục tiêu | Mockup | API | Phụ thuộc kỹ thuật | Cổng và blocker |
| --- | --- | --- | --- | --- | --- | --- |
| **0** | (không phải task FE) | Xử lý D-01, D-06, D-14, D-15 và Q-01…Q-06 | — | — | PO, chủ sở hữu GOV-04 | Xác định bởi PO. Không chặn FE-01 |
| **1** | **FE-01** (#2) | Khởi tạo Next.js App Router, TypeScript strict, Tailwind, lint, test, `.env.example`, schema cấu hình khởi động | Không | Không | GOV-03 đã đóng | **Q-06** (công nghệ cần chọn, kèm ghi chú nhu cầu, PO duyệt) và **Q-01** (i18n) nên chốt trước khi cài. Có thể bắt đầu phần không phụ thuộc hai câu hỏi |
| **2** | **FE-02** (#3) | `lib/pms` server-only, schema runtime, fixture, mock server, union kết quả | Không | 11 operation đã khớp, sau đó quote/submit/reconcile/`website-content` | FE-01, hợp đồng v1 | Phần đã khớp làm ngay. Phần quote/submit đợi D-01; `website-content` đợi D-06 |
| **3** | **FE-03** (#4) | Registry template, Modern Tropical (token, font, nav, UI chung, trạng thái chung) | Vỏ giao diện từ 13 ảnh, **cần duyệt** | — | FE-01 | **GOV-05** (Q-03), mockup mobile/tablet, i18n (Q-01) |
| **4** | **FE-04** (#5) | Trang chủ, metadata, canonical, sitemap, robots, Open Graph | Homepage | `site-config`, `website-content`, `room-types` | FE-02, FE-03 | Q-05 (phần không có dữ liệu), D-06 |
| **5** | **FE-05** (#6) | Catalog, chi tiết, gallery, About, Location, Contact (chỉ phần có dữ liệu), chính sách | Room search, detail, gallery, about, contact, location | `room-types`, ảnh qua proxy, `website-content`, `site-config` | FE-04 | Q-05 (bộ lọc, danh mục ảnh, form Inquiry) |
| **6** | **FE-06** (#7) | Tìm phòng, chọn phòng, báo giá, hủy phản hồi cũ | Search/Select (cần thêm Sold Out, loading, lỗi) | `availability/search`, `quotes` | FE-02, FE-05 | Mockup các trạng thái, D-01 cho phần cọc của quote |
| **7** | **FE-07** (#8) | Guest info, review, submit, kết quả Instant/Request/Unknown, đối soát | Booking Information, Result; cần Review, Instant, Unknown | `bookings`, `bookings/reconcile`, `quotes` | FE-06, BE-17, BE-18 (đã nghiệm thu) | D-01, mockup thiếu |
| **8** | **PAY-F1** (#13) | Khối điều khoản cọc ở quote/review và kết quả | Mockup cọc mới (cần duyệt) | `quote.deposit`, submit | FE-06, FE-07 | Q-02, D-01, D-03, D-04 |
| **9** | **FE-08** (#9) | Lookup, trao đổi token, chi tiết, tự hủy | Lookup, empty, detail **mới** | `manage-booking/*` | FE-07, BE-19, BE-20 (đã nghiệm thu) | Q-04, D-08 |
| **10** | **PAY-F2** (#14) | Khối cọc trong Manage Booking | Mockup cọc mới | `detail.deposit` | FE-08, PAY-F1 | Q-02, D-03 |
| **11** | **FE-09** (#10) | Header an toàn, kiểm tra origin, giới hạn body, rà script bên thứ ba | Không | — | FE-07 | Cấu hình từ BE-22 |
| **12** | **FE-10** (#11) | Unit, component, E2E, accessibility, responsive, kiểm tra trực quan (tóm tắt chữ) | Không | PMS test cho hành vi ghi | FE-07, FE-08 | BE-21 (bằng chứng), các UI quản trị nếu E2E dùng UI |
| **13** | **FE-11** (#12) | Docker, Caddy, staging, domain, canonical, rollback | Không | — | FE-09, BE-22 | BE-22 (#148) |

AC của từng task: dùng nguyên văn tiêu chí trong Issue tương ứng (mục 4) cộng với các điểm lỗi thời đã ghi. Không viết lại AC ở đây vì Issue là nguồn.

**Làm song song được:** FE-01 và FE-02 (phần đã khớp) bắt đầu ngay; thiết kế mockup còn thiếu (GOV-05); xử lý D-01 và D-06 ở phía hợp đồng; FE-09 có thể chuẩn bị sớm hơn FE-08 vì chỉ phụ thuộc FE-07.

## 7. Task đầu tiên có thể hành động

**FE-01, `chutienkhoa/hotel-website#2`.** Lý do: phụ thuộc duy nhất GOV-03 (#125) đã đóng; không cần mockup (app rỗng); không cần API; mở khóa mọi task còn lại. Điều kiện: **Q-06** và **Q-01** nên được PO xác nhận trước khi chọn thư viện và cấu trúc locale, vì FE-01 tự quy định "chọn thư viện schema runtime với ghi chú nhu cầu".

## 8. Việc tôi không làm ở lượt này

Không khởi tạo ứng dụng, không đổi `package.json` (không tồn tại), không sửa hợp đồng, mockup, hay Issue; không chạy build, test hay trình duyệt (chưa có mã). Kết luận về PMS lấy từ đọc mã và tài liệu, không chạy PMS.

## 9. Cập nhật sau FE-01 (2026-11-27)

| Hạng mục | Trạng thái |
| --- | --- |
| **FE-01** (`hotel-website#2`) | **Đã triển khai và được PO nghiệm thu (2026-11-27).** Đặc tả và bằng chứng: [`docs/specs/FE-01/`](../FE-01/01-business-spec.md), [04 mục 6](../FE-01/04-test-plan.md#6-kết-quả-thực-thi-fe-01). Chưa commit. Issue GitHub chưa được cập nhật (ngoài phạm vi) |
| Mục 1 (hiện trạng) | "Khởi tạo ứng dụng, lint, test, build" chuyển từ NOT IMPLEMENTED sang **COMPLETE** (đã nghiệm thu). Các tính năng khác vẫn NOT IMPLEMENTED |
| Task đầu tiên có thể hành động | **FE-02** (`hotel-website#3`); **chưa được cho phép bắt đầu**, chờ chỉ thị tường minh của PO. FE-02 phải xử lý D-01 và D-06 trước khi được nghiệm thu, đánh giá `ajv` và Zod (Q-07), ánh xạ lỗi PMS theo `code` sang bản dịch |
| i18n | Đã quyết định: mọi route nghiệp vụ nằm dưới `src/app/[locale]/`; FE-03 làm bộ chuyển ngôn ngữ thật |
| Hợp đồng, mockup | Không đổi (D-01, D-06, GOV-05 vẫn mở) |
| Nợ kỹ thuật được chấp nhận | ESLint 9.39.5 đã EOL (FE-01/06 D-30): **chưa giải quyết**, chỉ nâng khi hệ sinh thái hỗ trợ, không dùng override không được hỗ trợ |
| Hoãn | Kiểm chứng Linux và CI: FE-10 và FE-11 (chưa kiểm chứng). Bộ chuyển ngôn ngữ thật: FE-03 |

## 10. Cập nhật sau GOV-04 (2026-11-27, `hotel-system#126`)

GOV-04 đối chiếu hợp đồng canonical với backend đã nghiệm thu (BE-05, BE-17…BE-21). **PO đã nghiệm thu (2026-11-27)**; phần website đã commit ở `a58fc63`, phần `hotel-system` chưa commit. Báo cáo: [`docs/specs/GOV-04/`](../GOV-04/01-reconciliation-report.md). Bảng dưới thay cột "Mức sẵn sàng" của mục 3 cho các dòng đã đổi:

| Khả năng | Operation | Trạng thái hợp đồng sau GOV-04 | Mức sẵn sàng cho FE-02 |
| --- | --- | --- | --- |
| Nội dung trình bày | `GET /website-content`, `/website-content/preview` | Có (`website-content-response`, `website-content-preview-response`; 3 fixture) | **Sẵn sàng** (D-06 đã xử lý ở hợp đồng) |
| Quote | `POST /quotes` | Có `quote.deposit` bắt buộc; chế độ Request giữ chính sách nhưng `required = false` | **Sẵn sàng** (D-01) |
| Instant | `POST /bookings` | Request có `acceptedDepositPolicyRevision` bắt buộc; `CONFIRMED` có thể mang `deposit`; `DEPOSIT_POLICY_CHANGED` | **Sẵn sàng**; xử lý `deposit` là tùy chọn (GOV-04 G4-12) |
| Booking Request | `POST /bookings` (`PENDING_APPROVAL`) | Không đổi; không có `deposit` | **Sẵn sàng** |
| Đối soát | `GET /bookings/reconcile` | `REJECTED` thêm `DEPOSIT_POLICY_CHANGED`; `SUCCEEDED` mang `deposit` | **Sẵn sàng** |
| Hướng dẫn chuyển khoản và cọc | quote, submit, `manage-detail.deposit` | Có cả ba | **Sẵn sàng** về hợp đồng; D-03 là về Issue PAY-F1/F2, không phải hợp đồng |
| Phong bì lỗi | Mọi non-2xx | 25 mã, `DEPOSIT_POLICY_CHANGED`, hai lý do `DEPOSIT_*`, enum `rule` sửa theo PMS | **Sẵn sàng** |

Hàng 0 của mục 6 ("Xử lý D-01, D-06, D-14, D-15") đã làm ở phía hợp đồng và đã nghiệm thu. FE-02 **chưa triển khai** (M0 ở mục 11); điều kiện và việc cập nhật Issue #3: [GOV-04/03 mục 5](../GOV-04/03-verification-and-readiness.md#5-độ-sẵn-sàng-fe-02). Mockup (D-09) và các cổng khác không đổi.

## 11. FE-02 M0 (2026-11-27)

| Hạng mục | Trạng thái |
| --- | --- |
| Đặc tả và thiết kế kỹ thuật | Đã soạn: [`docs/specs/FE-02/`](../FE-02/01-business-spec.md) (6 tài liệu). **Chờ PO nghiệm thu** |
| Triển khai | **Chưa bắt đầu.** Không có `lib/pms/`, không cài dependency |
| Dependency đề xuất | `ajv` (đã duyệt về nguyên tắc) và `json-schema-to-typescript` (dev), chờ duyệt phiên bản: [FE-02/02](../FE-02/02-technical-design.md) |
| Thứ tự task | Thay dòng 2 của mục 6 bằng phân rã T0…T11 ở [FE-02/05](../FE-02/05-tasks-and-readiness.md) |
| Điểm cần PO | đã được PO quyết định, xem [FE-02/01 mục 3](../FE-02/01-business-spec.md#3-quyết-định-po-đã-chốt-2026-11-27), nổi bật: giới hạn tần suất theo địa chỉ khách (OPS-2) ảnh hưởng cả việc đọc nội dung công bố |


## 12. Cập nhật sau FE-02 (2026-11-27)

| Hạng mục | Trạng thái |
| --- | --- |
| **FE-02** (`hotel-website#3`) | **Đã được PO nghiệm thu chính thức** (xem mục 13). T1…T11 và closeout xong (E2E 27/27, frozen install đạt). Chưa commit. Bằng chứng: [FE-02/04](../FE-02/04-test-plan.md); bàn giao: [FE-02/05](../FE-02/05-tasks-and-readiness.md). Issue GitHub chưa được cập nhật |
| Mục 1 (hiện trạng) | "Client PMS server-only, schema runtime, fixture, mock" chuyển sang **COMPLETE** (đã nghiệm thu, chưa commit). Mục 11 là hiện trạng lúc M0 |
| Dependency | `ajv` 8.20.0, `json-schema-to-typescript` 16.0.0 (dev), PO duyệt |
| Điều kiện còn mở | **OPS-2** (địa chỉ khách và giới hạn tần suất trên staging, chặn phát hành); submit, Manage, hủy chưa chạy với PMS thật (thuộc FE-07, FE-08, FE-10) |
| Việc hoãn sang task sau | FE-05 route ảnh; FE-07 khóa idempotency, ý định đặt phòng, đối soát; FE-09 địa chỉ khách tin cậy và ingress; FE-11 Docker context gồm `docs/development/contracts/`, cấu hình proxy tin cậy ([FE-02/06 mục 4](../FE-02/06-reconciliation-and-open-questions.md#4-giới-hạn-đã-biết-và-việc-hoãn)) |
| Chưa có chủ | Trang xem trước (preview) có bảo vệ (PO-5) |
| GOV-04 closeout | GOV-04-CO-1: cập nhật commit nguồn của bản sao hợp đồng ở `hotel-system` sang `a58fc63` ([FE-02/06 mục 3](../FE-02/06-reconciliation-and-open-questions.md#3-việc-đóng-gov-04-closeout)) |
| Task kế tiếp | FE-03 cần GOV-05 (mockup) và chỉ thị riêng; **chưa bắt đầu** |

## 13. Nghiệm thu FE-02 và GOV-05 (2026-11-27)

| Hạng mục | Trạng thái |
| --- | --- |
| **FE-02** (`hotel-website#3`) | **Nghiệm thu chính thức.** Codex: APPROVE, không BLOCKER hay MAJOR. Hai MINOR hoãn: F2-MN-1 → FE-10; F2-MN-2 → FE-09 và OPS-2 ([FE-02/05 mục 5](../FE-02/05-tasks-and-readiness.md#5-nghiệm-thu-chính-thức)) |
| OPS-2 | Vẫn **chặn phát hành production** (FE-09, FE-11) |
| **GOV-05** (`hotel-website#1`) | Hồ sơ chuẩn bị duyệt: **READY WITH CONDITIONS** ([GOV-05/05](../GOV-05/05-approval-and-fe03-readiness.md)). 13 mockup, **0 được duyệt**: 3 cần chỉnh nhỏ, 10 cần đối chiếu nghiệp vụ. Danh sách bắt buộc có 8/63 ô trạng thái × viewport, không có mobile hay tablet. Chờ quyết định D5-01…D5-09. Issue chưa được cập nhật |
| **FE-03** (`hotel-website#4`) | **Chưa sẵn sàng, chưa bắt đầu.** Chờ GOV-05 theo phụ thuộc Issue (hoặc PO cho duyệt theo đợt, D5-09), và chỉ thị riêng |
| Thay thế nội dung cũ | Mục 2 (danh mục mockup, lập trước FE-01) được thay bằng [GOV-05/01](../GOV-05/01-mockup-inventory.md) và [GOV-05/04](../GOV-05/04-screen-coverage-and-responsive-requirements.md). 13 ảnh nay **đã commit** (`89c421c`), nên phần "chưa commit" của D-09 không còn đúng; phần "chưa có bản ghi duyệt" vẫn đúng |

## 14. GOV-05 duyệt theo đợt (đề xuất, 2026-11-27)

**Đề xuất, chưa áp dụng:** quy tắc hiện hành (FE-03 phụ thuộc GOV-05) vẫn hiệu lực cho tới khi chủ repo cho phép D5-01…D5-09 và chấp nhận sửa đổi ([GOV-05/05](../GOV-05/05-approval-and-fe03-readiness.md)).

| Cổng | Task | Trạng thái |
| --- | --- | --- |
| 1 | FE-03 (#4) | **GATE 1 READY WITH CONDITIONS**: đặc tả [GOV-05/06](../GOV-05/06-gate-1-design-specification.md); thiếu 3 ảnh vỏ, chưa duyệt |
| 2 | FE-04 (#5) | Chưa chuẩn bị |
| 3 | FE-05 (#6), gồm About, Location, Contact | Chưa chuẩn bị |
| 4 | FE-06 (#7) | Chưa chuẩn bị |
| 5 | FE-07 (#8), PAY-F1 (#13) | Chưa chuẩn bị |
| 6 | FE-08 (#9), PAY-F2 (#14) | Chưa chuẩn bị |

**FE-03 chưa được bắt đầu.** GOV-05 mở tới khi đủ sáu cổng.

## 15. Chính sách trung thực mockup (đã chốt, 2026-11-27)

| Hạng mục | Trạng thái |
| --- | --- |
| Chính sách | 13 mockup là chuẩn hình thức; độ trung thực là tiêu chí nghiệm thu bắt buộc của mọi task UI ([quy tắc frontend](../../coding-rules/frontend.md#độ-trung-thực-với-mockup-bắt-buộc)) |
| Cổng 1 (FE-03) | **GATE 1 READY WITH CONDITIONS**: đặc tả trích lại từ mockup ([GOV-05/06](../GOV-05/06-gate-1-design-specification.md)); thay đề xuất phông, màu, header của mục 14 trước đó; chờ duyệt sai khác `DV-01`…`DV-16`, quyết định liên quan và U-9 |
| Sai khác trang | `DV-20`…`DV-40` chờ duyệt theo cổng 2–6 ([GOV-05/02 mục 9](../GOV-05/02-business-and-contract-reconciliation.md#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác)) |
| FE-03 | **Chưa bắt đầu** |

## 16. Cổng 1 và FE-03 (2026-11-27)

Thay trạng thái ở mục 12–15 cho các hạng mục dưới đây.

| Hạng mục | Trạng thái |
| --- | --- |
| Duyệt mockup | Đúng 12 ảnh `-approved` được duyệt; M09 là bản nháp. Chỉ PO duyệt thiết kế mới ([ADR 019](../../decisions/019-website-visual-baseline-and-staged-mockup-gates.md)) |
| Cổng 1 (FE-03) | **Chấp nhận** ([bản ghi](../GOV-05/07-gate-1-acceptance-record.md)); thiết kế không có mockup: P-04, P-05 được chấp nhận 2026-11-28, P-01…P-03, P-06, P-07 chờ nghiệm thu |
| Cổng 2–6 | Chưa chấp nhận; sai khác `DV-20`…`DV-40` chờ |
| **FE-03** (`hotel-website#4`) | Đã triển khai cục bộ, chưa commit. Chờ PO nghiệm thu P-01…P-03, P-06, P-07 và Codex review (quyết định 2026-11-28) ([FE-03/06](../FE-03/06-reconciliation-and-open-questions.md)). Kết quả: [FE-03/04](../FE-03/04-test-plan.md) |
| Mọi task UI sau | So với mockup được duyệt trên website chạy thật; không lưu ảnh chụp; tóm tắt chữ |
| Màn cần thiết kế được duyệt trước khi làm | Danh mục phòng, trang chính sách (cổng 3); Review, Instant, chưa rõ kết quả, đặt cọc (cổng 5); chi tiết đặt phòng và hủy (cổng 6) |
| Việc hoãn từ FE-03 | FE-04: nội dung trang chủ, SEO, HTTP status khi gián đoạn. FE-11: lắp ảnh hero theo instance |
| Task kế tiếp | FE-04 cần Cổng 2 và chỉ thị riêng; **chưa bắt đầu** |

## 17. Cổng 2 và FE-04 (2026-11-28)

Thay trạng thái ở mục 12–16 cho các hạng mục dưới đây.

| Hạng mục | Trạng thái |
| --- | --- |
| **FE-03** (`hotel-website#4`) | PO đã nghiệm thu, Issue đóng 2026-11-28 (theo chỉ thị FE-04). Ba tệp chỉnh sau nghiệm thu còn chưa commit |
| Cổng 2 | **Chấp nhận** ([bản ghi](../GOV-05/09-gate-2-acceptance-record.md)); Cổng 3–6 chưa |
| **FE-04** (`hotel-website#5`) | Final Closeout đã làm (2026-11-29; [ADR 021](../../decisions/021-single-menu-font.md), [ADR 022](../../decisions/022-homepage-banner-header-and-overlay.md)), chờ PO nghiệm thu; AC-F4-12 chưa đạt ở chữ header (B-9); chưa commit ([FE-04/05](../FE-04/05-tasks-and-readiness.md)) |
| Chuyển phạm vi | Route ảnh phòng cùng origin chuyển từ FE-05 sang **FE-04** (đã làm). FE-05 dùng lại (`features/rooms/image-url.ts`, biến thể `detail`, `hero`), không làm lại. FE-05 thêm trang của mình vào `features/seo/public-routes.ts` |
| Hotel Gallery | Nguồn là cấu hình instance ([ADR 020](../../decisions/020-hotel-gallery-from-instance-config.md)); trang Gallery của FE-05 dùng cùng nguồn. Đã thay ở mục 20 |
| **Chặn phát hành production** | Giới hạn tần suất PMS (OPS-2): một lượt mở trang chủ dùng 15–18 lời gọi trên bộ đếm chung 60/phút ([FE-04/03 mục 5](../FE-04/03-api-integration.md#5-ngân-sách-lời-gọi-và-giới-hạn-tần-suất)); xử lý ở FE-09, kiểm chứng ở FE-11. Thêm: trang đích FE-05…FE-08 chưa có; cổng kiểm published content và `bookingEnabled` ([hướng dẫn triển khai mục 2.1](../../deployment/deployment-guide.md#21-cổng-kiểm-bắt-buộc-trước-phát-hành)) |
| Backlog mới | PMS Hotel Amenities; PMS Hotel Gallery; HTTP 503 khi gián đoạn ([FE-04/06 mục 4](../FE-04/06-reconciliation-and-open-questions.md#4-backlog)) |
| Task kế tiếp | FE-05 cần Cổng 3 và chỉ thị riêng; **chưa bắt đầu** |

## 18. Bổ sung UI-01, UI-02, UI-03 (2026-11-29)

| Hạng mục | Trạng thái |
| --- | --- |
| Phạm vi | Hero Eyebrow và Slogan; nội dung động VI/EN; tiện ích khách sạn và khối About trang chủ. Gồm PMS (`hotel`, `develop-v2`) và website. Đặc tả: [`docs/specs/UI-01-02/`](../UI-01-02/01-business-spec.md) |
| Thứ tự | Làm **trước** các nhóm chức năng còn lại của FE-05; M0 → M4 tuần tự |
| Trạng thái 2026-11-29 | M0–M4 đã triển khai, **chờ PO nghiệm thu** ([bàn giao](../UI-01-02/05-tasks-and-readiness.md#5-bàn-giao)); chưa commit |
| Phụ thuộc của FE-05 | G0…G7 tạm dừng tới khi task này được nghiệm thu; nhóm GN được dùng lại ([UI-01-02/05 mục 3](../UI-01-02/05-tasks-and-readiness.md#3-phụ-thuộc-của-fe-05)) |
| Thay đổi đối với phần đã chốt | Q-01 "nội dung PMS nguyên văn", V4-02 và phần ẩn lưới của `DV-23` được thay; cập nhật baseline, ADR, skill **sau nghiệm thu** |
| Triển khai | PMS trước, website sau |

## 19. Nghiệm thu UI-01…UI-03, nhóm Rooms của FE-05 (2026-11-29)

| Hạng mục | Trạng thái |
| --- | --- |
| UI-01, UI-02, UI-03, chỉnh sửa PMS Admin | **PO đã nghiệm thu**; bỏ qua Codex review cho đợt này. PMS đã deploy Staging, Website Settings đã cấu hình và xuất bản. Thay trạng thái ở mục 18 |
| FE-05 nhóm GN | **Được chấp nhận** |
| FE-05 Rooms (`/rooms`, `/rooms/{slug}`) | **PO đã nghiệm thu: ACCEPTED** (gồm PMS `V100`; [FE-05/05 mục 6…8](../FE-05/05-tasks-and-readiness.md#8-nghiệm-thu-rooms-nhóm-gallery-2026-11-29)); chưa commit ở lượt này |
| FE-05 Gallery (`/gallery`) | Đã triển khai theo chỉ thị riêng, **chờ PO nghiệm thu** ([ADR 025](../../decisions/025-gallery-categories-and-room-photos.md)) |
| FE-05 còn lại | About, Location, Contact, chính sách: **chưa bắt đầu**, cần chỉ thị riêng |

## 20. Thư viện ảnh quản lý ở PMS (2026-11-29)

| Hạng mục | Trạng thái |
| --- | --- |
| Phạm vi | Hotel Gallery chuyển từ `gallery.json` sang nội dung website của PMS ([ADR 026](../../decisions/026-pms-managed-hotel-gallery.md), [FE-05/05 mục 9](../FE-05/05-tasks-and-readiness.md#9-thư-viện-ảnh-quản-lý-ở-pms-2026-11-29)). Thay mục 17 (nguồn Hotel Gallery) và backlog "PMS Hotel Gallery" |
| Trạng thái | Đã triển khai, **chờ PO nghiệm thu**; chưa commit |
| Phát hành | PMS (`V101`) trước, tải ảnh và xuất bản, rồi website; thứ tự ngược lại không làm website lỗi nhưng thư viện trống |
| Kế tiếp | About, Location, Contact, chính sách: chờ nghiệm thu mục này và chỉ thị riêng |

## 21. Chuẩn banner ảnh (2026-11-29)

| Hạng mục | Trạng thái |
| --- | --- |
| Phạm vi | Chữ, header, chiều cao và lớp tối của banner ảnh ([ADR 027](../../decisions/027-photo-banner-standard.md), [FE-05/05 mục 10](../FE-05/05-tasks-and-readiness.md#10-chuẩn-banner-ảnh-2026-11-29)) |
| Trạng thái | **PO ACCEPTED ngày 2026-11-30**; chưa commit |
| Trang làm sau | Giới thiệu, Vị trí, Liên hệ, Đặt phòng của tôi dùng `HeroBanner size="page"`, đúng ADR 027; cấu hình cục bộ `contact` còn bật `headerWash`, bỏ khi triển khai trang Liên hệ |

## 22. Backlog FE-10: tương phản và khả năng tiếp cận

Chỉ thị PO ngày 2026-11-30: các chỗ chưa đạt AA được ghi vào FE-10 (`hotel-website#11`); **không tiêu chí nào trong bảng được ghi là đạt**. PO giữ nguyên chữ, bố cục và lớp phủ hiện tại, không tăng lớp tối; cách xử lý cần PO quyết định. Chưa sửa Issue trên GitHub. Số đo là điểm ảnh thấp nhất sau chữ trên ảnh của máy cục bộ (ngưỡng chữ nhỏ 4,5, tiêu đề lớn 3), tùy ảnh của từng instance.

| ID | Chỗ chưa đạt | Số đo | Nguồn |
| --- | --- | --- | --- |
| F10-01 | Chữ banner trang chủ | eyebrow 2,4–3,7; tiêu đề 2,6–3,0; mô tả 2,9–4,5; slogan 2,5–3,0 | [FE-05/04 mục 9](../FE-05/04-test-plan.md#9-kết-quả-chuẩn-banner-ảnh-2026-11-29) |
| F10-02 | Chữ banner Phòng, mobile | eyebrow 3,1–3,4; mô tả 4,0–4,4 | như trên |
| F10-03 | Chữ banner Thư viện ảnh, mobile | eyebrow 3,1–3,9; tiêu đề 2,9; mô tả 3,0–3,9 | như trên |
| F10-04 | Chữ banner Giới thiệu, mobile | eyebrow 3,3–3,4; tiêu đề 2,9–3,1; mô tả 2,9–4,0 | [FE-05/04 mục 10](../FE-05/04-test-plan.md#10-kết-quả-trang-giới-thiệu-2026-11-30) |
| F10-05 | Header trên ảnh (đổi lớp phủ ngày 2026-11-30, số dưới đây đo trước đó, chưa đo lại) | Bộ đổi ngôn ngữ 1,4–2,3 (Phòng), 4,2–4,3 (trang chủ), 1,5–1,6 (Giới thiệu, 1440); "Đặt phòng của tôi" 1,5–2,2; tên khách sạn 1,9 (Phòng, 320), 3,1–3,3 (Thư viện ảnh), 1,1–2,3 (Giới thiệu, desktop, trên tán cọ) | FE-05/04 mục 9, 10; thay [FE-04/06 B-9](../FE-04/06-reconciliation-and-open-questions.md#4-backlog) |
| F10-06 | Không còn test bảo đảm chữ banner trang chủ trên ảnh trắng (ADR 022); chỉ còn mức sàn 3:1 cho 95% điểm ảnh sau tiêu đề và mô tả | — | [ADR 027](../../decisions/027-photo-banner-standard.md) |
| F10-07 | Chưa kiểm Firefox, thiết bị thật, trình đọc màn hình | — | FE-05/04 |
| F10-08 | Trang Vị trí: header trên ảnh và chữ banner mobile | Tên khách sạn 1,3–1,7 (1440, 820, trên tán cọ); menu "vi" 1,7 ở mức 5% (1440); eyebrow mobile 3,7–4,1 (390, 320) | [FE-05/04 mục 11](../FE-05/04-test-plan.md#11-kết-quả-trang-vị-trí-2026-11-30) |
| F10-09 | E2E Thư viện ảnh trên WebKit | Hai ảnh thành "Không hiển thị được ảnh" khi chạy chung server với Chromium hoặc dùng lại bộ đệm `.next`; WebKit riêng trên bản build sạch 15/15 đạt. Nguyên nhân chưa khẳng định (PO chuyển FE-10, 2026-11-30) | [FE-05/04 mục 11](../FE-05/04-test-plan.md#11-kết-quả-trang-vị-trí-2026-11-30) |
| F10-10 | Tắt JavaScript: mục phòng của trang chủ và mục phòng khác của trang phòng chỉ hiện khung chờ | Từ 2026-11-30 không còn `loading.tsx` nên nội dung trang, gồm biểu mẫu Liên hệ, hiện không cần script; hai mục stream trong trang vẫn cần | [FE-05/02 mục 12](../FE-05/02-technical-design.md#12-chuyển-trang-giữ-trang-cũ-và-spinner-yêu-cầu-po-2026-11-30) |
| F10-11 | Gửi thư thử thật qua SMTP của biểu mẫu Liên hệ (địa chỉ override ở môi trường thử, kiểm hộp thư). Chuyển từ FE-11 theo PO 2026-11-30 | chưa kiểm (Local dùng SMTP giả) | [FE-05/04 mục 12](../FE-05/04-test-plan.md#12-kết-quả-trang-liên-hệ-2026-11-30) |
| F10-12 | Một lượt regression đầy đủ sau FE-05: toàn bộ E2E hai trình duyệt (gồm `gallery`, `content`), `test:pms-build`, `test:pms-live` (cần PO cho phép) | đợt cuối chỉ chạy bộ liên quan | [FE-05/10 mục 4](../FE-05/10-final-report.md#4-kiểm-thử) |
| F10-13 | Kiểm trên PMS thật: đổi phiên bản chính sách hủy thì trang đổi theo (AC-PL-03); trạng thái chưa công bố, PMS ngắt (cần PO cho phép đổi dữ liệu thử) | chưa kiểm trực tiếp | [FE-05/10 mục 3](../FE-05/10-final-report.md#3-tiêu-chí-nghiệm-thu) |
| F10-14 | E2E `loading.spec`, spinner tablet trên WebKit chập chờn (so `0` với `-0`). Lỗi có sẵn, chưa sửa (PO giữ ở FE-10, 2026-12-01) | lặp 8 lần: 4 lỗi; trên `HEAD` chưa có thay đổi FE-06.1: 3 lỗi | [FE-06/04 mục 6](../FE-06/04-test-plan.md#6-kết-quả-fe-061-2026-11-30) **Chấp nhận có điều kiện (PO 2026-12-03):** nguyên nhân gốc ban đầu chưa tách được; đã so giá trị sau `\|\| 0` và kéo dài độ trễ giả lập tới 10 s (lần đo cuối trên WebKit đôi khi chạy sau 4 s, vòng đã biến mất); 36/36 lần đạt (tablet, mobile, desktop × 12, WebKit). Độ trễ giả lập kéo dài xử lý lỗi thời gian của test; theo dõi khi chạy hồi quy đầy đủ. Chưa chạy lại toàn bộ `loading.spec` |
| F10-15 | FE-06: tương phản chữ trên ảnh và lớp phủ ở trang đặt phòng chưa kết luận; nền ngày đã chọn của bộ chọn ngày rất nhẹ (I6-09, PO chấp nhận) | axe không vi phạm, phần "chưa kết luận" không ghi là đạt; nền hai đầu so nền trắng khoảng 1,1:1, ngày giữa thấp hơn | [FE-06/04 mục 7](../FE-06/04-test-plan.md#7-kết-quả-fe-062068-2026-12-01) |
| F10-17 | Hai E2E `booking.spec` (`bộ đệm router`, `Back của router`) lỗi sẵn trên HEAD vì chưa theo commit `cae4c45` (liên kết chi tiết phòng mang `?room=slug:n`, STG-WEB-BUG-04) | **Đã sửa 2026-12-02** (kỳ vọng URL); phát hiện khi kiểm FE-09 | [FE-09/01 mục 6](../FE-09/01-spec-and-status.md#6-lỗi-phát-hiện-và-sửa-khi-kiểm) |

## 23. Trang Giới thiệu của FE-05 và About Management (2026-11-30)

| Hạng mục | Trạng thái |
| --- | --- |
| Phạm vi | `/about`, `/en/about` sát M11 và mục "Giới thiệu" ở PMS ([ADR 028](../../decisions/028-pms-managed-about-page.md), [FE-05/05 mục 12](../FE-05/05-tasks-and-readiness.md#12-about-quản-lý-ở-pms-và-chỉnh-sát-mockup-2026-11-30)) |
| Trạng thái | **PO đã nghiệm thu ngày 2026-11-30** (kèm cấu hình Local và Staging đã đồng bộ, theo xác nhận của PO) |
| Phát hành | PMS `V102` trước, website sau |
| Kế tiếp | Vị trí: mục 24. Liên hệ, chính sách: chờ chỉ thị riêng |

## 24. Trang Vị trí của FE-05 và Location Management (2026-11-30)

| Hạng mục | Trạng thái |
| --- | --- |
| Phạm vi | `/location`, `/en/location` theo M12 và thẻ "Vị trí" ở PMS ([ADR 029](../../decisions/029-pms-managed-location-page.md), [FE-05/05 mục 13](../FE-05/05-tasks-and-readiness.md#13-vị-trí-quản-lý-ở-pms-2026-11-30)) |
| Trạng thái | Location và Location Management: **PO ACCEPTED / COMPLETED ngày 2026-11-30** (PO kiểm và nghiệm thu trên Local; Local bản công bố v14). Đã commit: PMS `09da7026` (`develop-v2`), website `f67d890` (`develop`) |
| Staging | Cấu hình Vị trí đã đồng bộ từ Local và xuất bản (bản 6 → 7); website chưa triển khai; địa chỉ và `mapUrl` còn lệch Local ([FE-05/05 mục 14](../FE-05/05-tasks-and-readiness.md#14-nghiệm-thu-vị-trí-và-đồng-bộ-staging-2026-11-30)) |
| Trước production | Thay `mapUrl` và địa chỉ nhúng bằng vị trí thực tế của khách sạn (nhãn hiện tại: "Panorama Nha Trang Condotel"); xác nhận quyền dùng ảnh |
| Phát hành | PMS `V103` trước, website sau; hoàn tác website trước |
| Issue FE-05 | **Chưa đóng**: còn Liên hệ và các trang chính sách |
| Kế tiếp | Liên hệ: mục 25. Chính sách: chờ chỉ thị riêng |

**Việc chuyển FE-09** (bản đồ nhúng Google):

| ID | Việc |
| --- | --- |
| F9-MAP-1 | CSP: `frame-src https://www.google.com` và `connect-src https://www.google.com`; không cần `script-src` bên thứ ba; kiểm lại trang Vị trí khi bật CSP **Đã làm 2026-12-02 (FE-09 M1):** `frame-src` và `connect-src` cho `https://www.google.com` (cần cả hai, đã đo); chờ PO kiểm bản đồ thật ở Local |
| F9-MAP-2 | Quyền riêng tư: khách gọi Google khi bản đồ tới gần màn hình (IP, trình duyệt, origin, cookie trong khung). PO quyết có cần xin đồng ý trước khi tải; chính sách riêng tư của khách sạn nêu bản đồ Google |

**Việc của trang Vị trí để lại cho FE-10:** [F10-08, F10-09](#22-backlog-fe-10-tương-phản-và-khả-năng-tiếp-cận).

**Việc chuyển FE-11:**

| ID | Việc |
| --- | --- |
| F11-LOC-1 | Phát hành PMS (`V103`) trước website; hoàn tác website trước |
| F11-LOC-2 | Trên Staging: thống nhất địa chỉ, `mapUrl` (đang chưa đặt), điện thoại, email với nội dung Vị trí đã đồng bộ; PO quyết giá trị đúng |
| F11-LOC-3 | Kiểm Public API (`include=location`) và `/location`, `/en/location` trên Staging; lúc đồng bộ chưa kiểm được |
| F11-LOC-4 | Bổ sung mô tả ảnh tiếng Anh còn thiếu (6 ảnh) và sửa mô tả "San bay Nha Trang" nếu khi đó chưa sửa |
| F11-LOC-5 | Trước production: thay `mapUrl` và địa chỉ nhúng bằng vị trí thực tế; xác nhận quyền dùng ảnh |

## 25. Trang Liên hệ của FE-05 (2026-11-30)

| Hạng mục | Trạng thái |
| --- | --- |
| Phạm vi | `/contact`, `/en/contact` theo M13, form liên hệ và thẻ "Liên hệ" ở PMS ([ADR 030](../../decisions/030-pms-managed-contact-page.md), [FE-05/05 mục 15](../FE-05/05-tasks-and-readiness.md#15-liên-hệ-quản-lý-ở-pms-2026-11-30)) |
| Trạng thái | **Sẵn sàng cho PO nghiệm thu**: dữ liệu demo đã xuất bản trên Local, mail Local vào máy chủ SMTP giả; chưa commit |
| Còn chờ PO | Nhập giờ lễ tân (VI, EN) và xuất bản; nghiệm thu; gửi thư thử thật khi PO cho phép |
| Staging | Chưa đổi |
| Phát hành | PMS `V104` trước, website sau; hoàn tác website trước |
| Issue FE-05 | **Chưa đóng**: còn nghiệm thu Liên hệ và các trang chính sách |
| Kế tiếp | Chính sách: chờ chỉ thị riêng |

**Việc chuyển FE-09:**

| ID | Việc |
| --- | --- |
| F9-CON-1 | Giới hạn gửi lời nhắn theo IP khách sau khi có địa chỉ khách tin cậy (OPS-2); hiện chỉ có hạn mức chung 5/phút và 20/giờ |
| F9-CON-2 | Kiểm origin và kích thước thân dùng chung cho thao tác ghi; CSP; thời gian điền tối thiểu do trình duyệt khai, không chống được bot cố ý |
| F9-CON-3 | Trang chính sách riêng tư nêu việc nhận lời nhắn và thời gian lưu; thêm liên kết ở dòng dưới nút gửi; PO và khách sạn xác nhận yêu cầu đồng ý xử lý dữ liệu |

**Việc chuyển FE-11:**

| ID | Việc |
| --- | --- |
| F11-CON-1 | Phát hành PMS (`V104`) trước website; hoàn tác website trước |
| F11-CON-2 | Mail production: bật mail và scheduler, bỏ địa chỉ override đúng môi trường, email khách sạn đúng (gửi thử thật chuyển F10-11) |
| F11-CON-3 | Theo dõi `OUTBOX_EVENT_FAILED` (thư thất bại không có màn hình đọc lại) và `CONTACT_INQUIRY_LIMIT_REACHED` |
| F11-CON-4 | Trên Staging: đối chiếu địa chỉ, `mapUrl`, điện thoại, email, giờ lễ tân trước khi phát hành (C17); nhập nội dung Liên hệ |

**Backlog khác:** FE-10 [F10-10](#22-backlog-fe-10-tương-phản-và-khả-năng-tiếp-cận) (tắt JavaScript). Phía PMS (test lỗi có sẵn trên baseline, thư thất bại không có màn hình): mục "Backlog" của đặc tả `docs/specs/PMS-0034-website-contact-2026-11-30.md` trong repo PMS; chưa tạo Issue trên GitHub.

## 26. Ba trang chính sách của FE-05 (2026-11-30)

| Hạng mục | Trạng thái |
| --- | --- |
| Phạm vi | `/privacy`, `/terms`, `/cancellation-policy` ở VI và EN; liên kết quyền riêng tư ở biểu mẫu Liên hệ; bỏ cookie `NEXT_LOCALE` ([ADR 031](../../decisions/031-policy-pages.md), [FE-05/05 mục 16](../FE-05/05-tasks-and-readiness.md#16-ba-trang-chính-sách-2026-11-30)) |
| Thay đổi PMS | Không. Chỉ nhập văn bản demo qua PMS Admin trên Local |
| Nghiệm thu | **PO ACCEPTED / COMPLETED ngày 2026-11-30**; chưa commit |
| Staging | Chưa đổi; đối chiếu chỉ đọc cùng ngày: chưa có Quyền riêng tư, Điều khoản; chính sách hủy giống Local |
| Issue FE-05 | Chưa đóng ([FE-05/10 mục 9](../FE-05/10-final-report.md#9-điều-kiện-đóng-issue-6)) |

**Backlog chặn luồng đặt phòng:**

| ID | Việc |
| --- | --- |
| B5-8 | Hợp đồng công khai chỉ biểu diễn được chính sách hủy có mức miễn phí đầu 24, 48 hoặc 72 giờ (`freeCancellationHours`, BE-16 PD-3). Chính sách `FREE_CANCELLATION`, `NON_REFUNDABLE` (và tùy chỉnh ngoài ba mức) bị trả `null`: website hiện "chưa công bố" và PMS không cho kích hoạt khi đang mở đặt phòng. **Phải quyết định và đổi hợp đồng trước khi luồng đặt phòng (FE-06, FE-07) hỗ trợ các loại này** **PO 2026-12-07 (WEB-FINAL-A5): V1 giữ chính sách hủy 24/48/72 giờ; mọi loại khác chuyển P2, không còn là chặn.** |

**Việc chuyển task khác:**

| ID | Việc |
| --- | --- |
| F7-POL-1 | Bước đặt phòng dẫn tới Điều khoản, Chính sách hủy và nêu quyền riêng tư (FE-07) |
| F8-POL-1 | Quản lý đặt phòng chỉ nhận bản tiếng Việt của điều khoản hủy đã ghi nhận (`policyText`), kể cả ở `/en` (FE-08) |
| F11-POL-1 | Trước phát hành: khách sạn cung cấp và xuất bản văn bản chính thức VI, EN; **không chép văn bản demo của Local**; bổ sung bản tiếng Anh của chính sách hủy (tạo phiên bản mới) |

F9-CON-3: trang quyền riêng tư và liên kết dưới nút gửi đã có; nội dung chính thức (việc nhận lời nhắn, thời gian lưu) và yêu cầu đồng ý xử lý dữ liệu vẫn do PO và khách sạn xác nhận.

## 27. Đóng FE-05 và phân loại backlog (2026-11-30)

FE-05 đã triển khai đủ 9 trang; **Design Gate 3 ACCEPTED** 2026-11-30 ([bản chấp nhận](../GOV-05/10-gate-3-acceptance-record.md)); báo cáo: [FE-05/10](../FE-05/10-final-report.md). Bảng dưới là danh sách việc còn mở hiện hành; nội dung chi tiết ở mục gốc. Chưa tạo hay sửa Issue trên GitHub.

| Task | ID | Việc | Gốc |
| --- | --- | --- | --- |
| **FE-07** | B5-8 | Loại chính sách hủy ngoài 24/48/72 giờ không biểu diễn được (**chặn**) | mục 26 |
| | F7-POL-1 | Liên kết Điều khoản, Chính sách hủy, quyền riêng tư và đồng ý ở bước đặt | mục 26 |
| | ML-B2, ML-B4 | Ngôn ngữ điều khoản và kết quả đặt phòng | UI-01-02/06 |
| | F7-F6-1…7 | Kiểm với PMS thật: chế độ yêu cầu, đặt cọc, quy tắc lưu trú, đóng đặt phòng, hết phòng, giá đổi và `429`, dữ liệu bàn giao | [FE-06/10](../FE-06/10-fe-06-acceptance-record.md#5-việc-chuyển-tiếp) |
| **FE-08** | F8-POL-1, ML-B4 | Điều khoản đã ghi nhận chỉ có tiếng Việt | mục 26 |
| **Hợp đồng** | B6-1, B6-2 (ML-B2, ML-B4) | Quy tắc lưu trú và múi giờ trong Public API; `locale` cho báo giá, bản dịch điều khoản cọc | [FE-06/06 mục 5](../FE-06/06-reconciliation-and-open-questions.md#5-backlog-đề-xuất) |
| **FE-09** | B-4 (OPS-2) phần còn lại | Chống bot, giới hạn nhiều instance, hardening (**chặn phát hành** theo đánh giá ở FE-09) | FE-04/06, FE-06/08 mục 10 |
| | B-5 | Route ảnh nhận mọi `v` nguyên dương | FE-04/06 |
| | B-3 | HTTP 503 khi gián đoạn (kiểm ở FE-11) | FE-04/06 |
| | F9-MAP-1, 2 | CSP và quyền riêng tư của bản đồ nhúng | mục 24 |
| | F9-CON-1, 2, 3 | Giới hạn và gia cố biểu mẫu; nội dung đồng ý xử lý dữ liệu | mục 25, 26 |
| **FE-10** | F10-01…10 | Tương phản, trình đọc màn hình, trình duyệt và thiết bị, WebKit gallery, tắt JavaScript | mục 22 |
| | F10-11, 12, 13 | Gửi thư thật; regression đầy đủ; kiểm đổi chính sách hủy và trạng thái lỗi trên PMS thật | mục 22 |
| | F10-14 | Test spinner WebKit chập chờn | mục 22 |
| | F10-15 | Tương phản FE-06 | mục 22 |
| **FE-11** | B-6, B-8 | Kiểm nội dung công bố; ảnh instance trong bản triển khai | FE-04/06 |
| | F11-IP-1…6 | Địa chỉ khách, log Caddy, kiểm Staging, một instance (**bắt buộc trước production**) | mục 29 |
| | F11-LOC-1…5 | Thứ tự phát hành, dữ liệu Vị trí trên Staging, vị trí thật | mục 24 |
| | F11-CON-1…4 | Mail, theo dõi thư lỗi, dữ liệu Liên hệ | mục 25 |
| | F11-POL-1 | Văn bản chính thức VI, EN; tiếng Anh của chính sách hủy. **PO 2026-11-30:** Staging giữ trống Quyền riêng tư, Điều khoản tới khi có văn bản chính thức; không đồng bộ văn bản demo | mục 26 |
| | F11-STG-1 | **PO 2026-11-30:** tạm đóng đặt phòng trước khi phát hành website nếu FE-07 chưa xong (PO thao tác trong PMS Admin) | FE-05/10 mục 7 |
| **Chưa gán** | B5-6 | Trình xem ảnh lớn | FE-05/06 |
| | B-7, ML-B3 | Xem trước bản nháp trên website | FE-04/06 |
| **PMS** | ML-B1 | Mô tả ảnh phòng theo ngôn ngữ | UI-01-02/06 |
| | PMS-CON-BL-1…5 | Test lỗi có sẵn; thư lỗi không có màn hình | đặc tả Liên hệ ở repo PMS |

**Đã xong, không còn là backlog:** Q5-03, Q5-04, B5-2, F6-CTA, AC-F6-23 (FE-06, 2026-12-01), B-1 (UI-03), B-2 (ADR 026), B5-1 (`V100`), B5-3 (ADR 028), B5-4 (ADR 029), B5-5 (ADR 030). **Đã đóng bằng quyết định:** B5-7 (không hiện ngày cập nhật, ADR 031).

## 28. FE-06 M0 và 06.1 (2026-11-30)

| Hạng mục | Trạng thái |
| --- | --- |
| Tài liệu | [FE-06/01…06](../FE-06/01-business-spec.md), [bản nháp thiết kế Cổng 4](../FE-06/07-gate4-design-draft.html), [địa chỉ khách và giới hạn](../FE-06/08-client-ip-and-rate-limit.md), [ADR 032](../../decisions/032-trusted-client-ip-and-booking-limits.md) |
| Design Gate 4 | **PO APPROVED 2026-12-01** (mục 30) |
| **FE-06.1** | **PO ACCEPTED / COMPLETED** ở phạm vi Local ngày 2026-12-01 ([bản nghiệm thu](../FE-06/09-fe-06-1-acceptance-record.md), mục 29), chưa commit |
| Đã quyết (R-2…R-4) | `react-day-picker` v10 (đã thử đạt); tìm tại chỗ, giữ đủ thông tin phòng; giữ hợp đồng, PMS kiểm quy tắc lưu trú khi báo giá |
| Backend, hợp đồng | không đổi mã PMS hay hợp đồng; repo PMS có tài liệu và hai tệp cấu hình mẫu chưa commit |
| Nhóm việc | [06.0–06.8](../FE-06/05-tasks-and-readiness.md#2-nhóm-việc-060068) |
| Chuyển FE-11 | F11-IP-1…6 (mục 29, **bắt buộc trước production**); image website |
| Chuyển FE-09 | phần hardening còn lại ([FE-06/08 mục 10](../FE-06/08-client-ip-and-rate-limit.md#10-rủi-ro-còn-lại-và-phần-thuộc-fe-09)) |
| Chuyển FE-10 | F10-14, test chập chờn có sẵn `loading.spec` spinner tablet trên WebKit (mục 22) |
| Backlog | B6-1…B6-4 ([FE-06/06 mục 5](../FE-06/06-reconciliation-and-open-questions.md#5-backlog-đề-xuất)) |

## 29. Nghiệm thu FE-06.1 (2026-12-01)

PO ACCEPTED / COMPLETED cho phạm vi implementation FE-06.1 ở Local; không yêu cầu kiểm thử hoặc review lại ([bản nghiệm thu](../FE-06/09-fe-06-1-acceptance-record.md)).

| Việc | Trạng thái |
| --- | --- |
| AC-F6-23 phần trên route | chuyển 06.4 (Search) và 06.6 (Quote), kiểm trên route thật |
| Spinner WebKit | giữ ở FE-10 (F10-14) |
| FE-06 từ 06.2 | tiếp tục theo [nhóm việc 06.0–06.8](../FE-06/05-tasks-and-readiness.md#2-nhóm-việc-060068) **sau khi PO duyệt Design Gate 4**; không mở thêm vòng M0 |
| Design Gate 4 | **PO APPROVED 2026-12-01** (mục 30) |

### Điều kiện của FE-11, bắt buộc trước production

Chưa điều kiện nào được thực hiện. Cách làm: [hướng dẫn triển khai mục 2.2](../../deployment/deployment-guide.md#22-địa-chỉ-khách-và-giới-hạn-tần-suất-adr-032).

| ID | Điều kiện |
| --- | --- |
| F11-IP-1 | Áp dụng cấu hình trusted proxy, Caddy và Docker Compose đã chuẩn bị |
| F11-IP-2 | Áp dụng cấu hình lọc service key và địa chỉ khách khỏi log Caddy |
| F11-IP-3 | Kiểm log cũ; đổi service key nếu phát hiện đã bị ghi vào log |
| F11-IP-4 | Kiểm thử bằng hai mạng thật trên Staging (RL-09) |
| F11-IP-5 | Xác minh NAT, IPv6 và đăng nhập quản trị PMS |
| F11-IP-6 | Trong phạm vi V1 chỉ triển khai một instance website |

## 30. Design Gate 4 và triển khai FE-06 (2026-12-01)

| Hạng mục | Trạng thái |
| --- | --- |
| Design Gate 4 | **PO APPROVED** ([bản chấp nhận](../GOV-05/11-gate-4-acceptance-record.md), [ADR 033](../../decisions/033-booking-search-and-quote.md)) |
| **FE-06** (`hotel-website#7`) | **PO ACCEPTED** 2026-12-01, gồm Bug Fix 01, 02 ([bản nghiệm thu](../FE-06/10-fe-06-acceptance-record.md)); chưa commit, Issue chưa đóng |
| Kiểm tiếp | FE-07: F7-F6-1…7 với PMS thật; deferred giữ ở FE-09, FE-10 (F10-14, 15), FE-11 |
| Git | chờ phiên Public Pages hoàn thành, tách phạm vi theo [hướng dẫn](../FE-06/05-tasks-and-readiness.md#7-bàn-giao-và-nghiệm-thu-fe-06) |
| Điều kiện production | F11-IP-1…6 (mục 29) giữ nguyên, đã đồng bộ sang hướng dẫn triển khai PMS mục 14.11 |
| Backlog | F10-14, F10-15 ở FE-10 |

## 31. Public Pages UI/UX Enhancement (2026-12-01)

| Hạng mục | Trạng thái |
| --- | --- |
| Trang Giới thiệu (mockup `about-v2-approved.png`) và phần mở đầu Thư viện ảnh | Đã triển khai ở Local, **chờ PO nghiệm thu**, chưa commit ([ADR 028](../../decisions/028-pms-managed-about-page.md#sửa-đổi-2026-12-01--about-page-uiux-enhancement), [ADR 026](../../decisions/026-pms-managed-hotel-gallery.md#sửa-đổi-2026-12-01--phần-mở-đầu-thư-viện-ảnh)). Tiêu đề dùng Reddit Sans 600 |
| Dải số liệu khách sạn trong mockup | PO chấp nhận không triển khai |

Bổ sung vào danh sách việc còn mở ở mục 27:

| Task | ID | Việc | Gốc |
| --- | --- | --- | --- |
| **Sau FE-07** (chưa có Issue) | B5-9 | PMS và website: khách sạn tự sửa phần mở đầu Thư viện ảnh và khối đặc trưng trang Giới thiệu (VI, EN). Phát hành **website trước, PMS sau**; kiểm tương thích ngược và hoàn tác trước khi nhập nội dung mới | [FE-05/11](../FE-05/11-pms-section-intro-proposal.md) |

## 32. FE-07 M0 và M1 Foundation (2026-12-01)

| Hạng mục | Trạng thái |
| --- | --- |
| FE-07 M0 | **APPROVED WITH CONDITIONS**, quyết định D1–D14 ([FE-07/01](../FE-07/01-business-spec.md#5-quyết-định-của-po-2026-12-01)) |
| FE-07 M1 Foundation | Đã triển khai, không giao diện mới, chưa commit ([FE-07/05](../FE-07/05-tasks-and-readiness.md), [ADR 034](../../decisions/034-booking-submission-and-recovery.md)) |
| Design Gate 5 | **chờ**; yêu cầu và danh mục màn hình ở [FE-07/07](../FE-07/07-design-gate5-requirements.md). M2 không bắt đầu trước khi duyệt |
| Phụ thuộc BE-17, BE-18 | đã đóng; các mục trước đó ghi BE-18 còn mở là lỗi thời |
| PAY-F1 (`hotel-website#13`) | phần hiển thị cọc gộp vào FE-07 (D10); đề xuất nội dung Issue ở [FE-07/06 mục 6](../FE-07/06-reconciliation-and-open-questions.md#6-nội-dung-đề-xuất-cho-issue-chưa-cập-nhật-github), chưa cập nhật GitHub |
| Thay đổi PMS | không |

**Backlog mới** ([FE-07/06 mục 5](../FE-07/06-reconciliation-and-open-questions.md#5-backlog-riêng-p1-p2-và-đề-xuất); chưa tạo Issue):

| ID | Việc | Thời điểm |
| --- | --- | --- |
| P1 | PMS: múi giờ khách sạn trong `site-config` (D7) | task riêng |
| P2 | PMS và website: ngôn ngữ đặt phòng và email (D8) | sau FE-07, trước production |
| P3 | PMS: phát hiện đặt trùng giữa các khóa (Q7-2, mục 33) | **trước production** |
| F11-BK-1 | Đặt `BOOKING_ATTEMPT_SECRET` ở mọi môi trường **trước** khi triển khai mã FE-07 | FE-11 |
| F11-BK-2 | Một instance website; không triển khai chồng khi đang mở đặt phòng; PMS giữ khóa ≥ 48 giờ | FE-11, cổng phát hành |

**Điều kiện production:** không mở đặt phòng trước khi FE-08 hoàn thành (D9); giữ `hotel-system#154`, F11-IP-1…6, F11-STG-1.

## 33. Nghiệm thu FE-07 M1 và bàn giao Design Gate 5 (2026-12-01)

| Hạng mục | Trạng thái |
| --- | --- |
| FE-07 M1 Foundation | **ACCEPTED FOR NEXT MILESTONE**; chưa commit; Issue #8 chưa đổi |
| ADR 034 | PO chấp nhận hướng thiết kế; một instance website cho V2A (Q7-3, [ràng buộc triển khai](../../deployment/deployment-guide.md#23-đặt-phòng-adr-034)) |
| P3 | vào backlog **trước production** (Q7-2), chưa triển khai |
| Design Gate 5 | [bản bàn giao](../FE-07/07-design-gate5-requirements.md) sẵn sàng: mockup, ánh xạ S1…S11, thay đổi trên M04 và M05, yêu cầu từng màn, câu hỏi G5-Q1…Q7; chuỗi duyệt cùng từng mockup (Q7-4). **Chưa duyệt** |
| M2 | chờ cả Cổng 5 được duyệt và chỉ thị triển khai |
| Kiểm | PMS thật từ M4; WebKit khi có giao diện luồng đặt phòng |

## 34. Design Gate 5 của FE-07 (2026-12-01)

| Hạng mục | Trạng thái |
| --- | --- |
| Giao diện S1–S11 | **PO duyệt UI/UX**; **chờ PO ký xác nhận cuối** ([bản ghi](../GOV-05/12-gate-5-acceptance-record.md)) |
| Yêu cầu và sổ sai khác | [FE-07/07](../FE-07/07-design-gate5-requirements.md), [FE-07/06 mục 8](../FE-07/06-reconciliation-and-open-questions.md#8-cổng-5-sổ-sai-khác-giữa-mockup-và-nghiệp-vụ) |
| Nội dung VI/EN | [FE-07/08](../FE-07/08-content-vi-en.md); Q7-4 **chờ PO** |
| Còn mở | G5-Q2, G5-Q8…Q13 |
| M2 | chưa bắt đầu; [điều kiện](../FE-07/07-design-gate5-requirements.md#6-điều-kiện-bắt-đầu-m2) |
| Mockup | 11 tệp `FE-07-*` mới, chưa commit; M04, M05 giữ làm lịch sử |

## 35. Cổng 5 được chấp nhận và FE-07 M2 (2026-12-01)

| Hạng mục | Trạng thái |
| --- | --- |
| Design Gate 5 | **ACCEPTED** (PO sign-off, [bản ghi](../GOV-05/12-gate-5-acceptance-record.md)); G5-Q1…Q13 đã quyết; Q7-4 chấp nhận theo phạm vi đã trình |
| FE-07 M2 (S1, S2, S7 ở S2, S11, D4) | **READY FOR PO ACCEPTANCE** ở Local; chưa commit ([FE-07/05 mục 3](../FE-07/05-tasks-and-readiness.md#3-m2-đã-làm)) |
| Kiểm | [FE-07/04 mục 3.1](../FE-07/04-test-plan.md#31-kết-quả-m2-2026-12-01) |
| M3–M5 | chưa bắt đầu; chờ chỉ thị |
| Thay đổi PMS | không |

## 36. FE-07 M2 follow-up và M3 (2026-12-01)

| Hạng mục | Trạng thái |
| --- | --- |
| M2 | PO chấp nhận kết quả kỹ thuật; ghim tổng tiền và nút tiếp tục ở `/rooms`, khôi phục mô tả phòng theo ngôn ngữ đã làm |
| M3 (S3, S7 ở S3) | **READY FOR PO ACCEPTANCE** cùng M2 ở Local; chưa gửi đặt phòng; chưa commit ([FE-07/05 mục 3A](../FE-07/05-tasks-and-readiness.md#3a-m2-follow-up-và-m3-2026-12-01)) |
| Kiểm | [FE-07/04 mục 3.2](../FE-07/04-test-plan.md#32-kết-quả-m2-follow-up-và-m3-2026-12-01) |
| M4–M6 | chưa bắt đầu |
| Thay đổi PMS | không |

## 37. FE-07 M4 và M5 (2026-12-01)

| Hạng mục | Trạng thái |
| --- | --- |
| M2, M3 | **ACCEPTED WITH DEFERRED INTEGRATION CHECKS** (PO) |
| M4 (gửi, S4, S8, S9, S11) | **READY FOR PO ACCEPTANCE** ở Local; chưa commit ([FE-07/05 mục 3B](../FE-07/05-tasks-and-readiness.md#3b-m4-và-m5-2026-12-01)) |
| M5 (S5, S6, S10, trang kết quả) | **READY FOR PO ACCEPTANCE** ở Local; chưa commit |
| Kiểm | [FE-07/04 mục 3.4](../FE-07/04-test-plan.md#34-kết-quả-m4-và-m5-2026-12-01) |
| Điều tra tích hợp | đặt phòng website có trong PMS nhưng không tìm được bằng mã website: thiếu sót PMS ([FE-07/06 mục 12](../FE-07/06-reconciliation-and-open-questions.md#12-điều-tra-tích-hợp-đặt-phòng-website-không-tìm-thấy-ở-pms-2026-12-01)) |
| Backlog mới | P4 (test `editorial.ts`), **P5** (PMS tìm, hiện `public_reference`), **P6** (PMS màn Booking Request), P7 (hydration) |
| M6 | chưa bắt đầu; thêm điều kiện AC-F7-19 (nhân viên PMS tìm và quản lý được đặt phòng website) |
| FE-07 | **chưa hoàn thành** |
| Thay đổi PMS | không |

## 38. Nghiệm thu FE-07 M4, M5 (2026-12-01)

| Hạng mục | Trạng thái |
| --- | --- |
| M4, M5 | **ACCEPTED về phạm vi implementation** (PO, [bản ghi](../FE-07/09-acceptance-record.md)); chưa commit; Issue #8 không đổi. Thay trạng thái ở mục 37 |
| Instant không cọc, khôi phục với PMS Local | Accepted |
| Instant có cọc, Request | **Pending Real PMS Acceptance** |
| M6 | chưa bắt đầu; điều kiện M6-C1…C8 ([FE-07/09 mục 4](../FE-07/09-acceptance-record.md#4-điều-kiện-còn-lại-của-m6)) |
| Phụ thuộc PMS | PMS-WEB-01 (tìm, hiện mã trực tuyến; chờ nghiệm thu ở PMS), PMS-WEB-02 và PMS-WEB-03 (nội dung chờ PO xác nhận) |
| FE-07 | **chưa nghiệm thu toàn bộ** |
| FE-08 | chưa bắt đầu; không mở đặt phòng production trước FE-08 (D9) |

## 39. FE-08 M0 (2026-12-01)

| Hạng mục | Trạng thái |
| --- | --- |
| FE-08 M0 | **READY FOR PO DESIGN REVIEW**; chỉ tài liệu ([FE-08/01](../FE-08/01-business-spec.md)…07), chưa commit. Chạy song song với PMS theo chỉ thị PO; thay dòng "FE-08 chưa bắt đầu" ở mục 38. Không đồng nghĩa FE-07 đã nghiệm thu (M6 chưa làm) |
| Backend Manage Booking | BE-19, BE-20 đã có trong mã PMS (`lookup`, `exchange`, `detail`, `cancel`); adapter website có từ FE-02. Chưa chạy với PMS thật |
| Mốc đề xuất | M1 nền (không giao diện) · Cổng 6 · M2 giao diện · M3 hủy · M4 tích hợp và nghiệm thu ([FE-08/05](../FE-08/05-tasks-and-readiness.md)) |
| Cổng 6 | chưa duyệt; mockup và quyết định cần có ở [FE-08/07](../FE-08/07-design-gate6-requirements.md) |
| PMS đang tiến hành | PMS-WEB-02 (Booking Request) đang làm ở phiên PMS; PMS-WEB-03 (đặt cọc) chưa triển khai; cần cho nghiệm thu thật, không chặn M1 |
| Phụ thuộc mới | **P1** (múi giờ khách sạn) đề xuất trước FE-08 M2; mail và scheduler PMS cần cho M4 |
| Câu hỏi PO | Q8-1…Q8-11, đã quyết ([FE-08/06](../FE-08/06-reconciliation-and-open-questions.md#3-quyết-định-của-product-owner-2026-12-01), mục 40) |

## 40. FE-08 M0 chấp nhận và M1 Foundation (2026-12-01)

| Hạng mục | Trạng thái |
| --- | --- |
| FE-08 M0 | **Accepted** (PO); quyết định Q8-1…Q8-11 ([FE-08/06 mục 3](../FE-08/06-reconciliation-and-open-questions.md#3-quyết-định-của-product-owner-2026-12-01)). Thay trạng thái ở mục 39 |
| FE-08 M1 Foundation | **READY FOR PO ACCEPTANCE**; không giao diện; chưa commit, trên `develop` `aa362a4` ([FE-08/05](../FE-08/05-tasks-and-readiness.md), [ADR 035](../../decisions/035-manage-booking-session.md)) |
| Kiểm | [FE-08/04 mục 4](../FE-08/04-test-plan.md#4-kết-quả-m1-2026-12-01); PMS giả lập, chưa chạy với PMS thật |
| Design Gate 6 | chưa duyệt; danh mục S01–S11 và nội dung VI/EN ở [FE-08/07](../FE-08/07-design-gate6-requirements.md). M2 không bắt đầu trước khi ACCEPT |
| PAY-F2 (`hotel-website#14`) | phần hiển thị cọc gộp vào FE-08 (Q8-3); Issue chưa cập nhật |
| Phụ thuộc PMS | **P1** múi giờ khách sạn, trước nghiệm thu cuối FE-08 ([task](../FE-08/05-tasks-and-readiness.md#6-task-p1-cho-phiên-pms)); P2 email theo ngôn ngữ; mail và scheduler; PMS-WEB-02, 03 |
| Thay đổi PMS | không |
| FE-07 | không đổi điều kiện nghiệm thu; M6 vẫn chưa làm |

## 41. Nghiệm thu FE-08 M1 (2026-12-01)

| Hạng mục | Trạng thái |
| --- | --- |
| FE-08 M1 Foundation | **ACCEPTED** về phạm vi implementation và test mục tiêu ([quyết định A1…A6](../FE-08/06-reconciliation-and-open-questions.md#nghiệm-thu-m1-po-2026-12-01)); chưa commit; Issue `#9` không đổi. Thay trạng thái ở mục 40 |
| Design Gate 6 | **WAITING FOR PO APPROVAL** ([FE-08/07](../FE-08/07-design-gate6-requirements.md)) |
| M2–M4 | chưa bắt đầu; M2 chờ Cổng 6 |
| PMS thật | FE-08 **chưa** nghiệm thu với PMS thật |
| Rủi ro còn lại | phân bổ M2–M4, FE-09, FE-11 ([FE-08/02 mục 9](../FE-08/02-technical-design.md#rủi-ro-còn-lại-và-phân-bổ)) |
| FE-07 M6 | điều kiện nghiệm thu giữ nguyên |

## 42. Design Gate 6 và FE-08 M2 + M3 (2026-12-01)

| Hạng mục | Trạng thái |
| --- | --- |
| Design Gate 6 | **ACCEPTED** (PO), kèm điều chỉnh nghiệp vụ ([bản ghi](../GOV-05/13-gate-6-acceptance-record.md)). Thay trạng thái ở mục 41 |
| FE-08 M2 + M3 | **READY FOR PO ACCEPTANCE** với PMS giả lập; chưa commit, trên `develop` `aa362a4` ([kết quả](../FE-08/04-test-plan.md#5-kết-quả-m2-và-m3-2026-12-01), [hướng dẫn nghiệm thu](../FE-08/08-po-acceptance.md)). `/manage-booking` không còn là trang chưa có |
| Sửa liên kết email (trong M2 + M3) | `/manage` chuyển sang `/manage-booking`; PMS Local còn phải đổi mẫu liên kết ([việc cho phiên PMS](../FE-08/05-tasks-and-readiness.md#7-việc-cho-phiên-pms-mẫu-liên-kết-trong-email)) |
| Chờ PO xác nhận | V6-02 (chữ thẻ trạng thái M07), V6-05 (trang trí), V6-15 (chữ "Chi phí"), V6-16 (màu đỏ) ([sổ sai khác](../FE-08/06-reconciliation-and-open-questions.md#6-cổng-6-sổ-sai-khác-giữa-mockup-và-bản-triển-khai)) |
| PMS thật | FE-08 **chưa** nghiệm thu: mail và scheduler tắt nên màn chi tiết chưa mở được bằng liên kết thật |
| M4 | chưa bắt đầu; cần nghiệm thu M2, M3, mail PMS, dữ liệu thử; **P1** trước nghiệm thu cuối |
| FE-07 M6 | điều kiện nghiệm thu giữ nguyên |

## 43. Triển khai STAGING: STG-WEB (2026-12-01)

| Hạng mục | Trạng thái |
| --- | --- |
| STG-WEB-01 khảo sát và kiến trúc | PO chấp thuận kiến trúc, quyết định Q1–Q8 ([quyết định, điều kiện, trình tự](../STG-WEB/02-decisions-and-deployment-sequence.md)) |
| STG-WEB-02 đóng gói Docker | **PO đã nghiệm thu** ([kết quả](../STG-WEB/03-packaging.md)) |
| STG-WEB-03 script deploy | **PO đã nghiệm thu implementation local**; thử bằng giả lập, chưa chạy với VPS ([kết quả](../STG-WEB/04-deploy-script.md), [runbook](../../deployment/staging-runbook.md)) |
| STG-WEB-04, 05 | **PO đã nghiệm thu hạ tầng trên VPS** 2026-12-01: PMS tương thích, Caddy, trusted proxy, mẫu link email, DNS và TLS; service key đã chép sang `.env` website. Chưa kiểm gửi email thực tế và tích hợp đầu cuối |
| Thứ tự với FE-09 | PO cho phép deploy **STAGING** trước FE-09, có kiểm soát truy cập (thay phụ thuộc ở mục 6 cho STAGING). Production vẫn bị chặn |
| Tiếp theo | STG-WEB-06: PO deploy website lần đầu với đặt phòng đóng ([trình tự](../STG-WEB/02-decisions-and-deployment-sequence.md#5-trình-tự-triển-khai)) |

Backlog tài nguyên (PO: không tối ưu chuyên sâu trong STG-WEB-02; [số đo](../STG-WEB/03-packaging.md#4-giới-hạn-tài-nguyên)):

| Task | ID | Việc |
| --- | --- | --- |
| **FE-10** | F10-16 | Kiểm tải và thời gian hiển thị ảnh với lưu lượng thực tế trên phần cứng đích |
| **FE-11** | F11-RES-1 | Đo bộ nhớ và độ trễ trên VPS thật; chỉnh giới hạn 768 MiB, 1 vCPU, heap 512 MiB nếu cần |
| | F11-RES-2 | Bộ nhớ gần trần khi tối ưu nhiều ảnh cùng lúc (đỉnh 750 MiB trong bài dồn tải `amd64` giả lập) |
| | F11-RES-3 | Cache ảnh rỗng sau deploy; ảnh phòng và thư viện dùng chung hạn mức ảnh của PMS, có thể `429` nhất thời |
| | F11-RES-4 | Đặt trần đĩa cho cache ảnh; liên quan B-5 (FE-09) |

## 44. FE-07 M6 (2026-12-02)

| Hạng mục | Trạng thái |
| --- | --- |
| Bối cảnh | STAGING đã chạy và PO xác nhận ổn; quay lại phát triển theo roadmap |
| FE-07 M6 | **Technical implementation ACCEPTED** (PO 2026-12-02, [09 mục 9](../FE-07/09-acceptance-record.md#9-nghiệm-thu-kỹ-thuật-m6-và-quyết-định-po-2026-12-02)); PO acceptance còn pending ở phần cần PMS Admin; FE-07 chưa hoàn thành, Issue #8 mở; chưa commit, trên `develop` `cae4c45` ([04 mục 8](../FE-07/04-test-plan.md#8-m6-2026-12-02-kiểm-với-pms-local-thật-và-p4), [05 mục 7](../FE-07/05-tasks-and-readiness.md#7-m6-2026-12-02-hướng-dẫn-po-kiểm-local)) |
| Đã đạt | P4 (sửa chú thích `editorial.ts`); P7 không tái hiện; Request thật ở PMS Local (gửi, đọc lại, VI/EN); gửi trùng đồng thời, khóa dùng lại, hết phòng, `429`, biên khách |
| Phát hiện | **P3 xác nhận**: một báo giá, bốn khóa, bốn đặt phòng (Q7-8, [06 mục 20](../FE-07/06-reconciliation-and-open-questions.md#20-m6-po-2026-12-02-kết-luận-kiểm-với-pms-local)); giữ trước production |
| Chờ PO | cọc (ADMIN), duyệt/từ chối Request, đóng đặt phòng, quy tắc lưu trú; PMS-WEB-02 M1 chờ nghiệm thu |
| Thay đổi PMS, hợp đồng | không |
| PMS-WEB-06 | Quote Single Consumption (PMS, task riêng); PMS-WEB-07 và PMS-G3 **hủy**: validation bổ sung chỉ ở website |
| FE-08 M4 | được phép làm, không chờ PO nghiệm thu thủ công FE-07 ([FE-08/05](../FE-08/05-tasks-and-readiness.md)) |

## 45. FE-08 M4 (2026-12-02)

| Hạng mục | Trạng thái |
| --- | --- |
| Chỉ thị | PO cho làm M4 không chờ nghiệm thu thủ công FE-07; hủy PMS-WEB-07 và PMS-G3 |
| FE-08 M4 | **Phần không cần hộp thư đã kiểm với PMS Local thật**; không đổi mã website; chưa commit, trên `develop` `cae4c45` ([FE-08/04 mục 8](../FE-08/04-test-plan.md#8-m4-2026-12-02-kiểm-với-pms-local-thật), [hướng dẫn PO](../FE-08/08-po-acceptance.md#6-m4-hướng-dẫn-po-kiểm-với-pms-thật-2026-12-02)) |
| Chờ PO | bấm liên kết thật trong hộp thư (R8-01…R8-08), cọc cần ADMIN; M2, M3 vẫn chờ nghiệm thu của PO |
| Chặn bởi PMS | **P1** múi giờ khách sạn (hạn hủy, hạn Request ẩn); cần trước nghiệm thu cuối FE-08. PMS-WEB-06 độc lập |
| FE-08 | chưa hoàn thành; Issue `#9` không đổi |

## 46. FE-08 P1: PMS-WEB-08 (2026-12-02)

| Hạng mục | Trạng thái |
| --- | --- |
| Hợp đồng | PMS-WEB-08 (PO duyệt D1–D6, PMS kỹ thuật đã nghiệm thu, 229 test): `booking.timeZone` tùy chọn ở `manage-detail` |
| Website | đồng bộ hợp đồng từng byte (schema, 11 fixture, manifest 120 dòng), kiểu sinh lại; hiện hạn hủy, hạn xử lý, lúc xử lý theo giờ khách sạn; PMS cũ không có trường vẫn nhận, hạn ẩn như trước ([FE-08/04 mục 9](../FE-08/04-test-plan.md#9-p1-pms-web-08-2026-12-02)) |
| Kiểm | 1628 test đơn vị, 30 E2E chromium của manage-booking đạt; chưa chạy hồi quy toàn bộ |
| Chờ PO | khởi động lại PMS Local và tích hợp LOCAL ([FE-08/08 mục 7](../FE-08/08-po-acceptance.md#7-p1-hạn-theo-giờ-khách-sạn-pms-web-08-2026-12-02)); chưa commit, chưa deploy |
| FE-08 | chưa hoàn thành; Issue `#9` không đổi |

## 47. FE-09: M1 header và CSP, M2 đối chiếu Host (2026-12-02)

| Hạng mục | Trạng thái |
| --- | --- |
| Hiện trạng | FE-09 **chưa có đặc tả riêng** trước ngày này; [FE-09/01](../FE-09/01-spec-and-status.md) gom tiêu chí của Issue `#10`, trạng thái và phần còn lại |
| Đã làm | M1: CSP theo nguồn dùng, `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `COOP`, bỏ `X-Powered-By`, cho mọi đường dẫn. M2: từ chối 400 khi `Host` hoặc `X-Forwarded-Host` ngoài `ALLOWED_HOSTS` (trừ `/api/health`). Bằng chứng ở biên HTTP cho origin lạ, body quá lớn, ảnh ngoài allowlist, CORS |
| Phát hiện khi kiểm | quy tắc `Referrer-Policy` chung ghi đè `no-referrer` của API quản lý đặt phòng (đã sửa); bộ tối ưu ảnh của Next.js tự gọi `/media` với `X-Forwarded-Host` không cổng (đã xử lý); `interest-cohort` gây lỗi console (đã bỏ) |
| Kiểm | 22 test đơn vị; E2E `security` (node-checks) và `csp` (chromium, VI/EN) đạt; chromium `shell`, `location`, `contact`, `booking`, `checkout`, `result`, `manage-booking`, `gallery`, `navigation` đạt sau sửa. Không chạy hồi quy toàn bộ, không chạy WebKit cho phần này |
| Còn lại | F9-BOT và F9-PROXY **chặn production**; F9-MAP-2, F9-CON-2/3, O-1 (nonce) cần PO; F9-RL, F9-CON-1, B-5, B-3, WEB-10 ở STAGING, hạ tầng FE-11 |
| Thay đổi hành vi Local | mở website bằng host không có trong `ALLOWED_HOSTS` (như `127.0.0.1`, IP mạng nội bộ) nay trả 400 cho cả trang |
| Phát hành | chưa commit, chưa deploy; kiểm lại trên STAGING khi deploy lần tới |
| FE-09 | **Chưa hoàn thành**; Issue `#10` không đổi |

## 48. PMS-WEB-03 VietQR: Website M5A (2026-12-02)

| Hạng mục | Trạng thái |
| --- | --- |
| Tài liệu | [PMS-WEB-03-VIETQR/01](../PMS-WEB-03-VIETQR/01-website-m5a-m5b.md): chia M5A (độc lập) và M5B (chờ hợp đồng cuối PMS M4B), đánh giá thư viện, thiết kế, kiểm thử, điểm tích hợp, yêu cầu M5B |
| Thư viện | `qrcode.react@4.2.0` (ISC, 0 phụ thuộc, React 19 hợp lệ, cục bộ) đã cài; `jsqr@1.4.0` (devDependency cho test giải mã) **chờ PO duyệt** |
| Đã làm | thành phần `VietQrCode` (VI/EN, vẽ cục bộ, lưu ảnh, đầu vào hỏng không vẽ gì), **chưa import ở trang nào** nên khách không thấy QR; không đụng schema canonical, kiểu sinh, validator |
| Kiểm | 46 test đơn vị mới; vòng tròn giải mã bằng CoreImage trên PNG đã lưu (Chromium và WebKit, 320 đến 1440): đạt; không request ngoài, không lỗi console với CSP bật |
| Chờ | PMS M4B (hợp đồng cuối), PO duyệt `jsqr`, quét bằng ứng dụng ngân hàng thật (PO) |
| Không bật | VietQR trên STAGING và PRODUCTION |

## 49. PMS-WEB-03 VietQR: Website M5B và hồ sơ sẵn sàng production (2026-12-03)

| Hạng mục | Trạng thái |
| --- | --- |
| Nghiệm thu kỹ thuật của PO (2026-12-03) | FE-09 M1, M2, kiểm HTTP; M5A; F10-17 chấp nhận. F10-14 chấp nhận **có điều kiện** (nguyên nhân gốc chưa tách được). FE-09 và FE-10 **chưa hoàn thành** |
| Quyết định PO | D5-1 duyệt `jsqr@1.4.0` (devDependency); O-1 hoãn; F9-MAP-2 hoãn; chống bot (`hotel-system#154`), proxy, giám sát giữ làm điều kiện production; giới hạn phân tán hoãn; thiết bị thật ở nghiệm thu PO |
| Tài liệu | [PMS-WEB-03-VIETQR/02](../PMS-WEB-03-VIETQR/02-m5b-integration-and-local-acceptance.md): kết quả, kiểm thử, hướng dẫn LOCAL, rủi ro; [hợp đồng](../../development/contracts/public-api-v1/README.md#mã-qr-vietqr-trong-hướng-dẫn-chuyển-khoản-pms-web-03-2026-12-02): đồng bộ và SHA-256 |
| M5B.1 | `deposit.instruction.qr` tùy chọn: 2 schema, 3 fixture, manifest 123 dòng chép từng byte từ `pms-web-03-qr/`; kiểu sinh lại; PMS cũ vẫn nhận |
| M5B.2, M5B.3 | Kết quả đặt phòng: một lần hỏi `status` sau khi đặt để lấy mã, giữ kết quả khi lỗi, không polling; Quản lý đặt phòng: mã theo phản hồi hiện tại, bỏ khi vắng hoặc lỗi. Tệp ở 02 mục 4 |
| Kiểm | hợp đồng, view model, màn hình, luồng, E2E chromium và WebKit (ca QR), giải mã PNG đã lưu bằng `jsqr`; không hồi quy toàn bộ |
| Trạng thái (PO 2026-12-03) | **M5B: Technical Accepted.** Nghiệm thu LOCAL của PO: chờ. **M6: chờ** PMS M4C (email VietQR, phiên PMS riêng) và lệnh của PO; chuẩn bị ở [02 mục 9](../PMS-WEB-03-VIETQR/02-m5b-integration-and-local-acceptance.md#9-chuẩn-bị-m6-nghiệm-thu-local-chung). B-1 và B-2 mở. PMS-WEB-08 tích hợp LOCAL: chờ. FE-09, FE-10: chưa hoàn thành. F10-14: chấp nhận có điều kiện. Không tuyên bố tương thích ứng dụng ngân hàng thật |
| Hợp đồng | sẵn sàng cho lần đồng bộ `canonical/` kế tiếp của PMS; PO cho phép commit Website riêng, sau đó PMS dùng đúng commit nguồn; lỗi lệch hợp đồng hiện có của PMS là đã biết |
| Phía PMS | đồng bộ `canonical/` cho PMS-WEB-08 và PMS-WEB-03 sau khi PO cho phép và Website được commit |
| Hồ sơ production | [production-readiness-checklist](../../deployment/production-readiness-checklist.md): mọi việc FE-09, FE-10, FE-11 và phụ thuộc, không bỏ việc nào của lộ trình |
| Không bật | VietQR trên STAGING và PRODUCTION |

**Tinh chỉnh bố cục ba cột của thẻ cọc (M5B, PO chọn phương án 2, 2026-12-03).** Kết quả đặt phòng và Quản lý đặt phòng dùng chung `DepositColumns`: chi tiết cọc | chuyển khoản | VietQR, chân thẻ là vùng cảnh báo gọn và hai lưu ý về mã; bố cục theo bề rộng thẻ (một, hai kèm QR hàng sau, ba cột), không có QR thì hai cột. Kết quả đặt phòng ở màn rộng ngắn hơn 25 đến 41 % khi có QR; Quản lý đặt phòng: PO duyệt đưa thẻ cọc đang thu được ra ngoài lưới chính, rộng hết bề ngang ngay dưới dải trạng thái, nên ở 1280 và 1440 px thẻ có ba cột (726 px thay vì 1167 và 1187 px); các trạng thái cọc khác giữ vị trí cũ ([02 mục 10.1](../PMS-WEB-03-VIETQR/02-m5b-integration-and-local-acceptance.md)). **M5B UI Refinement: Technical Accepted và PO LOCAL Accepted (2026-12-03; bố cục cọc của Kết quả đặt phòng và Quản lý đặt phòng đã chốt); M6 (nghiệm thu nghiệp vụ) Pending.** PO đã xem VietQR hiển thị đúng trên LOCAL thật (`SJWKPM7PD9`): **bằng chứng một phần cho M6**, M6, B-1, B-2, R-5 chưa hoàn thành. Chi tiết: [02 mục 10](../PMS-WEB-03-VIETQR/02-m5b-integration-and-local-acceptance.md#10-tinh-chỉnh-bố-cục-ba-cột-của-thẻ-cọc-po-chọn-phương-án-2-2026-12-03). Chưa commit.

**Logo ngân hàng (PMS-WEB-03, PO duyệt 2026-12-03).** Website hiện logo trước tên ngân hàng ở Kết quả đặt phòng và Quản lý đặt phòng (ô 56 × 28 px, biểu tượng chung khi không nhận ra), dùng đúng bộ logo và mã danh mục của PMS (chép từng byte, có checksum). Lỗi MBBank ở `EFF361RD1B` là do PMS chưa phát `recipient.bankCode`. PMS đã hiện thực (PO nghiệm thu kỹ thuật); Website đã chép từng byte hai schema và bảy fixture của `pms-web-03-bank-code/` vào canonical (manifest 130 dòng), sinh lại kiểu và nối logo; test hợp đồng, logo và E2E liên quan đạt. Chờ PO kiểm LOCAL (khởi động lại `next dev`, PMS bản có `bankCode`) và lệnh commit; Website phát hành trước, PMS sau. Chi tiết: [03-bank-logo](../PMS-WEB-03-VIETQR/03-bank-logo.md). Chưa commit.

## 50. STG-WEB-BUG-05: ảnh PMS qua bộ tối ưu trả 400 trên STAGING (2026-12-03)

| Hạng mục | Trạng thái |
| --- | --- |
| Hiện tượng | Ảnh PMS (About, Gallery, danh mục, chi tiết phòng) không hiện trên STAGING. `/media/...` trả 200, `/_next/image` trả 400 `internal response is invalid` |
| Nguyên nhân | Đối chiếu Host của FE-09 M2. Bộ tối ưu ảnh tự gọi lại `/media/*` không có `Host`, và Next.js điền `X-Forwarded-Host` bằng địa chỉ lắng nghe `0.0.0.0` (`HOSTNAME` của Docker), nằm ngoài `ALLOWED_HOSTS`. Ở máy phát triển, giá trị là `localhost`, khớp nhờ quy tắc "tên miền không cổng" nên lỗi bị che ([FE-09/01 mục 7](../FE-09/01-spec-and-status.md#7-stg-web-bug-05-ảnh-pms-qua-bộ-tối-ưu-trả-400-trên-staging-2026-12-03)) |
| Đã sửa | `proxy.ts`: `/media/*` không có `Host` (lời gọi lại nội bộ) không bị đối chiếu. `host-guard.ts`: bỏ quy tắc tên miền không cổng, `X-Forwarded-Host` khớp đúng nguyên giá trị. Không đổi `ALLOWED_HOSTS`, `next.config.ts`, route ảnh, PMS, hợp đồng hay giao diện |
| Kiểm | Bản standalone `HOSTNAME=0.0.0.0`, `ALLOWED_HOSTS=customer.pmshotelvietnam.com`: trước khi sửa 400, sau khi sửa 200. E2E mới trong `security.spec.ts` (lỗi trên HEAD, đạt sau sửa). `node-checks` `security`, `client-ip`; chromium `gallery`, `about`, `rooms` đạt, trừ một ca `client-ip` lỗi sẵn trên HEAD. Chromium sau proxy giả Caddy, 10 trang VI và EN: không ảnh hỏng, không lỗi console |
| Còn lại | Chưa kiểm trên STAGING thật, chưa chạy WebKit. Ca `client-ip` "kể cả khi đồng thời" lỗi sẵn trên HEAD (thiếu `getRoomType` của trang chủ), chưa xử lý |
| Phát hành | Chưa commit, chưa deploy. Cần PO duyệt commit, rồi build lại image và deploy STAGING |

## 51. PMS-WEB-03: mã chuyển khoản bằng mã đặt phòng — Website (2026-12-03)

| Hạng mục | Trạng thái |
| --- | --- |
| Quyết định | PO chọn phương án A (2026-12-03): đặt phòng mới có mã chuyển khoản bằng mã đặt phòng (10 ký tự), đặt phòng cũ giữ mã 12 ký tự |
| Đã làm | Đồng bộ `common.schema.json` (mẫu 10 hoặc 12 ký tự), sáu fixture và manifest (136 dòng) từ overlay PMS; kiểu sinh lại. Mã ứng dụng và giao diện không đổi: Website chỉ hiển thị, sao chép và vẽ QR theo giá trị PMS trả ([PMS-WEB-03-VIETQR/04](../PMS-WEB-03-VIETQR/04-transfer-reference.md)) |
| Phát hiện | Manifest overlay của PMS ghi `httpStatus` 200 cho hai fixture submit; `POST /bookings` trả 201, nên Website ghi 201. NC-59 ("10 ký tự bị từ chối") đổi thành 11 ký tự |
| Kiểm | Vitest 2138 đạt; Playwright Chromium (Booking Result, Manage Booking, VietQR, khôi phục) 21 đạt. Chưa chạy WebKit, chưa kiểm với PMS thật |
| Phát hành | Chưa commit. Website trước, PMS sau; PMS đồng bộ canonical từ commit Website do PO cho phép |

## 52. WEB-FINAL-A1: đối chiếu và đóng băng phạm vi Website V1 (2026-12-07)

| Hạng mục | Trạng thái |
| --- | --- |
| Tài liệu | [WEB-FINAL/01](../WEB-FINAL/01-gap-reconciliation-and-scope-freeze.md): trạng thái hợp nhất và bản ghi nghiệm thu, phát hiện hiện hành, phát hiện lịch sử đã loại khỏi backlog, backlog P0/P1/P2, gói việc A1 đến A8, quyết định PO còn chờ |
| Đối chiếu | PMS-WEB-06 **đã triển khai** (V105; một báo giá một đặt phòng): phát hiện P3 là lịch sử. FE-04 B-9 không còn là mục riêng: gộp vào F10-01…08. F7-POL-1 **đã có** (ô đồng ý có liên kết ba trang). B5-8 là ràng buộc được PMS chặn có chủ đích (24/48/72 giờ). PAY-F1/F2 **bị thay thế** bởi hợp đồng cọc hiện hành (BE-17, PMS-WEB-03) |
| STAGING | Basic Auth đã khôi phục (PO); lệnh chuẩn `./deploy-production.sh --basic-auth` ([runbook](../../deployment/staging-runbook.md)); mặc định bên trong script không đổi |
| Phạm vi | Đóng băng Website V1: A1 đến A8; không thêm tính năng. Cổng thương mại (chống bot, proxy, log, mạng thật, tải, pháp lý, VietQR/SePay) chuyển nguyên vẹn sang "PMS V2 Commercial Readiness", không miễn, không đánh dấu Đạt |
| Mã | A2 (trần cache ảnh 256 MB), A3 (liên hệ 2/phút, 5/giờ mỗi khách) và A4 (sửa E2E `client-ip`) đã làm sau PO APPROVED 2026-12-07; kết quả A6 ở [WEB-FINAL/01 mục 12 đến 14](../WEB-FINAL/01-gap-reconciliation-and-scope-freeze.md); chờ PO nghiệm thu chức năng (A7). Chưa commit |

**Cập nhật A8 (2026-12-07):** A2 đến A7C đã thực hiện; phát triển Website V1 hoàn thành trong phạm vi đóng băng, bằng chứng nghiệm thu ở [WEB-FINAL/01 mục 12 đến 19](../WEB-FINAL/01-gap-reconciliation-and-scope-freeze.md), chuẩn bị closeout ở [WEB-FINAL/02](../WEB-FINAL/02-website-v1-closeout.md). Chờ PO phê duyệt cuối; **không phải phê duyệt thương mại**, các cổng thương mại giữ nguyên.
