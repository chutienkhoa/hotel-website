# FE-06 — Bản nghiệm thu

**Phạm vi:** FE-06 (06.1–06.8), tìm phòng, phòng trống, chọn nhiều phòng và báo giá (`hotel-website#7`) · **Người duyệt:** Product Owner (chủ repo) · **Kết quả: PO ACCEPTED** (2026-12-01), gồm các điều chỉnh giao diện trong lúc nghiệm thu · **Người ghi:** Claude Code, theo chỉ thị "FE-06 – PO ACCEPTED & Final Handover"

**Không phải** xác nhận sẵn sàng production (mục 5). Phạm vi kiểm của PO là `localhost:3000`. Đây không phải chữ ký trên GitHub: bằng chứng là chỉ thị của PO trong phiên làm việc. Bản ghi và mã chưa commit; Issue #7 chưa đóng.

## 1. Chỉ thị (nguyên văn)

"PO đã kiểm tra trực tiếp trên localhost:3000 và xác nhận nghiệm thu FE-06, bao gồm các điều chỉnh UI trong quá trình PO Acceptance." · "Giữ nguyên các hạng mục deferred sang FE-10 và FE-11." · "Ghi nhận các nghiệp vụ cần kiểm chứng với PMS thực tế trong FE-07." · "Không sửa thêm implementation." · "Không chạy lại test hoặc yêu cầu Codex review."

Chỉ thị trước đó: Cổng 4 duyệt cùng ngày ([GOV-05/11](../GOV-05/11-gate-4-acceptance-record.md)); 06.1 nghiệm thu riêng ([09](09-fe-06-1-acceptance-record.md)).

## 2. Checklist nghiệm thu

Bằng chứng: [04 mục 6, 7](04-test-plan.md#7-kết-quả-fe-062068-2026-12-01). Không chạy lại kiểm thử khi nghiệm thu.

| Tiêu chí | Kết quả kiểm | Còn lại |
| --- | --- | --- |
| AC-F6-01 | đạt ở trang kết quả | ngày, khách đã nhập nhưng chưa gửi ở trang chủ, danh mục, chi tiết không giữ khi đổi ngôn ngữ hoặc tải lại (thiết kế chỉ đưa tiêu chí lên URL ở `/rooms`) |
| AC-F6-02, 03, 04 | đạt | — |
| AC-F6-05 | đạt với PMS giả lập | F7-F6-5 |
| AC-F6-06, 07 | đạt | — |
| AC-F6-08 | đạt với PMS giả lập; PMS thật mới kiểm `INSTANT`, không cọc | F7-F6-1, 2 |
| AC-F6-09 | đạt, gồm chờ hết hạn thật trên Local | — |
| AC-F6-10 | đạt với PMS giả lập; PMS thật mới kiểm quá sức chứa | F7-F6-3, 5, 6 |
| AC-F6-11 | đạt với PMS giả lập | F7-F6-4 |
| AC-F6-12 | đạt | — |
| AC-F6-13 | không cuộn ngang 320…1440, bàn phím, thông báo trạng thái đạt | tương phản chưa kết luận (F10-15) |
| AC-F6-14 | đạt | `429` của PMS trên trang đặt phòng thật: F7-F6-6 |
| AC-F6-15 | dữ liệu bàn giao đủ (unit) | đọc dữ liệu ở FE-07 (F7-F6-7) |
| AC-F6-16, 17, 18 | đạt | — |
| AC-F6-19 | đạt với PMS giả lập | F7-F6-3 |
| AC-F6-20…22, 24…27 | nghiệm thu ở 06.1 | Staging: F11-IP-4 |
| AC-F6-23 | đạt trên hai route thật (06.4, 06.6) | — |

## 3. Điều chỉnh trong lúc nghiệm thu

| Việc | Nội dung | Kiểm |
| --- | --- | --- |
| Nhãn nút chính của báo giá | `Liên hệ khách sạn` · `Contact hotel` | chuỗi hiển thị trên Local |
| Bug Fix 01 | mỗi lỗi của biểu mẫu tìm nằm ngay dưới ô tương ứng | [04, Bug Fix 01](04-test-plan.md#po-acceptance-bug-fix-01-2026-12-01) |
| Bug Fix 02 | nền ngày đã chọn có ngay từ ngày nhận và giữ khi rê chuột, đổi tháng, mở lại; Enter như "Xong" | [04, Bug Fix 02](04-test-plan.md#po-acceptance-bug-fix-02-2026-12-01) |

## 4. Sai khác thiết kế được chấp nhận

| Sai khác | Cách chấp nhận |
| --- | --- |
| V6-01…V6-12 | duyệt ở Cổng 4 cùng bản thiết kế |
| I6-07, I6-08, I6-09 | PO yêu cầu trong lúc nghiệm thu |
| I6-01…I6-06 | chấp nhận **cùng kết quả đã triển khai**, không ký riêng từng dòng |

Nội dung: [06 mục 2](06-reconciliation-and-open-questions.md#2-sổ-sai-khác-đã-duyệt-ở-cổng-4).

**Giới hạn đã báo trong bàn giao, chưa có yêu cầu sửa:** tiêu chí chưa gửi không được giữ (AC-F6-01); rời trang kết quả rồi quay lại phải lấy báo giá mới; chọn ngày nhận xóa thông báo lỗi của cả hai ô ngày dù ngày trả còn trống.

## 5. Việc chuyển tiếp

### FE-07: kiểm với PMS thật

Mới kiểm bằng PMS giả lập; cần PO đổi cấu hình hoặc dữ liệu thử trong PMS Admin.

| ID | Việc |
| --- | --- |
| F7-F6-1 | Chế độ `REQUEST`: nhãn chờ duyệt, không trình bày cọc phải trả |
| F7-F6-2 | Đặt cọc khác `NONE`: số tiền, hạn, văn bản khách sạn nhập |
| F7-F6-3 | Bốn quy tắc lưu trú (`STAY_RULE_VIOLATION`) và giới hạn PMS trả |
| F7-F6-4 | Đóng đặt phòng (`site-config` và `BOOKING_UNAVAILABLE`) |
| F7-F6-5 | Hết phòng khi tìm và khi báo giá (Local chưa có dữ liệu hết phòng) |
| F7-F6-6 | Giá đổi giữa tìm và báo giá; `429` của PMS trên trang đặt phòng |
| F7-F6-7 | Đọc dữ liệu bàn giao ([02 mục 9](02-technical-design.md#9-bàn-giao-sang-fe-07)); đề xuất giữ báo giá khi khách mở trang chính sách rồi quay lại |

### Deferred

| Task | Việc |
| --- | --- |
| FE-09 | Hardening còn lại của OPS-2 ([08 mục 10](08-client-ip-and-rate-limit.md#10-rủi-ro-còn-lại-và-phần-thuộc-fe-09)) |
| FE-10 | F10-14 spinner WebKit chập chờn; F10-15 tương phản FE-06; Firefox, thiết bị thật, trình đọc màn hình (F10-07) |
| FE-11 | F11-IP-1…6 ([lộ trình mục 29](../frontend/01-implementation-roadmap.md#29-nghiệm-thu-fe-061-2026-12-01)); F11-STG-1: chỉ phát hành production cùng FE-07, trước đó đóng đặt phòng |
| Hợp đồng | B6-1 quy tắc lưu trú và múi giờ; B6-2 `locale` cho báo giá (ML-B2, ML-B4) |
| PO | B6-3 lọc, sắp xếp kết quả |
