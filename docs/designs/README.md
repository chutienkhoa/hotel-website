# Thiết kế giao diện Hotel Website

Thư mục này lưu hình ảnh dùng để thiết kế giao diện công khai của website. Dùng [đặc tả client](../specs/client-specs.md) để xác định hành vi, và mockup đã duyệt để đối chiếu giao diện. Ảnh dùng để hiển thị trên website đi qua nguồn asset của ứng dụng.

| Thư mục | Nội dung |
| --- | --- |
| [`references/`](references/) | Ảnh hoặc liên kết tham khảo về bố cục, màu sắc, typography và cách trình bày. Với Modern Tropical, lưu tham chiếu Sunset House dưới `references/modern-tropical/` khi có tư liệu được phép lưu. |
| [`mockups/`](mockups/) | Bản thiết kế trước khi triển khai. Ghi rõ bản nháp hay đã duyệt và liên kết tới màn hình hoặc hạng mục liên quan. |
| [`screenshots/`](screenshots/) | Để trống. Ảnh chụp từ website chỉ sinh tạm khi kiểm tra và **không lưu trong repo** (`.gitignore` loại). |

## Thiết kế được duyệt

**Điều chỉnh PO duyệt 2026-11-29** ([ADR 021](../decisions/021-single-menu-font.md)): website dùng một phông của thanh menu, không serif; chữ serif trong các ảnh dưới đây không còn là chuẩn. Không sửa ảnh gốc.

Header trên ảnh banner và lớp tối sau chữ của trang chủ theo [ADR 022](../decisions/022-homepage-banner-header-and-overlay.md).

**Điều chỉnh PO duyệt 2026-11-29** ([ADR 027](../decisions/027-photo-banner-standard.md)): mọi banner ảnh dùng chữ viết tay và header trên ảnh như trang chủ; các trang con chung một chiều cao; banner trang chủ thấp hơn với thanh tìm phòng chồng lên đáy và một lớp tối nhẹ. Thay phần chữ, chiều cao và header của banner trong các ảnh dưới đây. Không sửa ảnh gốc.

**Chỉ thị PO 2026-11-27.** Đúng 12 tệp dưới đây trong `mockups/` (tiền tố `PMS-0034-`) là thiết kế được duyệt và là chuẩn hình thức có thẩm quyền của website:

| Tệp | Màn hình |
| --- | --- |
| `homepage-approved.png` | Trang chủ |
| `room-search-approved.png` | Kết quả tìm phòng |
| `room-detail-approved.png` | Chi tiết loại phòng |
| `booking-information-approved.png` | Thông tin khách |
| `booking-confirmation-approved.png` | Đã gửi yêu cầu đặt phòng |
| `booking-status-approved.png` | Trạng thái đặt phòng |
| `my-booking-lookup-approved.png` | Tra cứu đặt phòng |
| `my-booking-empty-state-approved.png` | Tra cứu, trạng thái ban đầu |
| `gallery-approved.png` | Thư viện ảnh |
| `about-approved.png` | Giới thiệu |
| `location-approved.png` | Vị trí |
| `contact-approved.png` | Liên hệ |

