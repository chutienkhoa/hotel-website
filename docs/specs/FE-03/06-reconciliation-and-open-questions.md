# FE-03 — Đối chiếu, thiết kế chờ duyệt và giới hạn

**Ngày:** 2026-11-28 · [Đặc tả](01-business-spec.md)

## 1. Khác so với tài liệu trước

| ID | Trước | Đã làm | Lý do |
| --- | --- | --- | --- |
| D-1 | Lucide 1.82.0 | **1.81.0** | PO cho phép; 1.82.0 chưa đủ tuổi phát hành |
| D-2 | M12 cao 267 | 352 gồm header | Đo lại |
| D-3 | Mô tả hero 19; eyebrow giãn 0,18em | 21 (17 ở banner gọn); 0,28em (0,18em ở banner gọn) | Khớp mockup đã đo |
| D-4 | Lớp tối 0,57 cố định | Mặc định theo mockup; `shade: "strong"` khi ảnh cần | `DV-14` chỉ tăng độ đậm khi cần; chỉ thị trung thực mockup |
| D-5 | Cơ chế ảnh instance chốt ở FE-04 | Đã làm `public/instance/hero/hero.json` | Banner thuộc Cổng 1 |
| D-6 | — | `pms-build-check.mjs`, `secret-leak.spec.ts` chỉnh tối thiểu | [04 mục 3](04-test-plan.md#3-thay-đổi-trên-test-có-sẵn) |
| D-7 | Menu mobile dùng nút địa cầu | "EN \| VI" trong menu | Sơ đồ responsive GOV-05/06 mục 11 |
| D-8 | M09 là ảnh tham chiếu | Bỏ | Bản nháp |
| D-9 | Một cỡ banner gọn cho M02 và M07 | Thêm `size="rooms"`: M02 tiêu đề 68, mô tả 18 một dòng | Lần kiểm trước không so M02 và ghi lệch ≤ 6% là sai (thực tế khoảng 27%); đã sửa 2026-11-28 |
| D-10 | Ảnh banner luôn cắt giữa | Thêm `focusY` | Ảnh banner vị trí cắt giữa lệch hẳn M12; khớp ở 17% |
| D-11 | Eyebrow giãn 0,28em (D-3) | Từ 1280 giãn theo từng cỡ banner: `home` 0,42 · `rooms` 0,31 · `compact` 0,18 · `page` 0,6 · `about` 0,43 · `location` 0,48 · `contact` 0,37 | PO, V-02: khớp bề rộng dòng chữ trên mockup (lệch ≤ 2px ở năm banner đã đo). Cỡ chữ dùng chung nên M10 trông thưa hơn mockup |
| D-12 | Trang chủ khai `headerWash` | Bỏ; header trong suốt có ảnh chỉ dùng gradient nền sáng nhẹ (50% sau dòng chữ, hết ở 48px dưới header). Chữ và nút không viền hay quầng sáng | PO, V-10. Phương án viền sáng quanh chữ làm trước đó đã bị PO từ chối khi xem thật |
| D-13 | Mobile cắt giữa theo chiều ngang | Thêm `mobileFocusX` (dưới 768px) | PO, V-11: giữ biệt thự |
| D-14 | Ảnh template PNG (118 MB) | WebP q95, giữ kích thước (21,4 MB); PNG gốc giữ cục bộ | PO: tối ưu ảnh |

## 2. Thiết kế chờ PO duyệt

Thiết kế không có mockup được duyệt. Quyết định PO 2026-11-28 ([bản ghi](../GOV-05/07-gate-1-acceptance-record.md#6-quyết-định-của-po-ngày-2026-11-28-fe-03-closeout)): P-04, P-05 được chấp nhận theo hiện trạng; các mục còn lại **chờ PO nghiệm thu trực quan** trên localhost, chưa được duyệt.

| ID | Phần | Hiện trạng | Trạng thái |
| --- | --- | --- | --- |
| P-01 | Trang không tìm thấy | Icon trong vòng tròn, tiêu đề, một câu, nút "Trang chủ" và "Xem phòng", trong vỏ. Bố cục gợi theo M08 | Chờ nghiệm thu trực quan |
| P-02 | Trang lỗi ngoài dự kiến | Cùng mẫu, nút "Thử lại" | Chờ nghiệm thu trực quan |
| P-03 | Trang tạm gián đoạn | Cùng mẫu, không header, footer | Chờ nghiệm thu trực quan |
| P-04 | Loading | Khối skeleton đúng chiều cao banner | **PO chấp nhận** |
| P-05 | Hộp thoại, tóm tắt lỗi, lỗi trường, hover, focus, disabled, đang xử lý, nút phá hủy, thông báo lỗi, dải đặt phòng đóng, khung ảnh thay thế | Theo [GOV-05/06 mục 10](../GOV-05/06-gate-1-design-specification.md#10-component) cột "Bổ sung" | **PO chấp nhận** |
| P-06 | Danh sách ngôn ngữ khi mở ở header | Hộp nhỏ hai liên kết | Chờ nghiệm thu trực quan |
| P-07 | Banner khi instance không có ảnh | Nền `surface`, chữ tối | Chờ nghiệm thu trực quan |

## 3. Sai khác còn lại so với mockup

Quyết định PO 2026-11-28. Chưa gán mã `DV` mới.

| ID | Sai khác | Quyết định và trạng thái |
| --- | --- | --- |
| V-01 | Với lớp tối mặc định, một số banner chưa dựng còn chữ dưới ngưỡng: tiêu đề M11 ở vùng sáng nhất 2,6 (cần 3); eyebrow M12 ở 1440 là 3,9; eyebrow ở mobile 3,5–4,6 | **Đảm bảo tương phản theo từng banner khi dựng trang tương ứng** |
| V-02 | Giãn chữ eyebrow khác mockup | **Đã chỉnh** theo mockup từng màn (D-11) |
| V-03 | Header, nút, tiêu đề, footer dùng một kích thước chung | **Chấp nhận** |
| V-04 | Footer không gạch chân mục đang chọn (M10–M12 có) | **Chấp nhận** |
| V-05 | Eyebrow trên ảnh màu kem `#FBF1E3` | **Chấp nhận** |
| V-06 | Banner nền sáng chữ tối (M04, M08) chưa dựng; ảnh đã có, chưa khai trong `hero.json` | **Hoãn** sang task trang |
| V-07 | Họa tiết lá cọ (M02, M04, M05, M08) chưa dựng; ảnh đã có trong `decoration/` | **Hoãn** sang task trang |
| V-08 | Thẻ phòng ngang gọn (M03) và hàng phòng (M02) chưa dựng | **Hoãn** sang task trang |
| V-09 | Trang chủ chỉ có vỏ và banner (tên, khẩu hiệu), chữ căn giữa dọc | **Hoãn** sang FE-04 |
| V-10 | Dải sáng sau menu trang chủ | Thay bằng gradient nền nhẹ (D-12). Chữ ≥ 4,8 và icon ≥ 4,7 ở 34 bề rộng ([04 mục 9](04-test-plan.md#9-v-10-điều-chỉnh-header-2026-11-28)). **Chờ PO xem trên localhost** |
| V-11 | Mobile mất biệt thự | **Đã dời khung** (D-13); tiêu đề ≥ 3,9 |
| V-12 | Ảnh banner rộng 1989–2172 px, màn hình 2x ở 1440 hơi mềm | Còn mở trước production (không upscale) |

Đã được duyệt và đang áp dụng: `DV-01`…`DV-16` (lockup hai dòng cùng cỡ, "My Booking", footer, màu đạt AA, một sắc xanh, nhãn trạng thái, nút liên hệ khi đóng, ảnh theo instance), phông Newsreader và Reddit Sans (U-5).

## 4. Câu hỏi đã trả lời trong phạm vi

Cơ chế ảnh hero: D-5. Booking đóng ở header: đổi nút (`DV-15`); dải cảnh báo là component cho trang đặt phòng (P-05).

## 5. Giới hạn và việc hoãn

| Mục | Chuyển cho |
| --- | --- |
| Trang tạm gián đoạn trả HTTP 200 (`noindex`) | FE-04 (SEO) |
| Cách lắp ảnh hero vào từng instance; đo tương phản khi lắp; `public/` trong bản đóng gói | FE-11 |
| Mỗi lượt render gọi PMS; giới hạn tần suất theo địa chỉ khách | OPS-2, FE-09 (vẫn chặn phát hành) |
| Bảng nhãn trạng thái và dải đặt phòng đóng chưa được trang nào dùng | FE-07, FE-08 |
| Quyền dùng ảnh AI, ảnh đại diện đúng khách sạn; ảnh WebP không mang chữ ký C2PA (chỉ khai IPTC), bản PNG gốc có | PO, trước production |
| Cổng 5 đòi `acceptedDepositPolicyRevision` ở Request; tiện nghi PMS chỉ `WIFI`, `AIR_CONDITIONING` | Cổng 3, 5 |
