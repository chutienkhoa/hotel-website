# GOV-05 — Bản chấp nhận Cổng 2

**Cổng:** 2 (trang chủ; task FE-04, `hotel-website#5`) · **Người duyệt:** Product Owner (chủ repo) · **Ngày:** 2026-11-28 · **Người ghi:** Claude Code
**Hiệu lực:** Cổng 2 được chấp nhận và FE-04 được phép triển khai theo các quyết định ở mục 2. Cổng 3–6 chưa được chấp nhận; GOV-05 vẫn mở. Chấp nhận cổng **không** phải nghiệm thu kết quả triển khai.

Bản ghi này không phải chữ ký trên GitHub: bằng chứng là chỉ thị của Product Owner trong phiên làm việc, trích ở mục 1. Issue GitHub chưa được cập nhật.

## 1. Chỉ thị (nguyên văn)

> PO chấp nhận M0 và Cổng 2 cho Homepage, với các quyết định dưới đây.
>
> Approved Homepage mockup là nguồn tham chiếu trực quan chính thức. Tận dụng image assets đã tạo. Giữ đúng bố cục, typography, màu sắc, spacing, tỷ lệ ảnh và phong cách Modern Tropical. Không thiết kế lại Homepage. Không thay đổi Header và Footer đã được nghiệm thu tại FE-03. Không tạo dữ liệu nghiệp vụ giả trong production. Không bổ sung backend API hoặc sửa PMS trong FE-04.

## 2. Phạm vi được chấp nhận

| Nội dung | Tham chiếu |
| --- | --- |
| Quyết định Q4-01…Q4-12 (Q4-04 và Q4-05 điều chỉnh so với đề xuất) | [FE-04/06 mục 1](../FE-04/06-reconciliation-and-open-questions.md#1-quyết-định-po-2026-11-28) |
| Sai khác `DV-20`…`DV-25` theo bản đã duyệt | [02 mục 9.2](02-business-and-contract-reconciliation.md#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác) |
| Thanh tìm phòng chỉ trình bày; giữ điều hướng theo mockup trong phát triển cục bộ | Q4-06, Q4-07 |
| Đặc tả responsive và trạng thái bằng chữ thay mockup tablet, mobile | [FE-04/01 mục 5, 6](../FE-04/01-business-spec.md#5-từng-section) |
| Nguồn Hotel Gallery từ cấu hình instance | [ADR 020](../../decisions/020-hotel-gallery-from-instance-config.md) |
| Tiêu chí AC-F4-01…15 | [FE-04/01 mục 7](../FE-04/01-business-spec.md#7-tiêu-chí-nghiệm-thu) |

`DV-26`…`DV-40` **không** thuộc cổng này. Hình thức cụ thể phát sinh khi triển khai (V4-01…V4-10) **chưa** được duyệt: [FE-04/06 mục 5](../FE-04/06-reconciliation-and-open-questions.md#5-sai-khác-so-với-m01).

## 3. Định danh tệp

| Tệp | SHA-256 |
| --- | --- |
| Mockup M01 `docs/designs/mockups/PMS-0034-homepage-approved.png` (không đổi) | `f5bfa7a63575e304c86a3f8c3ee0230b49d17c72b74fde9fe45589a76eab8f36` |
| Đặc tả `docs/specs/FE-04/01-business-spec.md` | `62aadfb9474eb6687a6e06b62e15ccf93fa4c98143574b31bff4dc457c270ec6` |
| Sổ sai khác `02-business-and-contract-reconciliation.md` | `9ef0a66cee93cf5ea829d7042410eb0955c4159e46215c721b8f368f36e96222` |

Hai mã băm đặc tả và sổ sai khác được lấy **sau khi Claude cập nhật theo quyết định**; PO chưa xem riêng văn bản đã cập nhật. Bản M0 lúc PO đọc không được băm trước khi cập nhật và chưa có commit.

## 4. Bổ sung 2026-11-29 (ADR 019 R-6)

Chỉ thị "FE-04 — Final Closeout" của PO trong phiên làm việc: *"Independent Visual Review đã hoàn thành trên PMS local thật, published content v3, cả VI/EN và các viewport 320, 390, 768, 1280, 1440 px. PO chấp nhận kết quả giao diện tổng thể. Chỉ thực hiện các chỉnh sửa sau"*. Các sai khác V4-01…V4-10 nêu ở mục 2 thuộc kết quả giao diện được chấp nhận tổng thể. Thay đổi hình thức được duyệt: căn hàng điểm nổi bật theo mép trên; hiệu ứng hover nhẹ cho thẻ phòng. Mockup không đổi (SHA-256 như mục 3). Đặc tả `01-business-spec.md` sau bổ sung: `4275c2af4c913f30fb7a941d6cd11b38d11a6b4ba258d4b32ff3e0a59b0598ca`.


## 5. Bổ sung 2026-11-29 sau Closeout (ADR 019 R-6)

Theo các chỉ thị của PO trong phiên làm việc: đồng bộ một phông theo thanh menu cho toàn website ([ADR 021](../../decisions/021-single-menu-font.md)); sửa tương phản chữ trên banner; không dùng hiệu ứng làm mềm mép ảnh; header trên banner theo phương án B (gradient nhẹ 10–15%), **chờ PO nghiệm thu**. Mockup không đổi (SHA-256 như mục 3). Đặc tả `01-business-spec.md` sau bổ sung: `6b3214c728eed48bc015df57dd6f8f5ae8afeec8c6281b930ba1132d6cc3c8cc`.

## 6. Bổ sung 2026-11-29: Final Closeout (ADR 019 R-6)

Chỉ thị "FE-04 — Final Closeout" của PO: giữ header gradient 14%; làm mượt ranh giới lớp tối; xử lý tiêu đề và mô tả dài; đưa các mục header chưa đạt WCAG AA vào backlog, không ghi là đạt ([ADR 022](../../decisions/022-homepage-banner-header-and-overlay.md)). Phần "chờ PO nghiệm thu" của header ở mục 5 nay đã quyết. Mockup không đổi (SHA-256 như mục 3). Đặc tả `01-business-spec.md` sau bổ sung: `dca72399c45ef904ef42a805cf82067993a1a130e4a8cfd7f71ef991ad26ea0e`.
