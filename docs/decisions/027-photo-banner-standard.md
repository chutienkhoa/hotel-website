# ADR 027 — Chuẩn banner ảnh: chữ viết tay, header trên ảnh, chiều cao và lớp tối

**Trạng thái** — **Đã chốt, PO đã nghiệm thu ngày 2026-11-30** ("PO ACCEPTED – Banner Typography & Layout"). Theo chỉ thị Product Owner ngày 2026-11-29 ("FE-05 – Update Banner Typography Across Hotel Website" và các bổ sung cùng ngày về chiều cao banner, header, bố cục banner trang chủ, lớp phủ tối). **Sửa đổi** [ADR 021](021-single-menu-font.md) (ngoại lệ phông), [ADR 022](022-homepage-banner-header-and-overlay.md) (header và ranh giới lớp tối áp cho mọi banner; thay bậc cỡ tiêu đề, khoảng cách tới header, lớp tối cục bộ và ngưỡng tương phản trên ảnh trắng) và [ADR 024](024-hero-slogan-script-font.md) (ngoại lệ không còn chỉ cho Slogan). Chiều cao banner trang chủ trên M01, chiều cao và kiểu header của các trang con trên M02, M07, M10…M13 không còn là chuẩn; mockup gốc không sửa.

## Phạm vi

Mọi trang có banner ảnh: Trang chủ, Phòng, Thư viện ảnh, Giới thiệu, Vị trí, Liên hệ, Đặt phòng của tôi và trang làm sau. Trang chưa triển khai áp chuẩn này khi làm. Trang không có banner (ví dụ chi tiết loại phòng) giữ header nền kem.

## Chữ

1. Toàn bộ chữ giới thiệu trên banner (eyebrow, tiêu đề, mô tả, slogan) dùng **Oooh Baby** (`--ds-font-script`). Mọi chữ khác, gồm header, nút, thanh tìm phòng và nội dung dưới banner, giữ Reddit Sans; ngoại lệ thêm từ 2026-11-30: trích dẫn cuối trang Giới thiệu ([ADR 028](028-pms-managed-about-page.md)).
2. Cỡ (desktop từ 1280 / tablet từ 768 / mobile):

   | Thành phần | Desktop | Tablet | Mobile |
   | --- | ---: | ---: | ---: |
   | Tiêu đề trang chủ | 52 | 44 | 36 |
   | Tiêu đề trang khác | 44 | 38 | 32 |
   | Eyebrow, mô tả | 22 | 20 | 18 |

   Tiêu đề trang chủ trên 48 ký tự dùng cỡ của trang khác. Slogan giữ 29 / 26 / 24.
3. Trọng lượng 400, không giả đậm hay nghiêng, không giãn chữ, không ép in hoa. Giãn dòng: tiêu đề 1,15; eyebrow và mô tả 1,25.

## Header

4. Banner có ảnh bắt đầu từ mép trên; header nằm trên ảnh, đúng như trang chủ: cùng lớp phủ, cùng đoạn chuyển lớp tối dưới header, cùng màu chữ, cuộn theo trang. `HeroBanner` tự quyết theo việc có ảnh; không có CSS header riêng cho trang. Trang con chưa có ảnh giữ header nền kem. **Lớp phủ (PO 2026-11-30, thay gradient kem 14% và lớp sáng `headerWash`):** `rgba(255, 255, 255, 0.15)` và `backdrop-filter: blur(1px)` (PO giảm cùng ngày từ 25% và 2px), đúng trong khung header; không gradient kéo xuống banner, bóng, quầng sáng hay đường viền.

## Chiều cao trang con

5. Phần ảnh dưới header cao 192 / 240 / 318 px (mobile / tablet / desktop), theo banner Thư viện ảnh; có header trên ảnh thì banner cao thêm đúng chiều cao header (256 / 304 / 394). Chữ dài làm banner cao thêm.
6. Khối chữ bắt đầu cách mép dưới header 44 / 64 / 92 px nên eyebrow, tiêu đề và mô tả thẳng hàng giữa các trang.
7. Khối chồng lên đáy banner (thanh tìm phòng) dùng chung `BannerDock`: chồng 24 px (desktop 48 px), không che chữ hay phần bên dưới.

## Banner trang chủ

