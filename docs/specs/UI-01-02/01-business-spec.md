# UI-01, UI-02, UI-03 — Hero, nội dung đa ngôn ngữ và tiện ích khách sạn: đặc tả nghiệp vụ

**Ngày:** 2026-11-29 · **Trạng thái:** **PO đã nghiệm thu 2026-11-29** ([kết quả](05-tasks-and-readiness.md#5-bàn-giao)), gồm phương án A của [bảng quyết định](06-reconciliation-and-open-questions.md#2-bảng-quyết-định) ([ADR 023](../../decisions/023-bilingual-published-content.md), [ADR 024](../../decisions/024-hero-slogan-script-font.md)).
**Bộ tài liệu:** 01 nghiệp vụ · [02 thiết kế](02-technical-design.md) · [03 tích hợp API](03-api-integration.md) · [04 kiểm thử](04-test-plan.md) · [05 việc và sẵn sàng](05-tasks-and-readiness.md) · [06 đối chiếu và câu hỏi](06-reconciliation-and-open-questions.md)

Các hành vi ở mục 3–7a ghi theo phương án A, đã chốt khi PO nghiệm thu.

## 1. Yêu cầu của PO (ghi nguyên nội dung, 2026-11-29)

PO đã phê duyệt hai yêu cầu bổ sung, thực hiện hoàn chỉnh trước khi tiếp tục các nhóm chức năng còn lại của FE-05:

- **UI-01:** bổ sung Hero Eyebrow và Hero Slogan theo mockup trang chủ đã duyệt (`PMS-0034-homepage-approved.png`).
- **UI-02:** hỗ trợ đa ngôn ngữ VI/EN cho nội dung động của website lấy từ PMS.

**Repository:** PMS Backend và Admin (`hotel`, branch `develop-v2`); Hotel Website (`hotel-website`, branch `develop`). Kiểm tra working tree cả hai, bảo toàn thay đổi của task trước.

### 1.1 UI-01

- PMS: thêm hai trường vào Website Content; nhập, sửa, lưu nháp, preview, publish theo cơ chế hiện tại; tùy chọn; có VI và EN; migration, validation, publication snapshot, hợp đồng API; không mất dữ liệu.
- Website: hiện đúng vị trí và tỷ lệ theo mockup; thiếu dữ liệu thì ẩn, không để khoảng trống bất hợp lý; không hardcode nội dung khách sạn.
- Chữ Slogan: giữ phong cách viết tay như mockup, tự nhiên, mềm mại, thanh thoát; tham khảo Caveat, Dancing Script, Allura hoặc phông hợp hơn, chọn theo độ tương đồng trực quan; đủ dấu tiếng Việt và tiếng Anh; giấy phép phù hợp, lưu cục bộ kèm license; trắng kem, nghiêng tự nhiên, gạch chân trang trí; kiểm tương phản và responsive. **Slogan là ngoại lệ duy nhất** của quy tắc phông Reddit Sans.

### 1.2 UI-02

- Phạm vi: Hero Eyebrow, Title, Tagline, Slogan, CTA Label; Highlights; About; tên và mô tả loại phòng; nội dung giới thiệu khách sạn; Privacy; Terms; phần chữ hiển thị của Cancellation Policy (không đổi quy tắc nghiệp vụ). Rà soát các trường văn bản công khai khác. Không dịch tự động tên thương hiệu, địa chỉ, điện thoại, email, URL, mã định danh, dữ liệu nghiệp vụ.
- Backend: cơ chế VI/EN đơn giản, dễ bảo trì, không dựng translation framework; giữ dữ liệu; không bắt khách sạn nhập lại; giữ validation, authorization, audit, publication; nháp không lộ qua Public API; đổi bản dịch phản ánh đúng qua phiên bản xuất bản, `ETag`, cache.
- Admin: nhập VI/EN rõ ràng (ưu tiên tab hoặc bộ chọn ngôn ngữ), báo bản dịch còn thiếu, không tự ghi đè, giữ phong cách PMS Admin, không dịch bằng AI hay dịch vụ ngoài.
- API: phương án mở rộng Public API theo locale; tương thích consumer hiện tại; đồng bộ schema, fixture, kiểu sinh, contract test ở hai repo; không nới validator; cache và `ETag` không trả nhầm VI/EN; không tăng số request PMS không cần thiết.
- Website: VI hiện nội dung VI, EN hiện nội dung EN; đổi ngôn ngữ cập nhật cả nhãn và nội dung, tái dùng điều hướng client-side của nhóm GN, không tải lại tài liệu; không hardcode bản dịch; phần xử lý đa ngôn ngữ dùng chung cho FE-05 và sau đó.
- Fallback đề xuất: thiếu EN thì dùng nội dung gốc; không hiện `undefined`, `null`, khóa dịch; không tạo bản dịch giả; nội dung pháp lý chưa dịch phải nói rõ, không để khách hiểu là có bản tiếng Anh chính thức. **Xác nhận fallback ở M0 trước khi triển khai.**

### 1.3 Quy trình, tài liệu, giới hạn

- Tuần tự M0 → M4, một phiên ghi mã tại một thời điểm. Không có quyết định quan trọng cần PO thì làm tiếp; có blocker thì dừng và gom câu hỏi một lần. Bàn giao cuối: kết quả, localhost, kiểm thử, hạn chế.
- Bộ đặc tả 6 tệp; cập nhật lộ trình và ghi phụ thuộc của FE-05. **Sau khi PO nghiệm thu** mới cập nhật design baseline, ADR và skill `build-template`.
- Giữ nguyên Homepage đã nghiệm thu ngoài hai thành phần Hero; giữ gradient header 14%, lớp tối trên Hero và mép ảnh nguyên bản; không sửa mockup đã duyệt; không đổi nghiệp vụ đặt phòng, thanh toán, tồn phòng, chính sách hủy; không dịch tự động; không gọi PMS production; không lưu ảnh chụp hay bằng chứng; không commit, push, PR khi chưa được yêu cầu; không tiếp tục nhóm chức năng FE-05 khi task này chưa xong.

### 1.4 UI-03 — Khôi phục khối About và tiện ích khách sạn (bổ sung 2026-11-29)

PO: khối "MORE THAN A STAY — Simple Pleasures, Meaningful Moments" trên trang chủ chưa đúng mockup (tiêu đề bên trái nhưng đoạn giới thiệu và CTA bên phải; thiếu toàn bộ tiện ích).

- **Trái:** eyebrow, heading, đoạn giới thiệu ngay dưới heading, CTA "Explore Our Story" ngay dưới đoạn. **Phải:** tiện ích khách sạn, lưới 3 × 2 trên desktop, mỗi mục có icon, tên, mô tả ngắn; responsive tablet và mobile.
- Sáu tiện ích trên mockup (Beach Nearby, Motorbike Rental, Free Wi-Fi, Breakfast, Garden Area, Electric Cart) chỉ là dữ liệu tham chiếu, **không hardcode** thành mặc định. Icon nét đơn sắc tương đồng mockup, không emoji. Giữ ảnh cọ, gradient ngang, bảng màu, Reddit Sans; không làm mờ mép ảnh, không đổi section khác ngoài UI-01…UI-03.
- PMS: tiện ích **cấp khách sạn**, khác tiện nghi phòng; rà mã trước, tái dùng khi phù hợp, không trùng chức năng. Quản trị: icon từ danh sách hỗ trợ, tên VI/EN, mô tả ngắn VI/EN, thứ tự, trạng thái hiển thị; dùng chung đa ngôn ngữ, nháp, preview, publish, validation, audit; Public API chỉ trả dữ liệu đã publish.
- Trang chủ hiện **tối đa 6** mục theo thứ tự cấu hình; không bắt buộc đủ 6; không có mục nào thì ẩn lưới, bố cục phù hợp, không dữ liệu giả. Phân tích tái dùng cho trang About (FE-05).
- API: hợp đồng và kiểu sinh, tương thích ngược, phiên bản xuất bản, `ETag`, cache; ưu tiên `website-content`, không thêm request; không ảnh hưởng đặt phòng, tồn phòng, thanh toán, tiện nghi phòng.
- Nghiệm thu: bố cục tương đồng mockup; heading, mô tả, CTA cùng khối trái; lưới 3 × 2 bên phải khi đủ 6; đổi VI/EN đúng; sửa ở Admin hiện đúng sau publish; không hardcode; kiểm 0, 1, 3, 6 và hơn 6 mục; không tràn trên mobile, tablet; không regression.
- Thực hiện: ghi ngay vào bộ đặc tả, tích hợp vào M0–M4, giữ công việc UI-01, UI-02; một phiên ghi mã; không commit, push, PR; chỉ hỏi PO khi có quyết định quan trọng chưa xác định.

## 2. Hiện trạng (đọc mã và dữ liệu cục bộ, 2026-11-29)

| Điểm | Hiện trạng |
| --- | --- |
| Hero | Có tiêu đề (`heroTitle`) và mô tả (`site-config.tagline`). Không có trường eyebrow, slogan. `HeroBanner` của website đã nhận `eyebrow` nhưng trang chủ không truyền |
| Ngôn ngữ | Chỉ nhãn giao diện được dịch. PMS lưu một bộ nội dung; Public API không nhận locale |
| Dữ liệu cục bộ | Nội dung xuất bản (v3) viết bằng **tiếng Việt**; tên loại phòng bằng **tiếng Anh** (`Single Room`…); Privacy, Terms, giờ lễ tân trống; chính sách hủy v2 tiếng Việt |
| Loại phòng | Tên và mô tả đọc **sống**, không thuộc snapshot xuất bản (quyết định PO 2026-11-15) |
| Chính sách hủy | Revision **bất biến** (trigger chặn sửa, xóa), phải kích hoạt; quote và đặt phòng ràng buộc theo revision |
| Preview | Chỉ có API (`/website-content/preview` với token). **Không có màn xem trước** ở PMS Admin hay website |
| Khối About (UI-03) | `StorySection` đã đặt đúng khi **có** tiện ích; danh sách luôn rỗng nên rơi vào bố cục dự phòng V4-02 (đoạn và nút ở cột phải). `AmenityGrid` có sẵn, một icon chung |
| Tiện ích khách sạn | **Chưa có** model ở PMS. `RoomTypeAmenity` là danh mục khóa cố định của loại phòng (`WIFI`, `AIR_CONDITIONING`), không có chữ nhập, thứ tự hay xuất bản |

## 3. Phạm vi

**Trong phạm vi:** hai trường Hero; tiện ích khách sạn và bố cục khối About (UI-03); bản tiếng Anh cho các trường ở mục 5; nhập liệu VI/EN ở Website Settings, Loại phòng → Website, Chính sách hủy; tham số `locale` cho các đọc công khai về nội dung; website hiển thị theo locale; phần dùng chung cho fallback.

**Ngoài phạm vi:** dịch tự động; ngôn ngữ thứ ba; dịch email (mẫu email đã theo ngôn ngữ riêng từ BE-15B); màn xem trước mới; locale cho quote, kết quả đặt phòng, Manage Booking (FE-06…FE-08, [ML-Q05](06-reconciliation-and-open-questions.md#2-bảng-quyết-định)); trang chính sách và các trang còn lại của FE-05; chính sách đặt cọc; alt text ảnh phòng.

## 4. Hero Eyebrow và Hero Slogan

| Thuộc tính | Hero Eyebrow | Hero Slogan |
| --- | --- | --- |
| Bắt buộc | Không (không đổi điều kiện xuất bản) | Không |
| Nội dung | Văn bản thuần, một dòng | Văn bản thuần, tối đa 2 dòng (xuống dòng do người nhập) |
| Giới hạn (ML-D1) | 50 ký tự | 60 ký tự |
| Ngôn ngữ | VI và EN | VI và EN |
| Thuộc | Bản nháp và snapshot xuất bản | Bản nháp và snapshot xuất bản |
| Website | Chữ nhỏ in hoa giãn chữ, trên tiêu đề | Chữ viết tay trắng kem, nghiêng nhẹ, gạch chân trang trí, dưới mô tả |
| Trống | Không dựng phần tử | Không dựng phần tử và gạch chân |

Gạch chân là trang trí, trình đọc màn hình bỏ qua. Chữ Slogan là văn bản thật, không phải ảnh.

## 5. Rà soát trường văn bản công khai

| Trường (Public API) | Dịch | Lý do |
| --- | --- | --- |
| `content.heroEyebrow`, `content.heroSlogan` (mới) | Có | UI-01 |
| `content.heroTitle`, `heroCtaLabel`, `tagline`, `aboutText`, `highlights[]`; `site-config.tagline` | Có | Yêu cầu PO. `heroCtaLabel` chưa được website hiển thị |
| `content.privacyText`, `termsText` | Có, fallback pháp lý | Yêu cầu PO |
| `content.receptionHours` | Có | Chữ hiển thị cho khách (trang Contact) |
| `roomType.name`, `roomTypes[].name` | Có (ML-Q03) | Yêu cầu PO |
| `roomType.description` | Có | Yêu cầu PO |
| `cancellationPolicy.text` (`site-config`) | Có, fallback pháp lý (ML-Q02) | Yêu cầu PO; điều kiện phí, hạn không đổi |
| `quote.cancellationPolicy.text`, `manage-detail.cancellation.policyText`, `manage-detail.rooms[].roomTypeName` | Chưa | Màn chưa có (FE-06…FE-08); dữ liệu giao dịch (ML-Q05) |
| `quote.deposit.text` (chính sách cọc) | Chưa | Ngoài danh sách PO; chỉ dùng ở FE-07, PAY-F1 (ML-Q05) |
| `image.altText` (ảnh phòng) | Chưa | Ngoài danh sách PO; backlog (ML-Q05) |
| `hotelName`, `contact.*`, `mapUrl`, `displayDomain`, `slug`, `roomTypeCode`, khóa tiện nghi, tiền, ngày, thông tin ngân hàng, mã tham chiếu, tên khách | Không | Thương hiệu, liên hệ, định danh, dữ liệu nghiệp vụ. Tên tiện nghi do website dịch từ khóa |
| Chú thích ảnh Gallery (cấu hình instance) | Đã có hai ngôn ngữ | Không đổi |

"Nội dung giới thiệu khách sạn" trong yêu cầu là `aboutText` và `tagline`.

## 6. Ngôn ngữ và fallback (đề xuất, ML-Q01)

1. **Nội dung hiện có được coi là bản tiếng Việt** (bản gốc). Migration không chuyển hay sửa dữ liệu; mọi trường tiếng Anh mới để trống. Khách sạn đang nhập tiếng Anh ở trường hiện có thì tự chuyển sang tab English.
2. `vi`: luôn dùng bản gốc. Riêng tên loại phòng: tên website tiếng Việt nếu có, không thì tên trong PMS.
3. `en`: dùng bản tiếng Anh; trống thì dùng **bản gốc, theo từng trường**. Điểm nổi bật fallback theo từng mục. Tên loại phòng: tên website tiếng Anh, không thì tên trong PMS.
4. Trường gốc trống: không hiển thị, kể cả khi quy tắc khác. Trường chỉ có tiếng Anh: hiện ở `en`, ẩn ở `vi`.
5. Nội dung thường dùng fallback: hiển thị bản gốc, không chú thích cho khách; gắn thuộc tính ngôn ngữ `vi` cho đúng trình đọc màn hình.
6. **Nội dung pháp lý** (Privacy, Terms, chính sách hủy) dùng fallback: hiển thị bản gốc **kèm thông báo rõ** "An English version is not available yet. The original text is shown below." Không dựng tiêu đề hay lời văn nào khiến bản gốc trông như bản dịch.
7. Không hiện `undefined`, `null`, khóa dịch; không tạo hay đoán bản dịch.

## 7. Nhập liệu, xuất bản, quyền

- Website Settings: tiếng Việt và tiếng Anh lưu cùng một bản nháp, xuất bản cùng một phiên bản. Sửa bản tiếng Anh không công khai cho tới khi Publish.
- Loại phòng: bản dịch công khai theo đúng quy tắc hiện hành của mô tả (đọc sống khi loại phòng đủ điều kiện); không thêm khái niệm nháp.
- Chính sách hủy: bản tiếng Anh thuộc revision, nhập khi tạo revision, không sửa sau; áp dụng khi kích hoạt (ML-Q02).
- Quyền, audit, chống trùng thao tác, khóa lạc quan: như hiện hành. Không thêm quyền.
- Điều kiện xuất bản không đổi: vẫn cần tiêu đề **tiếng Việt**; tiếng Anh không bao giờ bắt buộc.

## 7a. Tiện ích khách sạn và khối About (UI-03)

| Thuộc tính | Quy tắc |
| --- | --- |
| Thuộc | Website Content: bản nháp và snapshot xuất bản, xuất bản cùng phiên bản với nội dung khác |
| Số lượng | 0–12 mục cấu hình (ML-D4); website trang chủ lấy **6 mục hiển thị đầu** theo thứ tự |
| Icon | Bắt buộc, chọn từ danh sách khóa cố định (ML-D5). Website không biết khóa thì dùng icon chung |
| Tên | VI bắt buộc, ≤ 40; EN tùy chọn |
| Mô tả ngắn | Tùy chọn, ≤ 80; VI và EN |
| Thứ tự | Theo thứ tự dòng, có nút lên, xuống |
| Hiển thị | Bật hoặc tắt; mục tắt không ra Public API |
| Dòng trống | Không tên, không mô tả ở cả hai ngôn ngữ ⇒ bỏ. Có nội dung mà thiếu tên VI ⇒ lỗi |
| Fallback | Theo mục 6, từng trường |

Khối About: eyebrow, heading (chuỗi giao diện như hiện nay), `aboutText`, CTA luôn là **một khối bên trái** ở cột giữa như mockup. Lưới ở cột phải từ 1280, 3 cột; dưới 1280 lưới nằm dưới khối chữ, 3 cột (≥ 768) hoặc 2 cột. Không có tiện ích: không dựng lưới, khối chữ giữ vị trí trái (ML-D6). Không `aboutText` và không tiện ích: ẩn cả dải. Thay `V4-02` và phần "ẩn lưới vì chưa có nguồn" của `DV-23`.

**Tái dùng cho About (FE-05):** dữ liệu đi sẵn trong `website-content`, thành phần lưới dùng lại được, không thêm request. M11 không có lưới tiện ích; ba cột "The House/Design/Experience" không phải tiện ích, nên **không** tự đổ tiện ích vào đó. Việc dùng ở About quyết tại Q5-09 của FE-05.

## 8. Tiêu chí nghiệm thu

| ID | Tiêu chí |
| --- | --- |
| AC-ML-01 | Nâng cấp database giữ nguyên mọi giá trị cũ; chưa nhập gì thêm thì website VI hiển thị như trước |
| AC-ML-02 | Nhập, sửa, lưu nháp, preview (API), publish được Eyebrow và Slogan, VI và EN; nháp không lộ qua API đã xuất bản |
| AC-ML-03 | Trang chủ hiện Eyebrow và Slogan đúng vị trí, tỷ lệ theo mockup ở 1440; hợp lý ở 320, 390, 768, 1280 |
| AC-ML-04 | Thiếu một hoặc cả hai: không có phần tử rỗng; thiếu cả hai thì banner như bản đã nghiệm thu |
| AC-ML-05 | Slogan dùng phông viết tay đóng gói cục bộ, đủ dấu tiếng Việt, có license; không phần tử khác dùng phông này |
| AC-ML-06 | Chữ Eyebrow và Slogan đạt tương phản 4,5:1 trên lớp tối hiện hành; gradient header 14%, lớp tối và mép ảnh không đổi |
| AC-ML-07 | Admin nhập VI/EN ở ba màn hình, thấy số bản dịch còn thiếu, không bị ghi đè; lỗi ở tab ẩn tự mở đúng tab |
| AC-ML-08 | `en` hiển thị bản tiếng Anh cho mọi trường trong phạm vi đã nhập; đổi ngôn ngữ không tải lại tài liệu, nội dung và nhãn cùng đổi |
| AC-ML-09 | Fallback đúng mục 6; không `undefined`, `null`, khóa dịch; chữ fallback có `lang="vi"` ở trang `en` |
| AC-ML-10 | Lời gọi không có `locale` trả đúng như trước (cùng trường, cùng `ETag`) |
| AC-ML-11 | `vi` và `en` không bao giờ nhận thân hay `ETag` của nhau; sửa bản dịch và publish làm đổi `ETag` |
| AC-ML-12 | Số lời gọi PMS của mỗi lượt trang không tăng |
| AC-ML-13 | Schema, fixture, kiểu sinh, negative control và contract test của hai repo đồng bộ; schema cũ không bị nới |
| AC-ML-14 | Chính sách hủy: điều kiện, hạn, phí, kích hoạt, ràng buộc quote không đổi; văn bản đã được khách chấp nhận không đổi |
| AC-ML-15 | Regression FE-01…FE-04 và nhóm GN đạt |
| AC-ML-16 | Khối About tương đồng mockup; heading, mô tả, CTA cùng một khối bên trái ở mọi bề rộng |
| AC-ML-17 | Đủ 6 tiện ích: lưới 3 × 2 bên phải trên desktop; icon nét đơn sắc, tên, mô tả |
| AC-ML-18 | 0, 1, 3, 6 và hơn 6 mục đều đúng; hơn 6 chỉ hiện 6 mục đầu; mục tắt không tính |
| AC-ML-19 | VI/EN đổi đúng; sửa ở Admin chỉ hiện sau publish; không chữ tiện ích hardcode |
| AC-ML-20 | Không tràn ngang ở 320, 390, 768; không đổi section khác; không thêm request; tiện nghi phòng không đổi |
