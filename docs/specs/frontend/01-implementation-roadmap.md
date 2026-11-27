# Frontend — Lộ trình triển khai (Issue #30 / PMS-0034, V2A)

**Ngày lập:** 2026-11-27 · **Người lập:** Claude Code · **Trạng thái:** đề xuất, PO đã chấp nhận chuẩn bị frontend. **Cập nhật 2026-11-27:** FE-01 đã triển khai (xem mục 9); hợp đồng đã được đối chiếu ở GOV-04 (xem mục 10); các mục 1 đến 8 giữ hiện trạng lúc lập.
**Căn cứ:** [baseline đã duyệt](00-approved-baseline.md) (mã sai lệch `D-xx`, câu hỏi PO `Q-xx`), [implementation plan](../../development/issue-30-implementation-plan.md), [client-specs](../client-specs.md), GitHub Issues của `chutienkhoa/hotel-website` (#1 đến #14) và `chutienkhoa/hotel-system` (#30 và các Issue con).
**Không làm:** không tạo hay sửa GitHub Issue, không sửa hợp đồng API, không đổi backend, không thiết kế lại mockup, không chọn công nghệ.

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
| **12** | **FE-10** (#11) | Unit, component, E2E, accessibility, responsive, ảnh nghiệm thu | Không | PMS test cho hành vi ghi | FE-07, FE-08 | BE-21 (bằng chứng), các UI quản trị nếu E2E dùng UI |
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

GOV-04 đối chiếu hợp đồng canonical với backend đã nghiệm thu (BE-05, BE-17…BE-21). **Chờ PO nghiệm thu**; thay đổi chưa commit. Báo cáo: [`docs/specs/GOV-04/`](../GOV-04/01-reconciliation-report.md). Bảng dưới thay cột "Mức sẵn sàng" của mục 3 cho các dòng đã đổi:

| Khả năng | Operation | Trạng thái hợp đồng sau GOV-04 | Mức sẵn sàng cho FE-02 |
| --- | --- | --- | --- |
| Nội dung trình bày | `GET /website-content`, `/website-content/preview` | Có (`website-content-response`, `website-content-preview-response`; 3 fixture) | **Sẵn sàng** (D-06 đã xử lý ở hợp đồng) |
| Quote | `POST /quotes` | Có `quote.deposit` bắt buộc; chế độ Request giữ chính sách nhưng `required = false` | **Sẵn sàng** (D-01) |
| Instant | `POST /bookings` | Request có `acceptedDepositPolicyRevision` bắt buộc; `CONFIRMED` có thể mang `deposit`; `DEPOSIT_POLICY_CHANGED` | **Sẵn sàng**; xử lý `deposit` là tùy chọn (GOV-04 G4-12) |
| Booking Request | `POST /bookings` (`PENDING_APPROVAL`) | Không đổi; không có `deposit` | **Sẵn sàng** |
| Đối soát | `GET /bookings/reconcile` | `REJECTED` thêm `DEPOSIT_POLICY_CHANGED`; `SUCCEEDED` mang `deposit` | **Sẵn sàng** |
| Hướng dẫn chuyển khoản và cọc | quote, submit, `manage-detail.deposit` | Có cả ba | **Sẵn sàng** về hợp đồng; D-03 là về Issue PAY-F1/F2, không phải hợp đồng |
| Phong bì lỗi | Mọi non-2xx | 25 mã, `DEPOSIT_POLICY_CHANGED`, hai lý do `DEPOSIT_*`, enum `rule` sửa theo PMS | **Sẵn sàng** |

Hàng 0 của mục 6 ("Xử lý D-01, D-06, D-14, D-15") đã làm ở phía hợp đồng, chờ nghiệm thu. FE-02 **vẫn chưa được bắt đầu**; điều kiện và việc cập nhật Issue #3: [GOV-04/03 mục 5](../GOV-04/03-verification-and-readiness.md#5-độ-sẵn-sàng-fe-02). Mockup (D-09) và các cổng khác không đổi.

