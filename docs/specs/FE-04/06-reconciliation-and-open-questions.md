# FE-04 — Quyết định, đối chiếu, backlog và giới hạn

**Ngày:** 2026-11-28 · [Đặc tả](01-business-spec.md)

## 1. Quyết định PO (2026-11-28)

Nguồn: chỉ thị "FE-04 — M0 Decisions & Implementation Authorization" trong phiên làm việc ([bản chấp nhận Cổng 2](../GOV-05/09-gate-2-acceptance-record.md)).

| ID | Quyết định | Đã thực hiện |
| --- | --- | --- |
| Q4-01 | Chấp nhận responsive và trạng thái bằng chữ; không tạo mockup | [01 mục 5, 6](01-business-spec.md#6-responsive-và-trạng-thái-đặc-tả-chữ-được-duyệt-q4-01) |
| Q4-02 | "Xem chi tiết" thay giá | Có |
| Q4-03 | Mô tả từ chi tiết, một dòng | Có |
| Q4-04 | **Điều chỉnh:** không dùng điểm nổi bật dư làm tiện nghi; giữ component lưới, số mục linh hoạt; chưa có nguồn thì ẩn và dàn lại; tiện nghi PMS là backlog | Lưới `AmenityGrid` (kiểm bằng test), ẩn; đoạn giới thiệu và nút sang cột phải; 4 điểm nổi bật đầu ở dải |
| Q4-05 | Hotel Gallery từ cấu hình instance; ảnh phòng từ PMS; không gắn cứng đường dẫn; thay quy tắc cũ; PMS Gallery là backlog | [ADR 020](../../decisions/020-hotel-gallery-from-instance-config.md), `gallery.json` |
| Q4-06 | Giữ thanh tìm phòng theo mockup, chỉ trình bày, không submit hay điều hướng, nói rõ chưa khả dụng; FE-06 hoàn thiện | Có |
| Q4-07 | Giữ điều hướng theo mockup trong phát triển cục bộ; không phát hành khi thiếu trang đích; chưa kích hoạt đặt phòng | Liên kết giữ nguyên; dữ liệu trình diễn `bookingEnabled = false` |
| Q4-08 | Nội dung trung tính, không địa danh; kiểm lại bảng chữ với mockup | Mục 2 |
| Q4-09 | H1 = `heroTitle`, mô tả = `tagline`, ẩn eyebrow và chữ viết tay | Có |
| Q4-10 | Trạng thái lỗi như đề xuất; backlog 503 | Có; backlog B-3 |
| Q4-11 | Route ảnh vào FE-04; cập nhật FE-05 | Có; [lộ trình mục 17](../frontend/01-implementation-roadmap.md#17-cổng-2-và-fe-04-2026-11-28) |
| Q4-12 | Mock để kiểm giao diện, sau đó kiểm PMS cục bộ, không sửa dữ liệu | [03 mục 6, 7](03-api-integration.md#7-kiểm-tích-hợp-với-pms-cục-bộ-2026-11-28) |

## 2. Bảng chữ sau khi đối chiếu M01

Bản `en` dùng đúng chữ và kiểu viết hoa của mockup; M0 đề xuất viết hoa đầu câu, đã sửa.

| Vị trí | `vi` | `en` | So M01 |
| --- | --- | --- | --- |
| Ô tìm phòng | Ngày nhận phòng · Ngày trả phòng · Số khách · Tìm phòng | Check-in · Check-out · Guests · Search Rooms | đúng chữ |
| Gợi ý trong ô | Chọn ngày · Chọn số khách | Select date · Select guests | thay ngày và số khách mẫu |
| Trạng thái | Đặt phòng trực tuyến chưa khả dụng. | Online booking is not available yet. | thêm |
| Phòng | Phòng của chúng tôi · Chọn nơi lưu trú phù hợp · Xem tất cả phòng · Xem chi tiết | Our Rooms · Find Your Perfect Stay · View All Rooms · View details | "View details" thay giá |
| Giới thiệu | Hơn cả một kỳ nghỉ · Niềm vui giản dị, khoảnh khắc đáng nhớ · Câu chuyện của chúng tôi | More Than a Stay · Simple Pleasures, Meaningful Moments · Explore Our Story | đúng chữ |
| Ảnh | Thư viện ảnh · Một vòng tham quan · Xem thêm ảnh | Gallery · A Look Around · View More Photos | đúng chữ |
| Vị trí | Vị trí · Tìm đến chúng tôi · Chỉ đường | Our Location · Find Your Way to Us · Get Directions | thay "In the Heart of Phu Quoc" |
| Lỗi | Chưa tải được danh sách phòng. Vui lòng thử lại sau. · Trang tạm thời gián đoạn | Rooms could not be loaded. Please try again later. · This page is temporarily unavailable | thêm |

### Đối chiếu mâu thuẫn nêu ở M0

| ID | Mâu thuẫn | Kết quả |
| --- | --- | --- |
| F4-C01 | "Cache hợp lệ" ở Issue và PO-4 "không bản cũ" | Theo PO-4 |
| F4-C02 | Issue #5 "logo, favicon từ branding" | Không thuộc V2A; còn chờ PO sửa Issue |
| F4-C03 | "Trang chủ từ site config" | Dùng `site-config`, `website-content`, `room-types` |
| F4-C04, C05, C09 | Thanh tìm phòng, CTA trang FE-05, nhãn thay giá | Q4-06, Q4-07, Q4-02 |
| F4-C06 | Route ảnh giao FE-05 | Q4-11 |
| F4-C07 | "Dùng ảnh đã tạo" và nguồn ảnh | Q4-05, ADR 020 |
| F4-C08, C10 | Lưới tiện nghi, giới hạn 6 điểm nổi bật | Q4-04 |
| F4-C11 | Tài liệu lỗi thời | Lộ trình mục 17 ghi trạng thái FE-03. designs/README còn ghi `public/images/` chưa được theo dõi (thực tế đã theo dõi): chưa sửa |

## 3. Nội dung mockup chưa được hỗ trợ

| Nội dung M01 | Hiện trạng nguồn | Trên website |
| --- | --- | --- |
| Giá "From … / night" | Không có giá trong danh mục (ADR 017) | "Xem chi tiết" |
| Tiêu đề phụ, icon riêng của điểm nổi bật | `highlights[]` là chuỗi | Một icon lá |
| Tiện nghi cấp khách sạn | Không có | Ẩn (B-1) |
| Trải nghiệm, dịch vụ, địa điểm | Không có trường | Chỉ khi nằm trong `aboutText`, `highlights` |
| Câu mô tả vị trí | Không có | Ẩn |
| Eyebrow hero, chữ viết tay | Không có | Ẩn |
| Ngày và số khách mẫu | FE-06 | Chữ gợi ý |
| Logo, mạng xã hội | Không thuộc V2A | `DV-01`, `DV-02` |
| Bản dịch nội dung khách sạn | PMS một ngôn ngữ | Nguyên văn ở cả hai |

## 4. Backlog

| ID | Việc | Chủ đề xuất |
| --- | --- | --- |
| B-1 | Quản lý **Hotel Amenities** trong PMS và trường công khai tương ứng | PMS, hợp đồng |
| B-2 | Quản lý **Hotel Gallery** trong PMS (thay ADR 020) | PMS, hợp đồng |
| B-3 | Trả **HTTP 503** khi tạm gián đoạn (hiện 200 + `noindex`; crawler đến lúc gián đoạn có thể tạm bỏ trang) | FE-09, FE-11 |
| B-4 | **Chặn phát hành:** giới hạn tần suất PMS, 15–18 lời gọi mỗi lượt mở trang trên bộ đếm chung 60/phút. Đo trên PMS thật; xử lý IP khách tin cậy, tải trước liên kết, hạn mức | FE-09, FE-11 (OPS-2) |
| B-5 | Route ảnh nhận mọi `v` nguyên dương nên mỗi giá trị lạ là một lời gọi PMS | FE-09 |
| B-6 | **Chặn phát hành:** bản công bố cục bộ v1 thiếu tiêu đề trang chủ; kiểm dữ liệu công bố của từng instance | Vận hành, FE-11 |
| B-7 | Trang xem trước nội dung nháp | Chưa có chủ |
| B-8 | Đưa ảnh instance (banner, vị trí, gallery) vào bản triển khai | FE-11 |
| B-9 | **AC-F4-12 chưa đạt:** chữ header trên ảnh banner của máy cục bộ dưới 4,5:1 ở một phần điểm ảnh với gradient 14%. Nhãn ngôn ngữ: 768 thấp nhất 2,12 (2,5–4,4% điểm ảnh), 1280 4,24 (6,7–8,9%), 1440 `en` 4,27 (1,1%). "Đặt phòng của tôi" 1440 `vi`: 1,69 (1,7%). Kết quả tùy ảnh của từng instance; ước tính (chưa đo) 15% không đủ | PO gán |

### FE-04 Closeout (2026-11-29, **đã thực hiện**)

| ID | Việc | Kết quả |
| --- | --- | --- |
| CL-1 | JSON path trong log lỗi schema, không ghi giá trị | `invalidPaths` ([03 mục 4](03-api-integration.md#4-ma-trận-lỗi)) |
| CL-2 | Kiểm published content trong release checklist | [Hướng dẫn triển khai mục 2.1](../../deployment/deployment-guide.md#21-cổng-kiểm-bắt-buộc-trước-phát-hành): schema canonical, `heroTitle`, `bookingEnabled`, giới hạn tần suất |
| — | Điểm nổi bật căn hàng; hover thẻ phòng | [01 S3, S4](01-business-spec.md#5-từng-section) |

**Ghi nhận trạng thái PMS cục bộ (2026-11-29):** `bookingEnabled = true` (bản v3) trong khi luồng đặt phòng chưa hoàn thành, nên header hiện "Đặt phòng" dẫn tới trang chưa dựng. PO xử lý cấu hình qua PMS Admin; Claude không đổi.

**B-4 giữ nguyên là chặn phát hành production:** xử lý ở FE-09, kiểm chứng ở FE-11.

### Quyết định sau Closeout (2026-11-29)

| Quyết định PO | Kết quả |
| --- | --- |
| Một phông theo thanh menu, không serif | [ADR 021](../../decisions/021-single-menu-font.md); baseline và skill `build-template` đã cập nhật |
| AC-F4-12: gradient cục bộ, không tối cả banner | [02 mục 4](02-technical-design.md#4-trình-bày) |
| Làm mềm mép ảnh giữa các mục: thử hai mức, rồi **không dùng** | Đã khôi phục mép ảnh và nền khối vị trí |
| Header: bỏ gradient sáng 50%, rồi chọn **phương án B** gradient nhẹ 10–15% | Giữ 14%, không tăng ([ADR 022](../../decisions/022-homepage-banner-header-and-overlay.md)) |
| Final Closeout: làm mượt ranh giới lớp tối; xử lý tiêu đề, mô tả dài; header chưa đạt AA vào backlog | ADR 022; B-9 |

## 5. Sai khác so với M01

PO chấp nhận kết quả giao diện tổng thể ngày 2026-11-29 sau Independent Visual Review trên PMS cục bộ (v3, `vi` và `en`, 320–1440), chỉ yêu cầu hai chỉnh sửa ở Closeout. V4-03 nay căn theo mép trên thay vì giữa. V4-09 phụ thuộc dữ liệu: với `bookingEnabled = true` header hiện "Đặt phòng".

Phần đã quyết ở Q4 và `DV-01`…`DV-25` không lặp lại làm câu hỏi; dưới đây là hình thức cụ thể do triển khai chọn hoặc phát sinh.

| # | Sai khác | Lý do |
| --- | --- | --- |
| V4-01 | Thanh tìm phòng cao 108 (M01: 89), thêm dòng trạng thái; nút xám thay vì xanh | Q4-06; kiểu vô hiệu của design system |
| V4-02 | Khi không có tiện nghi: đoạn giới thiệu và nút ở cột phải, tiêu đề ở cột giữa | Q4-04, tránh khoảng trống |
| V4-03 | Dải điểm nổi bật không dòng phụ, căn giữa theo chiều dọc | `DV-22` |
| V4-04 | Thẻ phòng mép 72 thay vì ≈ 82, rộng và cao hơn vài px; 768–1279 hai cột nên phòng thứ ba đứng một mình | Container chung FE-03 (V-03); đặc tả responsive |
| V4-05 | Bốn ảnh gallery chia đều (M01 lệch tới ≈ 7%); cao hơn 7 px; ảnh 4 là ảnh gần nhất | Đã nêu ở M0 |
| V4-06 | Nền cọ khớp gần đúng: cụm lá dưới bên trái khác M01 | Ảnh tái tạo |
| V4-07 | Tiêu đề dài dùng cỡ nhỏ hơn mockup | Q4-09 |
| V4-08 | Eyebrow đậm hơn ở khối giới thiệu và vị trí | Tương phản 4,5:1 |
| V4-09 | Header hiện "Liên hệ đặt phòng", "Đặt phòng của tôi"; footer có chính sách | Dữ liệu `bookingEnabled = false`; `DV-04`, `DV-05`, `DV-15` |
| V4-10 | Dưới 1280, thanh tìm phòng nằm trong banner dưới chữ, che phần lớn ảnh ở 320–390 | Đặc tả responsive |

## 6. Giới hạn và rủi ro khác

- **Chữ header trên ảnh** chưa đạt AA ở một số mục: [B-9](#4-backlog). Không ghi là đạt.
- **Dưới 1280,** giữa header và tiêu đề chỉ khoảng 20 px nên vùng chuyển của lớp tối ngắn hơn desktop và còn nhận thấy được trên mảng trời sáng.
- Menu và CTA tới trang FE-05…FE-08 hiện "không tìm thấy". Không phát hành trước khi có trang đích.
- Ảnh phòng vừa ngừng công bố còn trong cache bất biến tới khi hết hạn.
- `/` và `/en` cùng nội dung PMS một ngôn ngữ.
- Chạy `next start --hostname 127.0.0.1` làm `/` chuyển hướng `307` về chính nó (vòng lặp); `--hostname localhost` và mặc định thì đúng. Chưa kiểm hành vi này có từ trước FE-04 hay không (logic `proxy.ts` không đổi). FE-11 phải kiểm cách gắn địa chỉ sau Caddy.
- Ảnh banner dưới 2400 px; quyền ảnh AI và ảnh đúng khách sạn cần PO xác nhận trước production.

## 7. Văn bản đề xuất cho Issue #5 (PO sửa, Claude không sửa)

- Phụ thuộc thêm "Cổng 2 của GOV-05".
- Thay "trang chủ từ site config" bằng "từ `site-config`, `website-content`, `room-types`; gallery từ cấu hình instance".
- Bỏ "favicon và logo từ branding"; ghi "favicon cọ của template, tên khách sạn bằng chữ".
- Thay "nội dung công bố đã cache hợp lệ" bằng "chỉ bản được PMS xác nhận `304`; ngược lại tạm gián đoạn".
- Thêm "route ảnh phòng cùng origin" và "thanh tìm phòng chỉ trình bày, nghiệp vụ thuộc FE-06".
- Thêm tiêu chí AC-F4-01…15.
