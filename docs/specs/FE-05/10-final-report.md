# FE-05 — Báo cáo tổng kết

**Ngày:** 2026-11-30 · **Người soạn:** Claude Code · **Issue:** `hotel-website#6` (đang mở), cha `hotel-system#30`
**Trạng thái:** đủ 9 trang đã triển khai, **PO ACCEPTED về giao diện**, **Design Gate 3 ACCEPTED** ([bản chấp nhận](../GOV-05/10-gate-3-acceptance-record.md), 2026-11-30). Chưa sẵn sàng production ([mục 7](#7-điều-kiện-triển-khai)). Sẵn sàng để PO commit phần tài liệu và đóng Issue ([mục 10](#10-bộ-đóng-issue-6)). Cập nhật theo "FE-05 Closure & FE-06 Final M0 Decisions"; PO yêu cầu không review hay kiểm thử lại FE-05.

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
| P3 Thư viện ảnh | **PO ACCEPTED** (giao diện) 2026-11-30 | [Cổng 3 mục 2](../GOV-05/10-gate-3-acceptance-record.md#2-nghiệm-thu-giao-diện) |
| P4 Giới thiệu | **ACCEPTED** 2026-11-30 | [lộ trình mục 23](../frontend/01-implementation-roadmap.md#23-trang-giới-thiệu-của-fe-05-và-about-management-2026-11-30) |
| P5 Vị trí | **ACCEPTED / COMPLETED** 2026-11-30 | [05 mục 14](05-tasks-and-readiness.md#14-nghiệm-thu-vị-trí-và-đồng-bộ-staging-2026-11-30) |
| P6 Liên hệ | **PO ACCEPTED** (giao diện) 2026-11-30 | như P3. Không thuộc nghiệm thu giao diện: giờ lễ tân chưa nhập (2026-11-30 vẫn trống), chưa gửi thư thật (F10-11) |
| P7, P8, P9 | **PO ACCEPTED / COMPLETED** 2026-11-30 | chỉ thị này, PO kiểm trên localhost |
| Cổng thiết kế 3 (ADR 019) | **ACCEPTED** 2026-11-30 | [GOV-05/10](../GOV-05/10-gate-3-acceptance-record.md) |

## 3. Tiêu chí nghiệm thu

"Đạt" dựa trên [kế hoạch kiểm thử](04-test-plan.md) mục 6–13 và nghiệm thu của PO; không chạy lại kiểm thử cho báo cáo này.

| ID ([01](01-business-spec.md#11-tiêu-chí-nghiệm-thu)) | Kết quả |
| --- | --- |
| AC-F5-01 | Đạt (nghiệm thu giao diện đủ 9 trang). Sai khác theo [Cổng 3 mục 3](../GOV-05/10-gate-3-acceptance-record.md#3-sai-khác-được-chấp-nhận) |
| AC-F5-02 … 06 | Đạt |
| AC-F5-07 | Đạt ở FE-05; **FE-06 sẽ thay** |
| AC-F5-08 | Đạt (nguồn PMS, ADR 026) |
| AC-F5-09, 10 | Đạt theo ADR 028–031, thay các điều khoản cũ ("không form", đề xuất trang chính sách) |
| AC-F5-11 | Đạt; trạng thái lỗi kiểm bằng PMS giả lập |
| AC-F5-12, 13 | Đạt ở các lượt kiểm theo nhóm (320–1440) |
| AC-F5-14 | **Chưa đạt một phần:** tương phản chữ banner và header trên ảnh ([F10-01…05, 08](../frontend/01-implementation-roadmap.md#22-backlog-fe-10-tương-phản-và-khả-năng-tiếp-cận)); chưa kiểm trình đọc màn hình, Firefox, thiết bị thật (F10-07). **Chuyển FE-10** |
| AC-F5-15 | Đạt (đã đo, ghi). Giới hạn tần suất PMS vẫn **chặn phát hành** (B-4) |
| AC-F5-16 | Đạt theo từng đợt; `package.json`, lockfile không đổi từ `734abea`. Đợt cuối chỉ chạy bộ liên quan |
| AC-F5-17 … 21 | Đạt |

| Chính sách ([09](09-policies-m0.md#8-tiêu-chí-nghiệm-thu)) | Kết quả |
| --- | --- |
| AC-PL-01, 04–09, 11 | Đạt (05–07, 09 một phần chỉ bằng PMS giả lập) |
| AC-PL-02 | Đạt phần văn bản công bố; không tạo bản nháp riêng trên PMS thật để kiểm |
| AC-PL-03 | **Chưa kiểm trực tiếp** (không đổi chính sách của Local); theo mã PMS, `ETag` tính từ nội dung trả về. Chuyển FE-10 (F10-13) |
| AC-PL-10 | Đạt H1 và tương phản (thấp nhất 4,63 : 1); chưa kiểm riêng thứ tự bàn phím, trình đọc màn hình (F10-07) |
| AC-PL-12 | Đạt: lời gọi 2 · 2 · 1, sitemap ≤ 3, không dependency mới |

## 4. Kiểm thử

Lượt gần nhất (đợt Policies, [04 mục 13](04-test-plan.md#13-kết-quả-ba-trang-chính-sách-2026-11-30)): 1415 unit test, typecheck, lint, format đạt; E2E bộ liên quan trên bản build đạt sau khi sửa test; localhost Chromium và WebKit 126/126; rò bí mật và ranh giới server đạt. **Không chạy lại một lượt toàn bộ** (kể cả `gallery.spec`, `content.spec`); `test:pms-build`, `test:pms-live` không chạy ở các đợt cuối: chuyển FE-10 (F10-12). Trên commit `abcda33` ngày 2026-11-30: format, lint, typecheck, 1415 unit test đạt; E2E không chạy lại.

## 5. Backlog còn tồn tại

Phân loại ở [lộ trình mục 27](../frontend/01-implementation-roadmap.md#27-đóng-fe-05-và-phân-loại-backlog-2026-11-30). Tóm tắt:

| Task | Việc chính |
| --- | --- |
| FE-06 | bật tìm phòng; giá tham khảo (B5-2); ngôn ngữ điều khoản ở báo giá; nút "Đặt phòng" đang dẫn tới trang chưa dựng |
| FE-07 | liên kết chính sách ở bước đặt (F7-POL-1); loại chính sách hủy chưa biểu diễn được (B5-8, chặn) |
| FE-08 | điều khoản đã ghi nhận chỉ có tiếng Việt (F8-POL-1) |
| FE-09 | **giới hạn tần suất (chặn phát hành)**, route ảnh, CSP, quyền riêng tư bản đồ, gia cố biểu mẫu, HTTP 503 |
| FE-10 | tương phản, khả năng tiếp cận, WebKit gallery, gửi thư thật, regression đầy đủ |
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
- **PO quyết 2026-11-30:** Quyền riêng tư và Điều khoản trên Staging giữ trống tới khi có văn bản chính thức; không đồng bộ văn bản demo.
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
| D5 | **PO yêu cầu:** nếu FE-07 chưa xong thì tạm đóng đặt phòng **trước khi** phát hành website | **bắt buộc** (hiện đang mở; PO thao tác) | **bắt buộc** |
| D6 | Giới hạn tần suất theo khách (OPS-2, B-4) | ghi nhận rủi ro | **chặn** |
| D7 | FE-09 (bảo mật biên), FE-10 (khả năng tiếp cận hoặc PO chấp nhận hạn chế) | — | bắt buộc quyết |
| D8 | Mail thật: bỏ địa chỉ override đúng môi trường, gửi thử (F11-CON-2) | mail override | **bắt buộc** |
| D9 | Kiểm nội dung công bố và smoke test theo [hướng dẫn triển khai](../../deployment/deployment-guide.md#21-cổng-kiểm-bắt-buộc-trước-phát-hành) | bắt buộc | bắt buộc |

## 8. Trạng thái mã nguồn

| Repo | Nhánh, commit | Trạng thái |
| --- | --- | --- |
| `hotel-website` | `develop` `abcda33` = `origin/develop` | Mã và tài liệu FE-05 Policies, tổng kết và M0 FE-06 bản đầu **đã commit và push**. Chưa commit: tài liệu của lượt này (mục 10). Không đổi mã nguồn |
| `hotel` (PMS) | `develop-v2` `c0457cbf` = `origin/develop-v2` | Sạch; lượt này không sửa |

## 9. Điều kiện đóng Issue #6

| # | Điều kiện | Chủ | Hiện trạng |
| --- | --- | --- | --- |
| 1 | Mã FE-05 đã commit và push | chủ repo | **đã đạt** (`abcda33`) |
| 2 | Nghiệm thu giao diện 9 trang, gồm Thư viện ảnh và Liên hệ | PO | **đã đạt** (PO ACCEPTED) |
| 3 | Design Gate 3 | PO | **đã đạt** (ACCEPTED, [GOV-05/10](../GOV-05/10-gate-3-acceptance-record.md)) |
| 4 | Tiêu chí của Issue: AC-02/03/20 và 404; không lộ dữ liệu chưa công bố; `next/image` chặn nguồn ngoài; ảnh qua route cùng origin đổi URL khi đổi, khóa không tới trình duyệt | — | **đã đạt** (AC-F5-02…05) |
| 5 | Việc còn mở có chủ | — | đã chuyển backlog ([lộ trình mục 27](../frontend/01-implementation-roadmap.md#27-đóng-fe-05-và-phân-loại-backlog-2026-11-30)) |
| 6 | Commit tài liệu, sửa mô tả hoặc bình luận Issue, đóng Issue | chủ repo | chờ PO thực hiện hoặc cho phép riêng |

## 10. Bộ đóng Issue #6

Chỉ chuẩn bị; Claude không stage, commit, push hay đóng Issue khi chưa được cho phép riêng.

**Cập nhật 2026-12-01:** hai lệnh dưới đây đã lỗi thời vì nhiều tệp nay mang thay đổi của phạm vi khác. Dùng [hướng dẫn tách phạm vi](../FE-06/05-tasks-and-readiness.md#7-bàn-giao-và-nghiệm-thu-fe-06).

**Tệp của FE-05** (một commit, đường dẫn tường minh):

```bash
git add docs/specs/GOV-05/10-gate-3-acceptance-record.md \
  docs/specs/GOV-05/05-approval-and-fe03-readiness.md \
  docs/decisions/019-website-visual-baseline-and-staged-mockup-gates.md \
  docs/decisions/026-pms-managed-hotel-gallery.md \
  docs/decisions/030-pms-managed-contact-page.md \
  docs/deployment/deployment-guide.md \
  docs/specs/FE-05/04-test-plan.md \
  docs/specs/FE-05/05-tasks-and-readiness.md \
  docs/specs/FE-05/10-final-report.md \
  docs/specs/frontend/01-implementation-roadmap.md
git commit -m "docs: record FE-05 UI acceptance, Gate 3 and closure conditions

Refs #6"
```

Lộ trình và bảng cổng ở GOV-05/05 có cả mục của FE-06, trỏ tới tài liệu `docs/specs/FE-06/`. Commit thư mục đó thành commit thứ hai trước khi push:

```bash
git add docs/specs/FE-06
git commit -m "docs: refine FE-06 M0, booking rate limit plan and Gate 4 draft

Refs #7"
```

**Nội dung đề xuất để PO dán vào Issue #6 khi đóng:**

> FE-05 hoàn thành phần giao diện: danh mục và chi tiết phòng, Thư viện ảnh, Giới thiệu, Vị trí, Liên hệ, Quyền riêng tư, Điều khoản, Chính sách hủy (VI, EN). PO nghiệm thu giao diện; bản chấp nhận Cổng 3: `docs/specs/GOV-05/10-gate-3-acceptance-record.md`.
> Đạt: loại phòng chưa công bố trả 404 và vắng ở danh sách; không lộ dữ liệu chưa công bố; `next/image` chặn nguồn ngoài; ảnh qua route cùng origin, khóa không tới trình duyệt.
> Khác mô tả Issue: không hiển thị "giá tham khảo" (giá có sau khi chọn ngày, FE-06); Location và Contact là hai trang; thêm About.
> Chưa thuộc Issue này: giới hạn tần suất theo khách (FE-09, chặn phát hành), tương phản, regression đầy đủ và gửi thư thật (FE-10), dữ liệu, văn bản pháp lý chính thức và triển khai (FE-11).
