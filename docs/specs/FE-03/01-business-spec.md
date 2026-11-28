# FE-03 — Đặc tả nghiệp vụ: template và vỏ giao diện

**Ngày:** 2026-11-27 · **Người soạn:** Claude Code · **Issue:** `hotel-website#4` (FE-03), cha `hotel-system#30` · **Phụ thuộc:** Cổng 1 của GOV-05 ([chấp nhận](../GOV-05/07-gate-1-acceptance-record.md)), FE-01, FE-02
**Trạng thái:** đã triển khai cục bộ trên `develop`, **chưa commit**; **READY WITH CONDITIONS**, chờ PO nghiệm thu ([05](05-tasks-and-readiness.md)).

Bộ tài liệu: **01** (đặc tả) · [02](02-technical-design.md) (thiết kế đã triển khai) · [03](03-api-integration.md) (dữ liệu PMS) · [04](04-test-plan.md) (kiểm tra và kết quả) · [05](05-tasks-and-readiness.md) (task, kết luận, bàn giao) · [06](06-reconciliation-and-open-questions.md) (sai khác, thiết kế chờ duyệt, giới hạn).

## 1. Nguồn

| Mã | Nguồn |
| --- | --- |
| S1 | [ADR 019](../../decisions/019-website-visual-baseline-and-staged-mockup-gates.md), [ADR 012](../../decisions/012-mockup-gate.md), [ADR 002](../../decisions/002-shared-booking-engine.md) |
| S2 | [GOV-05/06](../GOV-05/06-gate-1-design-specification.md) (đặc tả Cổng 1), [sổ sai khác](../GOV-05/02-business-and-contract-reconciliation.md#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác) |
| S3 | [12 mockup được duyệt](../../designs/README.md#thiết-kế-được-duyệt) |
| S4 | [client-specs](../client-specs.md), [quy tắc frontend](../../coding-rules/frontend.md#độ-trung-thực-với-mockup-bắt-buộc), [kiến trúc client](../../coding-rules/client-architecture.md) |
| PO | Chỉ thị "GOV-05 Gate 1 Final Acceptance & FE-03 Implementation", "FE-03 — Resume as Sole Implementation Owner", chính sách ảnh chụp, "Approved Mockups Only" và "FE-03 — Final Product Owner Instruction" (2026-11-27). Chỉ thị cuối đứng trên phần mâu thuẫn |

## 2. Phạm vi

**Trong:** registry template; Modern Tropical (token, phông cục bộ); header ba biến thể, menu tablet và mobile, footer, chuyển ngôn ngữ; banner hero và ảnh theo instance; component dùng chung (nút, chip, liên kết, trường nhập, tóm tắt lỗi, thông báo, nhãn trạng thái, hộp thoại, skeleton, trạng thái, khung ảnh, breadcrumb, nền thẻ phòng); tạm gián đoạn, không tìm thấy, lỗi, loading, đặt phòng đóng.

**Ngoài:** nội dung và bố cục trang (FE-04…FE-08), SEO (FE-04), ảnh phòng (FE-05), luồng đặt phòng, Manage Booking, thay đổi PMS hay hợp đồng, triển khai instance (FE-11). Trang `/` chỉ gồm vỏ và banner (tên và khẩu hiệu khách sạn).

## 3. Quy tắc nghiệp vụ

| ID | Quy tắc | Nguồn |
| --- | --- | --- |
| R-01 | Không hardcode tên, giá, địa chỉ, chính sách, dữ liệu mockup; nội dung khách sạn lấy từ PMS, chuỗi giao diện từ bản dịch `vi`/`en` | client-specs 3.2 |
| R-02 | PMS lỗi, chưa xuất bản, phản hồi sai hoặc thiếu tên khách sạn ⇒ trang tạm gián đoạn, không dữ liệu khách sạn, không bản cũ | FE-02 PO-4 |
| R-03 | Mã template lạ ⇒ Modern Tropical và một cảnh báo vận hành đã lọc | ADR 012 |
| R-04 | `bookingEnabled = false` ⇒ nút đặt phòng thành hành động liên hệ: `tel:`, rồi `mailto:`, rồi `/contact` | U-6, `DV-15` |
| R-05 | Menu theo mockup cộng "Đặt phòng của tôi"; footer không icon mạng xã hội, khẩu hiệu từ `tagline`, có liên kết chính sách | `DV-02`…`DV-05` |
| R-06 | Lockup là biểu tượng cọ trang trí và `hotelName`; favicon là biểu tượng cọ | `DV-01`, U-7, U-8 |
| R-07 | `vi` mặc định không tiền tố, `en` ở `/en`; đổi ngôn ngữ giữ trang và tham số; không dò ngôn ngữ | FE-01 |
| R-08 | Ảnh hero là tài sản của instance, đúng vị trí và tỉ lệ; không có thì banner không ảnh | `DV-16`, D5-02 |
| R-09 | Trước FE-04 mọi trang `noindex` | FE-03 |

## 4. Yêu cầu hình thức

Mockup được duyệt đứng trên token, phông và đặc tả chữ. Ảnh chuẩn cho từng thành phần ở [GOV-05/06 mục 3](../GOV-05/06-gate-1-design-specification.md#3-ảnh-chuẩn-cho-từng-thành-phần) (không dùng M09). Responsive theo [mục 11](../GOV-05/06-gate-1-design-specification.md#11-responsive-thích-ứng-từ-desktop-không-thiết-kế-mới). Sai khác được duyệt: `DV-01`…`DV-16`. Thiết kế không có mockup: [06 mục 2](06-reconciliation-and-open-questions.md#2-thiết-kế-chờ-po-duyệt).

## 5. Tiêu chí nghiệm thu

AC-F3-01…13 ở [GOV-05/06 mục 13](../GOV-05/06-gate-1-design-specification.md#13-tiêu-chí-nghiệm-thu-fe-03-đã-chấp-nhận-bổ-sung-issue-4). Trạng thái từng tiêu chí: [05 mục 2](05-tasks-and-readiness.md#2-tiêu-chí-nghiệm-thu).
