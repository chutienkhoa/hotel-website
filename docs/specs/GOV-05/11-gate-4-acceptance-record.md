# GOV-05 — Bản chấp nhận Cổng 4

**Cổng:** 4 (tìm phòng, phòng trống, chọn nhiều phòng, báo giá; task FE-06, `hotel-website#7`) · **Người duyệt:** Product Owner (chủ repo) · **Kết quả: PO APPROVED** (2026-12-01) · **Người ghi:** Claude Code, theo chỉ thị "FE-06 – PO APPROVED & Implementation"
**Hiệu lực:** Cổng 4 và chỉ thị triển khai các subtask FE-06 còn lại. **Không phải** nghiệm thu kết quả triển khai hay xác nhận sẵn sàng production. Cổng 5, 6 chưa được chấp nhận; GOV-05 vẫn mở.

Đây không phải chữ ký trên GitHub: bằng chứng là chỉ thị của PO trong phiên làm việc. Bản ghi chưa commit; Issue chưa được cập nhật.

## 1. Chỉ thị (nguyên văn)

"PO đã trực tiếp kiểm tra `07-gate4-design-draft.html` và xác nhận:" "FE-06.1: PO ACCEPTED / COMPLETED (Local)." · "Design Gate 4: PO APPROVED." · "Đồng ý triển khai toàn bộ các subtask FE-06 còn lại." · "Sử dụng bản thiết kế đã được PO phê duyệt làm baseline." · "Không mở lại M0 hoặc yêu cầu PO duyệt lại thiết kế."

## 2. Chuẩn được duyệt

| Tệp | Vai trò | SHA-256 lúc duyệt |
| --- | --- | --- |
| [`FE-06/07-gate4-design-draft.html`](../FE-06/07-gate4-design-draft.html) | thiết kế đã duyệt: G1…G7, T1, M1…M4 | `865547f9a08b676ddf85ee296a8a2d47ae5449d30ef78db457dde6521712ed47` |
| `PMS-0034-room-search-approved.png` (M02) | mockup: kết quả | `6398465246cedc91f786ac508925a275fa3d25e59a2f36c1f39bf23dbed5c842` |
| `PMS-0034-room-detail-approved.png` (M03) | mockup: chi tiết | `7e8583492956fd86c0ddf89b82b8b12ce040f64f21ad6944c88cfc619de5645f` |
| `PMS-0034-homepage-approved.png` (M01) | mockup: thanh tìm | `f5bfa7a63575e304c86a3f8c3ee0230b49d17c72b74fde9fe45589a76eab8f36` |
| [`FE-06/01-business-spec.md`](../FE-06/01-business-spec.md) | đặc tả, gồm mục 5–8 | `e1905c76926d635e29ab2b107138c75bedcfbe800963b7b188e182d00f0f813f` |
| [`FE-06/06-reconciliation-and-open-questions.md`](../FE-06/06-reconciliation-and-open-questions.md) | sổ sai khác | `5b25e9b1803832b730dfca55e2539d0c090e37a42548bfbb80bcf080fe85a6f9` |

Bản nháp 07 không đổi sau khi duyệt. Hai đặc tả sau đó chỉ cập nhật trạng thái và kết quả triển khai; SHA-256 trên là bản tại lúc duyệt (chưa commit).

## 3. Sai khác được chấp nhận

V6-01…V6-12 ([FE-06/06 mục 2](../FE-06/06-reconciliation-and-open-questions.md#2-sổ-sai-khác-đã-duyệt-ở-cổng-4)), cùng bản thiết kế. Trong sổ GOV-05: `DV-26` theo V6-01, V6-02; `DV-28` theo V6-03; `DV-27` theo V6-04 (diện tích hiện vì đã có dữ liệu từ `V100`).

## 4. Ngoài phạm vi

Màn nhập thông tin khách trở đi (`DV-31`…, Cổng 5, 6); tương phản và công nghệ hỗ trợ chưa kiểm (FE-10); điều kiện production F11-IP-1…6.
