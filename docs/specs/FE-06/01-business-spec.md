# FE-06 — Tìm phòng, phòng trống và báo giá: đặc tả nghiệp vụ và thiết kế (M0)

**Ngày:** 2026-11-30 · **Người soạn:** Claude Code · **Issue:** `hotel-website#7` (đang mở), cha `hotel-system#30` · **Phụ thuộc:** FE-02, FE-05
**Trạng thái: FE-06 PO ACCEPTED 2026-12-01** ([bản nghiệm thu](10-fe-06-acceptance-record.md)); Design Gate 4 duyệt cùng ngày ([bản chấp nhận](../GOV-05/11-gate-4-acceptance-record.md)). Riêng [địa chỉ khách và giới hạn](08-client-ip-and-rate-limit.md) (06.1, không đổi giao diện) đã triển khai, PO nghiệm thu 2026-12-01. Đã gồm quyết định của PO ở "FE-05 Closure & FE-06 M0 Refinement" và "FE-05 Closure & FE-06 Final M0 Decisions" ([06 mục 3](06-reconciliation-and-open-questions.md#3-quyết-định-đã-có)).
**Căn cứ mã:** website `develop` `abcda33`; PMS `develop-v2` `c0457cbf` (chỉ đọc).

Bộ tài liệu: **01** · [02 thiết kế kỹ thuật](02-technical-design.md) · [03 API và ngân sách](03-api-integration.md) · [04 kiểm thử](04-test-plan.md) · [05 nhóm việc](05-tasks-and-readiness.md) · [06 đối chiếu và quyết định](06-reconciliation-and-open-questions.md) · [07 bản nháp thiết kế](07-gate4-design-draft.html) · [08 địa chỉ khách và giới hạn](08-client-ip-and-rate-limit.md).

## 1. Nguồn

[client-specs](../client-specs.md) mục 5, 6, 7; AC-04…09, AC-19; [WEB-03, 04, 07, 09, 10](../../requirements/acceptance-criteria.md); ADR [002](../../decisions/002-shared-booking-engine.md), [003](../../decisions/003-pms-booking-authority.md), [005](../../decisions/005-nightly-pricing-snapshot.md), [006](../../decisions/006-public-occupancy-capacity.md), [009](../../decisions/009-hotel-time-zone.md), [014](../../decisions/014-po02-booking-request-price-guarantee.md), [017](../../decisions/017-nightly-pricing-flat-and-daily-modes.md), [019](../../decisions/019-website-visual-baseline-and-staged-mockup-gates.md), [021](../../decisions/021-single-menu-font.md), [027](../../decisions/027-photo-banner-standard.md); [GOV-05/01](../GOV-05/01-mockup-inventory.md), [02](../GOV-05/02-business-and-contract-reconciliation.md); [hợp đồng canonical](../../development/contracts/public-api-v1/README.md); Issue #7 (đọc 2026-11-30).

| Mockup | Tệp (`docs/designs/mockups/PMS-0034-…`) | SHA-256 | Dùng cho |
| --- | --- | --- | --- |
| M02 | `room-search-approved.png` | `6398465246cedc91f786ac508925a275fa3d25e59a2f36c1f39bf23dbed5c842` | kết quả tìm phòng |
| M03 | `room-detail-approved.png` | `7e8583492956fd86c0ddf89b82b8b12ce040f64f21ad6944c88cfc619de5645f` | khối "Kiểm tra kỳ lưu trú" |
| M01 | `homepage-approved.png` | `f5bfa7a63575e304c86a3f8c3ee0230b49d17c72b74fde9fe45589a76eab8f36` | thanh tìm phòng trang chủ |
| M04 | `booking-information-approved.png` | `a9c7b305c46727e396c80afbd6e41115ea88360f4af7b1fc0d515067a8b9d5ba` | chỉ để chuẩn bị bàn giao FE-07 |

Không tệp nào bị sửa.

**Bản nháp thiết kế** [07](07-gate4-design-draft.html) bổ sung phần M01–M03 không vẽ (mở bằng trình duyệt trên máy có repo). **PO duyệt ở Cổng 4 (2026-12-01)**; không thay mockup ở phần mockup đã vẽ. Phần mockup đã vẽ vẫn theo mockup và component đã nghiệm thu; header, footer, banner trong bản nháp chỉ vẽ lại gần đúng. Khung: G1 kết quả · G2 báo giá · G3 lựa chọn · G4 biến thể báo giá · G5 trạng thái kết quả · G6 chọn ngày, khách · G7 chi tiết phòng · T1 tablet · M1–M4 mobile.

## 2. Mục tiêu và phạm vi

Khách chọn ngày và số khách, xem loại phòng còn trống và giá do PMS trả, chọn một hay nhiều loại phòng kèm số lượng, nhận **báo giá** của PMS gồm tổng tiền, giá từng đêm, chế độ đặt, chính sách hủy và đặt cọc.

| Trong FE-06 | Ngoài FE-06 |
| --- | --- |
| Bộ chọn khoảng ngày và số khách dùng chung | Thông tin khách, xem lại, gửi đặt phòng, kết quả (**FE-07**) |
| Bật tìm phòng ở trang chủ, danh mục, chi tiết phòng | Hướng dẫn chuyển khoản, trạng thái cọc (PAY-F1) |
| Kết quả theo ngày, hết phòng, chọn nhiều loại phòng | Manage Booking, hủy (FE-08) |
| Báo giá, hết hạn, lỗi nghiệp vụ, PMS gián đoạn | CSP, chống bot, giới hạn ngoài đặt phòng, hardening khác (FE-09) |
| Giảm số lời gọi PMS; địa chỉ khách tin cậy và giới hạn đặt phòng ([08](08-client-ip-and-rate-limit.md)) | Đổi mã PMS, hợp đồng, database, mockup |
| Dữ liệu bàn giao cho FE-07; VI và EN, responsive, accessibility | |

## 3. Luồng

```text
Trang chủ ─┐
Danh mục ──┼─ chọn ngày, khách ─▶ /rooms?checkIn&checkOut&adults&children
Chi tiết ──┘   (chi tiết: kiểm tra ngay trong khối)    │ PMS: availability/search
                                                       ▼
                            chọn loại phòng × số lượng (không gọi PMS)
                                                       │ "Xem tổng giá" → PMS: quotes
                                                       ▼
                            báo giá (15 phút) ─▶ [FE-07: thông tin khách]
```

## 4. Quy tắc nghiệp vụ

| ID | Quy tắc | Nguồn |
| --- | --- | --- |
| BR6-01 | Giá, giá từng đêm, đặt cọc, tổng, tiền tệ, tồn phòng, chế độ, điều khoản lấy nguyên từ PMS. Website **không** cộng, nhân, lấy trung bình giá hay suy ra tình trạng phòng, **trừ** giá trung bình đêm chỉ để hiển thị ở thẻ phòng (BR6-12) | PO; ADR 003, 017 |
| BR6-02 | Ngày lưu trú là ngày lịch `YYYY-MM-DD`; không đổi theo múi giờ trình duyệt. Trả phòng sau nhận phòng, tối đa 366 đêm; người lớn 1…20, trẻ em 0…20 | ADR 009; hợp đồng |
| BR6-03 | Đổi tiêu chí hoặc lựa chọn thì báo giá cũ **không còn hiệu lực**; phản hồi cũ đến sau bị bỏ; không lấy báo giá khi tiêu chí trên biểu mẫu khác tiêu chí của kết quả đang hiện. **Chỉ đổi số khách** (cùng ngày, tiêu chí hợp lệ, lựa chọn đủ chỗ theo ADR 006: người lớn + trẻ em ≤ tổng sức chứa × số lượng; lựa chọn rỗng cũng được) thì website áp dụng ngay vào kết quả đang hiện và URL, giữ lựa chọn, không tìm lại, không tự báo giá: tìm phòng của PMS không lọc hay tính giá theo số khách. Không đủ chỗ hoặc đổi ngày thì vẫn phải tìm lại; PMS vẫn kiểm sức chứa khi báo giá | Issue #7, WEB-04; PO 2026-12-03 |
| BR6-04 | **Hết phòng** (PMS trả `soldOut`) khác **lỗi tải**. Loại phòng PMS không trả trong kết quả thì không hiện và không gắn nhãn hết phòng | AC-04 |
| BR6-05 | Một lần đặt chọn được **nhiều loại phòng**; số lượng mỗi loại từ 0 tới `maxSelectable`, nên không vượt số còn trống | PO; hợp đồng |
| BR6-06 | **PMS quyết** sức chứa và tính hợp lệ của toàn bộ lựa chọn khi báo giá; website hiện sức chứa, không tự chặn | PO; ADR 006 |
| BR6-07 | Thẻ phòng ở kết quả tìm hiện **giá trung bình một đêm của một phòng** (thay giá cả kỳ, PO 2026-12-01); tổng của lựa chọn chỉ có từ báo giá | Issue #7 Round 3; PO 2026-12-01 |
| BR6-12 | Giá trung bình đêm: dùng số của PMS nếu PMS trả (hợp đồng hiện hành **không** trả); nếu không, `subtotal` một phòng chia số đêm, làm tròn nửa lên tới đồng (USD: xu), một đêm thì đúng số của PMS. **Chỉ để hiển thị**: không dùng để tính, so sánh hay gửi đi; tổng và báo giá do PMS quyết | PO 2026-12-01 |
| BR6-08 | Báo giá **không giữ phòng**. Hết hạn thì không dùng được; khách bấm lấy báo giá mới | PO; hợp đồng |
| BR6-09 | Chỉ báo giá đúng tiêu chí và lựa chọn đang hiển thị mới được coi là hiện hành | Issue #7 |
| BR6-10 | Đặt phòng đóng (`bookingEnabled = false` hoặc `BOOKING_UNAVAILABLE`): ô tìm vô hiệu, không hiện giá, có cách liên hệ | U-6; Q6-17 |
| BR6-11 | Chế độ `REQUEST`: không trình bày cọc như khoản phải trả; không câu nào hứa đã giữ hay xác nhận phòng | ADR 004 |
| BR6-12 | Không thu dữ liệu cá nhân; URL chỉ có ngày, số khách, slug và số lượng | bảo mật |
| BR6-13 | Không nói thuế, phí đã gồm hay chưa (hợp đồng không có trường) | client-specs 6 |
| BR6-14 | **FE-06 không tạo reservation, không tạo thanh toán, không gửi email** | PO |
| BR6-15 | Điều kiện đặt phòng chỉ báo sớm bằng dữ liệu PMS đã trả; website không lặp quy tắc của PMS (mục 6) | PO (Q6-09) |

## 5. Màn hình

Khung 1440 theo bản nháp. Màu, bo góc, bóng, phông dùng token của Modern Tropical; không thêm token màu mới.

### S1 — Thanh tìm phòng (trang chủ, `/rooms`; G1, G5, M1)

Hình thức đang có (M01, M02), nay hoạt động: ngày nhận, ngày trả (mở [bộ chọn ngày](#s2--bộ-chọn-khoảng-ngày-và-số-khách-g6-m3)), số khách, nút "Tìm phòng". Không điền sẵn ngày; 2 người lớn, 0 trẻ em. Gửi khi thiếu hoặc sai: mỗi lỗi nằm ngay dưới ô tương ứng (PO 2026-12-01), viền ô sai, focus tới ô đầu tiên sai. Đóng đặt phòng: ô vô hiệu, thông báo và liên hệ.

### S2 — Bộ chọn khoảng ngày và số khách (G6, M3)

**Một component** cho trang chủ, danh mục, kết quả và chi tiết phòng.

| Điều | Thiết kế |
| --- | --- |
| Mở | bấm ô nhận hoặc trả phòng; tiêu đề nêu đang chọn ngày nào |
| ≥ 768 | bảng nổi dưới ô, hai tháng, nút lùi và tới; rộng 672 để ô ngày đạt 44 × 44 (bản nháp vẽ 640) |
| < 768 | toàn màn hình (hộp thoại), các tháng xếp dọc, chân dính đáy; dưới 360 đệm ngang 6 để ô giữ 44 |
| Chọn | chọn ngày nhận rồi tự chuyển sang ngày trả; ngày nhận và ngày trả nền `note`, chữ `primary` đậm, các ngày giữa nền `note` nhạt hơn; có ngay khi mới chọn ngày nhận và giữ khi rê chuột, đổi tháng, mở lại (PO 2026-12-01). Đổi ngày nhận: bấm ô nhận phòng hoặc "Xóa" |
| Chân | khoảng đã chọn, số đêm, "Xóa", "Xong" |
| Không chọn được | trước ngày UTC hôm nay trừ 1; khi chọn ngày trả: ngày không sau ngày nhận và quá 366 đêm. Hiện mờ, gạch. Ngày sát ranh giới theo giờ khách sạn do PMS quyết |
| Ngôn ngữ | tiêu đề tháng, thứ, định dạng theo `vi` ("Tháng 12, 2026"), `en`; tuần bắt đầu Thứ Hai ở cả hai |
| Bàn phím | Enter, Space mở và chọn; ← → ngày, ↑ ↓ tuần, Home, End đầu và cuối tuần, PageUp, PageDown tháng (kèm Shift: năm); Esc đóng, focus về ô. Enter ở ô ngày còn chọn được thì chọn ngày; Enter trên ngày trả đã chọn, ngày không chọn được hoặc ngoài các nút thì như nút "Xong"; không gửi biểu mẫu |
| Trình đọc màn hình | mỗi ngày đọc đủ thứ, ngày, tháng, năm và trạng thái; đổi tháng, đã chọn được thông báo |
| Không có JavaScript | hai ô ngày của trình duyệt trong cùng biểu mẫu |
| Số khách | bảng nổi rộng 300 (mobile: trong hộp thoại), hai bộ tăng giảm: người lớn 1…20, trẻ em 0…20; "Xong" |

Thư viện lịch: `react-day-picker` v10 (PO chấp nhận); kết quả thử ở [02 mục 6](02-technical-design.md#6-bộ-chọn-ngày).

### S3 — `/rooms` chưa có tiêu chí

Giữ nguyên danh mục đã nghiệm thu (lưới thẻ, không giá). Chỉ thanh tìm phòng thành hoạt động.

### S4 — `/rooms` có tiêu chí: kết quả (M02; G1)

| Khối | Dữ liệu | Quy tắc |
| --- | --- | --- |
| Đầu danh sách | số loại phòng; số đêm (số dòng `nightlyBreakdown`), ngày, khách | tiêu chí của kết quả đang hiện |
| Điều kiện | chế độ đặt, liên kết trang Chính sách hủy | từ `site-config` lúc mở trang; chế độ chốt theo báo giá |
| Hàng phòng | ảnh bìa, tên, sức chứa, diện tích, mô tả ngắn, tiện nghi, "Xem chi tiết" | thứ tự theo PMS; thiếu trường thì ẩn, không thay chữ bịa |
| Giá | "Giá trung bình / đêm", số nổi bật, "Cho 1 phòng" (BR6-12). **Không** còn "Giá từng đêm" ở thẻ phòng (PO 2026-12-01) | giá từng đêm và tổng vẫn ở báo giá và Chi tiết loại phòng; PMS không trả đêm nào thì ẩn giá |
| Tình trạng | "Còn phòng" hoặc "Hết phòng cho ngày đã chọn" (ảnh xám, không giá, không bộ đếm) | không nêu số phòng còn |
| Số lượng | bộ tăng giảm 0…`maxSelectable` | hàng đã chọn viền `primary` 2px; `maxSelectable = 0` thì không có bộ đếm |

Không bộ lọc, không sắp xếp.

**Số đo (≥ 1440):** lề trang 72; hai cột 336 và phần còn lại, cách 24. Hàng phòng: ba cột ảnh 325, thông tin, giá 232, cách 20, đệm 12, bo 14, ảnh cao 168, cách hàng 11.

### S5 — "Lựa chọn của bạn" và báo giá (cột trái; G2, G3, G4)

Panel rộng 336, bo 12, đệm 20, dính khi cuộn; cao hơn màn hình thì cuộn trong panel.

| Giai đoạn | Nội dung |
| --- | --- |
| Chưa chọn | câu hướng dẫn, "Xem tổng giá" vô hiệu |
| Đã chọn | mỗi loại: tên × số lượng, sức chứa mỗi phòng, nút bỏ (44×44); câu "Tổng giá do khách sạn tính"; "Xem tổng giá" |
| Đang lấy | nút bận có spinner, không bấm lần hai |
| Báo giá | tiêu đề "Báo giá của bạn". Từng loại: tên × `quantity`, giá từng đêm **cho một phòng** (loại đầu mở sẵn). Tổng `total` trên nền `note`, chữ 22. Chế độ (nhãn). Chính sách hủy nguyên văn và liên kết. Đặt cọc: `deposit.text`; khi `required`, số tiền `requiredAmount` và hạn `depositDeadlineHours` giờ; chưa hiện thông tin ngân hàng. Hiệu lực đếm theo phút, "Phòng chưa được giữ". "Liên hệ khách sạn", "Đổi lựa chọn" |
| `REQUEST` | nhãn "Yêu cầu chờ khách sạn duyệt"; không số tiền cọc phải trả |
| Giá khác lúc tìm | thông báo "Giá đã cập nhật" trên cùng; danh sách được làm mới một lần |
| Hết hạn | thông báo; tổng xám, gạch ngang; "Lấy báo giá mới"; nút bước cuối vô hiệu |

### S6 — Tablet và mobile (T1, M1, M2, M4)

| Rộng | Bố cục |
| --- | --- |
| ≥ 1440 | như S4 |
| 1280–1439 | hai cột; hàng phòng ảnh 240, giá 208 (bản nháp chỉ vẽ 1440) |
| 768–1279 | một cột; hàng phòng ảnh 220 và thông tin, giá thành dải ngang bên dưới; panel nằm dưới danh sách; **thanh dính đáy** cao ≥ 68 |
| < 768 | hàng xếp dọc, ảnh tỉ lệ 1,92; thanh tìm hai cột, nút trọn hàng; báo giá mở trong **tấm trượt từ đáy** (hộp thoại, cao ≤ 90% màn hình, đóng giữ báo giá) |

Thanh dính đáy: chưa chọn thì ẩn · đã chọn: "{n} phòng đã chọn" và "Xem tổng giá" · có báo giá: tổng và "Xem báo giá" · hết hạn: "Báo giá đã hết hạn" và "Lấy báo giá mới". Thanh không che nội dung cuối trang và mục đang focus.

### S7 — Khối "Kiểm tra kỳ lưu trú" ở chi tiết phòng (M03; G7)

Chọn ngày, khách → "Xem phòng trống" tìm ngay trong khối: "Còn phòng" với giá từng đêm và "Cả kỳ, 1 phòng" của đúng loại phòng đó, "Chọn phòng này" chuyển sang S4 với loại đó, số lượng bằng số đã chọn trước khi mở trang chi tiết (link "Xem chi tiết" mang `?room=slug:số`; vào thẳng hoặc chưa chọn thì 1; S4 tìm lại và cắt theo phòng trống mới, kèm thông báo); hoặc "Hết phòng cho ngày đã chọn" và "Đổi ngày"; hoặc lỗi và "Thử lại". Loại phòng không có trong kết quả: "Chưa xem được giá cho phòng này, vui lòng liên hệ khách sạn". Luôn giữ "Liên hệ khách sạn".

### S8 — Nút "Đặt phòng" ở header

Khi đặt phòng mở, trỏ `/rooms` thay vì `/booking`.

## 6. Điều kiện đặt phòng và quy tắc lưu trú

Quyết định R-4: **giữ nguyên hợp đồng**. API hiện có không trả quy tắc lưu trú trước khi báo giá ([03 mục 4](03-api-integration.md#4-điều-kiện-đặt-phòng-biết-được-trước-báo-giá)); PMS kiểm khi tạo báo giá và website nêu rõ kết quả của PMS.

| Thời điểm | Báo cho khách | Nguồn |
| --- | --- | --- |
| Đang nhập tiêu chí | ngày không hợp lệ chắc chắn; giới hạn số khách; đặt phòng đóng | hợp đồng; `site-config` |
| Trang kết quả | chế độ đặt, chính sách hủy; sức chứa từng loại; còn hay hết; số lượng chọn được | `site-config`, danh sách phòng, `availability` |
| PMS từ chối báo giá | đúng quy tắc bị vi phạm kèm giới hạn PMS trả (`rule`, `limit`) và cách sửa; sức chứa | `quotes` |

| `rule` | `vi` | `en` | Hành động |
| --- | --- | --- | --- |
| `MIN_STAY` | Khách sạn yêu cầu ở tối thiểu {limit} đêm | The hotel requires a minimum stay of {limit} nights | Đổi ngày |
| `MAX_STAY` | Khách sạn nhận tối đa {limit} đêm cho một lần đặt | The hotel accepts at most {limit} nights per booking | Đổi ngày |
| `MIN_LEAD_TIME` | Cần đặt trước giờ nhận phòng ít nhất {limit} giờ | Bookings must be made at least {limit} hours before check-in | Đổi ngày |
| `MAX_ROOMS` | Mỗi lần đặt tối đa {limit} phòng | At most {limit} rooms per booking | Giảm số phòng |

Thông báo nằm trong panel "Lựa chọn của bạn" (G3), mất khi tiêu chí hoặc lựa chọn đổi. Website không lưu, suy ra hay tự chặn theo quy tắc. Báo quy tắc ngay khi nhập là backlog B6-1.

## 7. Trạng thái

| Tình huống | Mã | Khách thấy | Hành động | Khung |
| --- | --- | --- | --- | --- |
| Đang tìm | — | khung chờ hàng phòng khi tìm tại chỗ; spinner hiện có khi chuyển trang | — | G5 |
| Tiêu chí đã đổi, chưa tìm lại (đổi ngày, hoặc số khách vượt sức chứa của lựa chọn; BR6-03) | — | "Tiêu chí đã đổi"; "Xem tổng giá" vô hiệu; báo giá bị xóa | Tìm phòng | G3 |
| Dữ liệu nhập sai | kiểm tại website; `INVALID_INPUT` | lỗi cạnh trường | sửa | G5 |
| Không loại phòng nào | danh sách rỗng | "Chưa có phòng phù hợp cho ngày đã chọn" | đổi ngày, liên hệ | G5 |
| Mọi loại hết phòng | `soldOut` | câu gợi ý và các hàng gắn nhãn | đổi ngày | G5 |
| Hết phòng khi báo giá | `SOLD_OUT` | nêu đúng tên loại phòng; danh sách làm mới | chọn lại | G3 |
| Quá sức chứa | `CAPACITY_EXCEEDED` | "Các phòng đã chọn không đủ chỗ cho {n} khách" | thêm phòng, đổi khách | G3 |
| Phòng ngừng bán | `ROOM_TYPE_NOT_PUBLISHED` | làm mới danh sách, báo chung | chọn lại | — |
| Quy tắc lưu trú | `STAY_RULE_VIOLATION` | câu và giới hạn ở [mục 6](#6-điều-kiện-đặt-phòng-và-quy-tắc-lưu-trú) | đổi ngày hoặc số phòng | G3 |
| Đặt phòng đóng | `BOOKING_UNAVAILABLE` | một câu chung, liên hệ | liên hệ | G5 |
| Quá nhiều yêu cầu | `RATE_LIMITED` (PMS hoặc website) | "Bạn có thể thử lại sau {giây}"; nút bật lại khi hết giờ | thử lại | G3, G5 |
| PMS lỗi, quá hạn, sai dữ liệu | `INTERNAL_ERROR`, transport, schema | tìm: khối gián đoạn trong vỏ, giữ tiêu chí. Báo giá: "Chưa lấy được báo giá", giữ lựa chọn | thử lại | G3, G5, G7 |
| Báo giá hết hạn | `expiresAt` | S5 "Hết hạn" | lấy báo giá mới | G4, M4 |
| Giá đổi | so giá đêm | "Giá đã cập nhật" | xem lại | G4 |
| Phòng trên URL không còn chọn được | — | báo "Một lựa chọn trước đó không còn phù hợp" | chọn lại | — |

Không hiện mã, `message`, `requestId`, `roomTypeCode` của PMS. Không tự gọi lại.

## 8. Chuỗi giao diện đề xuất

| Vị trí | `vi` | `en` |
| --- | --- | --- |
| Tìm | Tìm phòng · Xem phòng trống · Đang tìm phòng… · Xem chi tiết | Search Rooms · Check availability · Searching… · View details |
| Chọn ngày | Chọn ngày · Chọn ngày nhận phòng, rồi ngày trả phòng · {n} đêm · Xóa · Xong | Select date · Select check-in, then check-out · {n} nights · Clear · Done |
| Khách | {n} người lớn, {m} trẻ em · Người lớn · Trẻ em | {n} adults, {m} children · Adults · Children |
| Kết quả | {n} loại phòng · Giá trung bình / đêm · Cho 1 phòng · Tối đa {n} khách | {n} room types · Average price / night · For 1 room · Up to {n} guests |
| Báo giá, Chi tiết | Giá từng đêm · Cả kỳ, 1 phòng (khối kiểm tra kỳ lưu trú) | Nightly rates · Whole stay, 1 room (stay check) |
| Tình trạng | Còn phòng · Hết phòng cho ngày đã chọn · Tất cả loại phòng đã hết cho ngày đã chọn · Chưa có phòng phù hợp cho ngày đã chọn | Available · Sold out for these dates · All room types are sold out for these dates · No rooms match these dates |
| Lựa chọn | Lựa chọn của bạn · Chưa chọn phòng nào. Chọn số lượng ở từng loại phòng. · Tối đa {n} khách/phòng · Tổng giá do khách sạn tính, hiện sau khi bấm nút. · Xem tổng giá · Đang lấy báo giá… · Bỏ · {n} phòng đã chọn | Your selection · No rooms selected yet. Choose a quantity for each room type. · Up to {n} guests per room · The hotel calculates the total; press the button to see it. · See total price · Getting your quote… · Remove · {n} rooms selected |
| Báo giá | Báo giá của bạn · Giá cho một phòng · Tổng tiền · Chính sách hủy · Xem trang Chính sách hủy · Đặt cọc · Không yêu cầu đặt cọc. · Cần đặt cọc trong {h} giờ sau khi đặt · Thông tin chuyển khoản chỉ có sau khi đặt. · Đổi lựa chọn · Xem báo giá | Your quote · Price per room · Total · Cancellation policy · View cancellation policy · Deposit · No deposit required. · Deposit due within {h} hours of booking · Transfer details are provided after booking. · Change selection · View quote |
| `REQUEST` | Yêu cầu đặt phòng chưa phải trả cọc. Phòng chưa được giữ cho tới khi khách sạn xác nhận. | No deposit is due with a booking request. Rooms are not held until the hotel confirms. |
| Hiệu lực | Báo giá còn hiệu lực {m} phút. Phòng chưa được giữ. · Báo giá đã hết hạn · Lấy báo giá mới để tiếp tục. · Lấy báo giá mới | This quote is valid for {m} more minutes. Rooms are not held. · This quote has expired · Get a new quote to continue. · Get a new quote |
| Chế độ | Xác nhận ngay khi đặt · Yêu cầu chờ khách sạn duyệt | Confirmed when you book · The hotel reviews your request |
| Chi tiết phòng | Chọn phòng này · Liên hệ khách sạn · Chưa xem được giá cho phòng này, vui lòng liên hệ khách sạn | Choose this room · Contact the hotel · We can't show a price for this room, please contact the hotel |
| Trước FE-07 | Liên hệ khách sạn | Contact hotel |
| Thông báo | Giá đã cập nhật · Giá trong báo giá khác giá lúc tìm. Danh sách phòng đã được làm mới. · Tiêu chí đã đổi · Bấm “Tìm phòng” để cập nhật danh sách trước khi xem tổng giá. | Prices updated · The quoted price differs from the search. The room list has been refreshed. · Your search has changed · Press “Search Rooms” to update the list before seeing the total. |
| Lỗi | Chọn ngày trả phòng sau ngày nhận phòng. · Các phòng đã chọn không đủ chỗ cho {n} khách · Thêm phòng hoặc đổi số khách. · Khách sạn yêu cầu ở tối thiểu {n} đêm · {room} không còn đủ phòng · Chưa lấy được báo giá · Lựa chọn của bạn vẫn được giữ. · Chưa xem được phòng trống · Đang có nhiều yêu cầu · Thử lại sau {s} giây · Đổi ngày · Thử lại · Đổi ngày nhận hoặc trả phòng. · Giảm số phòng. · Danh sách đã được làm mới. Chọn lại số lượng. · Đổi ngày hoặc liên hệ khách sạn. · Tiêu chí của bạn vẫn được giữ. · Vui lòng thử lại. · Một lựa chọn trước đó không còn phù hợp | Choose a check-out date after check-in. · The selected rooms cannot accommodate {n} guests · Add a room or change the guests. · The hotel requires a minimum stay of {n} nights · Not enough {room} rooms left · We couldn't get a quote · Your selection is kept. · We couldn't check availability · Too many requests · Try again in {s} seconds · Change dates · Try again · Change your check-in or check-out date. · Reduce the number of rooms. · The list has been refreshed. Choose quantities again. · Change dates or contact the hotel. · Your search is kept. · Please try again. · A previous selection is no longer available |
| Đóng | Đặt phòng trực tuyến đang tạm đóng · Vui lòng liên hệ khách sạn để đặt phòng. | Online booking is temporarily closed · Please contact the hotel to book. |

Chuỗi đã có trong website (tiêu đề khối, đặt phòng đóng, gián đoạn) dùng lại nguyên văn khi trùng nghĩa. `deposit.text` và chính sách hủy là chữ khách sạn nhập; "Không yêu cầu đặt cọc." chỉ dùng khi `type = NONE` và văn bản rỗng.

## 9. Tiêu chí nghiệm thu

| ID | Tiêu chí | Truy vết |
| --- | --- | --- |
| AC-F6-01 | Tìm phòng ở trang chủ, `/rooms` và khối chi tiết hoạt động ở `vi`, `en`; tiêu chí giữ nguyên khi chuyển trang, đổi ngôn ngữ, Back, Forward, tải lại | client-specs 7 |
| AC-F6-02 | Kiểm ngày và số khách ở website và theo phản hồi PMS; lỗi cạnh trường, focus tới lỗi đầu; không gọi PMS khi tiêu chí sai | Issue #7 |
| AC-F6-03 | Ngày và giá từng đêm khớp phản hồi PMS, giống nhau khi trình duyệt ở múi giờ khác | AC-19, WEB-03 |
| AC-F6-04 | Kết quả đúng loại phòng, thứ tự, `subtotal`, giá từng đêm; website không tự tính | AC-08, ADR 017 |
| AC-F6-05 | Hết phòng hiện nhãn, không chọn được; khác lỗi tải và khác không có kết quả | AC-04 |
| AC-F6-06 | Chọn nhiều loại phòng, số lượng trong `maxSelectable`; lựa chọn khớp báo giá; đổi số lượng không gọi PMS | AC-05, 06 |
| AC-F6-07 | Phản hồi của lượt cũ bị bỏ; không có báo giá khi tiêu chí hoặc lựa chọn không khớp | WEB-04 |
| AC-F6-08 | Báo giá hiện tổng, từng đêm, chế độ, chính sách hủy, đặt cọc đúng PMS ở `INSTANT` và `REQUEST`, có và không đặt cọc | client-specs 7 |
| AC-F6-09 | Hết hạn: không dùng được, lấy lại bằng thao tác của khách; không tự tạo báo giá | BR6-08 |
| AC-F6-10 | Mọi tình huống ở mục 7 cho đúng màn và hành động; thiếu tồn một loại thì lựa chọn đó không có báo giá | AC-07, WEB-07 |
| AC-F6-11 | Đặt phòng đóng: không giá, không gọi tìm hay báo giá khi đã biết đóng, có liên hệ | BR6-10 |
| AC-F6-12 | Phản hồi giao dịch `no-store`; không khóa, origin PMS, `roomTypeCode`, dữ liệu cá nhân trong HTML, response, URL, log; kết quả `noindex`, ngoài sitemap | AC-20, WEB-10 |
| AC-F6-13 | 320, 390, 768, 1280, 1440 không cuộn ngang với tên dài, giá lớn, kỳ dài; dùng được bằng bàn phím; thay đổi trạng thái được báo cho công nghệ hỗ trợ; chữ đạt AA | AC-21, WEB-09 |
| AC-F6-14 | `429` từ website hoặc PMS hiện thời gian chờ, không tự gọi lại, giữ tiêu chí và lựa chọn | OPS-2 |
| AC-F6-15 | Dữ liệu bàn giao FE-07 đủ và đúng ([02 mục 9](02-technical-design.md#9-bàn-giao-sang-fe-07)) | Q6-15 |
| AC-F6-16 | So với M01, M02, M03 và bản thiết kế được duyệt ở 1440, 768, 390; kiểm trên localhost `/` và `/en`, không lỗi console hay API | quy tắc frontend |
| AC-F6-17 | Bộ chọn ngày đúng S2 ở cả bốn nơi: VI, EN, ngày vô hiệu, bàn phím, mobile, không có JavaScript | Q6-06 |
| AC-F6-18 | Số lời gọi PMS đo được của từng thao tác không vượt [ngân sách](03-api-integration.md#6-ngân-sách-lời-gọi) | Q6-04, 05 |
| AC-F6-19 | Điều kiện được báo theo mục 6; bốn quy tắc lưu trú hiện đúng giới hạn PMS trả; website không tự chặn theo quy tắc | R-4 |

AC-F6-20…27 (địa chỉ khách tin cậy và giới hạn) ở [08 mục 9](08-client-ip-and-rate-limit.md#9-tiêu-chí-nghiệm-thu).

**Không thuộc FE-06:** AC-06 phần "tạo đúng một reservation" và AC-07 phần ghi (FE-07).
