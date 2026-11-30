# UI-01, UI-02, UI-03 — Việc cần làm và độ sẵn sàng

**Ngày:** 2026-11-29 · **Trạng thái:** **PO đã nghiệm thu 2026-11-29** (UI-01, UI-02, UI-03 và chỉnh sửa PMS Admin), bỏ qua Codex review cho đợt này; PMS đã deploy Staging, Website Settings đã cấu hình và xuất bản. Các mục dưới giữ hiện trạng lúc bàn giao.

## 1. Độ sẵn sàng

| Hạng mục | Kết quả |
| --- | --- |
| Phân tích hai repo, rà trường công khai, phông, thiết kế | Xong |
| Quyết định | Áp dụng phương án A, chờ PO xác nhận khi nghiệm thu ([06 mục 2](06-reconciliation-and-open-questions.md#2-bảng-quyết-định)) |
| Điều kiện còn mở | Không còn cho nghiệm thu; backlog ở [06 mục 3](06-reconciliation-and-open-questions.md#3-backlog-đề-xuất) |

### Trạng thái working tree lúc bắt đầu M0

| Repo | Branch | Thay đổi chưa commit của task trước (được giữ nguyên) |
| --- | --- | --- |
| `hotel-website` | `develop`, HEAD `734abea` | Nhóm GN và bộ M0 của FE-05 (21 tệp sửa, 3 mục mới) |
| `hotel` | `develop-v2`, HEAD `32091c75` | Đồng bộ hợp đồng GOV-04: tài liệu PMS-0034, bản sao `contracts/public-api-v1/`, `PublicApiContractAssertions`, xóa overlay `be17/` (13 tệp) |

M1 sửa đúng các tệp hợp đồng đang chờ commit ở `hotel`: làm tiếp trên cây hiện tại theo chỉ thị "bảo toàn thay đổi" của PO, diff sẽ trộn (ML-Q07).

M0 chỉ thêm: thư mục `docs/specs/UI-01-02/`, mục phụ thuộc trong lộ trình và FE-05, một tệp con trỏ `hotel/docs/specs/PMS-0034-website-multilingual-content-2026-11-29.md`.

## 2. Mốc tuần tự

| Mốc | Việc chính | Điều kiện | Xong khi |
| --- | --- | --- | --- |
| **M0** | Đặc tả, thiết kế, mockup, bảng quyết định | — | Bộ tài liệu này |
| **M1** Database, backend | V98; entity, rules, service, audit; tiện ích khách sạn (UI-03); DTO, mapper, controller công khai; schema, fixture, manifest, negative ở website; bản sao và test hợp đồng ở PMS; cập nhật hợp đồng PMS-0034; con trỏ trong `technical-spec` theo quy ước PMS | ML-Q01, 02, 03, 05, 07 | TP-ML-P01…P08, P10 đạt |
| **M2** Admin UI | Bộ chuyển ngôn ngữ; ba màn hình; card tiện ích (UI-03); chuỗi vi/en; rà preview API và publish | M1, ML-Q04 | TP-ML-P09 đạt |
| **M3** Website | Kiểu sinh, adapter, mock; `features/localization`; Hero, phông, license; khối About (UI-03); chuỗi giao diện; hướng dẫn triển khai (thứ tự PMS trước) | M1, ML-D1…D3 | TP-ML-W01…W07 đạt |
| **M4** Tích hợp, nghiệm thu | PMS local, so mockup, responsive, fallback, cache; `/review-frontend`; localhost; bàn giao | M2, M3, ML-Q06 | TP-ML-I01…I06; AC-ML-01…20 có kết quả |

## 3. Phụ thuộc của FE-05

FE-05 **tạm dừng ở các nhóm chức năng (G0…G7)** cho tới khi task này được nghiệm thu; nhóm GN đã triển khai được dùng lại. Sau đó FE-05 phải:

- đọc nội dung qua adapter theo locale và `features/localization`;
- dùng `LegalFallbackNotice` ở ba trang chính sách;
- dùng `HeroBanner` đã có `eyebrow`, `slogan` (các trang con không có slogan trừ khi PO duyệt);
- sửa rủi ro "nội dung một ngôn ngữ ở cả `/` và `/en`" và các đoạn "nội dung PMS nguyên văn" trong đặc tả FE-05.

FE-06…FE-08 thêm: locale cho quote, kết quả, Manage Booking; bản dịch chính sách cọc (nếu PO yêu cầu).

## 4. Rủi ro chính

| Rủi ro | Xử lý |
| --- | --- |
| Migration áp vào database bền thì không sửa được | Chốt cột trước M1; thử trên database sạch và bản nâng cấp |
| PMS đang chạy ở `:8080` (không được dừng hay khởi động lại) | ML-Q06 |
| Banner cao thêm hoặc chữ chạm thanh tìm phòng khi đủ eyebrow, slogan dài | Giới hạn ký tự; TP-ML-I02, I04 |
| Nét mảnh của phông viết tay khó đạt tương phản trên ảnh sáng | Lớp tối cục bộ như mô tả; đo; không đạt thì ghi rõ, không ghi là đạt |
| Phông viết tay in hoa toàn bộ khó đọc | Ghi gợi ý ở ô nhập; không ép chữ |
| Phát hành sai thứ tự | PMS trước ([03 mục 6](03-api-integration.md#6-tương-thích-và-thứ-tự-triển-khai)) |

## 5. Bàn giao

### 5.1 Phạm vi và diff

| Repo | Base | Nội dung diff local (chưa stage) |
| --- | --- | --- |
| `hotel` | `develop-v2` @ `32091c75` | V98 (chỉ thêm cột); song ngữ và tiện ích khách sạn ở entity, rules, service, API công khai; ba màn hình Admin; bản sao hợp đồng và test. **Trộn** với thay đổi GOV-04 chưa commit của task trước |
| `hotel-website` | `develop` @ `734abea` | Hợp đồng `localized` (5 schema, 25 kiểu sinh), adapter theo locale, `features/localization`, Hero, phông Oooh Baby, khối About, test, tài liệu. **Trộn** với nhóm GN và FE-05 M0 chưa commit |

Triển khai **PMS trước, website sau**: website mới chạy với PMS cũ sẽ hiện trạng thái tạm gián đoạn.

### 5.2 Tiêu chí nghiệm thu

| AC | Kết quả tự kiểm | Ghi chú |
| --- | --- | --- |
| 01 | Đạt trên database thử | Database cục bộ của PO chưa nâng cấp từ phía task này |
| 02 | Đạt | Preview qua API có token (ML-C02) |
| 03 | Đạt, có sai lệch | Chữ thấp hơn mockup khoảng 25–31 px ở 1440 (ML-C13) |
| 04, 05 | Đạt | |
| 06 | Đạt | Lớp tối đã nghiệm thu không đổi giá trị; thêm lớp riêng cho chữ mới (ML-C16) |
| 07 | Đạt | Bố cục bộ chuyển ngôn ngữ ở ML-C14 |
| 08–15 | Đạt | AC-ML-15 trừ 8 test trình duyệt PMS lỗi sẵn (ML-C15) |
| 16 | Đạt | Cột lưới hẹp hơn mockup khoảng 19 px mỗi cột |
| 17–20 | Đạt | |

Số liệu: [04 mục 4](04-test-plan.md#4-kết-quả-2026-11-29).

### 5.3 Nghiệm thu trên localhost (2026-11-29, thay bản demo giả lập)

PO khởi động lại PMS (`:8080`) và website (`:3000`); V98 áp lúc 18:02, V99 lúc 18:23. Dữ liệu demo nhập qua PMS Admin (PO tự đăng nhập), xuất bản `v4`: Hero VI/EN, sáu tiện ích, icon và mô tả của bốn highlight, About và tên, mô tả VI/EN của bốn loại phòng đang hiển thị. Phòng chưa có slug (Family) không đổi.

Kiểm trực tiếp `/` và `/en`: Chromium 390, 1440; WebKit 768, 1440; đổi ngôn ngữ và Back không tải lại tài liệu; không lỗi console hay API. Chi tiết kiểm tự động của phần bổ sung: PMS 14 lớp website đạt, `WebsiteSettingsBrowserTest` 32/40 (8 lỗi có sẵn, ML-C15), website unit 1114/1114, E2E trang chủ 204/204.

Lưu ý vận hành: PMS giới hạn 60 lời gọi/phút, mỗi lượt trang chủ gọi 6; tải lại dồn dập thì trang báo tạm gián đoạn trong khoảng một phút.

Backup database (chỉ ở máy local, git bỏ qua): `hotel/var/db-backups/` gồm bản sau V98 trước V99 (18:09), bản sau V99 trước khi nhập dữ liệu (18:28) và `rollback-v99-to-v98.sql`, `rollback-v98-to-v97.sql`. Đã khôi phục thử vào container dùng một lần: số dòng khớp, hai script chạy đúng. Không có backup trước V98 (V98 áp khi PO khởi động lại, trước lượt này); V98 chỉ thêm cột.

### 5.4 Còn mở

- Đã đóng 2026-11-29: PO nghiệm thu (gồm ML-Q01…Q05, Q07, ML-D1…D6 theo A); ADR 023, 024, baseline, `build-template`, `client-specs`, quy tắc frontend đã cập nhật.
- Hoãn theo ML-Q05 và [backlog](06-reconciliation-and-open-questions.md#3-backlog-đề-xuất).
- Codex review: PO cho bỏ qua. Commit, push, PR theo chỉ thị của PO.
