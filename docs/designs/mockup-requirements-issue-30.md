# Yêu cầu Mockup — Issue #30 (PMS-0034)

**Trạng thái** — Danh mục mockup cần thiết, lập theo [ADR 012](../decisions/012-mockup-gate.md) (D-09, Đã chốt: Modern Tropical – Bright & Fresh là template V2A; không implement UI trước khi mockup duyệt). Đây là **danh sách yêu cầu**, không phải mockup đã có — GOV-05 của [implementation plan](../development/issue-30-implementation-plan.md#gov-05-mockup-đã-duyệt) vẫn là bước Product Owner/nhà thiết kế cung cấp mockup thật, đặt tại `docs/designs/mockups/` theo quy tắc của [designs/README.md](README.md).

Tại thời điểm soạn, `docs/designs/{mockups,references,screenshots}` chỉ có `.gitkeep` (gap G-27 / finding F-05). Danh mục dưới đây là điều kiện để đóng gap đó.

## Quy tắc duyệt cho website công khai (PO, 2026-11-27)

- Thiết kế được duyệt: đúng [12 mockup `*-approved.png`](README.md#thiết-kế-được-duyệt). `PMS-0034-my-booking-detail-draft.png` là bản nháp, không dùng để triển khai.
- Chỉ PO duyệt thiết kế mới hoặc sai khác đáng kể ([ADR 019](../decisions/019-website-visual-baseline-and-staged-mockup-gates.md), quyết định 7).
- Chưa có mockup được duyệt, cần duyệt thiết kế trước khi triển khai: trang không tìm thấy, lỗi, tạm gián đoạn và trạng thái chung (cổng 1, [FE-03/06](../specs/FE-03/06-reconciliation-and-open-questions.md#2-thiết-kế-chờ-po-duyệt)); danh mục phòng và trang chính sách (cổng 3); cổng 5 đã duyệt giao diện ngày 2026-12-01, chờ ký xác nhận cuối ([bản ghi](../specs/GOV-05/12-gate-5-acceptance-record.md)); chi tiết đặt phòng và hủy (cổng 6, hiện chỉ có bản nháp).

## 1. Website công khai (`hotel-website`, Modern Tropical – Bright & Fresh)

Cột "Cổng" theo [ADR 019](../decisions/019-website-visual-baseline-and-staged-mockup-gates.md). **Cổng 1 chấp nhận 2026-11-27** ([bản chấp nhận](../specs/GOV-05/07-gate-1-acceptance-record.md)); cổng 2–6 chưa chấp nhận.

| Cổng | Màn hình | Trạng thái cần có | Viewport |
| --- | --- | --- | --- |
| 1 | Vỏ website và nền component | Header (ba biến thể), menu mobile, footer, component dùng chung; loading, empty, error, 404, tạm gián đoạn, đặt phòng đóng | mobile 390, tablet 768, desktop 1440 (kiểm thêm 320) |
| 2 | Trang chủ | Mặc định; branding theo PMS | mobile 390, tablet 768, desktop 1440 |
| 3 | Room Catalog | Đầy đủ dữ liệu; thiếu ảnh tùy chọn; có Room Type Sold Out | mobile, tablet, desktop |
| 3 | Room Type Detail | Đầy đủ gallery; gallery chỉ 1 ảnh (fallback cover) | mobile, tablet, desktop |
| 3 | Gallery | Mặc định | mobile, tablet, desktop |
| 3 | Giới thiệu (About) | Mặc định; `aboutText` rỗng | mobile, tablet, desktop |
| 3 | Location | Mặc định; `mapUrl` rỗng | mobile, tablet, desktop |
| 3 | Contact | Mặc định; trường rỗng | mobile, tablet, desktop |
| 3 | Privacy / Terms / Cancellation Policy | Có nội dung; chưa công bố chính sách | mobile, tablet, desktop |
| 4 | Search / Select Rooms | Loading, kết quả có phòng, Sold Out, lỗi tải | mobile, tablet, desktop |
| 5 | Guest Info | Trạng thái lỗi validate | mobile, tablet, desktop |
| 5 | Review & Confirm | Giá thay đổi cần re-consent; chế độ đổi cần re-confirm | desktop tối thiểu |
| 5 | Booking Result — Instant | Đã xác nhận | mobile, tablet, desktop |
| 5 | Booking Result — Request | Đã nhận, chờ duyệt | mobile, tablet, desktop |
| 5 | Booking Result — Unknown outcome | Timeout/không rõ kết quả | desktop tối thiểu |
| 6 | Manage Booking — tra cứu | Form + thông báo chung (không lộ tồn tại booking) | mobile, tablet, desktop |
| 6 | Manage Booking — chi tiết & hủy | Còn trong hạn hủy miễn phí; đã quá hạn | mobile, tablet, desktop |
| 1…6 | Trạng thái chung | empty, loading, error: mẫu chung ở cổng 1; biến thể theo màn ở cổng của màn | mobile, tablet, desktop |

**Cách phủ (R-2):** desktop bằng mockup chuẩn; **tablet và mobile bằng đặc tả responsive chữ** dẫn xuất từ desktop nơi không có mockup (U-9); trạng thái component bằng chữ. Màn hoặc trạng thái chưa có chuẩn desktop cần mockup hoặc đặc tả được duyệt, không tự suy diễn.

Ảnh mới (nếu có) theo `designs/README.md`: đặt tên `<màn hình>-<viewport>-v0X-<draft|approved>.png`; mỗi ảnh ghi trạng thái duyệt; dùng dữ liệu giả. 13 ảnh hiện có giữ nguyên tên.

## 2. PMS Admin (`hotel-system`, Thymeleaf) — màn hình mới cho PMS-0034

Theo `master-backlog.md` mục 6F, các trách nhiệm PMS Admin dưới đây hiện chưa có giao diện tương ứng và cần mockup trước khi implement UI (phần backend/API có thể dùng fixture, không bị chặn bởi mockup theo nguyên tắc "Contract before code"):

| Màn hình | Phục vụ quyết định |
| --- | --- |
| Quản lý Room Type Gallery (tải/xoá/sắp xếp ảnh, chọn cover) | D-07 deliverable #4 (`PMS-0034-data-design.md` M03) |
| Chọn Room Type bán trên website + sắp xếp thứ tự (`show_on_website`, `display_order`) | D-02/D-07 (`PMS-0034-data-design.md` M02) |
| Room Rate Calendar (sửa từng ngày, sửa theo khoảng + lọc thứ, preview, lịch sử) | D-02 (`PMS-0034-data-design.md` M04–M05; preview trả `expectedRevision`, xung đột ⇒ `409` yêu cầu preview lại — Round 3 §9) |
| Cấu hình Instant Booking / Booking Request theo hotel | D-01, D-04 |
| Cấu hình chính sách hủy (giờ miễn phí hủy) | D-01/D-04 (`PMS-0034-data-design.md` M07a; chính sách theo phiên bản, lưu cả văn bản) |
| Website Settings: cảnh báo cấu hình nguồn `HOTEL_WEBSITE` (thiếu/không active/không hợp lệ) kèm bước sửa; chỉ hiện và chỉ sửa được với permission `MANAGE_WEBSITE_CONFIG` | PO-Q4, PO-Q5 (round 3 §10.3–10.4) |
| Hàng đợi Booking Request: nút duyệt/từ chối chỉ hiện khi người dùng có permission hiệu lực `MANAGE_BOOKING_REQUEST` (ẩn nút không phải kiểm soát bảo mật); trạng thái `PENDING_APPROVAL`/`REJECTED`/`EXPIRED` riêng; thông báo khi Request tự bị từ chối lúc duyệt (hết phòng, Room Type không còn đủ điều kiện) hoặc đã hết hạn | PO-Q3, PO-Q9, PO-Q10 |
| Hàng đợi duyệt Booking Request (xem, duyệt, từ chối, xem hạn xử lý) | D-01 |
| Website Settings mở rộng (homepage, domain, gallery mục 1) nếu chưa có | D-07 (đã có một phần theo PMS-0040, chỉ bổ sung phần mới) |

Các màn hình này không thuộc Modern Tropical (đó là template website); dùng theme/khuôn UI Thymeleaf hiện có của PMS Admin, không cần mockup theo chuẩn thiết kế riêng trừ khi Product Owner yêu cầu.

## 3. Ghi chú

- Mockup không tự mở khóa phần backend/schema — các phần đó theo `PMS-0034-hotel-website-direct-booking-v2a.md` và có thể tiến hành song song bằng fixture.
- Khi mockup được duyệt, cập nhật trạng thái tại đây và trong GOV-05 của implementation plan, không tạo tài liệu trùng.
