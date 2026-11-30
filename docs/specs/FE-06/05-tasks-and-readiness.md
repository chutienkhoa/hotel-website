# FE-06 — Nhóm việc và độ sẵn sàng

**Ngày:** 2026-11-30 · **Trạng thái:** M0 xong, **dừng chờ PO** · [Đặc tả](01-business-spec.md)

## 1. Độ sẵn sàng: **NOT READY** (chờ quyết định và Cổng 4)

| Hạng mục | Kết quả |
| --- | --- |
| API, hợp đồng, PMS | **Đủ**, không đổi backend ([03](03-api-integration.md)) |
| Nền frontend | adapter, lỗi, giao diện vô hiệu, mẫu Route Handler đã có |
| Mockup | M01–M03 có; **không có** giỏ, báo giá, trạng thái, tablet, mobile |
| Dữ liệu Local | tìm phòng được; thiếu dữ liệu thử cho giá khác đêm và hết phòng |
| Working tree | đợt FE-05 Policies **chưa commit** trên `develop`; nên commit trước khi bắt đầu để tách diff |

| # | Điều kiện | Chủ | Chặn |
| --- | --- | --- | --- |
| C-1 | Trả lời [bảng câu hỏi](06-reconciliation-and-open-questions.md#3-câu-hỏi-cần-po-quyết-định) | PO | tất cả |
| C-2 | Bản chấp nhận Cổng 4 (ADR 019 R-1, R-3) cho sai khác V6 và đặc tả chữ | PO | mọi nhóm giao diện |
| C-3 | Chỉ thị triển khai | PO | FE-06.1 trở đi |
| C-4 | Commit phần FE-05 | chủ repo | không chặn kỹ thuật |
| C-5 | Dữ liệu thử và quyền tạo báo giá trên Local (Q6-18) | PO | kiểm thật ở FE-06.7 |

**Chặn phát hành** (không chặn triển khai): OPS-2; đặt phòng phải đóng ở production cho tới FE-07 (Q6-15).

## 2. Nhóm việc

Thứ tự: 06.0 → 06.1 → 06.2 → 06.3 → 06.4 → 06.5 → 06.6 → 06.7. Một phiên sửa repo tại một thời điểm; mỗi nhóm kết thúc với lint, typecheck, test đạt.

| Nhóm | Nội dung | Phụ thuộc | Câu hỏi | Xong khi |
| --- | --- | --- | --- | --- |
| **06.0** Cổng 4 | PO quyết, ghi bản chấp nhận; sửa đặc tả; ADR mới | M0 | tất cả | đủ trường R-3; đặc tả khớp quyết định |
| **06.1** Nền booking | tiêu chí và giỏ trên URL, kiểm dữ liệu, ghép kết quả, lỗi, định dạng; thử `replaceState` và router cache; PMS giả lập | 06.0 | Q6-07, 08 | TP6-01…05, 08 đạt; AC-F6-02 (phần thuần) |
| **06.2** Biểu mẫu tìm | thanh tìm trang chủ và danh mục hoạt động; đóng đặt phòng; nút header | 06.1 | Q6-02, 06, 16, 17 | AC-F6-01, 02, 11; danh mục và trang chủ không đổi hình thức ngoài phần được duyệt |
| **06.3** Kết quả | `/rooms` có tiêu chí: hàng phòng, giá đêm, hết phòng, rỗng, lỗi, `noindex`, `no-store`, responsive | 06.1, 06.2 | Q6-03, 04, 11 | AC-F6-03, 04, 05, 12, 13 (phần kết quả) |
| **06.4** Giỏ | số lượng, "Lựa chọn của bạn", thanh dính đáy, URL | 06.3 | Q6-03, 10 | AC-F6-06 |
| **06.5** Báo giá | Route Handler, hạn mức, tóm tắt, đếm ngược, hết hạn, lỗi, giá đổi, điều khoản, bàn giao | 06.4 | Q6-09, 12, 13, 15 | AC-F6-07…10, 12, 14, 15 |
| **06.6** Chi tiết phòng | "Check Your Stay" hoạt động, chuyển sang kết quả | 06.1, 06.3 | Q6-14 | AC-F6-01, 05, 07 (phần S5) |
| **06.7** Closeout | E2E đủ ca, so mockup, đo lời gọi, kiểm Local, tài liệu, `/review-frontend`, bàn giao | 06.2…06.6 | Q6-05, 18 | AC-F6-13, 14, 16; mọi AC có bằng chứng; READY FOR PO ACCEPTANCE |

06.6 có thể làm trước 06.4, 06.5 nếu PO muốn thấy tìm phòng ở trang chi tiết sớm.

## 3. Ước lượng và rủi ro

Cỡ **L** theo Issue. Phần lớn nhất: 06.3 và 06.5. Rủi ro: ngân sách lời gọi; thiết kế mới chưa có mockup; router cache và `replaceState` chưa kiểm; dữ liệu Local ít biến thể.

## 4. Bản chấp nhận Cổng 4 (PO điền, chưa có)

| Trường | Giá trị |
| --- | --- |
| Cổng | 4 (FE-06, `hotel-website#7`) |
| Người duyệt, ngày | _chưa có_ |
| Chỉ thị nguyên văn | _chưa có_ |
| Quyết định Q6-01…Q6-18 | _chưa có_ |
| Sai khác được duyệt (V6-xx) | _chưa có_ |
| SHA-256 mockup | M01, M02, M03 ở [01 mục 1](01-business-spec.md#1-nguồn) |
| SHA-256 hoặc commit của 01, 06 | _lấy khi duyệt_ |

## 5. Bàn giao

Ghi phạm vi và AC-F6-01…16; base và diff; tệp chính; lệnh và kết quả; màn, trạng thái, viewport, trình duyệt; hợp đồng đối chiếu; phần chỉ kiểm bằng mock; số lời gọi đo được; bản ghi báo giá đã tạo khi kiểm. Không commit, push, deploy, đóng Issue khi chưa có chỉ thị.
