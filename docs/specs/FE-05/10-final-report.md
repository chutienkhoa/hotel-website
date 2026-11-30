# FE-05 — Báo cáo tổng kết

**Ngày:** 2026-11-30 · **Người soạn:** Claude Code · **Issue:** `hotel-website#6` (đang mở), cha `hotel-system#30`
**Trạng thái:** phạm vi FE-05 đã triển khai đủ 9 trang; PO đã nghiệm thu Policies ngày 2026-11-30 ("FE-05 Final Acceptance & FE-06 M0"). Còn [điều kiện đóng Issue](#9-điều-kiện-đóng-issue-6). Câu hỏi cần PO: [FE-06/06 mục 3](../FE-06/06-reconciliation-and-open-questions.md#3-câu-hỏi-cần-po-quyết-định).

## 1. Chức năng đã hoàn thành

| # | Trang (VI và `/en`) | Nội dung | Nguồn dữ liệu | Quyết định |
| --- | --- | --- | --- | --- |
| P1 | `/rooms` | banner, lưới thẻ phòng, tiện nghi, rỗng và gián đoạn; thanh tìm phòng **vô hiệu** | PMS `room-types` | [05 mục 6](05-tasks-and-readiness.md#6-nhóm-rooms-2026-11-29) |
| P2 | `/rooms/{slug}` | gallery, thông tin, tab, phòng khác, 404; khối "Check Your Stay" **vô hiệu** | PMS `room-types/{slug}`, ảnh | [05 mục 7](05-tasks-and-readiness.md#7-hoàn-thiện-room-detail-theo-phản-hồi-po-2026-11-29) |
| P3 | `/gallery` | lưới ghép, chip danh mục | thư viện đã xuất bản | [ADR 026](../../decisions/026-pms-managed-hotel-gallery.md) |
| P4 | `/about` | bốn dải theo M11 | PMS `include=about` | [ADR 028](../../decisions/028-pms-managed-about-page.md) |
| P5 | `/location` | giới thiệu, bản đồ nhúng, đường đi, địa điểm, lời kêu gọi | PMS `include=location` | [ADR 029](../../decisions/029-pms-managed-location-page.md) |
| P6 | `/contact` | thông tin liên hệ, biểu mẫu gửi email qua PMS, bốn mục hỗ trợ | PMS `include=contact`, `contact-inquiries` | [ADR 030](../../decisions/030-pms-managed-contact-page.md) |
| P7–P9 | `/privacy`, `/terms`, `/cancellation-policy` | bố cục văn bản chung; liên kết quyền riêng tư ở biểu mẫu Liên hệ | `website-content`, `site-config` | [ADR 031](../../decisions/031-policy-pages.md) |

**Nền chung:** điều hướng client-side không tải trước và spinner chuyển trang; nội dung công bố VI/EN; chuẩn banner ([ADR 027](../../decisions/027-photo-banner-standard.md)); một phông; sitemap, canonical, hreflang; bỏ cookie ngôn ngữ. **PMS:** `V100`–`V104` (thông tin loại phòng, thư viện, Giới thiệu, Vị trí, Liên hệ) và màn quản lý tương ứng.

**Đã bàn giao khác đặc tả M0:** không giá ở danh mục (Q5-05; tiêu chí "giá tham khảo" của Issue không thực hiện); danh mục dùng lưới thẻ thay hàng ngang M02; có biểu mẫu liên hệ; nội dung About, Vị trí, Liên hệ do khách sạn quản lý ở PMS.

## 2. Nghiệm thu của PO

| Hạng mục | Kết quả | Ghi nhận |
| --- | --- | --- |
| Điều hướng (nhóm GN) | chấp nhận 2026-11-29 | [lộ trình mục 19](../frontend/01-implementation-roadmap.md#19-nghiệm-thu-ui-01ui-03-nhóm-rooms-của-fe-05-2026-11-29) |
| P1, P2 | **ACCEPTED** 2026-11-29 | [05 mục 8](05-tasks-and-readiness.md#8-nghiệm-thu-rooms-nhóm-gallery-2026-11-29) |
| Chuẩn banner | **ACCEPTED** 2026-11-30 | [05 mục 10](05-tasks-and-readiness.md#10-chuẩn-banner-ảnh-2026-11-29) |
| P3 Thư viện ảnh | **chưa có dòng nghiệm thu riêng** | chỉ có xác nhận chung 2026-11-30: "PO xác nhận kết thúc các task UI bổ sung trước đó" |
| P4 Giới thiệu | **ACCEPTED** 2026-11-30 | [lộ trình mục 23](../frontend/01-implementation-roadmap.md#23-trang-giới-thiệu-của-fe-05-và-about-management-2026-11-30) |
| P5 Vị trí | **ACCEPTED / COMPLETED** 2026-11-30 | [05 mục 14](05-tasks-and-readiness.md#14-nghiệm-thu-vị-trí-và-đồng-bộ-staging-2026-11-30) |
| P6 Liên hệ | **chưa có dòng nghiệm thu riêng** | cùng xác nhận chung như P3. Lúc bàn giao còn: giờ lễ tân chưa nhập (đọc lại 2026-11-30: vẫn trống), chưa gửi thư thật |
| P7, P8, P9 | **PO ACCEPTED / COMPLETED** 2026-11-30 | chỉ thị này, PO kiểm trên localhost |
| Cổng thiết kế 3 (ADR 019) | **chưa có bản chấp nhận** | [05 mục 4](05-tasks-and-readiness.md#4-hồ-sơ-design-gate-3) còn trống |

## 3. Tiêu chí nghiệm thu

"Đạt" dựa trên [kế hoạch kiểm thử](04-test-plan.md) mục 6–13 và nghiệm thu của PO; không chạy lại kiểm thử cho báo cáo này.

| ID ([01](01-business-spec.md#11-tiêu-chí-nghiệm-thu)) | Kết quả |
| --- | --- |
| AC-F5-01 | Đạt cho các trang PO đã nghiệm thu; P3, P6 theo mục 2. Sai khác theo ADR 021, 022, 026–031 |
| AC-F5-02 … 06 | Đạt |
| AC-F5-07 | Đạt ở FE-05; **FE-06 sẽ thay** |
| AC-F5-08 | Đạt (nguồn PMS, ADR 026) |
| AC-F5-09, 10 | Đạt theo ADR 028–031, thay các điều khoản cũ ("không form", đề xuất trang chính sách) |
| AC-F5-11 | Đạt; trạng thái lỗi kiểm bằng PMS giả lập |
| AC-F5-12, 13 | Đạt ở các lượt kiểm theo nhóm (320–1440) |
| AC-F5-14 | **Chưa đạt một phần:** tương phản chữ banner và header trên ảnh ([F10-01…05, 08](../frontend/01-implementation-roadmap.md#22-backlog-fe-10-tương-phản-và-khả-năng-tiếp-cận)); chưa kiểm trình đọc màn hình, Firefox, thiết bị thật (F10-07) |
| AC-F5-15 | Đạt (đã đo, ghi). Giới hạn tần suất PMS vẫn **chặn phát hành** (B-4) |
| AC-F5-16 | Đạt theo từng đợt; `package.json`, lockfile không đổi từ `734abea`. Đợt cuối chỉ chạy bộ liên quan |
| AC-F5-17 … 21 | Đạt |

| Chính sách ([09](09-policies-m0.md#8-tiêu-chí-nghiệm-thu)) | Kết quả |
| --- | --- |
| AC-PL-01, 04–09, 11 | Đạt (05–07, 09 một phần chỉ bằng PMS giả lập) |
| AC-PL-02 | Đạt phần văn bản công bố; không tạo bản nháp riêng trên PMS thật để kiểm |
| AC-PL-03 | **Chưa kiểm trực tiếp** (không đổi chính sách của Local); theo mã PMS, `ETag` tính từ nội dung trả về |
| AC-PL-10 | Đạt H1 và tương phản (thấp nhất 4,63 : 1); chưa kiểm riêng thứ tự bàn phím, trình đọc màn hình (F10-07) |
| AC-PL-12 | Đạt: lời gọi 2 · 2 · 1, sitemap ≤ 3, không dependency mới |

## 4. Kiểm thử

Lượt gần nhất (đợt Policies, [04 mục 13](04-test-plan.md#13-kết-quả-ba-trang-chính-sách-2026-11-30)): 1415 unit test, typecheck, lint, format đạt; E2E bộ liên quan trên bản build đạt sau khi sửa test; localhost Chromium và WebKit 126/126; rò bí mật và ranh giới server đạt. **Không chạy lại một lượt toàn bộ** (kể cả `gallery.spec`, `content.spec`); `test:pms-build`, `test:pms-live` không chạy ở các đợt cuối.

## 5. Backlog còn tồn tại

Phân loại ở [lộ trình mục 27](../frontend/01-implementation-roadmap.md#27-đóng-fe-05-và-phân-loại-backlog-2026-11-30). Tóm tắt:

| Task | Việc chính |
| --- | --- |
| FE-06 | bật tìm phòng; giá tham khảo (B5-2); ngôn ngữ điều khoản ở báo giá; nút "Đặt phòng" đang dẫn tới trang chưa dựng |
| FE-07 | liên kết chính sách ở bước đặt (F7-POL-1); loại chính sách hủy chưa biểu diễn được (B5-8, chặn) |
| FE-08 | điều khoản đã ghi nhận chỉ có tiếng Việt (F8-POL-1) |
| FE-09 | **giới hạn tần suất (chặn phát hành)**, route ảnh, CSP, quyền riêng tư bản đồ, gia cố biểu mẫu, HTTP 503 |
| FE-10 | tương phản, khả năng tiếp cận, WebKit gallery |
| FE-11 | thứ tự phát hành, dữ liệu và ảnh từng môi trường, mail, văn bản chính thức |
| Chưa gán / PMS | trình xem ảnh lớn, xem trước bản nháp, `alt` ảnh phòng theo ngôn ngữ, test PMS lỗi sẵn |

## 6. Đối chiếu Staging (chỉ đọc, 2026-11-30)

PMS Admin `https://pmshotelvietnam.com`, PO tự đăng nhập. Sau đăng nhập trình duyệt chặn mọi request không phải GET; **không request ghi nào được phát ra**. Không lưu, xuất bản, kích hoạt hay đổi gì trên Staging và Local.

| Mục | Local | Staging |
| --- | --- | --- |
| Bản công bố · bản nháp | v18 · 18 | v8 · 8, không còn thay đổi chờ |
| Quyền riêng tư VI, EN | văn bản demo | **trống cả hai** |
| Điều khoản VI, EN | văn bản demo | **trống cả hai** |
| Chính sách hủy đang hiệu lực | v2 linh hoạt, 24 giờ, ba mức | **giống:** v2 linh hoạt, ba mức, cùng văn bản VI; lưu 20/11/2026, kích hoạt tường minh |
| Bản tiếng Anh chính sách hủy | chưa có | chưa có |
| Lịch sử phiên bản | v1 (cũ), v2 | v1 (cũ), v2 |
| Đặt phòng trên website | mở, đặt ngay | mở, đặt ngay |

- Không có nội dung pháp lý chính thức nào trên Staging để mất; **văn bản demo của Local không được đưa lên**.
- Khác biệt duy nhất trong ba chính sách: Staging chưa có Quyền riêng tư và Điều khoản.
- Nhìn thấy trên cùng trang, ngoài phạm vi, không đổi: địa chỉ vẫn "38 Trần Phú" (khác Local, F11-LOC-2); còn 6 trường thiếu tiếng Anh; thẻ "Liên hệ" đã có (bản PMS có `V104`). Không kiểm phiên bản PMS, nội dung các trang khác hay Public API (không có khóa dịch vụ).

## 7. Điều kiện triển khai

Website **chưa triển khai** ở Staging và Production.

| # | Điều kiện | Staging | Production |
| --- | --- | --- | --- |
| D1 | PMS có `V100`–`V104` và cấu hình mail; triển khai PMS trước, website sau; hoàn tác website trước | bắt buộc | bắt buộc |
| D2 | Nội dung đã nhập và xuất bản: trang chủ, thư viện, Giới thiệu, Vị trí, Liên hệ, loại phòng | bắt buộc | bắt buộc |
| D3 | Cấu hình instance và ảnh (B-8); địa chỉ, `mapUrl`, giờ lễ tân đúng | bắt buộc (F11-LOC-2) | bắt buộc, quyền dùng ảnh |
| D4 | Quyền riêng tư, Điều khoản chính thức VI (EN) | được để trống (trang hiện "chưa công bố") | **bắt buộc**, không dùng demo |
| D5 | Đặt phòng trên website đóng cho tới khi có FE-07, vì nút "Đặt phòng" dẫn tới trang chưa dựng | khuyến nghị (đang mở) | **bắt buộc** |
| D6 | Giới hạn tần suất theo khách (OPS-2, B-4) | ghi nhận rủi ro | **chặn** |
| D7 | FE-09 (bảo mật biên), FE-10 (khả năng tiếp cận hoặc PO chấp nhận hạn chế) | — | bắt buộc quyết |
| D8 | Mail thật: bỏ địa chỉ override đúng môi trường, gửi thử (F11-CON-2) | mail override | **bắt buộc** |
| D9 | Kiểm nội dung công bố và smoke test theo [hướng dẫn triển khai](../../deployment/deployment-guide.md#21-cổng-kiểm-bắt-buộc-trước-phát-hành) | bắt buộc | bắt buộc |

## 8. Trạng thái mã nguồn

| Repo | Nhánh, commit | Trạng thái |
| --- | --- | --- |
| `hotel-website` | `develop` `c9f18ff` = `origin/develop` | **Chưa commit:** toàn bộ đợt Policies (mã, test, ADR 031, tài liệu) và tài liệu của lượt này (tổng kết FE-05, M0 FE-06). Không stage |
| `hotel` (PMS) | `develop-v2` `c0457cbf` = `origin/develop-v2` | Sạch. Các thay đổi PMS của FE-05 đã commit; `c0457cbf` thuộc việc khác (gia hạn lưu trú). Lượt này không sửa |

## 9. Điều kiện đóng Issue #6

| # | Điều kiện | Chủ | Hiện trạng |
| --- | --- | --- | --- |
| 1 | Commit và push phần Policies cùng tài liệu | chủ repo | chưa |
| 2 | Xác nhận riêng P3 và P6 (hoặc xác nhận xác nhận chung là đủ) | PO | chờ |
| 3 | Bản chấp nhận Cổng 3 (ADR 019 R-1, R-3), hoặc PO quyết nghiệm thu từng trang là đủ | PO | chưa có |
| 4 | Tiêu chí của Issue: AC-02/03/20 và 404; không lộ dữ liệu chưa công bố; `next/image` chặn nguồn ngoài; ảnh qua route cùng origin đổi URL khi đổi, khóa không tới trình duyệt | — | **đã đạt** (AC-F5-02…05) |
| 5 | Sửa mô tả Issue: bỏ "giá tham khảo"; thêm About; Location và Contact tách trang ([06 mục 6](06-reconciliation-and-open-questions.md#6-văn-bản-đề-xuất-cho-issue-6-po-sửa-claude-không-sửa)) | PO | chưa |
| 6 | Việc còn mở đã chuyển backlog có chủ | — | đã làm ở lộ trình mục 27 |

Claude không đóng và không sửa Issue.
