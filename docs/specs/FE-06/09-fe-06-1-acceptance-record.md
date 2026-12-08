# FE-06.1 — Bản nghiệm thu

**Phạm vi:** FE-06.1, địa chỉ khách tin cậy và giới hạn tần suất đặt phòng (task FE-06, `hotel-website#7`) · **Người duyệt:** Product Owner (chủ repo) · **Kết quả: PO ACCEPTED / COMPLETED ở phạm vi Local** (2026-12-01) · **Người ghi:** Claude Code, theo chỉ thị "FE-06.1 – PO Acceptance"

**Không phải** xác nhận sẵn sàng production (mục 4). Tại lúc nghiệm thu, Design Gate 4 chưa được chấp nhận (duyệt sau đó cùng ngày, [GOV-05/11](../GOV-05/11-gate-4-acceptance-record.md)); FE-06 và Issue #7 vẫn mở. Đây không phải chữ ký trên GitHub: bằng chứng là chỉ thị của PO trong phiên làm việc. Bản ghi và mã chưa commit.

## 1. Chỉ thị (nguyên văn)

| Mục | Trích |
| --- | --- |
| Nghiệm thu | "Xác nhận nghiệm thu FE-06.1 ở phạm vi Local." · "Ghi nhận PO ACCEPTED / COMPLETED cho phạm vi implementation FE-06.1." |
| Phần chuyển | "Chuyển phần AC-F6-23 chưa hoàn thành sang 06.4 và 06.6 để kiểm thử trên route Search và Quote thực tế." · "Giữ lỗi spinner WebKit trong backlog FE-10." |
| Kiểm lại | "Không yêu cầu kiểm thử hoặc review lại FE-06.1." |
| Bước tiếp | "Sau khi PO duyệt Design Gate 4, tiếp tục implementation FE-06 theo kế hoạch đã thống nhất." · "Không mở thêm vòng phân tích M0." |

## 2. Tiêu chí

Bằng chứng: [kết quả kiểm](04-test-plan.md#6-kết-quả-fe-061-2026-11-30), [bàn giao](05-tasks-and-readiness.md#6-bàn-giao-và-nghiệm-thu-061). Không chạy lại kiểm thử khi nghiệm thu.

| Tiêu chí | Kết quả |
| --- | --- |
| AC-F6-20, 21, 22, 24, 25, 26, 27 | nghiệm thu |
| AC-F6-23, bộ đếm | nghiệm thu (unit test) |
| AC-F6-23, trên route | **chưa hoàn thành**, chuyển 06.4 (Search) và 06.6 (Quote) |

## 3. Việc chuyển tiếp

| Việc | Nơi nhận |
| --- | --- |
| Gắn bộ đếm vào route tìm phòng; kiểm `429` kèm giây chờ, 0 lời gọi PMS trên route thật (AC-F6-23, RL-08 phần tìm) | [06.4](05-tasks-and-readiness.md#2-nhóm-việc-060068) |
| Như trên cho route báo giá (AC-F6-23, RL-08 phần báo giá) | [06.6](05-tasks-and-readiness.md#2-nhóm-việc-060068) |
| Test chập chờn có sẵn: spinner tablet trên WebKit | F10-14, [backlog FE-10](../frontend/01-implementation-roadmap.md#22-backlog-fe-10-tương-phản-và-khả-năng-tiếp-cận) |
| Hardening còn lại của OPS-2 | FE-09 ([08 mục 10](08-client-ip-and-rate-limit.md#10-rủi-ro-còn-lại-và-phần-thuộc-fe-09)) |

## 4. Điều kiện bắt buộc trước production

F11-IP-1…6 ở [lộ trình mục 29](../frontend/01-implementation-roadmap.md#29-nghiệm-thu-fe-061-2026-12-01). **Chưa điều kiện nào được thực hiện; chưa áp dụng cho Staging hay production.**
