# GOV-05 — Đặc tả Cổng 1: nền giao diện cho FE-03

**Ngày:** 2026-11-27 (viết lại theo chính sách trung thực mockup) · **Issue:** `hotel-website#1`, phục vụ `hotel-website#4` · **Trạng thái:** **Cổng 1 được Product Owner chấp nhận 2026-11-27** ([bản chấp nhận](07-gate-1-acceptance-record.md)); triển khai ở FE-03 theo chỉ thị cùng ngày.

Đặc tả này **mô tả lại thiết kế đã có**, không tạo thiết kế mới. Giá trị đo và độ không chắc ở [03](03-design-system-baseline.md). Quy trình triển khai và nghiệm thu trực quan: [quy tắc frontend](../../coding-rules/frontend.md#độ-trung-thực-với-mockup-bắt-buộc).

| Nhãn | Nghĩa |
| --- | --- |
| **ĐÃ DUYỆT** | PO, ADR hoặc đặc tả đã chốt |
| **CHUẨN** | Trích từ mockup; áp dụng theo chính sách trung thực |
| **XẤP XỈ** | Gần nhất với mockup nhưng không xác định chính xác được |
| **SAI KHÁC** | Khác mockup; mã `DV-xx` ở [02 mục 9](02-business-and-contract-reconciliation.md#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác); mã vỏ `DV-01`…`DV-16` **đã duyệt 2026-11-27** |
| **BỔ SUNG** | Mockup không có; suy từ ngôn ngữ thị giác của mockup; **được chấp nhận cùng Cổng 1** |

**Sửa đổi sau chấp nhận (2026-11-27, theo chỉ thị PO "Approved Mockups Only" và "Approved Design Fidelity & Screenshot Policy"):**

1. Thiết kế được duyệt là 12 ảnh `-approved`; **M09 là bản nháp**, đã bỏ khỏi mục 3, 8 và 10.
2. Chấp nhận chung Cổng 1 **không** duyệt thiết kế mới: mục **BỔ SUNG** không phải thích ứng responsive hay điều chỉnh cụ thể đã duyệt thì **chờ PO duyệt thiết kế** ([FE-03/06](../FE-03/06-reconciliation-and-open-questions.md#2-thiết-kế-chờ-po-duyệt)).
3. Mockup đứng trên token, phông và đặc tả này; giá trị ở mục 5, 7, 9 đã chỉnh theo đo mockup khi triển khai.
4. Không lưu ảnh chụp làm bằng chứng (AC-F3-02).

## 1. Điều đã duyệt

| Nội dung | Nguồn |
| --- | --- |
| 12 mockup `-approved` là chuẩn hình thức (M09 là nháp); giữ bố cục, header, footer, điều hướng, màu, chữ, nút, thẻ, ảnh, bo góc, bóng, căn lề, khoảng cách, icon; độ trung thực là tiêu chí nghiệm thu bắt buộc | Chỉ thị PO 2026-11-27 |
| Điều chỉnh vì nghiệp vụ phải nhỏ nhất; thay đổi đáng kể cần duyệt | Cùng chỉ thị |
| Template Modern Tropical – Bright & Fresh | ADR 012; [client-specs 3.2](../client-specs.md#32-modern-tropical) |
| Không hardcode tên, ảnh, giá, địa chỉ, chính sách; bàn phím, label, responsive | client-specs 3.2, 10 |
| VI (mặc định) và EN (`/en`) bằng `next-intl`; Tailwind 4; UI tự viết; Lucide được duyệt cho task sau | FE-01 |
| Template không import `lib/pms`; không phục vụ bản cũ | Kiến trúc client; FE-02 PO-4 |

**Trạng thái duyệt (2026-11-27):** D5-02…D5-09 được chấp nhận kèm điều kiện ([05 mục 3](05-approval-and-fe03-readiness.md#3-quyết-định-và-ảnh-hưởng-của-chính-sách)); `DV-01`…`DV-16` được duyệt. `DV-20`…`DV-40` và màn hình của cổng 2–6 **chưa được duyệt**.

## 2. Phạm vi Cổng 1

**Trong:** header, menu, footer, bộ chuyển ngôn ngữ, banner hero, token, chữ, kích thước, nút, liên kết, focus, trường nhập, room card nền, chỉ báo trạng thái, hộp thoại, loading, empty, error, not-found, tạm gián đoạn, đặt phòng tạm đóng. **Ngoài:** bố cục từng trang và luồng nghiệp vụ (cổng 2–6).

## 3. Ảnh chuẩn cho từng thành phần

| Thành phần | Ảnh chuẩn | Vùng so sánh khi nghiệm thu |
| --- | --- | --- |
| Header đặc | M03 (chính), M07, M10, M02, M04, M05 | Phần header |
| Header trên ảnh | M01, M13 (trong suốt); M12, M11 (dải mờ) | Header và banner |
| Banner hero | M10, M13, M12 | Banner |
| Footer | M03 (chính), M10, M01 | Footer |
| Menu có "My Booking" | M07 | Header |
| Nút | M01, M03, M05 | Nút |
| Trường nhập, select | M04, M13, M07 | Ô nhập |
| Room card | M01 (dọc), M03 (gọn) | Thẻ |
| Trạng thái, thông báo | M05, M07, M04, M06 | Nhãn, hộp |
| Breadcrumb | M03, M13 | Dòng breadcrumb |

## 4. Token màu

| Token | Giá trị | Nhãn | Tương phản chính |
| --- | --- | --- | --- |
| `bg` | `#FBF7F1` | CHUẨN | — |
| `surface-card`, `surface-panel` | `#FEFEFE`, `#FCF8F4` | CHUẨN | — |
| `primary` | `#17391F` | CHUẨN theo trung vị; gộp các sắc là `DV-11` | trắng trên nút 12,8; trên `bg` 12,0 |
| `footer` | `#102C21` | CHUẨN theo trung vị (`DV-12`) | trắng 15,0; `#CFD2D0` 9,8 |
| `heading`, `text` | `#030F0D`, `#191919` | CHUẨN | trên `bg` 18,3 và 16,5 |
| `muted` | `#676665` | CHUẨN (M01 nhạt hơn: `DV-10`) | trên `bg` 5,4 |
| `accent-soft` | `#E0CFB7` | CHUẨN | `primary` trên nó 8,4 |
| `eyebrow` | mockup `#AF8462` (3,0:1) → **`#8C694E`** (4,6:1) | SAI KHÁC `DV-07` | |
| `control-border` | mockup `#D2D4D4` (1,4:1) → **`#8E9090`** (3,0:1) | SAI KHÁC `DV-08` | |
| `required`, `danger` | mockup `#F11C24` (4,0:1) → **`#E11A22`** (4,5:1) | SAI KHÁC `DV-09` | |
| `border-soft` | `#E8E4DE` | XẤP XỈ, chỉ trang trí | |
| `success` | `#D3FCD3` / `#083A0F` | CHUẨN | 11,5 |
| `warning` | `#FEEABD` / `#4A1D04` | CHUẨN | 12,1 |
| `error` | `#FCCEC9` / `#910709` | CHUẨN | 6,6 |
| `neutral` | `#E9E8E7` / `#3A3D3E` | nền CHUẨN, chữ XẤP XỈ | 9,0 |
| `info` | `#D2DFF3` / `#17325C` | nền CHUẨN, chữ XẤP XỈ | 9,5 |
| `available`, `note`, `total-row` | `#E3EAD4`, `#EFF1DB`, `#E6E8D6` | CHUẨN | chữ đậm ≥ 10 |
| `focus` | viền 2 px `primary`, cách 2 px; trên nền tối `accent-soft` | BỔ SUNG, dùng màu có sẵn | 12,0 trên `bg`; 9,8 trên `footer` |

`DV-07`…`DV-10` đã được duyệt nên dùng giá trị đạt WCAG AA ở bảng trên. Chữ trạng thái luôn kèm icon.

**Chữ trên ảnh hero:** trong mockup, chữ trắng trên ảnh đạt 4,3–4,7:1 nhờ vùng trái tối; eyebrow trên ảnh 2,2:1. Dựng lại **gradient tối bên trái** như ảnh; với ảnh thật sáng hơn, tăng độ đục tại vùng chữ cho tới khi chữ nhỏ đạt 4,5:1 (lớp `#030F0D` độ đục 0,57 đủ cả trên điểm trắng) (`DV-14`).

## 5. Chữ

**Thay đổi 2026-11-29 ([ADR 021](../../decisions/021-single-menu-font.md)):** tiêu đề dùng cùng Reddit Sans, trọng lượng 600, giãn chữ −0,01em; Newsreader không còn dùng. Dòng "Tiêu đề" trong bảng dưới giữ làm lịch sử; thang cỡ chữ vẫn áp dụng.

| Mục | Giá trị | Nhãn |
| --- | --- | --- |
| Tiêu đề | **Newsreader** 500, `font-optical-sizing: none`, `font-variation-settings: "opsz" 36` | XẤP XỈ, khớp nhất đo được |
| Thân, menu, nhãn, nút | **Reddit Sans** 400, 500, 600 | XẤP XỈ |
| Chữ viết tay ở M01 | Không dựng vì là nội dung hardcode (`DV-03`) | SAI KHÁC |

**ĐÃ KIỂM** (build thử `next/font/google` trong bản sao tạm): hai phông đủ **146/146** chữ tiếng Việt, **có `₫`**, có `tnum`; giấy phép OFL; 3 tệp mỗi phông (khoảng 240 KB và 85 KB tổng mọi subset); CSS không trỏ máy chủ phông ngoài. Cơ chế `next/font/google` cần mạng tới Google lúc build (đã thấy thất bại khi chặn mạng ở lần thử trước với phông khác); `next/font/local` chưa chạy thử (U-5).

D5-08 đề nghị **đánh giá** Playfair Display và Be Vietnam Pro: đã đánh giá, **không khớp** mockup ([03 mục 3](03-design-system-baseline.md#3-chữ-quan-sát-và-kết-quả-so-phông)), nên không đề xuất dùng.

### Thang chữ

| Vai trò | 1440 (theo mockup) | 768 | 390 | line-height |
| --- | --- | --- | --- | --- |
| Hero | 84 | 56 | 40 | 1,15 |
| Tiêu đề mục | 40–60 theo màn | 36 | 30 | 1,2 |
| Tiêu đề khối, tên phòng | 21–35 theo màn | giữ | 20–24 | 1,25 |
| Mô tả hero | 19 | 18 | 16 | 1,5 |
| Thân, menu | 16 | 16 | 16 | 1,6 |
| Eyebrow (in hoa, giãn 0,18em) | 14 | 13 | 12–13 | 1,5 |

Cột 1440 là XẤP XỈ theo mockup; 768 và 390 là BỔ SUNG. Kiểm dấu tiếng Việt ở tiêu đề; tăng `line-height` tới 1,25 nếu dấu chạm nhau.

**Chỉnh theo đo mockup khi triển khai (1440):** tiêu đề hero M01 84; banner trang 80 (M10, M12, M13), 74 (M11), 68 (M02), 50 (M07). Mô tả hero **21** (thay 19), 17 ở banner gọn. Eyebrow banner từ 1280 giãn theo màn (PO 2026-11-28): M01 0,42 · M02 0,31 · M07 0,18 · M10 0,6 · M11 0,43 · M12 0,48 · M13 0,37 (em); dưới 1280 là 0,18em.

## 6. Icon

Nét mảnh một màu `primary` (CHUẨN). **Lucide React** `1.81.0` (đã cài ở FE-03; PO cho phép phiên bản này sau khi kiểm giấy phép ISC, tương thích React 19, chính sách tuổi phát hành và `pnpm audit`; không nâng lên 1.82.0 chỉ để khớp đề xuất cũ). Icon mockup không có tương ứng gần (ví dụ xe điện) dùng icon gần nhất và ghi sai khác ở cổng của màn dùng nó.

## 7. Kích thước và bố cục (khung 1440)

| Mục | Giá trị | Nhãn |
| --- | --- | --- |
| Container | nội dung 1296, lề 72 | XẤP XỈ |
| Header | cao 76 | XẤP XỈ |
| Footer | cao khoảng 117, hai hàng | XẤP XỈ |
| Nút header, nút chính | cao 45 và 48, bán kính 8 | CHUẨN ±2 |
| Ô nhập | cao 44, bán kính 8 | CHUẨN ±2 |
| Khối nổi, thẻ lớn | bán kính 12 và 14 | CHUẨN ±2 |
| Ảnh | bán kính 6 | XẤP XỈ |
| Bóng khối nổi | `0 8px 24px rgb(3 15 13 / 0.08)` | XẤP XỈ, chỉnh theo ảnh chụp |
| Tỉ lệ ảnh | theo [03 mục 4](03-design-system-baseline.md#4-bố-cục-kích-thước-bo-góc-quan-sát-khung-1440); thẻ phòng 1,92 | CHUẨN |
| Banner | theo từng màn: M01 572, M11 515, M13 380, M12 352 (gồm header); M10 318, M02 và M07 228 (dưới header đặc) | XẤP XỈ |

Thành phần chung có giá trị khác nhau giữa các ảnh dùng giá trị đại diện ở trên; chênh lệch với ảnh của từng màn được ghi trong tóm tắt kiểm tra trực quan của task.

## 8. Header, footer, điều hướng, ngôn ngữ

**Thay đổi 2026-11-29 ([ADR 022](../../decisions/022-homepage-banner-header-and-overlay.md)):** header trong suốt trên ảnh banner dùng gradient kem đậm nhất 14%, tắt hẳn 16 px dưới header. Chỗ chưa đạt 4,5:1 ghi ở backlog thay vì thêm lớp sáng đậm hơn như câu `DV-14` dưới đây.

### Header: giữ biến thể theo từng màn (CHUẨN)

| Biến thể | Trang dùng | Ảnh |
| --- | --- | --- |
| `solid` | Tìm phòng, chi tiết phòng, đặt phòng, kết quả, tra cứu, Gallery | M02–M05, M07, M10 |
| `transparent` | Trang chủ, Contact | M01, M13 |
| `overlay` (dải mờ) | About, Location | M11, M12 (chi tiết đặt phòng chỉ có bản nháp M09) |
| `solid` (BỔ SUNG) | Trang không có mockup: danh mục, chính sách, 404 | — |

Trên `transparent` và `overlay`, nếu ảnh thật làm chữ menu dưới 4,5:1 thì thêm lớp sáng như `overlay` (`DV-14`). Đề xuất cũ "một header đặc cho mọi trang" **được rút** vì trái yêu cầu giữ hình thức header.

### Bố cục

- Header: lockup trái · menu giữa · địa cầu, mã ngôn ngữ, mũi tên · nút. Mục đang chọn gạch chân `primary`.
- Lockup: biểu tượng cọ và `hotelName` bằng phông tiêu đề (`DV-01`, U-8).
- Footer một hàng theo M03: lockup · menu · vạch · "EN | VI"; đường kẻ; bản quyền trái, `tagline` phải (`DV-03`), thêm liên kết chính sách ở hàng dưới (`DV-04`); không icon mạng xã hội (`DV-02`); không dùng biến thể 4 cột của M08 (`DV-06`).

### Mục menu

| VI | EN | Đường dẫn | Trong mockup |
| --- | --- | --- | --- |
| Trang chủ | Home | `/` | mọi ảnh |
| Phòng | Rooms | `/rooms` | mọi ảnh |
| Thư viện ảnh | Gallery | `/gallery` | mọi ảnh |
| Giới thiệu | About | `/about` | mọi ảnh |
| Vị trí | Location | `/location` | mọi ảnh |
| Liên hệ | Contact | `/contact` | mọi ảnh |
| Đặt phòng của tôi | My Booking | `/manage-booking` (D5-04) | **chỉ M07** (`DV-05`, U-4) |
| Nút: Đặt phòng | Book Now | `/booking` | mọi ảnh trừ M08 |
| Chính sách riêng tư · Điều khoản · Chính sách hủy | Privacy · Terms · Cancellation policy | `/privacy`, `/terms`, `/cancellation-policy` | không ảnh (`DV-04`) |

**Bề rộng (ĐÃ KIỂM bằng phông đề xuất, tên mẫu 24 px):** menu tiếng Việt đủ 7 mục cần khoảng 1167 px (chữ 15), **1227 px** (16), 1286 px (17); tiếng Anh 1071–1177 px. Menu đầy đủ từ **1280** với chữ không quá 16 px; dưới 1280 dùng nút menu.

### Ngôn ngữ

Header: nút địa cầu, mã và mũi tên mở hai liên kết. Footer: "EN | VI". Giữ nguyên trang; `vi` không đi qua chuyển hướng `/vi`; chỉ dịch chuỗi UI. Sơ đồ và chuỗi mẫu dùng tiếng Việt; **so ảnh dùng `en`** vì mockup tiếng Anh.

## 9. Dữ liệu của vỏ và ảnh

| Phần | Nguồn | Khi thiếu |
| --- | --- | --- |
| Tên lockup | `site-config.hotelName` | trang tạm gián đoạn |
| Khẩu hiệu footer | `site-config.tagline` | `""` ⇒ ẩn |
| Liên hệ (trạng thái đóng, gián đoạn) | `site-config.contact` | ẩn trường rỗng |
| Nút đặt phòng | `bookingEnabled` | `false` ⇒ U-6 |
| Template | `site-config.template` | mã lạ ⇒ Modern Tropical và cảnh báo |

**Ảnh hero.** Hợp đồng không có ảnh cấp khách sạn. Không có nguồn ảnh thì banner của mockup **không tái hiện được**: đây là sai khác lớn nhất (`DV-16`). D5-02 (ảnh tĩnh theo instance, ngoài mã template, đúng vị trí và tỉ lệ) **đã được chấp nhận**; cơ chế đặt tệp của instance chốt khi FE-04 dùng banner ([FE-03/06](../FE-03/06-reconciliation-and-open-questions.md)). Vị trí: `home`, `rooms`, `gallery`, `about`, `location`, `contact`, `booking`, `manage-booking`. Quy tắc quyền: khách sạn cung cấp và xác nhận quyền bằng văn bản; ghi tệp, chủ sở hữu, căn cứ, người xác nhận, ngày; người nhận diện được phải đồng ý; **không dùng ảnh trong mockup làm ảnh sản phẩm** khi chưa rõ quyền; ảnh ngang rộng ít nhất 2400 px, không chữ nhúng. Ảnh phòng và Gallery chỉ lấy từ PMS.

**Cơ chế đã triển khai (FE-03).** Ảnh banner của một instance đặt ở `public/instance/hero/` (bị `.gitignore` loại) kèm `hero.json`: mỗi vị trí `{ "file": "…", "headerWash"?: true, "shade"?: "strong", "focusY"?: 0–100, "mobileFocusX"?: 0–100 }` (thêm 2026-11-28: `focusY` đặt khung cắt dọc; `mobileFocusX` đặt khung cắt ngang dưới 768px). Tệp phải có lúc build; cách đưa vào từng instance thuộc FE-11. Lớp tối mặc định đo theo mockup; theo `DV-14`, người lắp ảnh đo tương phản và khai `shade: "strong"` khi chữ nhỏ dưới 4,5:1, `headerWash` khi cần cả dải sáng. Từ 2026-11-28, header trong suốt không khai `headerWash` có gradient nền sáng nhẹ (nhạt hơn `headerWash`), không viền hay quầng sáng quanh chữ và nút; trang chủ dùng cách này để sát M01.

## 10. Component

| ID | Component | Hình thức chuẩn | Bổ sung (mockup không có) |
| --- | --- | --- | --- |
| K-01 | Header | Mục 8 | trạng thái đặt phòng tạm đóng |
| K-02 | Menu mobile, tablet | — | hộp thoại phủ, nền `bg`, mục chữ như header, gạch chân mục chọn, nút đặt phòng cuối; Escape, giữ và trả focus |
| K-03 | Footer | Mục 8 | xếp dọc |
| K-04 | Chuyển ngôn ngữ | M01–M13 | danh sách mở |
| K-05 | Nút chính, phụ, tròn, chip | [03 mục 7](03-design-system-baseline.md#7-thành-phần-quan-sát) | hover tối hơn `primary` 12%; focus; disabled `neutral`; đang xử lý giữ bề rộng; phá hủy dùng `danger` |
| K-06 | Liên kết, liên kết mũi tên | M01 | hover, focus |
| K-07 | Ô nhập, textarea | M04, M13 | focus; lỗi: viền và câu `danger`, `aria-describedby`; disabled |
| K-08 | Select, checkbox | M04; checkbox ở M02 | như K-07; hành vi gốc của trình duyệt |
| K-09 | Tóm tắt lỗi form | — | hộp thông báo `error` đầu form, liên kết tới trường |
| K-10 | Room card | M01: ảnh tỉ lệ 1,92; nhãn số khách trên ảnh ở góc trái dưới; thân `surface-card` có tên, hàng cuối, nút tròn | thiếu ảnh: khung `neutral` giữ tỉ lệ. Giá và mô tả: `DV-20`, `DV-21` |
| K-11 | Nhãn trạng thái | M05, M06, M07 | đủ 8 trạng thái; hủy dùng xám (`DV-13`) |
| K-12 | Hộp thông báo | M04, M05, M06 | biến thể lỗi |
| K-13 | Hộp thoại | — | `<dialog>` gốc, `surface-panel`, bán kính 14, bóng khối nổi, nút như K-05 |
| K-14 | Loading, skeleton | — | khối `neutral` đúng hình bố cục; chữ cho công nghệ hỗ trợ; tắt hiệu ứng khi giảm chuyển động |
| K-15 | Empty | gợi ý từ M08: minh họa icon, tiêu đề serif, một câu | |
| K-16 | Error | — | như K-15 với nút thử lại; không lộ lỗi nội bộ |
| K-17 | Not-found | — | như K-15, liên kết trang chủ và phòng |
| K-18 | Tạm gián đoạn; đặt phòng đóng | — | trang không dữ liệu khách sạn; dải `warning` |
| K-19 | Khung ảnh | bán kính và tỉ lệ ở mục 7 | fallback; `alt` từ hợp đồng |
| K-20 | Banner hero | M10, M13, M12: eyebrow, tiêu đề serif trắng, mô tả, gradient trái | không ảnh: nền `surface-panel`, chữ tối |
| K-21 | Breadcrumb | M03, M13 | mobile chỉ mục cha |

Mục ở cột "Bổ sung" được ghi chấp nhận cùng Cổng 1; theo sửa đổi sau chấp nhận, phần không phải thích ứng responsive hay điều chỉnh cụ thể đã duyệt **chờ PO duyệt thiết kế** ([FE-03/06](../FE-03/06-reconciliation-and-open-questions.md#2-thiết-kế-chờ-po-duyệt)). Vùng chạm tối thiểu 44 × 44 px.

## 11. Responsive: thích ứng từ desktop, không thiết kế mới

Giữ nguyên màu, phông, bo góc, nút, thẻ, icon, thứ tự mục. Chỉ đổi sắp xếp.

| Khối | Từ 1280 | 768–1279 | 390 (kiểm cả 320) |
| --- | --- | --- | --- |
| Header | như mockup | lockup · nút đặt phòng · ngôn ngữ · nút menu; giữ biến thể nền | lockup · nút đặt phòng nhỏ hơn · nút menu |
| Banner | chiều cao theo màn | khoảng 75% | khoảng 60%, gradient phủ cả vùng chữ, tiêu đề xuống dòng |
| Khối nổi chồng banner | một hàng | lưới 2 × 2 | xếp dọc, chỉ chồng mép khi không che chữ |
| Lưới thẻ phòng | 3 cột | 2 cột | 1 cột, giữ tỉ lệ ảnh |
| Hàng phòng ngang | như M02 | ảnh trái, giá và nút xuống dưới | ảnh trên |
| Hai cột (form và tóm tắt, thông tin và form) | như mockup | một cột | một cột |
| Dải cột icon | 4 hoặc 6 cột | 2–3 cột | 1–2 cột |
| Footer | một hàng | hai hàng | xếp dọc, thứ tự trái sang phải thành trên xuống dưới |

Lề container: 72, 32, 16 px. Không cuộn ngang.

```text
Sơ đồ bố cục bằng chữ, không phải mockup
390   [cọ Sunset House]      [Đặt phòng] [≡]      menu: [cọ Sunset House]        [×]
      ┌ ảnh hero + gradient ───────────┐                 Trang chủ ___ (gạch chân)
      │ EYEBROW · Tiêu đề serif        │                 Phòng … Liên hệ
      └────────────────────────────────┘                 (Đặt phòng của tôi nếu duyệt)
      ▣ thẻ phòng 1 cột (ảnh 1,92)                       EN | VI
      footer nền xanh: lockup · menu · EN | VI ·         [ Đặt phòng ]
      đường kẻ · © · khẩu hiệu · chính sách
```

## 12. Hình ảnh cần có cho FE-03

**Desktop: không cần ảnh mới** cho vỏ. 12 mockup `-approved` là chuẩn (mục 3).

**Tablet và mobile:** chỉ thị yêu cầu ghi hành vi responsive bằng văn bản nơi không có mockup (mục 11), nhưng không nói văn bản đó có thay yêu cầu ảnh 390 và 768 của GOV-05 và Issue #4 hay không (**U-9**).

| U-9 | Ảnh mới tối thiểu cho FE-03 |
| --- | --- |
| Chấp nhận đặc tả chữ (đề xuất) | **0** |
| Vẫn đòi ảnh | **3**, dẫn xuất từ mockup desktop: `shell-mobile-v01-draft.png` (390), `shell-mobile-menu-v01-draft.png` (390), `shell-tablet-v01-draft.png` (768) |

Ảnh không được sinh khi chưa có cho phép riêng. Đề xuất ba ảnh trước đây (gồm một ảnh desktop) được thay bằng bảng này.

**Ảnh dùng khi so sánh:** nghiệm thu cần ảnh banner tương đương mockup trong môi trường test. Quyền của ảnh trong mockup chưa rõ; đề xuất cắt vùng banner **lúc chạy so sánh, chỉ ở máy cục bộ**, không đưa vào mã, repo hay bản build (U-10).

## 13. Tiêu chí nghiệm thu FE-03 (đã chấp nhận, bổ sung Issue #4)

| ID | Tiêu chí |
| --- | --- |
| AC-F3-01 | Header (ba biến thể), banner, footer, nút, ô nhập, room card **khớp sát** ảnh chuẩn ở mục 3 tại khung 1440; không còn sai khác đáng kể chưa duyệt |
| AC-F3-02 | Đã so trên website chạy thật với mockup được duyệt theo quy tắc frontend, có tóm tắt chữ; ảnh chụp chỉ dùng tạm và đã xóa |
| AC-F3-03 | Ở 768 và 390 khớp mục 11 (và ảnh đã duyệt nếu U-9 đòi); không cuộn ngang ở 320…1440 với tên dài, cả `vi` và `en` |
| AC-F3-04 | Token mục 4 là biến theme của Modern Tropical; component không viết mã màu trực tiếp |
| AC-F3-05 | Phông qua `next/font`, đủ tiếng Việt, trình duyệt không gọi máy chủ phông ngoài |
| AC-F3-06 | Registry: mã lạ ⇒ Modern Tropical và cảnh báo; dữ liệu thiết yếu sai ⇒ tạm gián đoạn |
| AC-F3-07 | Menu, hộp thoại: bàn phím, Escape, giữ và trả focus; focus nhìn thấy |
| AC-F3-08 | Chuyển ngôn ngữ giữ trang; hai tệp bản dịch đủ khóa |
| AC-F3-09 | Không hardcode tên, giá, địa chỉ, chính sách hay dữ liệu mockup trong component; template không import `lib/pms` |
| AC-F3-10 | Loading, empty, error, not-found, tạm gián đoạn, đặt phòng đóng; không lộ lỗi nội bộ |
| AC-F3-11 | `lint`, `typecheck`, `format:check`, `test`, `build`, `test:boundary`, E2E Chromium và WebKit đạt (cần nhưng **chưa đủ** nếu thiếu AC-F3-01…03) |
| AC-F3-12 | Chỉ thêm phụ thuộc đã duyệt |
| AC-F3-13 | Chỉ dựa vào mockup `-approved`; không triển khai màn từ bản nháp; thiết kế không có mockup và sai khác chưa duyệt được liệt kê để PO duyệt; mockup gốc không đổi |

## 14. Danh sách duyệt Cổng 1 (PO điền)

| # | Nội dung | Duyệt | Ngày |
| --- | --- | --- | --- |
| 1 | Quyết định ảnh hưởng vỏ: D5-02, D5-04, D5-05, D5-07, D5-08 | ☑ | 2026-11-27 |
| 2 | Sai khác của vỏ `DV-01`…`DV-16`, từng dòng ([02 mục 9](02-business-and-contract-reconciliation.md#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác)) | ☑ | 2026-11-27 |
| 3 | Token và phông xấp xỉ (mục 4, 5) | ☑ | 2026-11-27 |
| 4 | Phần bổ sung không có trong mockup (mục 10) | ☑ | 2026-11-27 |
| 5 | Responsive bằng văn bản (mục 11) và U-9 | ☑ | 2026-11-27 |
| 6 | Ảnh chuẩn của vỏ (mục 3), ghi SHA-256 theo [01 mục 5](01-mockup-inventory.md#5-định-danh-tệp-để-gắn-phê-duyệt-với-đúng-phiên-bản) | ☑ | 2026-11-27 |
| 7 | Ngưỡng đánh giá trực quan (quy tắc frontend), dùng làm dấu hiệu xem xét | ☑ | 2026-11-27 |
| 8 | Tiêu chí AC-F3-01…12 | ☑ | 2026-11-27 |
| 9 | Sửa đổi cần cho FE-03 ([05 mục 4](05-approval-and-fe03-readiness.md#4-sửa-đổi-cần-thiết)) | ☑ | 2026-11-27 |

Dòng 4 (phần bổ sung) bị thu hẹp bởi sửa đổi sau chấp nhận ở đầu tài liệu.

Các dấu ☑ do Claude Code ghi theo chỉ thị "GOV-05 Gate 1 Final Acceptance & FE-03 Implementation" của Product Owner; phạm vi chính xác ở [07](07-gate-1-acceptance-record.md). Cùng chỉ thị đó cho phép triển khai FE-03.
