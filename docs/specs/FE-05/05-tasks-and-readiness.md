# FE-05 — Nhóm triển khai, độ sẵn sàng và hồ sơ Design Gate 3

**Ngày:** 2026-11-29 · **Trạng thái:** M0 xong, **dừng chờ PO** cho G0…G7. Nhóm **GN đã triển khai** theo chỉ thị cùng ngày, chờ review · Chưa stage, commit, push; chưa sửa GitHub.
**Cập nhật 2026-11-30 (hiện hành):** đủ 9 trang đã triển khai; Policies **PO ACCEPTED / COMPLETED** ([mục 17](#17-nghiệm-thu-chính-sách-và-tổng-kết-fe-05-2026-11-30)). **Design Gate 3 ACCEPTED**, nghiệm thu giao diện 9 trang: [GOV-05/10](../GOV-05/10-gate-3-acceptance-record.md). Tổng kết, tiêu chí, backlog, điều kiện đóng Issue: [10](10-final-report.md). Issue #6 chưa đóng. Các mục dưới ghi lịch sử theo thời điểm.

> **Phụ thuộc bổ sung (2026-11-29):** các nhóm G0…G7 **tạm dừng** cho tới khi [UI-01, UI-02, UI-03](../UI-01-02/05-tasks-and-readiness.md#3-phụ-thuộc-của-fe-05) được nghiệm thu. Sau đó FE-05 đọc nội dung theo locale, dùng `features/localization` và khối báo pháp lý; xét lại rủi ro "nội dung một ngôn ngữ" và Q5-09 (tiện ích khách sạn đã có nguồn).

## 1. Độ sẵn sàng: **READY WITH CONDITIONS**

| Hạng mục | Kết quả |
| --- | --- |
| API, hợp đồng, PMS | **Đủ.** Không cần thay đổi backend cho phạm vi đề xuất ([03](03-api-integration.md)) |
| Nền frontend | FE-01…FE-04 đã có; route ảnh dùng lại; banner của 5 trang đã dựng ở FE-03 |
| Mockup | M03, M10…M13 có; M02 làm chuẩn hàng phòng; **danh mục và 3 trang chính sách không có** |
| Working tree | Sạch ở `734abea` ("front 04", chủ repo commit 11:10 ngày 2026-11-29, trong phiên soạn M0); khớp `origin/develop` khi kiểm. Thay đổi của M0: chỉ 6 tệp mới trong `docs/specs/FE-05/`, chưa stage |
| FE-04 | PO chấp nhận kèm hạn chế đã ghi; bỏ qua Codex review độc lập ở thời điểm này (chỉ thị M0). AC-F4-12 và B-4 vẫn mở |

### Điều kiện trước khi triển khai

| # | Điều kiện | Chủ | Chặn |
| --- | --- | --- | --- |
| C-1 | Trả lời [bảng câu hỏi](06-reconciliation-and-open-questions.md#3-câu-hỏi-cần-po-quyết-định) và ghi bản chấp nhận Cổng 3 (ADR 019 R-1, R-3) | PO | Mọi nhóm UI |
| C-2 | Chỉ thị triển khai riêng (toàn bộ hoặc theo nhóm) | PO | G1 trở đi |
| C-3 | Dữ liệu PMS cục bộ và ảnh instance để kiểm ([03 mục 7](03-api-integration.md#7-dữ-liệu-cần-có-để-kiểm-tích-hợp)) | Nhân viên, PO | Chỉ phần kiểm tích hợp ở G7 |

Không chặn triển khai nhưng **chặn phát hành**: giới hạn tần suất PMS (OPS-2, FE-04 B-4); quyền dùng ảnh; `bookingEnabled = false` tới khi có FE-07.

## 2. Nhóm triển khai tuần tự

Thứ tự: **G0 → G1 → G2 → G3 → G4 → G5 → G6 → G7**. **GN** (điều hướng, bổ sung 2026-11-29) không phụ thuộc mockup; đề xuất làm trước G1, có thể trước G0 nếu PO chỉ thị (Q5-20). Một phiên sửa repo tại một thời điểm. Mỗi nhóm kết thúc với `lint`, `typecheck`, `test` đạt.

| Nhóm | Nội dung | Phụ thuộc | Câu hỏi quyết định | Tiêu chí hoàn thành |
| --- | --- | --- | --- | --- |
| **G0** Cổng 3 | PO quyết, ghi bản chấp nhận; cập nhật đặc tả theo quyết định | M0 | tất cả | Bản chấp nhận có đủ trường ở mục 4; đặc tả khớp quyết định |
| **GN** Điều hướng — **đã triển khai 2026-11-29** ([02 mục 11.9](02-technical-design.md#119-triển-khai-nhóm-gn-2026-11-29)) | N-1…N-6 ở [02 mục 11.7](02-technical-design.md#117-thiết-kế-điều-hướng-po-duyệt-2026-11-29), N-5 cho trang chủ (Q5-19); cập nhật [quy tắc frontend](../../coding-rules/frontend.md) và [FE-04/03 mục 5](../FE-04/03-api-integration.md#5-ngân-sách-lời-gọi-và-giới-hạn-tần-suất) | Chỉ thị triển khai | Q5-17…Q5-20 | AC-F5-18…21 trên các trang đã có; test FE-04 đạt; hình thức không đổi |
| **G1** Nền chung | `features/rooms` view model (trang chủ dùng chung); `contact-links`; chuyển `SearchBar`, `SectionHeading`, `CONTAINER`, khối gián đoạn ra dùng chung; hợp đồng template; bậc cỡ tiêu đề banner; mock trình diễn mở rộng | G0 | Q5-15, 16 | Trang chủ không đổi hành vi, hình thức; test FE-04 đạt; header, footer không đổi hình thức (AC-F5-16) |
| **G2** Danh mục | `/rooms`, hàng phòng, rỗng, lỗi, khung chờ, metadata | G1 | Q5-02, 03, 04, 05, 14 | AC-F5-02, 04, 05, 07 (phần P1), 11, 13 |
| **G3** Chi tiết | `/rooms/{slug}`, 404, gallery, tab, khối kỳ lưu trú, phòng khác | G1 (view model phòng) | Q5-03, 05, 06 | AC-F5-03…07, 11, 13, 14 |
| **G4** Gallery | manifest danh mục, `/gallery`, chip, lưới | G1 | Q5-07, 08, 14 | AC-F5-08, 13, 14 |
| **G5** About, Location, Contact | slot ảnh mới; ba trang | G1 (view model phòng cho cover ở About) | Q5-09…12, 14 | AC-F5-09, 11, 13, 14 |
| **G6** Chính sách | mẫu văn bản, ba trang | G1 | Q5-13, 14 | AC-F5-10, 11, 13, 14 |
| **G7** Closeout | sitemap, SEO toàn bộ; regression; đo lời gọi; kiểm lại AC-F5-18…21 và N-5 trên đủ chín trang; so mockup, tương phản; kiểm PMS cục bộ chỉ đọc; tài liệu (designs/README, ADR 020 nếu đổi, kiến trúc, lộ trình, hướng dẫn triển khai); `/review-frontend`; localhost; bàn giao | G2…G6 | — | AC-F5-01, 12, 14…21 |

Nếu PO duyệt từng phần: nhóm nào chưa được quyết thì hoãn riêng nhóm đó và làm nhóm kế tiếp. G2…G6 chỉ phụ thuộc kỹ thuật vào G1, nên ví dụ G3 không phải chờ quyết định bố cục danh mục.

## 3. Ước lượng

Cỡ `L` theo Issue. Phần lớn nhất: G3. Rủi ro chính: ngân sách lời gọi PMS, tương phản banner trên ảnh thật, dữ liệu PMS cục bộ chưa đủ.

## 4. Hồ sơ Design Gate 3

Theo [ADR 019](../../decisions/019-website-visual-baseline-and-staged-mockup-gates.md), hồ sơ cổng gồm ảnh chuẩn, đặc tả chữ cho phần không có ảnh và danh sách sai khác được duyệt.

### Ảnh chuẩn

SHA-256 tính 2026-11-29, trùng [GOV-05/01 mục 5](../GOV-05/01-mockup-inventory.md#5-định-danh-tệp-để-gắn-phê-duyệt-với-đúng-phiên-bản). Không tệp nào bị sửa.

| Mã | Tệp (`docs/designs/mockups/`, tiền tố `PMS-0034-`) | Dùng cho | SHA-256 |
| --- | --- | --- | --- |
| M02 | `room-search-approved.png` | hàng phòng, banner danh mục (màn tìm phòng thuộc Cổng 4) | `6398465246cedc91f786ac508925a275fa3d25e59a2f36c1f39bf23dbed5c842` |
| M03 | `room-detail-approved.png` | P2 | `7e8583492956fd86c0ddf89b82b8b12ce040f64f21ad6944c88cfc619de5645f` |
| M10 | `gallery-approved.png` | P3 | `e3cb54fff7f6a053b4eb1b4cf461a06e8774c4704f871b15beee605cdd6d697e` |
| M11 | `about-approved.png` | P4 | `4f2a4aee3bb78cfa045ebe2a2486c425384f11a1f2543ff07016a7577034b2bf` |
| M12 | `location-approved.png` | P5 | `c56b27e0d62029aa6bdbc4d97848d64d2c02bfa7f88ee26f6144bd64cd7d78bd` |
| M13 | `contact-approved.png` | P6 | `3f54d57f3253dc397e1f78a46a31fb745f6ae46508755497a118f846b252bbb2` |

### Thành phần hồ sơ

| Thành phần | Nơi |
| --- | --- |
| Đặc tả chữ: màn không có mockup (P1, P7–P9), trạng thái, responsive | [01 mục 6, 7, 8](01-business-spec.md#6-từng-trang) |
| Chuỗi giao diện đề xuất | [01 mục 10](01-business-spec.md#10-chuỗi-giao-diện-đề-xuất-q5-15) |
| Sổ sai khác chờ duyệt | [06 mục 2](06-reconciliation-and-open-questions.md#2-sổ-sai-khác-chờ-duyệt) |
| Quyết định cần có | [06 mục 3](06-reconciliation-and-open-questions.md#3-câu-hỏi-cần-po-quyết-định) |
| Tiêu chí nghiệm thu | [01 mục 11](01-business-spec.md#11-tiêu-chí-nghiệm-thu) |

### Bản chấp nhận

**Đã ghi ngày 2026-11-30:** [GOV-05/10](../GOV-05/10-gate-3-acceptance-record.md). Bảng trống dưới đây là mẫu lúc M0.

| Trường | Giá trị |
| --- | --- |
| Cổng | 3 (FE-05, `hotel-website#6`) |
| Người duyệt, ngày | _chưa có_ |
| Chỉ thị nguyên văn | _chưa có_ |
| Quyết định Q5-01…Q5-20 | _chưa có_ |
| Sai khác được duyệt (V5-xx, DV-xx) | _chưa có_ |
| SHA-256 hoặc commit của 01 và 06 tại lúc duyệt | _lấy khi duyệt, sau khi cập nhật theo quyết định_ |
| Chỉ thị triển khai | _chưa có_ |

Q5-17…Q5-20 đã được PO duyệt riêng cho nhóm GN ([06 mục 3](06-reconciliation-and-open-questions.md#3-câu-hỏi-cần-po-quyết-định)); đó **không** phải chấp nhận Cổng 3.

Khi PO duyệt, bản chấp nhận chính thức ghi ở `docs/specs/GOV-05/` như cổng 1 và 2; M0 chỉ chuẩn bị hồ sơ trong thư mục FE-05.

## 5. Bàn giao (khi triển khai xong, cho Codex)

Ghi: phạm vi và AC-F5-01…21; base `734abea` và diff local; tệp chính; lệnh và kết quả; màn hình, trạng thái, viewport, browser đã xem; hợp đồng đã đối chiếu, phần nào chỉ kiểm bằng mock.

## 6. Nhóm Rooms (2026-11-29)

**Chỉ thị PO:** UI-01…UI-03 đã nghiệm thu, nhóm GN được chấp nhận, tiếp tục FE-05, chỉ hai màn Rooms Catalog (P1) và Room Detail (P2). Đây không phải bản chấp nhận Cổng 3 cho các trang còn lại (G4…G6 chưa bắt đầu).

| Câu hỏi | Áp dụng | Nguồn |
| --- | --- | --- |
| Q5-01, Q5-02 | Danh mục không có mockup riêng: banner và thanh tìm phòng theo M02, **thẻ phòng của trang chủ** (lưới 3 / 2 / 1 cột), thay "hàng ngang" của [01 mục 6](01-business-spec.md#p1--danh-mục-phòng-rooms-không-có-mockup-riêng-q5-01-q5-02) | Chỉ thị PO |
| Q5-03 | **A**: giữ thanh tìm phòng và khối "Check Your Stay", vô hiệu, kèm "Liên hệ khách sạn" | PO trả lời 2026-11-29 |
| Q5-05 | Không giá, m², giường, hướng nhìn; chỉ Wi-Fi, Điều hòa | Chỉ thị PO (không tự tạo giá) |
| Q5-06, Q5-14, Q5-15 | Theo phương án A, **chờ PO xác nhận khi nghiệm thu** | Đề xuất M0 |

**Khác đặc tả M0:** không dựng lá cọ trang trí góc trái của M02 (ảnh nền đặc, ở bố cục lưới sẽ lộ mép sau thẻ); thẻ danh mục thêm hàng tiện nghi; sitemap thêm `/rooms` và từng phòng (một lời gọi `room-types`).

**Kết quả và việc còn mở:** [04 mục 7](04-test-plan.md#7-kết-quả-nhóm-rooms-2026-11-29).

## 7. Hoàn thiện Room Detail theo phản hồi PO (2026-11-29)

**Chỉ thị PO:** bổ sung thông tin loại phòng (PMS và website), tinh chỉnh theo M03, nhập dữ liệu cho bốn loại phòng trên PMS cục bộ. Thay đối với đặc tả M0 và mục 6: Q5-05 (diện tích, giường, hướng nhìn, thêm tiện nghi nay **có nguồn**; vẫn không giá) và Q5-06 (hai mô tả riêng, tab không lặp mô tả ngắn).

| Hạng mục | Nội dung |
| --- | --- |
| PMS | `V100`: `room_type` thêm `detail_description(_en)`, `area_sqm`, `bed_type(_en)`, `room_view(_en)`; nhập ở tab Website của loại phòng; danh mục tiện nghi 11 khóa; hợp đồng PMS-0034 mục 3.5. `description` hiện có là mô tả ngắn |
| Website | Đọc trường mới (tùy chọn trong schema); lưới cạnh gallery tối đa 6 ô, hướng nhìn chiếm một ô khi còn chỗ; đường phân cách dưới header đặc; khối đặt và thẻ phòng khác viền nhẹ, bỏ bóng; ảnh nhỏ chia đều khi 3–5 ảnh |
| Phát hành | **Website trước, PMS sau** (website cũ từ chối thuộc tính lạ) |
| Dữ liệu PMS cục bộ | Mô tả VI/EN, diện tích, giường, hướng nhìn và tiện nghi thêm là **dữ liệu demo** PO đã chọn dùng để nghiệm thu; không phải số liệu thật của khách sạn |

## 8. Nghiệm thu Rooms, nhóm Gallery (2026-11-29)

**PO đã nghiệm thu Rooms Catalog và Room Detail: ACCEPTED** (gồm mục 6, 7 và sửa thanh cuộn của tab). Các chỗ "chờ PO nghiệm thu" ở mục 6 coi như đã đóng.

**Gallery** (`/gallery`, `/en/gallery`) theo M10, đã triển khai, chờ PO nghiệm thu.

| Câu hỏi | Áp dụng | Nguồn |
| --- | --- | --- |
| Q5-07 | Chip theo danh mục của `gallery.json`; ba ảnh phòng đã chuẩn bị nằm trong Hotel Gallery của instance ([ADR 025](../../decisions/025-gallery-categories-and-room-photos.md)) | PO trả lời 2026-11-29 |
| Q5-08 | Không làm trình xem ảnh lớn | Chỉ thị "không bổ sung chức năng ngoài phạm vi" |
| Q5-14, Q5-15 | Theo phương án A: thư viện rỗng vẫn mở, `noindex`; chuỗi theo [01 mục 10](01-business-spec.md#10-chuỗi-giao-diện-đề-xuất-q5-15) | Đề xuất M0, chờ PO xác nhận khi nghiệm thu |

Cấu hình instance cục bộ (không commit): `gallery.json` thêm sáu danh mục, 12 ảnh theo thứ tự M10 và danh sách `home` giữ đúng bốn ảnh trang chủ đang dùng; ảnh nối bằng liên kết tượng trưng tới ảnh đã chuẩn bị. Không đổi PMS, hợp đồng, database.

## 9. Thư viện ảnh quản lý ở PMS (2026-11-29)

**Chỉ thị PO:** "FE-05 Extension – Hotel Gallery Management via PMS Admin" (giao diện Gallery đã duyệt, đổi nguồn). Quyết định: [ADR 026](../../decisions/026-pms-managed-hotel-gallery.md). Thay mục 8 về nguồn ảnh: `gallery.json` không còn được đọc.

**Câu trả lời PO cùng ngày:** giới hạn 48 ảnh, 8 danh mục, 5 MB; thêm nút "Khôi phục bản đã xuất bản" (giữ "Bỏ thay đổi"); hạn mức riêng 300/phút cho đọc ảnh.

| Repo | Thay đổi |
| --- | --- |
| PMS (`hotel`) | `V101`: bảng `website_gallery_image`, cột `gallery` của `website_content`, `website_publication`; thẻ "Thư viện ảnh" ở Cài đặt website; upload, thumbnail, xem lớn; draft, khôi phục, xuất bản; `include=gallery`, `GET /gallery/images/{imageId}`; hạn mức ảnh |
| Website | Đọc thư viện cùng `website-content`; route `/media/gallery/{imageId}`; trang chủ và `/gallery` cùng nguồn; khung chờ `/gallery`; sitemap; bỏ đọc `gallery.json` |

**Thay đổi lời gọi PMS:** trang chủ không thêm lời gọi đọc dữ liệu; `/gallery` thêm một (`website-content`); sitemap thêm một. Mỗi ảnh và kích thước chưa cache thêm một lời gọi ảnh, tính ở hạn mức ảnh.

Kết quả kiểm thử: [04 mục 8](04-test-plan.md#8-kết-quả-thư-viện-ảnh-quản-lý-ở-pms-2026-11-29).

**Dữ liệu demo cục bộ:** đã nhập qua PMS Admin và xuất bản (v6), **chờ PO nghiệm thu**. Lỗi giao diện nút "Tải ảnh lên" (PO báo cùng ngày) gộp vào task này và đã sửa. `public/instance/gallery/` còn trên máy nhưng không còn được đọc.

## 10. Chuẩn banner ảnh (2026-11-29)

**Chỉ thị PO:** chữ viết tay trên banner, giảm cỡ chữ; bổ sung cùng ngày: chiều cao banner Phòng bằng Thư viện ảnh, header trên ảnh ở mọi trang có banner, banner trang chủ thấp hơn với thanh tìm phòng chồng lên đáy, giảm lớp phủ tối trang chủ. Quyết định: [ADR 027](../../decisions/027-photo-banner-standard.md). Chỉ đổi trình bày website; không đổi PMS, hợp đồng, database.

Thành phần: `HeroBanner`, `BannerDock`, `PageBannerSkeleton` (mới), `theme.css`, khung chờ trang chủ, danh mục và thư viện (khung chờ thư viện trước đó sai chiều cao). Kết quả và chỗ chưa đạt: [04 mục 9](04-test-plan.md#9-kết-quả-chuẩn-banner-ảnh-2026-11-29).

**PO ACCEPTED ngày 2026-11-30:** giữ nguyên chữ, bố cục, chiều cao và lớp phủ; không tăng lớp tối; giữ vị trí thanh tìm phòng ở mobile và tablet (chồng 24 px); trang làm sau áp chuẩn ADR 027; header nền kem của Room Detail giữ nguyên. Chỗ chưa đạt AA chuyển [backlog FE-10](../frontend/01-implementation-roadmap.md#22-backlog-fe-10-tương-phản-và-khả-năng-tiếp-cận), không ghi là đạt. Không Codex review thêm cho đợt này.

## 11. Trang Giới thiệu, bản đầu (2026-11-30) — đã thay bởi mục 12

**Chỉ thị PO:** tiếp tục FE-05 với About theo mockup đã duyệt. PO chọn Q5-09 A, Q5-10 A; bản triển khai dùng giới thiệu ngắn, điểm nổi bật và cover loại phòng. PO **không nghiệm thu** và yêu cầu mục 12. Dữ liệu demo đã thêm khi đó còn lại trên PMS cục bộ: eyebrow trang chủ viết hoa đầu câu (giữ theo yêu cầu PO) và điểm nổi bật 5, 6 (không còn chỗ nào hiển thị; PO quyết giữ hay xóa).

## 12. About quản lý ở PMS và chỉnh sát mockup (2026-11-30)

**Chỉ thị PO:** "FE-05 Extension – Hoàn thiện About Page và About Management trong PMS", sau đó "FE-05 About Page – Strict Design Fidelity Correction". Quyết định: [ADR 028](../../decisions/028-pms-managed-about-page.md). Chỉ About và About Management; chưa sang Vị trí, Liên hệ, chính sách.

| Repo | Thay đổi |
| --- | --- |
| PMS (`hotel`) | `V102` (`about_page`); mục "Giới thiệu" ở Cài đặt website (ba nhóm, VI/EN, upload ảnh, cam kết thêm/xóa/sắp xếp, Lưu nháp, Bỏ thay đổi, Xuất bản); đọc công khai `include=about`; ảnh trang Giới thiệu theo vòng đời ảnh thư viện; icon `HOUSE`, `DESIGN`, `HEART`; đặc tả `docs/specs/PMS-0034-website-about-2026-11-30.md` của repo PMS |
| Website | Hợp đồng và kiểu sinh; `getAboutContent`; `features/content`; bốn dải theo M11; icon mới; trích dẫn phông viết tay; bỏ lời gọi `room-types` và slot `about-story`; sitemap một lời gọi `include=gallery,about` |

**Giới hạn do PO chưa nêu, Claude đặt (chờ PO xác nhận):** tiêu đề 80; câu chuyện 2.000; đặc trưng 40 / 160; giới thiệu dịch vụ 600; cam kết ≤ 8, mỗi mục 80; ảnh đã chọn cần mô tả tiếng Việt.

**Lời gọi PMS:** `/about` hai lời gọi (`site-config`, `website-content`), cộng ảnh chưa cache.

**Phát hành:** PMS (`V102`) trước, nhập và xuất bản nội dung, rồi website.

Kết quả kiểm thử và khác biệt còn lại so với M11: [04 mục 10](04-test-plan.md#10-kết-quả-trang-giới-thiệu-2026-11-30).

## 13. Vị trí quản lý ở PMS (2026-11-30)

**Chỉ thị PO:** "FE-05 Location – M0 Approval & Implementation", sau đó "Fix before PO Acceptance". Quyết định: [ADR 029](../../decisions/029-pms-managed-location-page.md). Chỉ Location và Location Management.

| Repo | Thay đổi |
| --- | --- |
| PMS (`hotel`) | `V103` (`location_page`); thẻ "Vị trí" (năm nhóm, VI/EN, ảnh, hai danh sách thêm, xóa, sắp xếp); tách phần tải ảnh dùng chung (`website-photo-field.js`); đọc công khai `include=location`; đặc tả `docs/specs/PMS-0034-website-location-2026-11-30.md` của repo PMS |
| Website | Hợp đồng, fixture, kiểu sinh; `getLocationContent`; `features/content/location-view.ts`; template `location`; route `/location`; sitemap `include=gallery,about,location`; PMS giả lập |

**PO kiểm localhost 2026-11-30: chưa nghiệm thu** vì chỉ thấy banner, breadcrumb, eyebrow, khung bản đồ và thẻ liên hệ. Nguyên nhân: **chưa nhập và chưa xuất bản dữ liệu**. API trả `location` rỗng của bản công bố v11 (có từ trước `V103`); component và ánh xạ đã có. Claude không đăng nhập được PMS Admin (mật khẩu `admin` khác `.env`) nên chưa nhập.

**Đã nhập và xuất bản cùng ngày** (bản công bố v12): PO tự đăng nhập PMS Admin trong cửa sổ trình duyệt do Claude mở; script nhập VI/EN, Lưu nháp, Xuất bản. Sao lưu database trước khi nhập. Dải cuối dùng `rocky-beach` (PO đồng ý). Quyết định PO về bản đồ, ảnh và FE-10: [ADR 029](../../decisions/029-pms-managed-location-page.md). Còn chờ: PO bổ sung ảnh, kiểm giao diện, nghiệm thu.

**Dữ liệu demo.** Địa chỉ và `mapUrl` giữ nguyên; `mapUrl` trỏ tới địa điểm Google "Panorama Nha Trang Condotel" tại 02 Nguyễn Thị Minh Khai (12,2392551; 109,1951748), địa chỉ nhúng lấy từ "Chia sẻ → Nhúng bản đồ" của đúng địa điểm đó.

| Mục | km | Phút | Google Maps (2026-11-30) | Định tuyến OpenStreetMap |
| --- | --- | --- | --- | --- |
| Từ sân bay quốc tế Cam Ranh | 37 | 45–60 | 37,1 km, 48 phút | 36,5 km (chiều về) |
| Từ ga Nha Trang | 2 | 5–10 | 2,0 km, 6 phút | 2,1 km |
| Bãi biển Nha Trang (Tháp Trầm Hương) | 0,5 | — | đi bộ 450 m, 5–6 phút | 0,6 km (chiều về) |
| Tháp Bà Ponagar | 4 | — | 4,1–4,5 km | 3,9 km |
| Chợ Đầm | 2,3 | — | 2,2–2,7 km | 2,3 km |
| Chùa Long Sơn | 2,3 | — | 2,3–2,5 km | 2,4 km |

Thời gian từ sân bay còn đối chiếu [hướng dẫn của Vietnam Airlines](https://www.vietnamairlines.com/en/useful-information/travel-guide/nha-trang-airport-to-city) (45–60 phút, theo kết quả tìm kiếm).

**Ảnh còn thiếu** (PO bổ sung sau): sân bay Cam Ranh, ga Nha Trang, bãi biển Nha Trang, Tháp Bà Ponagar, Chợ Đầm, Chùa Long Sơn. Không dùng ảnh địa danh Phú Quốc. Dải cuối: ảnh ghềnh đá chung `destination/rocky-beach`.

**Phát hành:** PMS (`V103`) trước, nhập và xuất bản nội dung, rồi website. Việc FE-09: [lộ trình mục 24](../frontend/01-implementation-roadmap.md#24-trang-vị-trí-của-fe-05-và-location-management-2026-11-30).

## 14. Nghiệm thu Vị trí và đồng bộ Staging (2026-11-30)

**PO ACCEPTED / COMPLETED: Location và Location Management** (PO kiểm và nghiệm thu trên Local, chỉ thị "FE-05 – Close Location & Start Contact M0"). Các dòng "chờ" ở mục 13 coi như đã đóng. Dữ liệu và ảnh Local do PO tự cấu hình (bản công bố v14, 7 ảnh) thay phần "ảnh còn thiếu" ở mục 13. Không mở lại phạm vi. **Issue FE-05 chưa đóng**: còn Liên hệ ([08](08-contact-m0.md)) và các trang chính sách. Đã commit: PMS `09da7026` (`develop-v2`), website `f67d890` (`develop`).

**Đồng bộ Local → Staging** (chỉ thị "FE-05 Location – Sync Local to Staging", 13:02–13:04; nhập qua PMS Admin, PO đăng nhập). Kết quả ghi theo lần đối chiếu ngay sau khi xuất bản; Staging không được kiểm lại sau đó.

| Mục | Kết quả |
| --- | --- |
| Phiên bản Staging | bản nháp và bản công bố 6 → 7; không còn thay đổi chờ; trước đó mục Vị trí trống |
| Nội dung | 63/63 trường chữ khớp Local v14: giới thiệu, URL bản đồ, 2 cách di chuyển, 4 địa điểm, lời kêu gọi, đúng thứ tự |
| Ảnh | 7/7; ảnh thu nhỏ và ảnh xem trước giống Local từng byte; không ảnh lỗi |
| Ngoài phạm vi | 179 giá trị còn lại trên form và thông tin khách sạn không đổi; Local không đổi |
| V103 | xác nhận gián tiếp (mục Vị trí có, lưu và xuất bản được); không truy vấn database Staging |
| Chưa kiểm được | Public API (401, không có khóa dịch vụ); website Staging chưa triển khai |

**Còn mở, chuyển FE-11** ([F11-LOC-1…5](../frontend/01-implementation-roadmap.md#24-trang-vị-trí-của-fe-05-và-location-management-2026-11-30)):

| Vấn đề | Hiện trạng lúc đồng bộ |
| --- | --- |
| Địa chỉ | Local "02 Nguyen Thi Minh Khai, Lộc Thọ"; Staging "38 Trần Phú". Nội dung Vị trí đã đồng bộ nói đường Nguyễn Thị Minh Khai |
| `mapUrl` | Staging chưa đặt: trang sẽ không có nút "Chỉ đường" |
| Điện thoại, email | khác Local |
| Bản dịch | thiếu mô tả ảnh tiếng Anh ở 6 ảnh (như Local); mô tả "San bay Nha Trang" không dấu |

## 15. Liên hệ quản lý ở PMS (2026-11-30)

**Chỉ thị PO:** "FE-05 Contact – M0 Decisions & Implementation", sau đó "Verification before PO Acceptance". Quyết định: [ADR 030](../../decisions/030-pms-managed-contact-page.md). Chỉ Liên hệ và phần quản lý của nó.

| Repo | Thay đổi |
| --- | --- |
| PMS (`hotel`) | `V104` (`contact_page`); thẻ "Liên hệ" (công tắc biểu mẫu, giới thiệu, ảnh, bốn mục, VI/EN); đọc công khai `include=contact`; `POST /contact-inquiries` qua email outbox; đặc tả `docs/specs/PMS-0034-website-contact-2026-11-30.md` của repo PMS |
| Website | Hợp đồng, fixture, kiểu sinh; `getContactContent`, `sendContactInquiry`; `features/contact`; template `contact`; route `/contact`, `/api/contact`; sitemap; PMS giả lập |

**PO kiểm localhost 2026-11-30: chưa đủ thành phần** (chỉ banner, breadcrumb, ba dòng liên hệ và thẻ "Liên hệ trực tiếp"). Nguyên nhân xác minh qua database và Public API: **nội dung chưa được nhập và xuất bản** (`contact_page` rỗng ở bản nháp và bản công bố v14), công tắc biểu mẫu theo mặc định tắt, giờ lễ tân chưa nhập. Điều kiện gửi email đã đủ; ánh xạ và component không lỗi, không đổi mã giao diện.

**Đã nhập và xuất bản cùng ngày** (v15; v16 và v17 là bài thử tắt, bật biểu mẫu): PO tự đăng nhập PMS Admin trong cửa sổ trình duyệt do Claude mở. Ảnh là bản cắt 1788 × 814 của `pool-contact` (ảnh gốc không đổi). Chữ demo không hứa thời hạn trả lời hay đổi đặt phòng. **Còn chờ PO:** nhập giờ lễ tân (VI, EN) ở "Liên hệ và vị trí" rồi xuất bản; nghiệm thu; quyết định gửi thư thử thật.

**Bổ sung theo chỉ thị PO cùng ngày:** nút chuyển ngôn ngữ ở Cài đặt website không còn bị khuất trên màn hình thấp (khối ngôn ngữ ghim ở chân menu, danh sách mục cuộn riêng; chỉ đổi trình bày). Test PMS lỗi có sẵn đã xác nhận trên baseline. PMS Local chạy bản mới, mail vẫn vào máy chủ SMTP giả; **sẵn sàng cho PO nghiệm thu**, giờ lễ tân do PO nhập.

**Phát hành:** PMS (`V104`) trước, cấu hình mail, nhập và xuất bản nội dung, rồi website; hoàn tác website trước. Việc để lại: [lộ trình mục 25](../frontend/01-implementation-roadmap.md#25-trang-liên-hệ-của-fe-05-2026-11-30). Kết quả kiểm thử: [04 mục 12](04-test-plan.md#12-kết-quả-trang-liên-hệ-2026-11-30).

## 16. Ba trang chính sách (2026-11-30)

**Chỉ thị PO:** "FE-05 – Policies: M0 Approval & Implementation". Phân tích: [09](09-policies-m0.md); quyết định: [ADR 031](../../decisions/031-policy-pages.md).

| Repo | Thay đổi |
| --- | --- |
| Website | Route `/privacy`, `/terms`, `/cancellation-policy` (VI, EN); `features/content/policy.ts`, `loadPolicy`; template `policy`; `getLegalContent`; sitemap; liên kết quyền riêng tư ở biểu mẫu Liên hệ; `localeCookie: false`; test; tài liệu |
| PMS (`hotel`) | Không đổi mã, migration, hợp đồng |

**Dữ liệu demo trên Local** (nhập qua PMS Admin, PO tự đăng nhập):

| Mục | Kết quả |
| --- | --- |
| Trước khi nhập | bản nháp 17 trùng bản công bố v17; bốn trường Quyền riêng tư, Điều khoản (VI, EN) trống |
| Đã nhập, lưu nháp, xuất bản | v18: bốn trường văn bản demo, đầu mỗi bản ghi rõ "nội dung demo, không phải văn bản pháp lý chính thức"; không thời hạn lưu trữ, không điều khoản hoàn tiền |
| Đối chiếu database (chỉ đọc) | v18 chỉ khác v17 ở bốn trường đó; chính sách hủy (phiên bản 2, lần kích hoạt 2) và cài đặt đặt phòng không đổi |
| Staging | Không đụng tới |

Chính sách hủy chưa có bản tiếng Anh nên `/en/cancellation-policy` hiện bản tiếng Việt kèm thông báo. Giới hạn loại chính sách: backlog [B5-8](../frontend/01-implementation-roadmap.md#26-ba-trang-chính-sách-của-fe-05-2026-11-30). Kết quả kiểm: [04 mục 13](04-test-plan.md#13-kết-quả-ba-trang-chính-sách-2026-11-30). Chưa commit, Issue FE-05 chưa đóng. Nghiệm thu: mục 17.

## 17. Nghiệm thu chính sách và tổng kết FE-05 (2026-11-30)

**Chỉ thị PO:** "FE-05 Final Acceptance & FE-06 M0". PO kiểm localhost và **chấp nhận Privacy Policy, Terms and Conditions, Cancellation Policy: PO ACCEPTED / COMPLETED**.

| Việc | Kết quả |
| --- | --- |
| Tổng kết 9 trang, tiêu chí, kiểm thử, mã nguồn | [10](10-final-report.md) |
| Backlog | phân loại ở [lộ trình mục 27](../frontend/01-implementation-roadmap.md#27-đóng-fe-05-và-phân-loại-backlog-2026-11-30) |
| Đối chiếu Staging ba chính sách | chỉ đọc; Staging chưa có Quyền riêng tư, Điều khoản; chính sách hủy giống Local; không đổi gì ([10 mục 6](10-final-report.md#6-đối-chiếu-staging-chỉ-đọc-2026-11-30)) |
| Mã nguồn FE-05 | không sửa thêm; không chạy lại kiểm thử |
| Còn mở để đóng Issue | [10 mục 9](10-final-report.md#9-điều-kiện-đóng-issue-6) |
| FE-06 | chỉ M0 ([FE-06](../FE-06/01-business-spec.md)); chưa triển khai |

## 18. Chuẩn bị đóng FE-05 (2026-11-30)

**Chỉ thị PO:** "FE-05 Closure & FE-06 M0 Refinement". Ghi nhận nghiệm thu giao diện Thư viện ảnh và Liên hệ; lập [bản chấp nhận Cổng 3](../GOV-05/10-gate-3-acceptance-record.md); Staging giữ trống Quyền riêng tư, Điều khoản; không đồng bộ văn bản demo; đóng đặt phòng trước khi phát hành website nếu FE-07 chưa xong; gửi thư thật, khả năng tiếp cận và regression còn thiếu chuyển FE-10. Mã Policies đã được chủ repo commit (`abcda33`). Không đổi dữ liệu nghiệp vụ Local hay Staging. Bộ đóng Issue: [10 mục 10](10-final-report.md#10-bộ-đóng-issue-6).

**Quyết định cuối ("FE-05 Closure & FE-06 Final M0 Decisions", 2026-11-30):** Thư viện ảnh và Liên hệ **PO ACCEPTED** về giao diện; **Design Gate 3 ACCEPTED**; điều kiện production còn thiếu giữ trong backlog; không review hay kiểm thử lại FE-05; không đổi Staging. Commit và đóng Issue #6 chờ PO thực hiện hoặc cho phép riêng.

## 19. Điều chỉnh Room Detail (2026-12-01)

Chỉ thị PO gửi trong phiên FE-07 M3. Chỉ giao diện; API, PMS, cách tính giá và ảnh trong PMS không đổi. Thay các điểm tương ứng của [01, P2](01-business-spec.md#p2--chi-tiết-loại-phòng-roomsslug-m03) và M03.

| Điểm | Áp dụng |
| --- | --- |
| Bố cục từ 1280 | vùng trái (ảnh, giới thiệu, tiện nghi, tab) và cột "Kiểm tra kỳ lưu trú" độc lập; giữ bề rộng ba cột cũ (cột phải khoảng một phần tư). Chiều cao cột phải không đẩy các tab |
| Tablet, mobile | giữ một cột: ảnh → giới thiệu → kiểm tra lưu trú → tab |
| Ảnh rộng cạnh tab | **bỏ**; nội dung tab dùng hết bề ngang vùng trái. Gallery chính giữ nguyên |
| Giá từng đêm | hiện tối đa 5 đêm; dài hơn có "Xem tất cả giá từng đêm" / "View all nightly rates" và thu gọn; tổng là số PMS trả cho cả kỳ |
| Cỡ chữ bảng giá | tiêu đề 16 semibold, ngày 16, số tiền 16 semibold, dòng 24 |

Kiểm: [FE-07/04 mục 3.3](../FE-07/04-test-plan.md#33-điều-chỉnh-giao-diện-fe-06-và-room-detail-2026-12-01). Chờ PO nghiệm thu.