- **PO 2026-12-01 (Cổng 5):** luồng đặt phòng dùng các tệp `FE-07-S02`…`FE-07-S11` (`…-approved.png`, 11 tệp) cùng quyết định bằng chữ ([FE-07/07](../specs/FE-07/07-design-gate5-requirements.md), [bản ghi](../specs/GOV-05/12-gate-5-acceptance-record.md); chờ ký xác nhận cuối). Chữ và nghiệp vụ trong ảnh nhường cho quyết định bằng chữ. `booking-information-approved.png` và `booking-confirmation-approved.png` chỉ còn là tham chiếu lịch sử cho FE-07; luồng này không có banner.
- **PO 2026-12-01:** `FE-07-S05-booking-result-desktop-v02-approved.png` là chuẩn cho trang kết quả đặt phòng (mọi trạng thái), thay hai ảnh `FE-07-S05-instant-…-v01` và `FE-07-S06-request-…-v01` về bố cục ([FE-07/07 mục S5, S6 v02](../specs/FE-07/07-design-gate5-requirements.md#s5-s6--trang-kết-quả-v02-po-2026-12-01)). Dữ liệu trong ảnh là minh họa; ảnh không làm nền hay asset.
- `PMS-0034-my-booking-detail-draft.png` là **bản nháp, chưa được duyệt**: không dùng để triển khai màn hình.
- **PO 2026-12-01 (Cổng 6):** quản lý đặt phòng dùng `FE-08-S02`…`S06`, `S08` (desktop) và `FE-08-S11` (mobile), cùng `my-booking-lookup-approved.png` cho tra cứu; S07, S09, S10 duyệt bằng chữ ([bản ghi, SHA-256](../specs/GOV-05/13-gate-6-acceptance-record.md)). Ảnh được duyệt về bố cục và phong cách; nghiệp vụ, API và dữ liệu theo [FE-08](../specs/FE-08/01-business-spec.md), sai khác ở [FE-08/06 mục 6](../specs/FE-08/06-reconciliation-and-open-questions.md#6-cổng-6-sổ-sai-khác-giữa-mockup-và-bản-triển-khai). `my-booking-empty-state-approved.png` và `booking-status-approved.png` không dùng cho FE-08.
- **PO 2026-12-01:** `about-v2-approved.png` là chuẩn cho thân trang Giới thiệu, thay phần thân của `PMS-0034-about-approved.png` ([ADR 028](../decisions/028-pms-managed-about-page.md#sửa-đổi-2026-12-01--about-page-uiux-enhancement)); banner và trích dẫn cuối trang không đổi. Số liệu trong dải cuối mockup chỉ minh họa.
- Chỉ PO duyệt thiết kế mới hoặc thay đổi đáng kể. Màn hình chưa có mockup được duyệt thì xin duyệt trước khi triển khai.
- Không sửa, ghi đè, đổi tên hay xóa mockup gốc. Duyệt hình thức không cho phép chức năng mà nghiệp vụ hoặc API không hỗ trợ.
- Triển khai một màn hình vẫn cần **bản chấp nhận cổng** (người duyệt, ngày, SHA-256, sai khác được duyệt; [ADR 019](../decisions/019-website-visual-baseline-and-staged-mockup-gates.md)), ví dụ [Cổng 1](../specs/GOV-05/07-gate-1-acceptance-record.md).

## Ảnh tái tạo cho Modern Tropical

PO cung cấp ngày 2026-11-28: 48 ảnh tái tạo bằng AI từ mockup đã duyệt. Bản dùng trên website là **WebP** (q95, 21 MB) ở `public/images/modern-tropical/`, tạo cùng ngày theo chỉ thị tối ưu ảnh, không đổi kích thước hay nội dung. Bản **PNG gốc** (118 MB) giữ nguyên ở `asset-originals/modern-tropical/` (`.gitignore` loại, chỉ có trên máy này); không sửa, ghi đè hay xóa khi chủ repo chưa chỉ thị.

- Ảnh PNG gốc mang chữ ký nguồn gốc C2PA (ảnh do AI tạo). Chữ ký không chuyển được sang WebP; mỗi WebP khai IPTC `DigitalSourceType = trainedAlgorithmicMedia`.
- `public/images/` chưa được Git theo dõi; commit hay không do chủ repo quyết.
- Trước production cần PO xác nhận quyền dùng và việc ảnh đại diện đúng khách sạn. Ảnh rộng 1135–2172 px, dưới mức 2400 px của [đặc tả Cổng 1](../specs/GOV-05/06-gate-1-design-specification.md) cho ảnh ngang.

Ghép theo nội dung ảnh đối chiếu với mockup (M01…M13 theo [danh mục](../specs/GOV-05/01-mockup-inventory.md)); tên tệp bỏ đuôi `.webp`:

| Thư mục / tệp | Vị trí trong mockup |
| --- | --- |
| `hero/home`, `hero/rooms`, `hero/booking` | Banner M01, M02, M04 |
| `hero/booking-status`, `hero/manage-booking`, `hero/my-booking-empty` | Banner M06, M07, M08 |
| `hero/gallery`, `hero/about`, `hero/location`, `hero/contact` | Banner M10, M11, M12, M13 |
| `rooms/single` | M01 thẻ, M02 hàng, M03 phòng liên quan |
| `rooms/double` | M01, M02, M03 ảnh chính, M05, M06 |
| `rooms/family` | M01, M02, M06 |
| `rooms/deluxe-sea-view` | M02, M03 phòng liên quan |
| `rooms/balcony-pair`, `rooms/bathroom-vanity`, `rooms/bathroom-shower` | M03 ảnh ban công rộng và ảnh nhỏ 3; ảnh nhỏ 4; ảnh nhỏ 5 |
| `rooms/booking-summary` | M04 tóm tắt đặt phòng |
| `rooms/double-front`, `rooms/balcony-single`, `rooms/family-twin` | M10 ảnh 2, 7, 8 |
| `rooms/double-alternate` | M11 "A Stay to Remember" (ảnh demo nhập qua PMS Admin, [ADR 028](../decisions/028-pms-managed-about-page.md)); M01 dải ảnh 2 |
| `resort/pool-courtyard`, `garden-path`, `dining`, `ocean-pool-loungers` | M10 ảnh 1, 3, 4, 6; `dining` còn ở M01 dải ảnh 3 |
| `resort/villa-dusk`, `frangipani`, `breakfast` | M10 ảnh 9, 10, 12 |
| `resort/pool-story`, `resort/pool-contact` | M11 "A Home in Phu Quoc" và M01 dải ảnh 1; M13 ảnh hồ bơi |
| `destination/beach-sunset`, `aerial-bay` | M10 ảnh 5, 11 |
| `destination/coast-home` | M01 khối vị trí |
| `destination/airport`, `ferry` | M12 cách di chuyển |
| `destination/night-market`, `long-beach`, `dinh-cau`, `cable-car`, `rocky-beach` | M12 bốn điểm tham quan; dải "Plan Your Trip" |
| `decoration/palms-home`, `palms-about` | Nền khối M01 "More Than a Stay"; nền trích dẫn M11 |
| `decoration/palm-outline`, `palm-frond` | M02 góc dưới trái; M05 góc trên trái |
| `decoration/palm-shadow`, `green-leaves`, `booking-empty` | M08 bóng lá trái; lá xanh phải; hình minh họa. FE-08 dùng `green-leaves` cho góc dưới phải và `palm-frond` cho góc trên trái |

Chưa có ảnh khớp hẳn: M01 dải ảnh 4 (gần nhất `destination/beach-sunset`), M03 ảnh nhỏ 2 (gần nhất `rooms/double-alternate`), lá ở góc dưới M04 và mép phải M05, chữ viết tay ở banner M01, bản đồ M12.

**Cách dùng.** Ảnh banner và ảnh khối nội dung (`DV-16`) là tài sản của instance. **Hotel Gallery** do khách sạn quản lý ở PMS ([ADR 026](../decisions/026-pms-managed-hotel-gallery.md), từ 2026-11-29); các ảnh M10 trong bảng trên chỉ dùng để nhập dữ liệu demo qua PMS Admin và làm dữ liệu giả lập. Ảnh phòng của trang phòng chỉ lấy từ PMS: ảnh trong `rooms/` không gắn cứng vào template. Ảnh trang trí của template (ví dụ `decoration/palms-home`) do template tham chiếu.

### Cấu hình ảnh của instance

Thư mục `public/instance/` không được commit. Máy phát triển nối ảnh vào bằng liên kết tượng trưng. Tệp phải có **lúc build** (Next.js chỉ phục vụ tệp `public/` có sẵn). Triển khai bằng Docker (PO 2026-12-01): ảnh đóng vào image từ máy deploy, bước build thay liên kết bằng tệp thật và thất bại khi thiếu ảnh ([STG-WEB/03](../specs/STG-WEB/03-packaging.md#2-build-và-chạy)).

| Tệp mô tả | Nội dung |
| --- | --- |
| `public/instance/hero/hero.json` | Mỗi vị trí một ảnh: `home`, `home-location` (khối vị trí trang chủ), `rooms`, `gallery`, `about`, `location`, `contact`, `booking`, `manage-booking`; mỗi mục có `file` và tùy chọn `headerWash` (không còn tác dụng từ 2026-11-30, ADR 027), `shade`, `focusY`, `mobileFocusX` |

Tên tệp phẳng (chữ thường, số, dấu gạch; `jpg`, `png`, `webp`). Tệp mô tả sai thì bỏ cả tệp và ghi cảnh báo; ảnh thiếu thì bỏ riêng ảnh đó. `public/instance/gallery/` không còn được đọc.

## Ảnh chụp khi kiểm tra

Theo [quy tắc frontend](../coding-rules/frontend.md#độ-trung-thực-với-mockup-bắt-buộc): ảnh chụp Playwright, ảnh so sánh và ảnh cắt từ mockup (U-10) chỉ dùng **tạm** ở ngoài repo, dữ liệu giả lập, **xóa sau khi kiểm**. Không lưu ảnh làm bằng chứng; bản tóm tắt chữ là đủ. Ảnh cắt từ mockup không vào mã, repo hay bản build sản phẩm và không dùng làm ảnh sản phẩm khi chưa rõ quyền.

## Đặt tên và ghi nguồn

- Dùng chữ thường và dấu gạch ngang. Với mockup, đặt tên theo màn hình, viewport hoặc thiết bị, phiên bản và trạng thái duyệt, ví dụ `home-mobile-v02-approved.png`.
- Giữ thư mục phẳng khi ít ảnh. Chỉ tách theo template hoặc tính năng khi có tư liệu tương ứng. Với ảnh nhiều phiên bản, liên kết tới bản hiện hành từ đặc tả hoặc ticket để người triển khai chọn đúng ảnh.
- Ghi nguồn và mục đích tham khảo cạnh ảnh hoặc trong tài liệu liên quan. Dùng liên kết nguồn nếu quyền lưu lại ảnh chưa rõ. Dùng PNG khi cần giữ chi tiết chữ và UI, hoặc WebP/JPEG cho ảnh chụp có thể nén.
- Ảnh đưa vào repo không chứa tên, email, số điện thoại, mã đặt phòng thật hay thông tin nội bộ.
