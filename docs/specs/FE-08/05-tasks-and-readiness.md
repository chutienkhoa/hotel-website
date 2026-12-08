# FE-08 — Mốc triển khai, phụ thuộc và độ sẵn sàng

**Ngày:** 2026-12-01.

Bộ tài liệu: [01](01-business-spec.md) · [02](02-technical-design.md) · [03](03-api-integration.md) · [04](04-test-plan.md) · **05** · [06](06-reconciliation-and-open-questions.md) · [07](07-design-gate6-requirements.md) · [08 nghiệm thu](08-po-acceptance.md).

## 1. Mốc

| Mốc | Nội dung | Điều kiện bắt đầu | Trạng thái |
| --- | --- | --- | --- |
| M0 | Phân tích, thiết kế | chỉ thị PO | **Accepted** (PO 2026-12-01) |
| M1 | Nền, không giao diện: cửa API, phiên, token liên kết, view model, hủy phía server, test | chỉ thị M1 | **Accepted** (PO 2026-12-01); chưa commit |
| Cổng 6 | Duyệt giao diện ([07](07-design-gate6-requirements.md)) | song song M1 | **ACCEPTED** (PO 2026-12-01, [bản ghi](../GOV-05/13-gate-6-acceptance-record.md)) |
| M2 | Giao diện tra cứu, đón liên kết, chi tiết, trạng thái, cọc, đóng phiên | M1; Cổng 6 ACCEPT | **READY FOR PO ACCEPTANCE** (PMS giả lập); chưa commit |
| M3 | Giao diện hủy (S08, S09, phần S10) | M2 (làm cùng đợt) | **READY FOR PO ACCEPTANCE** (PMS giả lập); chưa commit |
| M4 | Liên kết ở trang kết quả FE-07, tích hợp PMS thật, nghiệm thu PO. **P1 đã có ở PMS (PMS-WEB-08, 2026-12-02) và website đã nhận `booking.timeZone`**; chờ tích hợp LOCAL | M2, M3; mail PMS; dữ liệu thử. PO 2026-12-02 cho làm M4 không chờ nghiệm thu thủ công FE-07 | **ĐÃ LÀM phần không cần hộp thư** (2026-12-02); chờ PO chạy liên kết thật ([08 mục 6](08-po-acceptance.md#6-m4-hướng-dẫn-po-kiểm-với-pms-thật-2026-12-02)) |

## 2. Phân rã

| Task | Việc | Mốc |
| --- | --- | --- |
| T1.1 | Tách lõi giới hạn tần suất dùng chung (không đổi hành vi FE-06, FE-07) | M1 — xong |
| T1.2 | `features/manage-booking`: cookie, khóa hủy, kiểm đầu vào | M1 — xong |
| T1.3 | Năm route API; token liên kết ở trình duyệt | M1 — xong |
| T1.4 | View model, biến thể trạng thái và cọc | M1 — xong |
| T1.5 | Test với PMS giả lập, E2E nền; ADR 035 | M1 — xong |
| T2.1 | Trang tra cứu, đã gửi, đón liên kết | M2 — xong |
| T2.2 | Trang chi tiết, trạng thái, cọc, chính sách | M2 — xong |
| T2.3 | Chuỗi VI/EN, metadata, header `Referrer-Policy`, cập nhật test điều hướng | M2 — xong |
| T3.1 | Hộp xác nhận, kết quả, chưa rõ | M3 — xong |
| T4.1 | Liên kết ở trang kết quả FE-07 | M4. Phiên `hotel-website-50` báo (2026-12-01) PO yêu cầu làm ngay cùng thiết kế lại trang kết quả FE-07; kết quả ghi ở tài liệu FE-07 |
| T4.2 | Cấu hình và dữ liệu nghiệm thu (PO/PMS), chạy R8-01…09 | M4: dữ liệu đã có ở PMS Local; R8 kiểm được không cần hộp thư đã chạy ([04 mục 8](04-test-plan.md#8-m4-2026-12-02-kiểm-với-pms-local-thật)); phần cần hộp thư của PO chờ |

## 3. Ma trận phụ thuộc

Lập ở M0. Phần **nền** của tra cứu, đổi liên kết, chi tiết, cọc và hủy đã làm ở M1; cột "Phụ thuộc triển khai website" còn lại là phần giao diện.

Nhóm: **A** làm website ngay (sau khi duyệt M0) · **B** làm bằng hợp đồng và PMS giả lập, nghiệm thu thật sau · **C** phải chờ PMS hoặc cấu hình PMS · **D** ngoài FE-08.

| Tính năng | Endpoint PMS | Dữ liệu cần | Sẵn sàng hiện tại | Backend còn thiếu | Phụ thuộc triển khai website | Phụ thuộc nghiệm thu thật | Nhóm |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Tra cứu | `lookup` | mã, email | PMS có (BE-19) | không | Cổng 6 cho giao diện | mail + scheduler + template | A (nền), B |
| Đổi liên kết, phiên | `exchange` | token | PMS có | không | Q8-4, Q8-8 | như trên | A (nền), B |
| Chi tiết Instant | `detail` | mục [03 §4](03-api-integration.md#4-dữ-liệu-chi-tiết) | PMS có | không | Cổng 6 | liên kết thật | B |
| Booking Request | `detail.request` | trạng thái, hạn | PMS có (BE-18) | không | P1 để viết giờ | PMS-WEB-02 | B |
| Cọc, hướng dẫn | `detail.deposit` | khối cọc | PMS có (BE-17, BE-19) | không | Cổng 6 | PMS-WEB-03 | B |
| Chính sách hủy | `detail.cancellation` | văn bản, mốc | PMS có | bản tiếng Anh | P1 | F11-POL-1 (văn bản chính thức) | B |
| Hủy | `cancel` | phiên, khóa | PMS có (BE-20) | không | Cổng 6 | đặt phòng đủ điều kiện, mail | B |
| Rút Request chờ duyệt | không | — | không hỗ trợ | cần quyết định mới | — | — | D (PO-Q8) |
| Sao chép mã, liên hệ, VI/EN, responsive | `site-config` | liên hệ | có | không | Cổng 6 | — | A sau Cổng 6 |
| Giờ khách sạn cho hạn | — | múi giờ | **thiếu** | **P1** | ẩn cho tới khi có P1 (Q8-2) | P1 phát hành | **C** (riêng phần giờ) |
| Email tiếng Anh | — | ngôn ngữ | thiếu | P2 | không | — | D (trước production) |
| Giá từng đêm, yêu cầu đặc biệt | — | — | không có | thay đổi hợp đồng | — | — | D (Q8-9) |
| Liên kết từ trang kết quả | — | — | FE-07 có trang | không | Cổng 6, M2 | — | A sau M2 |

## 4. Phụ thuộc theo task khác

| Task | Quan hệ với FE-08 |
| --- | --- |
| PMS-WEB-01 (Accepted ở PMS) | nhân viên tìm được đặt phòng theo mã khách đọc; không chặn mã website |
| PMS-WEB-02 (đang làm ở phiên PMS; tài liệu trong repo PMS lúc đọc ghi M0) | không đổi API công khai; cần để nghiệm thu thật trạng thái Request. Email "đã duyệt" đã mời khách quản lý đặt phòng trên website nên FE-08 là phần còn thiếu của lời mời đó |
| PMS-WEB-03 (chưa triển khai) | cần để cấu hình và nghiệm thu thật cọc |
| FE-07 M6 (chưa làm) | không chặn M1–M3; M4 nên chạy sau hoặc cùng M6 vì chung dữ liệu và cấu hình PMS. FE-08 không thay M6 |
| FE-09 | hardening toàn cục, chống bot, nhiều instance ([02 §9](02-technical-design.md#9-bảo-mật-và-riêng-tư)) |
| FE-10 | regression, accessibility, thiết bị thật, bằng chứng tổng |
| FE-11 | template liên kết theo domain, log Caddy lọc header phiên, mail production, bí mật |
| `hotel-system#154` | chống lạm dụng, trước production |
| PAY-F2 (`#14`) | phần hiển thị cọc đã gộp vào FE-08 (Q8-3); Issue chưa cập nhật |

## 5. Độ sẵn sàng

| Việc | Trạng thái |
| --- | --- |
| M1 | **Accepted** ([kết quả kiểm](04-test-plan.md#4-kết-quả-m1-2026-12-01)); chưa nghiệm thu với PMS thật |
| Cổng 6 | **ACCEPTED**; các dòng "Chờ PO" ở [06 mục 6](06-reconciliation-and-open-questions.md#6-cổng-6-sổ-sai-khác-giữa-mockup-và-bản-triển-khai) cần PO xác nhận |
| FE-07 M6 | điều kiện nghiệm thu giữ nguyên |
| Rủi ro còn lại | phân bổ ở [02 mục 9](02-technical-design.md#rủi-ro-còn-lại-và-phân-bổ) |
| M2, M3 | **READY FOR PO ACCEPTANCE** ([kết quả](04-test-plan.md#5-kết-quả-m2-và-m3-2026-12-01), [hướng dẫn](08-po-acceptance.md), [giới hạn](06-reconciliation-and-open-questions.md#7-giới-hạn-đã-biết-sau-m2-và-m3)) |
| M4 | Không còn bị chặn (PO 2026-12-02). Còn chờ: PO bấm liên kết thật trong hộp thư; tích hợp LOCAL P1 (PMS-WEB-08) |
| Nghiệm thu cuối FE-08 | thêm tích hợp LOCAL **P1** (Q8-2; PMS-WEB-08 đã xong ở hai repo, chờ PO) |
| Production | thêm: FE-08 nghiệm thu (D9), P1, P2, mail thật, FE-09, FE-11, `#154` |

## 6. Task P1 cho phiên PMS

**Cập nhật 2026-12-02: đã giải quyết bằng PMS-WEB-08.** PMS thêm `booking.timeZone` (D1–D6 PO duyệt; `hotel/docs/specs/PMS-WEB-08/02-final-contract-and-integration.md`); website đã đồng bộ hợp đồng và hiện hạn hủy, hạn xử lý, lúc xử lý ([04 mục 9](04-test-plan.md#9-p1-pms-web-08-2026-12-02)). Bảng dưới là yêu cầu ban đầu.

Ghi nhận để PO giao cho phiên PMS; **website không sửa repo PMS**.

| Mục | Nội dung |
| --- | --- |
| Tên | P1 — Múi giờ khách sạn trong Public API |
| Cần | múi giờ IANA của khách sạn (Cài đặt khách sạn) đi kèm `GET /site-config` hoặc `manage-booking/detail`, đủ ngữ nghĩa để viết `cancellation.freeUntil`, `request.expiresAt`, `request.decidedAt` theo giờ khách sạn |
| Nên nêu rõ | khi khách sạn đổi múi giờ sau khi đặt, mốc đã ghi hiển thị theo múi giờ nào |
| Hợp đồng | schema canonical ở repo website cấm trường lạ: cập nhật schema, fixture và **phát hành website nhận được trường mới trước PMS** (G11) |
| Hạn | trước nghiệm thu cuối FE-08 |
| Việc website sau đó | hiện hạn hủy, hạn yêu cầu ở S04–S08; không đổi quy tắc hủy |

## 7. Việc cho phiên PMS: mẫu liên kết trong email

PO giao cho phiên PMS; **website không sửa repo PMS**. Đóng BE-19 CF-5. Không cần đổi mã PMS.

| Mục | Nội dung |
| --- | --- |
| Đường dẫn chuẩn | `<origin website>/manage-booking#token={token}` (PO 2026-12-01) |
| `.env` Local | dòng 21 đổi thành `HOTEL_MAIL_MANAGE_LINK_TEMPLATE="http://localhost:3000/manage-booking#token={token}"`; giữ dấu nháy kép (trình chạy của VS Code coi `#` không nháy là chú thích); khởi động lại PMS khi PO đồng ý |
| Ví dụ trong repo PMS | `.env.example` dòng 102 và `docs/operations/email-delivery-runbook.md` (bảng mục 2, ghi chú mục 10.1): `/manage` thành `/manage-booking`; cập nhật CF-5 ở `docs/specs/BE-19/06-…`. `application.yml` đã ghi đúng |
| Staging, Production | `https://<tên miền website>/manage-booking#token={token}`; kiểm rồi cập nhật dòng tương ứng ở `docs/specs/BE-22/05-release-checklist.md` |
| Hiệu lực | liên kết dựng lúc **gửi**: email còn chờ gửi dùng mẫu mới, email đã gửi giữ đường dẫn cũ và đi qua chuyển hướng của website khi token còn hạn |
| Kiểm | xin liên kết mới, đường dẫn trong email là `/manage-booking#token=…`; bấm, xác nhận, thấy chi tiết |
| Tùy chọn | test của PMS dùng `/manage` làm giá trị mẫu: đổi hay giữ đều không ảnh hưởng |
