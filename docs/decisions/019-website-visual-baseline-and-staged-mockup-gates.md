# ADR 019 — Chuẩn hình thức và duyệt mockup website theo sáu cổng

**Trạng thái** — **Đã chốt** theo quyết định Product Owner (2026-11-27, chỉ thị "GOV-05 Gate 1 Final Acceptance & FE-03 Implementation"; phần chuẩn hình thức từ chỉ thị "Mandatory Mockup Fidelity Policy" cùng ngày). **Sửa đổi cùng ngày** theo hai chỉ thị "Mandatory Product Owner Decision — Approved Mockups Only" và "FE-03 — Final Product Owner Instruction: Approved Design Fidelity & Screenshot Policy": quyết định 1, 5, 7, 8 dưới đây là bản hiện hành; chỉ thị sau thay phần mâu thuẫn của chỉ thị trước. Sửa đổi một phần [ADR 012](012-mockup-gate.md): định nghĩa "mockup tương ứng" cho **website công khai**. [client-specs 3.2](../specs/client-specs.md#32-modern-tropical)

## Bối cảnh

ADR 012 yêu cầu mockup được duyệt trước khi làm UI nhưng không nói duyệt theo màn hình hay theo đợt, và danh mục yêu cầu ([mockup-requirements](../designs/mockup-requirements-issue-30.md)) đòi ảnh mobile, tablet, desktop cho mọi trạng thái. Hồ sơ GOV-05 ghi 13 ảnh, đều desktop, nhiều ảnh mang thành phần không có nguồn trong hợp đồng ([GOV-05/01](../specs/GOV-05/01-mockup-inventory.md), [02](../specs/GOV-05/02-business-and-contract-reconciliation.md)). Chờ đủ mọi ảnh sẽ chặn toàn bộ UI.

## Quyết định

1. **Chuẩn hình thức.** Chỉ **12 ảnh `PMS-0034-*-approved.png`** trong `docs/designs/mockups/` là thiết kế được PO duyệt ([danh sách](../designs/README.md#thiết-kế-được-duyệt)). `PMS-0034-my-booking-detail-draft.png` là **bản nháp**: không dùng để triển khai màn hình. Triển khai trung thực, giữ bố cục và nhận diện; không thiết kế lại. Độ trung thực là tiêu chí nghiệm thu bắt buộc ([quy tắc frontend](../coding-rules/frontend.md#độ-trung-thực-với-mockup-bắt-buộc)). Không sửa, ghi đè, đổi tên hay xóa mockup gốc.
2. **Sáu cổng.** Website công khai được duyệt theo đợt:

   | Cổng | Phạm vi | Task |
   | --- | --- | --- |
   | 1 | Vỏ, token, chữ, component, trạng thái chung | FE-03 |
   | 2 | Trang chủ | FE-04 |
   | 3 | Danh mục, chi tiết phòng, Gallery, About, Location, Contact, chính sách | FE-05 |
   | 4 | Tìm phòng, chọn phòng, báo giá | FE-06 |
   | 5 | Đặt phòng và đặt cọc | FE-07, PAY-F1 |
   | 6 | Manage Booking và hủy | FE-08, PAY-F2 |

3. **"Mockup tương ứng"** của một task là hồ sơ cổng: ảnh chuẩn, đặc tả chữ cho phần không có ảnh, và danh sách sai khác được duyệt.
4. **Quy tắc cổng** (R-1…R-7, [GOV-05/05 mục 2](../specs/GOV-05/05-approval-and-fe03-readiness.md#2-mô-hình-duyệt-theo-đợt-d5-09-đã-chấp-nhận)):
   - R-1: task UI chỉ bắt đầu khi cổng tương ứng được chấp nhận và có chỉ thị triển khai.
   - R-2: mọi ô màn hình × trạng thái × viewport của cổng được phủ. Desktop bằng mockup; tablet, mobile bằng **đặc tả responsive chữ** nơi không có mockup (U-9). Màn hoặc trạng thái chưa có chuẩn desktop cần mockup hoặc đặc tả được duyệt.
   - R-3: mỗi cổng có bản chấp nhận: cổng, người duyệt, ngày, tệp và SHA-256 của ảnh, SHA-256 hoặc commit của đặc tả, sai khác được duyệt.
   - R-4: chuẩn hình thức khác duyệt màn hình: thiết kế được duyệt là đúng 12 tệp PO nêu đích danh (quyết định 1), còn việc triển khai một màn hình vẫn cần cổng được chấp nhận, kèm sai khác. Một tệp mới mang hậu tố `-approved` không tự thành thiết kế được duyệt.
   - R-5: cổng sau được chuẩn bị song song; thứ tự triển khai theo phụ thuộc Issue.
   - R-6: đổi thành phần thuộc cổng đã chấp nhận cần duyệt bổ sung.
   - R-7: GOV-05 chỉ đóng khi đủ sáu cổng. FE-09…FE-11 không có cổng.
5. **Ảnh thử.** Ảnh cắt từ mockup được dùng làm ảnh thử **chỉ ở máy cục bộ, tạm thời**: không vào mã, repo, bản build sản phẩm, chịu quy tắc quyền ảnh (U-10), và bị xóa sau khi kiểm.
6. **Ngưỡng đánh giá trực quan** là dấu hiệu để xem xét, không phải yêu cầu khớp từng điểm ảnh (U-3).
7. **Chỉ PO duyệt thiết kế.**
   - Mockup được duyệt: triển khai trung thực. Bản nháp: không triển khai màn hình tương ứng. Màn hình chưa có mockup được duyệt: xin duyệt thiết kế trước khi triển khai màn hình đó, tiếp tục phần khác được phép.
   - Thiết kế mới và sai khác đáng kể cần PO duyệt rõ ràng. Giới hạn nghiệp vụ hoặc API: nêu đích danh phần không hỗ trợ, đề xuất chỉnh nhỏ nhất, xin duyệt nếu chưa được duyệt.
   - Còn hiệu lực: thích ứng responsive và các điều chỉnh nghiệp vụ, accessibility **cụ thể** đã duyệt (U-1…U-10, `DV-01`…`DV-16`).
   - Việc chấp nhận chung FE-03 hay GOV-05 **không** duyệt thiết kế mới. Token, phông, đặc tả chữ và ảnh chụp không thay mockup. Trang trưng bày component chỉ dùng cho test không phải trang được duyệt.
8. **Không lưu ảnh bằng chứng.** Ảnh chụp, ảnh so sánh và ảnh cắt chỉ sinh tạm để kiểm tra rồi xóa; không lưu trong repo. Bàn giao bằng tóm tắt chữ. Kiểm tra trực quan vẫn bắt buộc.

## Hệ quả

- Cổng 1 được chấp nhận 2026-11-27 ([bản chấp nhận](../specs/GOV-05/07-gate-1-acceptance-record.md)).
- Cổng 3 được chấp nhận 2026-11-30 ([bản chấp nhận](../specs/GOV-05/10-gate-3-acceptance-record.md)); không gồm điều kiện production.
- Cổng 4 được chấp nhận 2026-12-01 cùng V6-01…V6-12 ([bản chấp nhận](../specs/GOV-05/11-gate-4-acceptance-record.md), [ADR 033](033-booking-search-and-quote.md)); cổng 5, 6 vẫn chờ.
- Sửa đổi 2026-11-29 ([ADR 021](021-single-menu-font.md)): toàn template dùng phông của thanh menu; chữ serif trên mockup không còn là chuẩn.
- Sửa đổi 2026-11-29 ([ADR 022](022-homepage-banner-header-and-overlay.md)): header trên ảnh banner dùng gradient kem 14%; lớp tối cục bộ sau chữ; tiêu đề dài.
- Sửa đổi 2026-11-29 ([ADR 027](027-photo-banner-standard.md)): chữ banner ảnh dùng phông viết tay; header trên ảnh ở mọi trang có banner; các trang con chung một chiều cao banner; banner trang chủ thấp hơn, một lớp tối nhẹ.
- Cổng 2 được chấp nhận 2026-11-28 cùng `DV-20`…`DV-25` ([bản chấp nhận](../specs/GOV-05/09-gate-2-acceptance-record.md)); các cổng 3…6 vẫn chờ và `DV-26`…`DV-40` **chưa** được duyệt.
- Theo quyết định 7, các màn hình và trạng thái của FE-03 không có mockup được duyệt còn **chờ PO duyệt thiết kế** ([FE-03/06](../specs/FE-03/06-reconciliation-and-open-questions.md#2-thiết-kế-chờ-po-duyệt)). Chi tiết đặt phòng (cổng 6) chỉ có bản nháp.
- GOV-05 vẫn mở. GOV-06 (PMS Admin) và phần PMS Admin của ADR 012 không đổi.
- Thêm template thứ hai vẫn cần ADR mới (ADR 012).