8. Thấp hơn M01: tối thiểu 344 / 376 / 460 px (gồm phần dưới header), chữ dài làm banner cao thêm. Desktop: khối chữ cách header 56 px, đệm đáy 88 px. Thanh tìm phòng chồng lên đáy banner như trang Phòng. Khung cắt dọc mặc định neo mép trên của ảnh, instance đổi bằng `focusY`.
9. **Một lớp tối duy nhất** sau chữ: gradient đậm nhất **0,38**, nhạt dần sang phải (mobile 0,38 đến 0,32), đoạn chuyển dưới header dài (dưới 1280 từ 52 đến 124 px; từ 1280 từ 64 đến 176 px). Bỏ bốn lớp hình hộp sau khối chữ và từng đoạn: cộng dồn chúng làm tối vùng chữ trung bình 60%, đỉnh 69%, và tạo vùng chữ nhật.
10. **Chữ trên banner trang chủ chưa đạt tương phản AA** ở vùng ảnh sáng. Lớp nhẹ làm theo yêu cầu giữ màu tự nhiên của PO; vì vậy tiêu chí ảnh trắng của ADR 022 không còn được kiểm. PO nghiệm thu ngày 2026-11-30 và **không cho tăng lớp tối**; phần chưa đạt nằm ở [backlog FE-10](../specs/frontend/01-implementation-roadmap.md#22-backlog-fe-10-tương-phản-và-khả-năng-tiếp-cận), không ghi là đạt. Test chỉ giữ mức sàn 3:1 cho 95% điểm ảnh sau tiêu đề và mô tả trên ảnh của máy chạy test; số đo ở [FE-05/04 mục 9](../specs/FE-05/04-test-plan.md#9-kết-quả-chuẩn-banner-ảnh-2026-11-29). Ảnh sáng hơn: instance khai `shade: "strong"`.

## Giữ nguyên và còn mở

- **PO nghiệm thu 2026-11-30:** giữ nguyên chữ, bố cục, chiều cao banner và lớp phủ hiện tại; không tăng lớp tối; giữ vị trí thanh tìm phòng ở mobile và tablet; header nền kem của trang chi tiết loại phòng giữ nguyên. Liên hệ và mọi trang có banner làm sau áp đúng chuẩn này, đồng nhất với Trang chủ, Phòng và Thư viện ảnh, nên **không bật `headerWash`**.
- Ảnh nền, màu, nội dung hai ngôn ngữ và lớp tối của các trang con không đổi. Chỗ tương phản chưa đạt AA phải báo PO trước khi đổi lớp tối hay lớp phủ header, **không ghi là đạt** ([FE-05/04 mục 9](../specs/FE-05/04-test-plan.md#9-kết-quả-chuẩn-banner-ảnh-2026-11-29)).
- Nét phông viết tay mảnh và x-height nhỏ nên chữ khó đọc hơn Reddit Sans ở cùng cỡ. Nội dung nhập toàn chữ hoa vẫn hiện chữ hoa.
- Từ 2026-11-30 `headerWash` của instance vẫn được đọc nhưng không còn tác dụng lên header.

## Sửa đổi 2026-12-01 — luồng đặt phòng không banner

PO quyết ở "FE-07 — Design Gate 5 Final Handover": các trang của luồng đặt phòng (thông tin khách, xem lại, đang xử lý, kết quả, trạng thái lỗi) **không dùng banner ảnh**, giữ header nền kem. Chuẩn banner ở trên không đổi cho các trang khác, gồm "Đặt phòng của tôi". Vị trí ảnh `booking` của instance chưa được trang nào dùng.

## Sửa đổi 2026-12-08 — header chữ trắng, cố định trên trang có banner

Theo chỉ thị PO "UI UPDATE – Website Header White Navigation". **Chờ PO nghiệm thu.** Thay mục 4 (lớp phủ trắng 15%, chữ tối, header cuộn theo trang) cho mọi trang có ảnh banner. Mockup mới PO nhắc tới chưa có trong `docs/designs/mockups/`.

1. Ở đầu trang: header phủ `rgb(0 0 0 / 0.35)`, làm mờ ảnh 1px; lockup, menu, bộ đổi ngôn ngữ, nút menu mobile và gạch chân mục đang mở màu trắng. Nút đặt phòng không đổi.
2. Header cố định ở đầu màn hình. Đã cuộn (quá 8px): nền kem, chữ và gạch chân `#17391F`, đường phân cách 1px; đổi màu trong 280ms, chiều cao không đổi. Chuyển trang thì đổi ngay, không chuyển dần.
3. Danh sách ngôn ngữ và menu mobile luôn nền sáng, chữ tối.
4. Trang không có ảnh banner giữ header nền kem, chữ tối, cuộn theo trang như trước. **Trang chủ chưa có ảnh nay cũng dùng header này.**
5. Ở trang header cố định, trình duyệt chừa chiều cao header khi cuộn tới mục đang focus; khung báo giá dính của trang Phòng nằm dưới header.
