# FE-05 — Đặc tả nghiệp vụ và thiết kế trang (M0, hồ sơ Cổng 3)

**Ngày:** 2026-11-29 · **Người soạn:** Claude Code · **Issue:** `hotel-website#6` (FE-05), cha `hotel-system#30` · **Phụ thuộc:** FE-04 (PO chấp nhận kèm hạn chế đã ghi), **Cổng 3 của GOV-05 (chưa chấp nhận)**
**Trạng thái:** **M0, chờ PO quyết định** (Q5-01…Q5-16). Nhóm Rooms (P1, P2) **PO đã nghiệm thu** ngày 2026-11-29; chỗ khác đặc tả này ghi ở [05 mục 6, 7](05-tasks-and-readiness.md#6-nhóm-rooms-2026-11-29). Gallery (P3) đã triển khai, chờ nghiệm thu ([05 mục 8](05-tasks-and-readiness.md#8-nghiệm-thu-rooms-nhóm-gallery-2026-11-29)). Cập nhật 2026-11-30: Giới thiệu và Vị trí **PO đã nghiệm thu** ([05 mục 14](05-tasks-and-readiness.md#14-nghiệm-thu-vị-trí-và-đồng-bộ-staging-2026-11-30)); Liên hệ đang ở M0, đề xuất mới ở [08](08-contact-m0.md); ba trang chính sách chưa triển khai. Riêng nhóm điều hướng GN (BR5-12…15, Q5-17…Q5-20) đã được PO duyệt và triển khai ngày 2026-11-29, chờ review. Không mục nào khác trong tài liệu này là thiết kế đã duyệt, trừ nội dung dẫn chiếu quyết định đã có. Đặc tả viết theo **phương án đề xuất** của [bảng câu hỏi PO](06-reconciliation-and-open-questions.md#3-câu-hỏi-cần-po-quyết-định); PO chọn khác thì sửa đặc tả trước khi triển khai.
**Cập nhật 2026-11-30 (hiện hành):** đủ 9 trang đã triển khai, Policies đã được PO nghiệm thu; kết quả từng tiêu chí AC-F5-01…21 và điều khoản đã được ADR sau thay: [10 mục 3](10-final-report.md#3-tiêu-chí-nghiệm-thu). Đoạn "Trạng thái" trên và phần thân là đặc tả M0.
**Căn cứ mã:** `hotel-website` `develop` `734abea` (cây làm việc sạch khi soạn) · PMS (`hotel`, chỉ đọc) `develop-v2` `32091c75`.

Bộ tài liệu: **01** (đặc tả, thiết kế trang) · [02](02-technical-design.md) (thiết kế kỹ thuật) · [03](03-api-integration.md) (API và dữ liệu) · [04](04-test-plan.md) (kiểm thử) · [05](05-tasks-and-readiness.md) (nhóm việc, độ sẵn sàng, hồ sơ Cổng 3) · [06](06-reconciliation-and-open-questions.md) (đối chiếu, sai khác, câu hỏi PO).

## 1. Nguồn

| Mã | Nguồn |
| --- | --- |
| S1 | Issue `hotel-website#6` (đọc 2026-11-29, không bình luận, không sửa) |
| S2 | [client-specs](../client-specs.md) mục 1.1, 3, 4, 9, 11 |
| S3 | [ADR 019](../../decisions/019-website-visual-baseline-and-staged-mockup-gates.md), [020](../../decisions/020-hotel-gallery-from-instance-config.md), [021](../../decisions/021-single-menu-font.md), [022](../../decisions/022-homepage-banner-header-and-overlay.md); ADR 001, 002, 003, 012, 017 |
| S4 | [GOV-05/01](../GOV-05/01-mockup-inventory.md), [02](../GOV-05/02-business-and-contract-reconciliation.md), [04](../GOV-05/04-screen-coverage-and-responsive-requirements.md), [05](../GOV-05/05-approval-and-fe03-readiness.md), [06](../GOV-05/06-gate-1-design-specification.md) |
| S5 | [Baseline](../frontend/00-approved-baseline.md), [lộ trình](../frontend/01-implementation-roadmap.md), FE-01…[FE-04](../FE-04/01-business-spec.md); [quy tắc frontend](../../coding-rules/frontend.md), [bảo mật](../../security/README.md), [designs/README](../../designs/README.md) |
| S6 | [Hợp đồng canonical](../../development/contracts/public-api-v1/README.md); mã PMS (xem [03 mục 6](03-api-integration.md#6-đối-chiếu-đã-thực-hiện-ở-m0)) |
| M02, M03, M10…M13 | Mockup `-approved`, đã mở và xem trực tiếp 2026-11-29; SHA-256 ở [05 mục 4](05-tasks-and-readiness.md#4-hồ-sơ-design-gate-3) |
| S7 | Yêu cầu bổ sung của PO về điều hướng (2026-11-29): ưu tiên client-side, dùng lại layout chung, không tải trước hàng loạt, đúng locale và Back/Forward, không đổi UI; ban đầu chỉ phân tích, cùng ngày PO duyệt Q5-17…Q5-20 và cho triển khai nhóm GN. [02 mục 11](02-technical-design.md#11-điều-hướng-client-side-bổ-sung-theo-yêu-cầu-po-2026-11-29) |

## 2. Mục tiêu và phạm vi

Khách xem được danh mục và chi tiết loại phòng đã công bố, ảnh khách sạn, thông tin giới thiệu, vị trí, liên hệ và các chính sách (AC-02, AC-03, AC-20; WEB-02).

| Trong phạm vi FE-05 | Ngoài phạm vi (task chủ) |
| --- | --- |
| 9 trang ở mục 3, VI và EN | Tìm phòng, phòng trống, giá, Sold Out, chọn số lượng, báo giá (**FE-06**) |
| Điều hướng client-side, chính sách tải trước, đổi ngôn ngữ (mục 9, S7) | Chuyển tiếp IP khách và hạn mức PMS (FE-09, PMS) |
| Thanh tìm phòng và khối "Check Your Stay" **chỉ trình bày** (Q5-03) | Đặt phòng (FE-07, PAY-F1); Manage Booking (FE-08) |
| SEO từng trang, sitemap có URL phòng, 404 đúng mã HTTP | IP khách tin cậy, CSP, kiểm origin, gia cố route ảnh (FE-09); bộ kiểm tổng (FE-10); triển khai, ảnh instance (FE-11) |
| Slot ảnh instance mới, phân loại gallery (nếu được duyệt) | Mọi thay đổi PMS, hợp đồng, mockup, ảnh gốc; form liên hệ; bản đồ nhúng; trang xem trước nội dung nháp |

## 3. Bản đồ trang

Locale `vi` không tiền tố, `en` ở `/en`. "Banner" là slot ảnh của `public/instance/hero/hero.json`.

| # | Trang | Route | Mockup | Header | Banner | API | Nguồn ảnh | Nhóm |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P1 | Danh mục phòng | `/rooms` | **Không có** (hàng phòng theo M02) | `solid` | `rooms` | `site-config`, `room-types`, `room-types/{slug}` | PMS; banner instance | G2 |
| P2 | Chi tiết loại phòng | `/rooms/{slug}` | M03 | `solid` | không | `site-config`, `room-types/{slug}`, `room-types`, ảnh | PMS | G3 |
| P3 | Thư viện ảnh | `/gallery` | M10 | `solid` | `gallery` | `site-config`, `website-content` (kèm thư viện), ảnh thư viện | Hotel Gallery của PMS ([ADR 026](../../decisions/026-pms-managed-hotel-gallery.md)) | G4 |
| P4 | Giới thiệu | `/about` | M11 | `overlay` | `about` | `site-config`, `website-content`, `room-types` (Q5-10) | instance; cover phòng từ PMS; nền cọ template | G5 |
| P5 | Vị trí | `/location` | M12 | `overlay` | `location` | `site-config`, `website-content` | instance | G5 |
| P6 | Liên hệ | `/contact` | M13 | `transparent` | `contact` | `site-config`, `website-content` | instance | G5 |
| P7 | Chính sách riêng tư | `/privacy` | **Không có** | `solid` | không | `site-config`, `website-content` | không | G6 |
| P8 | Điều khoản | `/terms` | **Không có** | `solid` | không | `site-config`, `website-content` | không | G6 |
| P9 | Chính sách hủy | `/cancellation-policy` | **Không có** | `solid` | không | `site-config` | không | G6 |

## 4. Quy tắc chung

| ID | Quy tắc | Nguồn |
| --- | --- | --- |
| BR5-01 | Không hardcode tên khách sạn, địa danh, giá, liên hệ, chính sách, dữ liệu mockup hay đường dẫn ảnh riêng của khách sạn | client-specs 3.2 |
| BR5-02 | Ảnh phòng **chỉ** từ gallery loại phòng của PMS; Hotel Gallery **chỉ** từ thư viện đã xuất bản ở PMS; banner và ảnh khối nội dung từ cấu hình instance | ADR 020, 026; chỉ thị M0 |
| BR5-03 | Khối tùy chọn không có dữ liệu hợp lệ thì **ẩn**, không chèn nội dung mẫu | client-specs 3.1 mục 7 |
| BR5-04 | Không chức năng giả: không form không gửi được, không bản đồ vẽ giả, không nhãn "còn phòng", không giá | ADR 003, 017; chỉ thị M0 |
| BR5-05 | Chỉ loại phòng PMS trả về mới hiển thị. Không công bố, không tồn tại, slug sai đều là cùng một **404** | AC-02; hợp đồng |
| BR5-06 | PMS lỗi: chỉ dùng bản lưu khi PMS xác nhận `304`; không bản cũ; không hiển thị mã hay thông điệp nội bộ | PO-4 |
| BR5-07 | Nội dung PMS hiển thị nguyên văn dạng text ở cả hai ngôn ngữ; chỉ chuỗi giao diện đổi | FE-01 |
| BR5-08 | Một phông Reddit Sans (`--ds-font-*`, `font-heading`), không serif dù mockup vẽ serif | ADR 021 |
| BR5-09 | Không thêm gradient fade ở mép ảnh hay chuyển tiếp mới giữa các mục. Lớp tối sau chữ banner là việc khác (Q5-16) | ADR 021, 022 |
| BR5-10 | Giữ Header, Footer, nút, thẻ, token, các quyết định UI của FE-03 và FE-04 | chỉ thị M0 |
| BR5-11 | Trang công khai chỉ được lập chỉ mục khi có nội dung công bố | BR-08 của FE-04 |
| BR5-12 | Liên kết nội bộ, gồm đổi ngôn ngữ (Q5-18), chuyển trang không tải lại tài liệu; Header, Footer không dựng lại khi cùng locale. Ngoại lệ: "Thử lại", `tel:`, `mailto:`, liên kết ngoài | S7 |
| BR5-13 | Không tự tải trước trang khi liên kết vào khung nhìn, rê chuột hay chạm (Q5-17) | S7; OPS-2 |
| BR5-14 | Chuyển trang giữ đúng locale; Back, Forward trả đúng URL, ngôn ngữ, nội dung và vị trí cuộn | S7 |
| BR5-15 | Mọi trang tự hiển thị trạng thái gián đoạn trong vỏ khi chuyển trang client-side; không bao giờ để trống nội dung | PO-4; [02 mục 11.6](02-technical-design.md#116-lỗi-nội-dung-trống-khi-pms-lỗi-lúc-chuyển-trang) |

## 5. Thành phần chung

- **Vỏ:** Header, Footer, skip link giữ nguyên. Mockup M02 không vẽ footer; website vẫn dùng footer chung (`DV-05`, `DV-06`).
- **Banner:** `HeroBanner` đã có đủ cỡ `rooms` (228), `page` (318), `about` (515), `location` (352), `contact` (380) ở 1440. Eyebrow, tiêu đề, mô tả từ i18n kèm `hotelName` ([mục 10](#10-chuỗi-giao-diện-đề-xuất-q5-15)). Tiêu đề chứa tên khách sạn dài dùng cỡ nhỏ hơn theo bậc như trang chủ. Không có ảnh slot ⇒ biến thể nền sáng.
- **Breadcrumb:** P2, P5, P6 theo mockup; P7…P9 theo đặc tả chữ. Dùng `Breadcrumb` sẵn có.
- **Liên kết liên hệ:** `tel:` và `mailto:` qua cùng bộ lọc của nút "Liên hệ đặt phòng"; giá trị không hợp lệ hiện dạng chữ, không thành liên kết.

## 6. Từng trang

Số đo quy về khung 1440, là xấp xỉ đo từ mockup.

### P1 — Danh mục phòng `/rooms` (không có mockup riêng, Q5-01, Q5-02)

Dẫn xuất từ M02: giữ banner, thanh tìm phòng và **hàng phòng ngang**; bỏ cột lọc, ô sắp xếp, giá, nhãn "Available". Dữ liệu là danh mục công bố, không phải kết quả theo ngày.

```text
Sơ đồ chữ 1440, không phải mockup
[header solid]
┌ banner "rooms" 228 · EYEBROW · Tiêu đề · mô tả ───────────────────┐
└──────┤ thanh tìm phòng vô hiệu, rộng 1093, chồng mép dưới ≈ 30 ├──┘
             {n} loại phòng
             ┌───────────────────────────────────────────┬──────────────┐  rộng 1016, căn giữa
             │ [ảnh 325 × 147]  Tên loại phòng          │              │
             │                  ○ 2 khách               │[Xem chi tiết]│
             │                  Mô tả, tối đa 2 dòng    │              │
             │                  Wi-Fi   Điều hòa        │              │
             └───────────────────────────────────────────┴──────────────┘  cách nhau 11
             [lá cọ trang trí góc dưới trái]
[footer]
```

| Khối | Dữ liệu | Khi thiếu |
| --- | --- | --- |
| Banner | slot `rooms`; chuỗi i18n | nền sáng |
| Thanh tìm phòng | dùng lại thanh của FE-04: vô hiệu, dòng "Đặt phòng trực tuyến chưa khả dụng." (Q5-03) | — |
| Số loại phòng | số phần tử danh sách; không nói "tìm thấy" hay "còn phòng" | 0 ⇒ trạng thái rỗng |
| Hàng phòng | `coverImage`, `name`, `capacity` (danh sách); `description`, `amenities` (chi tiết) | không ảnh ⇒ khung thay thế; mô tả rỗng ⇒ bỏ dòng; không tiện nghi ⇒ bỏ hàng |
| Trang trí | `decoration/palm-outline` của template, `alt=""`, không che nội dung | — |

Thứ tự theo PMS. Cả hàng bấm được tới `/rooms/{slug}`; một liên kết cho mỗi hàng; hover như thẻ phòng FE-04 (chỉ đổi màu, không xê dịch). Hiển thị **mọi** loại phòng công bố, không phân trang. Tên, mô tả dài không vỡ hàng.

**Responsive:** ≥ 1280 như sơ đồ · 768–1279 ảnh trái (khoảng 40%), nút xuống dưới phần chữ · < 768 ảnh trên (tỉ lệ 1,92), nút rộng hết hàng; thanh tìm phòng theo quy tắc FE-04, không che chữ banner.

### P2 — Chi tiết loại phòng `/rooms/{slug}` (M03)

Thứ tự theo M03: breadcrumb → [gallery | thông tin | khối kỳ lưu trú] → tab và ảnh rộng → "Explore More Rooms". Không banner.

> **Thay đổi 2026-12-01 (PO):** hai vùng độc lập ở desktop, bỏ ảnh rộng cạnh tab, giá từng đêm hiện tối đa 5 đêm ([05 mục 19](05-tasks-and-readiness.md#19-điều-chỉnh-room-detail-2026-12-01)).

| Khối | Dữ liệu | Quy tắc | Khi thiếu |
| --- | --- | --- | --- |
| Breadcrumb | "Trang chủ › Phòng › `name`" | | — |
| Ảnh chính ≈ 612 × 331 | `gallery[]` theo `displayOrder`; mở đầu bằng ảnh `isCover` | mũi tên trước/sau, nhãn "vị trí / tổng" theo thứ tự PMS | 1 ảnh ⇒ không mũi tên, nhãn, ảnh nhỏ; 0 ảnh ⇒ khung thay thế |
| Ảnh nhỏ | tối đa 5 ô trong một hàng, cuộn theo ảnh đang chọn khi > 5 (PMS cho tối đa 10) | bấm để chọn; ô chọn viền xanh | |
| Eyebrow, H1, sức chứa | i18n, `name`, `capacity` | bỏ m² | — |
| Mô tả ngắn | `description`, cắt 4 dòng (Q5-06) | giữ xuống dòng | bỏ |
| Tiện nghi | `amenities[]`: `WIFI`, `AIR_CONDITIONING`, nhãn và icon riêng, lưới 2 cột | mã lạ bị bỏ qua; không ghi "miễn phí" | bỏ lưới |
| Khối "Check Your Stay" | không dữ liệu | vị trí và kiểu M03; ô ngày, khách **vô hiệu** với chữ gợi ý; không "Available", không giá; nút "Tiếp tục đặt phòng" vô hiệu; dòng "chưa khả dụng"; liên kết "Liên hệ khách sạn" (`tel:`, `mailto:`, hoặc `/contact`) (Q5-03) | — |
| Tab "Thông tin phòng" | `description` đầy đủ; dòng sức chứa | bỏ giường, diện tích, hướng nhìn | mô tả rỗng ⇒ chỉ sức chứa |
| Ảnh rộng cạnh tab ≈ 616 × 173 | ảnh đầu tiên **không phải cover** theo thứ tự | trang trí theo M03, dùng `altText` của PMS | < 2 ảnh ⇒ ẩn, chữ giữ bề rộng |
| Tab "Tiện nghi" | `amenities[]` | | không tiện nghi ⇒ **ẩn tab** |
| Tab "Chính sách" | `site-config.cancellationPolicy.text` nguyên văn; liên kết `/cancellation-policy`, `/terms` | không suy câu chữ từ `freeCancellationHours` | `null` ⇒ "Khách sạn chưa công bố điều khoản hủy" (không bao giờ hiểu là hủy miễn phí) |
| Explore More Rooms | tối đa 3 loại phòng khác, theo thứ tự PMS; thẻ ngang: cover, tên, sức chứa, "Xem chi tiết" | bỏ m² và giá (`DV-30`) | không còn phòng khác hoặc lỗi ⇒ ẩn mục |

**Không tồn tại, ngừng công bố, slug sai:** trang "không tìm thấy" trong vỏ, **HTTP 404**, nút "Trang chủ" và "Xem phòng".

**Responsive:** ≥ 1280 ba cột như M03 · 768–1279 một cột: gallery → thông tin → khối kỳ lưu trú → tab → ảnh rộng; phòng khác 2 cột · < 768 như trên, ảnh nhỏ cuộn ngang trong khung riêng (trang không cuộn ngang), tab cuộn ngang trong thanh tab nếu cần, ảnh rộng dưới nội dung tab, phòng khác 1 cột.

### P3 — Thư viện ảnh `/gallery` (M10; Q5-07, Q5-08)

| Khối | Dữ liệu | Khi thiếu |
| --- | --- | --- |
| Banner | slot `gallery`; eyebrow `hotelName` | nền sáng |
| Tiêu đề giữa trang, vạch, câu dẫn | i18n kèm `hotelName` | — |
| Chip lọc | "Tất cả" + danh mục **của thư viện đã xuất bản ở PMS** (tên theo ngôn ngữ, bản gốc mang `lang="vi"`, theo thứ tự PMS). Chỉ hiện danh mục có ảnh; không danh mục nào ⇒ **ẩn cả hàng chip** | ẩn |
| Lưới ghép | mọi ảnh Hotel Gallery theo thứ tự PMS; `alt` theo ngôn ngữ; chu kỳ 12 ảnh như bốn hàng M10 (tỉ lệ cột 416/319/197, 288/356/288, 263/329/338, 300/344/288; cao ≈ 339/281/280/239; khe 12). Hàng cuối thiếu ảnh giữ bề rộng ô, căn trái | 0 ảnh ⇒ trạng thái rỗng, `noindex`; không đọc được PMS ⇒ tạm gián đoạn trong vỏ; ảnh lỗi ⇒ khung thay thế |

Ảnh không bấm được (không có trình xem lớn trong M10, Q5-08). Lọc đổi ngay trên trang, không tải lại, giữ chu kỳ bố cục theo tập đã lọc. Website không tự trộn ảnh loại phòng vào trang này; nhân viên chọn ảnh nào đưa vào thư viện (ADR 026). Trang chủ hiện bốn ảnh đầu của cùng thư viện, không có ảnh thì ẩn dải. Không ảnh dự phòng.

**Responsive:** ≥ 1280 lưới ghép · 768–1279 hai cột đều 4:3 · < 768 một cột 4:3; chip xuống dòng.

### P4 — Giới thiệu `/about` (M11; [ADR 028](../../decisions/028-pms-managed-about-page.md))

Nội dung trong thân trang do khách sạn quản lý ở PMS (thay phương án Q5-09, Q5-10). Số đo ở khung 1440.

| Dải (thứ tự M11) | Dữ liệu | Khi thiếu |
| --- | --- | --- |
| Banner "About {hotelName}" | slot `about`; chuỗi giao diện (ADR 027) | nền sáng |
| Câu chuyện: chữ trái, ảnh phải (508 : 742) | `about.story`: tiêu đề, nội dung nhiều đoạn, ảnh; eyebrow là chuỗi giao diện | không phần nào ⇒ ẩn dải; không tiêu đề ⇒ eyebrow làm tiêu đề; không ảnh ⇒ chữ chiếm cả hàng, ≤ 720 |
| Ba đặc trưng, hai vạch dọc | `about.features` (≤ 3): icon, tiêu đề, mô tả | 0 mục ⇒ ẩn; 1–2 mục chia đều |
| Dịch vụ và trải nghiệm: ảnh trái, chữ phải (700 : 525) | `about.hospitality`: tiêu đề, đoạn giới thiệu, ảnh, danh sách cam kết dấu tích | không phần nào ⇒ ẩn dải |
| Trích dẫn trên nền cọ, phông viết tay | `tagline`; nền `decoration/palms-about` | không `tagline` ⇒ ẩn dải |

Không dùng `aboutText`, điểm nổi bật, tiện ích hay ảnh loại phòng. Không phần nào và không `tagline` ⇒ banner và một thông báo trung tính, `noindex`.

**Cỡ chữ, icon** (PO 2026-11-30): theo [ADR 028](../../decisions/028-pms-managed-about-page.md), nhỏ hơn mockup.

**Responsive:** ≥ 1280 bố cục M11; < 1280 mỗi dải một cột, ảnh trước chữ; ba đặc trưng → 3 cột (768–1279), 1 cột (< 768).

### P5 — Vị trí `/location` (M12; [ADR 029](../../decisions/029-pms-managed-location-page.md))

Thay bản M0 ngày 2026-11-29 theo quyết định PO ngày 2026-11-30. Số đo và chuỗi: [07](07-location-m0.md).

| Khối | Dữ liệu | Khi thiếu |
| --- | --- | --- |
| Banner, breadcrumb | slot `location`; chữ i18n kèm `hotelName` | banner nền sáng |
| Giới thiệu vị trí | `location.intro` | eyebrow làm tiêu đề mục |
| Bản đồ (cột 840) | `location.mapEmbedUrl`, `iframe` Google, dựng khi tới gần màn hình | có `mapUrl`: khối "Mở bản đồ"; không cả hai: thẻ liên hệ chiếm cả hàng; tải lỗi: thông báo và nút |
| Thẻ liên hệ (cột 425) | `site-config.contact.*`; nút "Chỉ đường" = `content.mapUrl` | dòng rỗng bị bỏ; rỗng cả ba thì bỏ thẻ |
| Cách di chuyển | `location.routes[]` (≤ 4); sơ đồ cần điểm đi và km hoặc phút | ẩn mục; mục không ảnh giữ khung trang trí |
| Địa điểm lân cận | `location.attractions[]` (≤ 8); hiện 4, nút mở phần còn lại | ẩn mục |
| Dải kêu gọi cuối trang | `location.closing`; nút "Chỉ đường" | ẩn khi không tiêu đề lẫn mô tả; không ảnh thì chữ trên nền dải |

`mapUrl` chỉ thành liên kết khi là `https` không kèm thông tin đăng nhập; mở tab mới (`noopener noreferrer`, báo cho trình đọc màn hình). Bản đồ nhúng là nội dung bên thứ ba duy nhất; yêu cầu CSP và quyền riêng tư ở [FE-09](../frontend/01-implementation-roadmap.md#24-trang-vị-trí-của-fe-05-và-location-management-2026-11-30).

**Responsive:** ≥ 1280 bố cục M12; 768–1279 bản đồ trên thẻ, thẻ đường đi một cột, địa điểm hai cột, ảnh dải cuối trên chữ; < 768 một cột, ảnh trên chữ.

### P6 — Liên hệ `/contact` (M13; [ADR 030](../../decisions/030-pms-managed-contact-page.md))

PO quyết 2026-11-30, thay đề xuất Q5-12 (`DV-40`): **có** form liên hệ và dải bốn mục, nội dung quản lý ở PMS. Phân tích: [08](08-contact-m0.md).

| Khối | Dữ liệu | Khi thiếu |
| --- | --- | --- |
| Banner, breadcrumb | slot `contact`; chữ i18n kèm `{hotel}` | nền sáng |
| Cột trái: eyebrow, tiêu đề, đoạn | i18n; `contact.intro.*` | eyebrow làm tiêu đề mục |
| Địa chỉ, điện thoại, email, giờ lễ tân | `site-config.contact.*`; `content.receptionHours`; địa chỉ liên kết `content.mapUrl` | bỏ dòng; không mặc định giờ |
| Ảnh cột trái 526 : 241 | `contact.image` | bỏ |
| Cột phải: form "Gửi lời nhắn" | khi `contact.inquiryAvailable`; gửi qua `POST /api/contact` tới email khách sạn | thẻ "Liên hệ trực tiếp" (gọi, email); không có cả hai thì bỏ cột |
| Dải bốn mục hỗ trợ khách | `contact.features[]` | mục không chữ bị ẩn; không mục nào thì ẩn dải |

Dữ liệu khách không vào URL, log, analytics hay bộ nhớ trình duyệt. Website không giữ lời nhắn; PMS giữ trong hàng đợi email và xóa nội dung 30 ngày sau khi dòng kết thúc.

**Trạng thái:** đã tiếp nhận chỉ khi PMS đã lưu; lỗi trường; bị chặn; quá nhiều; không nhận được; chưa rõ (gửi lại không tạo lời nhắn thứ hai). **Responsive:** < 1280 một cột: thông tin → thẻ → ảnh; dải 2 × 2 ở 768–1279, một cột trên mobile.

### P7, P8, P9 — Chính sách (không có mockup, Q5-13)

**Đã thay bởi [ADR 031](../../decisions/031-policy-pages.md)** (2026-11-30; tên trang, số đo, trạng thái: [09](09-policies-m0.md)). Phần dưới là đề xuất M0 cũ.

Một mẫu trang văn bản dùng chung.

```text
Sơ đồ chữ 1440, không phải mockup
[header solid]
   Trang chủ › Chính sách riêng tư
              H1 (44 / 36 / 30)
              ────
              Đoạn văn nguyên văn, rộng ≤ 720, cỡ 17, giãn dòng 1,7
              Đoạn kế…
[footer]
```

| Trang | Nội dung | Khi `null` hoặc rỗng |
| --- | --- | --- |
| P7 `/privacy` | `website-content.privacyText` (≤ 20 000) | "Khách sạn chưa công bố nội dung này." + liên kết liên hệ; `noindex` |
| P8 `/terms` | `website-content.termsText` (≤ 20 000) | như trên |
| P9 `/cancellation-policy` | `site-config.cancellationPolicy.text` (≤ 1 000), đọc sống | "Khách sạn chưa công bố điều khoản hủy." + liên hệ; `noindex` |

Văn bản thuần: dòng trống tách đoạn, xuống dòng đơn được giữ; không diễn giải HTML, Markdown, không tự tạo liên kết. Không hiện ngày cập nhật (`publishedAt` là của cả bản nội dung, `revision` là số nội bộ). Lề 16 / 32 trên mobile, tablet.

## 7. Trạng thái

"Gián đoạn" = khối tạm gián đoạn **trong vỏ**, nút "Thử lại", `noindex`, HTTP 200 (backlog 503 của FE-04). `site-config` lỗi khi tải tài liệu ⇒ trang gián đoạn toàn trang của FE-03 (mọi trang); lỗi khi chuyển trang client-side ⇒ vỏ đã tải được giữ, trang hiện khối gián đoạn trong vỏ (BR5-15).

| Trang | Loading | Rỗng | Lỗi PMS | Không tìm thấy |
| --- | --- | --- | --- | --- |
| P1 | khung banner + 3 hàng | "Khách sạn chưa công bố phòng." + liên hệ; `noindex` | danh sách lỗi ⇒ gián đoạn; một chi tiết lỗi ⇒ hàng không mô tả, tiện nghi; chi tiết `NOT_FOUND` ⇒ bỏ hàng | — |
| P2 | **không** khung chờ cho khối chính (giữ mã 404); mục phòng khác có khung riêng | theo từng khối ở P2 | gián đoạn | 404 |
| P3 | không cần (tệp instance) | "Chưa có ảnh." ; `noindex` | tệp mô tả sai ⇒ như rỗng, ghi cảnh báo; ảnh hỏng ⇒ khung thay thế | — |
| P4 | khung banner + dải | thông báo trung tính; `noindex` | `website-content` ⇒ gián đoạn; `room-types` ⇒ dải thiếu ảnh | — |
| P5, P6 | khung banner + hai cột | thông báo trung tính; `noindex` | `website-content` lỗi ⇒ **vẫn hiện** liên hệ từ `site-config`, ẩn phần cần `website-content`; `noindex` | — |
| P7, P8 | khung văn bản | thông báo + liên hệ; `noindex` | gián đoạn | — |
| P9 | khung văn bản | như trên | (chỉ `site-config`) | — |

Thiếu nội dung không đổi menu và footer; trang vẫn mở được (Q5-14).

## 8. Responsive chung

Theo [GOV-05/06 mục 11](../GOV-05/06-gate-1-design-specification.md#11-responsive-thích-ứng-từ-desktop-không-thiết-kế-mới): giữ màu, phông, bo góc, thứ tự mục; chỉ đổi sắp xếp. Mốc 1280 và 768; lề 72 / 32 / 16; kiểm 320, 390, 768, 1280, 1440; không cuộn ngang; mục tiêu chạm ≥ 44 px. Không có mockup tablet, mobile: các đoạn "Responsive" ở mục 6 là đặc tả chữ trình duyệt ở Cổng 3.

## 9. CTA và điều hướng

| Nguồn | Hành động | Đích |
| --- | --- | --- |
| Header, footer | không đổi | 5 mục menu của FE-05 và 3 liên kết chính sách nay có trang; `/booking`, `/manage-booking` vẫn chưa có (BR-09: `bookingEnabled = false` tới FE-07) |
| Trang chủ | "Xem tất cả phòng", thẻ phòng, "Câu chuyện của chúng tôi", "Xem thêm ảnh" | `/rooms`, `/rooms/{slug}`, `/about`, `/gallery` |
| P1 | hàng phòng, "Xem chi tiết" | `/rooms/{slug}` |
| P2 | breadcrumb; "Liên hệ khách sạn"; "Xem tất cả phòng"; thẻ phòng khác; liên kết chính sách | `/`, `/rooms`; `tel:`/`mailto:`/`/contact`; `/rooms/{slug}`; `/cancellation-policy`, `/terms` |
| P5, P6 | "Chỉ đường", "Mở bản đồ", gọi, email | `mapUrl` tab mới; `tel:`, `mailto:` |
| Trạng thái rỗng | "Liên hệ khách sạn" | `/contact` (trên `/contact` thì bỏ) |
| Trang 404 | "Trang chủ", "Xem phòng" | `/`, `/rooms` |

Đổi ngôn ngữ giữ nguyên trang, kể cả `/rooms/{slug}`.

**Cơ chế chuyển trang (S7, BR5-12…15).** Mọi dòng trỏ tới đường dẫn nội bộ trong bảng dùng điều hướng client-side, không tải trước. "Gọi", "email", `mapUrl` và nút "Thử lại" giữ liên kết thường. Không đổi hình thức của liên kết, nút, menu hay bộ đổi ngôn ngữ. Hiện trạng đo được và thiết kế: [02 mục 11](02-technical-design.md#11-điều-hướng-client-side-bổ-sung-theo-yêu-cầu-po-2026-11-29).

## 10. Chuỗi giao diện đề xuất (Q5-15)

Thay chữ riêng của khách sạn trong mockup bằng chuỗi trung tính; `{hotel}` là `hotelName`.

| Vị trí | `vi` | `en` | Mockup |
| --- | --- | --- | --- |
| P1 eyebrow · H1 | Phòng của chúng tôi · Tìm phòng của bạn | Our Rooms · Find Your Room | M02 đúng chữ |
| P1 mô tả | Chọn loại phòng phù hợp cho kỳ nghỉ tại {hotel}. | Choose the right room for your stay at {hotel}. | trung tính |
| P1 đếm · hàng | {count} loại phòng · Xem chi tiết | {count} room types · View details | thay "rooms found", "Select Room" |
| P2 khối đặt | Kiểm tra kỳ lưu trú · Tiếp tục đặt phòng · Liên hệ khách sạn | Check Your Stay · Continue to Booking · Contact the hotel | M03 + liên hệ |
| P2 tab | Thông tin phòng · Tiện nghi · Chính sách | Room Information · Amenities · Policies | M03 |
| P2 cuối | Có thể bạn quan tâm · Khám phá thêm phòng · Xem tất cả phòng | You May Also Like · Explore More Rooms · View All Rooms | M03 |
| Tiện nghi | Wi-Fi · Điều hòa | Wi-Fi · Air conditioning | bỏ "Free" |
| P3 banner | {hotel} · Thư viện ảnh · Hình ảnh tại {hotel}. | {hotel} · Gallery · Photos from {hotel}. | M10, mô tả trung tính |
| P3 thân | Thư viện của chúng tôi · Một thoáng {hotel} · Không gian và khoảnh khắc tại {hotel}. · Tất cả | Our Gallery · A Glimpse of {hotel} · Spaces and moments at {hotel}. · All | bỏ địa danh |
| P4 banner | Về chúng tôi · Giới thiệu {hotel} · Tìm hiểu về {hotel}. | About Us · About {hotel} · Get to know {hotel}. | mô tả trung tính |
| P4 thân | Câu chuyện của chúng tôi · Chào mừng đến {hotel} · Sự hiếu khách · Một kỳ nghỉ đáng nhớ | Our Story · Welcome to {hotel} · Our Hospitality · A Stay to Remember | thay "A Home in Phu Quoc" |
| P5 banner | Tìm chúng tôi · Vị trí · Đường đến {hotel}. | Find Us · Location · Find your way to {hotel}. | M12 |
| P5 thân | Vị trí · Tìm đến chúng tôi · Địa chỉ · Điện thoại · Email · Chỉ đường · Mở bản đồ | Our Location · Find Your Way to Us · Address · Phone · Email · Get Directions · Open map | dùng lại FE-04 |
| P5 dải cuối | Sẵn sàng ghé thăm? · Lên kế hoạch chuyến đi · Mở bản đồ để xem đường đến {hotel}. | Ready to Visit? · Plan Your Trip · Open the map to find your way to {hotel}. | bỏ "Phu Quoc", "Google" |
| P6 | chuỗi giao diện: [08 mục 7](08-contact-m0.md#chuỗi-giao-diện-đề-xuất-ngoài-các-thông-báo-ở-55) | như cột trái | M13, ADR 030 |
| P7–P9 H1 | Chính sách riêng tư · Điều khoản · Chính sách hủy | Privacy Policy · Terms · Cancellation Policy | khớp footer |
| Rỗng | Khách sạn chưa công bố phòng. · Chưa có ảnh. · Khách sạn chưa công bố nội dung này. · Khách sạn chưa công bố điều khoản hủy. | No rooms are published yet. · No photos yet. · The hotel has not published this content yet. · The hotel has not published cancellation terms yet. | thêm |

## 11. Tiêu chí nghiệm thu

| ID | Tiêu chí | Truy vết |
| --- | --- | --- |
| AC-F5-01 | Chín trang mục 3 hoạt động ở `vi`, `en`; khớp mockup ở 1440 hoặc đặc tả chữ được duyệt; mọi sai khác nằm trong bản chấp nhận Cổng 3 hoặc được nêu để PO nghiệm thu | ADR 019 |
| AC-F5-02 | Danh mục đúng các loại phòng PMS trả, đúng thứ tự và cover; đổi ở PMS được phản ánh ở lần tải sau | AC-03 |
| AC-F5-03 | Không công bố, không tồn tại, slug sai ⇒ **HTTP 404** ở cả hai locale; vắng ở danh mục, phòng khác, sitemap | AC-02, Issue #6 |
| AC-F5-04 | Không dữ liệu không công bố hay nội bộ trong HTML, props, response; không gọi preview; khóa dịch vụ và origin PMS không tới trình duyệt; `roomTypeCode` không đưa xuống client | AC-02, 20 |
| AC-F5-05 | Ảnh phòng chỉ qua route cùng origin; ảnh đổi ⇒ URL đổi; `next/image` từ chối nguồn ngoài allowlist; ảnh thiếu, lỗi ⇒ khung thay thế | Issue #6; BR5-02 |
| AC-F5-06 | Gallery chi tiết: mở ở cover, đúng thứ tự, nhãn đếm đúng; một ảnh và không ảnh đúng; dùng được bằng bàn phím | M03 |
| AC-F5-07 | Thanh tìm phòng và khối kỳ lưu trú vô hiệu, nói rõ; không giá, không tình trạng phòng; liên kết liên hệ hoạt động | BR5-04 |
| AC-F5-08 | Trang Gallery và dải trang chủ chỉ dùng thư viện đã xuất bản ở PMS, đúng thứ tự và `alt` theo ngôn ngữ; chip chỉ cho danh mục có ảnh, lọc không gọi PMS; rỗng, gián đoạn, ảnh lỗi đúng | ADR 026 |
| AC-F5-09 | About, Location, Contact chỉ dùng dữ liệu PMS và instance; khối thiếu dữ liệu ẩn đúng; không form; liên kết bản đồ, điện thoại, email được lọc | BR5-01, 03 |
| AC-F5-10 | Ba trang chính sách hiện nguyên văn dạng text; `null` ⇒ thông báo và `noindex`; chính sách `null` không bao giờ được diễn giải là hủy miễn phí | hợp đồng |
| AC-F5-11 | Lỗi, quá hạn, sai schema, `429`, chưa công bố đúng [ma trận lỗi](03-api-integration.md#4-ma-trận-lỗi); không bản cũ, không lộ nội bộ | AC-20 |
| AC-F5-12 | Title, description, canonical, hreflang, Open Graph theo `CANONICAL_ORIGIN`; sitemap và `noindex` đúng [02 mục 7](02-technical-design.md#7-seo) | client-specs 9 |
| AC-F5-13 | 320, 390, 768, 1280, 1440: không cuộn ngang, không chồng chữ, kể cả chuỗi dài tối đa và không khoảng trắng | AC-21 |
| AC-F5-14 | Bàn phím theo thứ tự nhìn thấy, focus rõ, một H1, tab và chip đúng ngữ nghĩa, chữ đạt AA. Mục đo chưa đạt được ghi, **không** ghi là đạt | AC-21 |
| AC-F5-15 | Đo và ghi số lời gọi PMS từng trang; không thêm cache theo thời gian | OPS-2 |
| AC-F5-16 | Bộ kiểm FE-01…FE-04 đạt; không dependency mới; Header, Footer không đổi hình thức | regression |
| AC-F5-17 | Đã so mockup trên bản build chạy thật; ảnh tạm đã xóa; tóm tắt chữ; có localhost cho PO | quy tắc frontend |
| AC-F5-18 | Trên bản build production, Chromium và WebKit, `vi` và `en`: click liên kết nội bộ ở header, footer, lockup, menu di động, CTA, hàng và thẻ phòng, trang 404 ⇒ **0 request tài liệu**; cùng locale thì Header, Footer là cùng nút DOM; hình thức không đổi | BR5-12 |
| AC-F5-19 | Mở trang, cuộn hết, rê chuột lên liên kết ⇒ **0 request tải trước**; số lời gọi PMS được đo và ghi | BR5-13 |
| AC-F5-20 | Đổi ngôn ngữ (header, footer, menu di động): 0 request tài liệu, giữ đường dẫn và tham số, `vi` không qua `/vi`, `lang`, chữ giao diện, canonical đúng. Back, Forward đúng theo BR5-14, kể cả qua hai ngôn ngữ; menu di động đóng | BR5-14, Q5-18 |
| AC-F5-21 | PMS lỗi, `429` trong lúc chuyển trang client-side ⇒ khối gián đoạn trong vỏ có "Thử lại" ở mọi trang, không trống; mở trực tiếp đường dẫn không tồn tại vẫn trả HTTP 404 | BR5-15, AC-F5-03 |
