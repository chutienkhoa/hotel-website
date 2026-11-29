# FE-05 — Nhóm triển khai, độ sẵn sàng và hồ sơ Design Gate 3

**Ngày:** 2026-11-29 · **Trạng thái:** M0 xong, **dừng chờ PO** cho G0…G7. Nhóm **GN đã triển khai** theo chỉ thị cùng ngày, chờ review · Chưa stage, commit, push; chưa sửa GitHub.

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

### Bản chấp nhận (PO điền, chưa có)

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
