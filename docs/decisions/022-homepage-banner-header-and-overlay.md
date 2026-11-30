# ADR 022 — Banner trang chủ: header, lớp tối sau chữ và tiêu đề dài

> **Sửa đổi 2026-11-29 ([ADR 027](027-photo-banner-standard.md)):** header trong suốt và ranh giới lớp tối (quyết định 1, 4) áp cho mọi banner ảnh, trang chủ chuyển dài hơn; **lớp tối cục bộ (quyết định 3) thay bằng một gradient nhẹ** theo yêu cầu PO, nên ngưỡng tương phản của quyết định đó không còn đạt (chờ PO xác nhận); bậc cỡ tiêu đề và khoảng cách 80 px (quyết định 5) được thay.

**Trạng thái** — **Đã chốt** theo quyết định Product Owner ngày 2026-11-29 (chỉ thị "FE-04 — Final Header Adjustment" và "FE-04 — Final Closeout"). **Thay** phần lớp sáng sau header của `DV-14` và mục V-10 của [bản chấp nhận Cổng 1](../specs/GOV-05/07-gate-1-acceptance-record.md) đối với header trong suốt trên ảnh. [GOV-05/06 mục 8](../specs/GOV-05/06-gate-1-design-specification.md#8-header-footer-điều-hướng-ngôn-ngữ), [ADR 021](021-single-menu-font.md)

## Bối cảnh

Gradient kem 50% sau header làm bạc màu ảnh; bỏ hẳn thì menu mất tương phản ở nhiều mục. Tiêu đề do nhân viên nhập có thể dài hơn mockup, vượt vùng tối của ảnh.

## Quyết định

1. **Header trên ảnh banner:** nền trong suốt, một gradient kem đậm nhất **14%** ở mép trên, trong suốt hẳn ở 16 px dưới header. Không tăng độ đậm; không blur, quầng sáng, `text-shadow` hay viền chữ. Chữ, màu, kích thước và bố cục menu giữ nguyên.
2. **Tương phản header chưa đạt WCAG AA** ở một số mục tùy ảnh của instance. PO nhận phương án này và đưa vào backlog ([FE-04/06, B-9](../specs/FE-04/06-reconciliation-and-open-questions.md#4-backlog)). Tiêu chí này **không được ghi là đạt**.
3. **Lớp tối sau chữ banner** là lớp cục bộ co theo khối chữ, cộng vào lớp nền; không làm tối cả ảnh, không đặt hiệu ứng lên chữ. Tiêu đề đạt 3:1, mô tả đạt 4,5:1 kể cả trên điểm ảnh trắng.
4. **Ranh giới dưới header:** lớp tối tăng theo một đường cong mềm (từ 1280: từ mép dưới header, dài 76 px; dưới 1280: bắt đầu ở 12 px đệm đáy header, dài 32 px), không có bước nhảy và không thêm dải màu.
5. **Tiêu đề và mô tả dài:** cỡ tiêu đề theo số ký tự — đến 18: 84 / 56 / 40 (desktop / tablet / mobile); 19–24: 64 / 56 / 40; 25–48: 56 / 44 / 32; trên 48: 44 / 36 / 28. Từ 1280, khối chữ ở giữa khoảng trên thanh tìm phòng nhưng cách header ít nhất 80 px; chữ dài làm banner cao thêm.

## Hệ quả

- Với nội dung đang công bố ở máy cục bộ, vị trí và cỡ các khối của banner không đổi.
- Dưới 1280, khoảng giữa header và tiêu đề chỉ khoảng 20 px nên vùng chuyển ngắn hơn desktop.
- `headerWash` của instance (lớp sáng đậm theo khai báo) không đổi và trang chủ không dùng.
