# GOV-05 — Chuẩn hình thức trích từ mockup (T4)

**Ngày:** 2026-11-27 (trích lại từ ảnh theo chính sách trung thực mockup) · Mã mockup ở [01](01-mockup-inventory.md).

**ĐÃ DUYỆT** (chỉ thị PO "Mandatory Mockup Fidelity Policy", 2026-11-27): 12 ảnh `-approved` trong [`docs/designs/mockups/`](../../designs/mockups/) (M09 là bản nháp) là **chuẩn hình thức có thẩm quyền**. Token phải trích từ ảnh; chỗ không xác định chính xác dùng xấp xỉ gần nhất và ghi độ không chắc. Chuẩn hình thức **không** đồng nghĩa màn hình đã được duyệt.

**Quyết định PO sau khi trích (2026-11-27):** chỉ 12 ảnh `-approved` là chuẩn. M09 (`my-booking-detail-draft.png`) là bản nháp: quan sát từ M09 trong tài liệu này không làm căn cứ triển khai.

**Đính chính khi triển khai FE-03:** M12 cao **≈ 352** gồm header (267 là phần dưới header); độ tối nền sau chữ banner đo trên M07, M10…M13 ở [FE-03/04](../FE-03/04-test-plan.md#4-kiểm-tra-trực-quan).

Tài liệu này ghi **điều đo hoặc thấy được**. Giá trị chọn cho FE-03 và sai khác chờ duyệt ở [06](06-gate-1-design-specification.md) và [02 mục 9](02-business-and-contract-reconciliation.md#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác).

## 1. Cách đo và độ không chắc

| Mục | Cách làm | Độ không chắc |
| --- | --- | --- |
| Quy đổi kích thước | Mỗi ảnh được coi là bản desktop ở tỉ lệ chưa biết, co về **1440 px** (hệ số 1440 / bề rộng ảnh: 1024, 1199, 1374, 1536) | **Giả định.** Phù hợp một phần: bán kính nút và bề rộng nội dung gần nhau giữa các ảnh; chiều cao hero, footer lệch nhiều |
| Màu | Trung vị vùng điểm ảnh trên mọi ảnh có phần tử; "đại diện" = trung vị theo kênh | Ảnh raster có nhiễu, gradient; ±4 đến ±25 mỗi kênh tùy vai trò |
| Hộp, chiều cao | Lan vùng màu quanh điểm chọn | ±2 px ở tỉ lệ ảnh |
| Bán kính | Ước từ góc phóng 8 lần | ±2 px |
| Phông | So tương quan hình chữ với 68 họ phông hỗ trợ tiếng Việt | Xếp hạng tương đối; chữ trong ảnh có thể không thuộc phông thật nào |
| Bóng, khoảng cách dọc | Nhìn | Không đo được |

## 2. Màu (QUAN SÁT)

| Vai trò | Đại diện | Lệch tối đa | Giá trị theo ảnh |
| --- | --- | --- | --- |
| Nền trang | **`#FBF7F1`** | 4 | M01 `#F7F6F3`, M02 `#FBF6EF`, M03 `#FCF8F3`, M07 `#FAF5F0`, M11 `#FDF9F4`, M13 `#FBF7F1`… (12 ảnh) |
| Nút chính | **`#17391F`** | 25 | M01 `#182A1D`, M02 `#1E3F1B`/`#20411A`, M03 `#15301F`, M04 `#304828`, M05 `#274C27`, M06 `#173621`, M07 `#12472C`, M09 `#11391B`, M10 `#244F2A`, M11 `#092C1C`, M12 `#10391E`, M13 `#11391F` |
| Footer | **`#102C21`** | 12 | M01 `#172520`, M03 `#142B1F`, M05 `#10352D`, M07 `#103122`, M10 `#0C3223`, M11 `#092B1D`, M13 `#122C1F`… (11 ảnh) |
| Chữ tiêu đề | **`#030F0D`** (mực đậm nhất) | — | gần đen ngả xanh; M04, M05 ngả xanh đen lam |
| Chữ thân | **`#191919`** | — | M03, M11, M13 (`#343637`) |
| Chữ phụ | **`#676665`** | — | M10 `#676665`, M06 `#636363`, M01 thẻ `#818384` (nhạt hơn hẳn) |
| Eyebrow | **`#AF8462`** | — | M01 `#B4A794`, M03 `#BC9E75`, M07 `#AF8455`, M12 `#8F7959` |
| Thẻ phòng | `#FEFEFE` | — | M01 |
| Khối nổi (thanh tìm, thẻ form) | `#FCF8F4`…`#FDF9F6` | — | M02, M07 |
| Nút tròn mũi tên | `#E0CFB7` | — | M01, M03 |
| Viền ô nhập | `#D2D4D4`…`#DBDBD9` | — | M07, M13 |
| Dấu bắt buộc | `#F11C24` | — | M07 |
| Chữ footer | trắng và `#CFD2D0` | — | M01 |
| Chờ duyệt | nền `#FEEABD` / `#FCE3BF`, chữ `#4A1D04` | — | M05, M06, M07 |
| Đã xác nhận | nền `#D3FCD3` / `#C6ECC9`, chữ `#083A0F` | — | M06, M07 |
| Từ chối | nền `#FCCEC9` | — | M07 |
| Đã hủy | M06 nền `#FEDAD7` chữ `#910709` (đỏ); M07, M09 xám `#E9E8E7` | — | **Mâu thuẫn trong bộ ảnh** |
| Hết hạn | nền `#D2DFF3` | — | M07 |
| Còn phòng; hộp lưu ý; hàng tổng | `#E3EAD4`; `#EFF1DB`; `#E6E8D6` | — | M02, M04 |

## 3. Chữ (QUAN SÁT và kết quả so phông)

Serif cho tiêu đề (hero, mục, tên phòng và giá ở M02, mã đặt phòng); sans cho menu, thân, nhãn, nút; chữ viết tay chỉ ở M01; eyebrow sans in hoa giãn rộng.

### So phông (ĐÃ KIỂM 2026-11-27)

Cách làm: cắt dòng chữ từ ảnh, dựng cùng câu bằng từng phông, co về đúng hộp chữ rồi tính tương quan; "rộng" là tỉ lệ bề ngang tự nhiên so với ảnh (1,00 là khớp). Tiêu đề: 5 mẫu (M01, M07, M10, M12, M13), 35 họ serif. Thân: 4 mẫu (M03, M07, M10, M13), 33 họ sans.

| Vai trò | Phông | Tương quan | Rộng | Hạng |
| --- | --- | --- | --- | --- |
| Tiêu đề | **Newsreader** (`opsz` 36, 500) | **0,84** | **1,02** | 1 |
| | STIX Two Text 500 | 0,81 | 1,07 | 3 |
| | Crimson Text 600 | 0,80 | 1,06 | 4 |
| | Playfair Display 700 (đề xuất cũ) | 0,68 | 1,08 | 17/35 ở lượt chính |
| Thân | **Reddit Sans** 400 | **0,78** | **0,97** | 1 |
| | Raleway 400 | 0,76 | 1,02 | 2 (nhìn khác rõ) |
| | Be Vietnam Pro 400 (đề xuất cũ) | 0,59 | 1,05 | 27/33 |

Đã nhìn tờ so sánh song song: Newsreader và Reddit Sans khớp hình chữ và bề ngang rõ rệt hơn hai phông đề xuất cũ. `opsz` 72 cho kết quả kém (0,75), nên cỡ quang học phải cố định 36.

### Cỡ chữ suy ra ở khung 1440

| Vai trò | Giá trị | Khoảng đo | Ảnh |
| --- | --- | --- | --- |
| Hero | ≈ 84 | 79–89 | M01, M10, M13 |
| Tiêu đề mục | theo màn | 35–60 | M01 40, M07 35, M13 49, M10 60 |
| Tiêu đề khối, tên phòng | theo màn | 21–35 | M02 27, M03 21, M04 35 |
| Mô tả hero | ≈ 19 | một mẫu | M10 |
| Thân | ≈ 16 | 15–17 | M03, M07, M13 |
| Menu | ≈ 16 | 13–20 | M02 18, M03 16, M07 13, M10 20 |
| Eyebrow | ≈ 14 | ước từ chiều cao chữ, kém chắc | M01, M07 |

## 4. Bố cục, kích thước, bo góc (QUAN SÁT, khung 1440)

| Mục | Giá trị đại diện | Khoảng |
| --- | --- | --- |
| Bề rộng nội dung; lề mỗi bên | ≈ 1300; ≈ 70 | 1245–1340 |
| Chiều cao header | ≈ 76 | 66–82 |
| Nút "Book Now" (cao) | ≈ 45 | 37–49 |
| Nút hành động chính (cao) | ≈ 48 | 40–59 |
| Ô nhập (cao) | ≈ 43 | 38–44 |
| Footer một hàng (cao) | ≈ 117 | 105–186 |
| Bán kính nút, ô nhập | ≈ 8 | 6–10 |
| Bán kính khối nổi, thẻ lớn | ≈ 12–14 | |
| Bán kính ảnh | ≈ 4–8 | |
| Bóng khối nổi | mềm, mờ, lan rộng | không đo |

**Tỉ lệ ảnh (rộng : cao):** thẻ phòng trang chủ 1,92 (M01) · hàng phòng 2,21 (M02) · ảnh chính chi tiết 1,84, ảnh nhỏ 1,61 (M03) · dải ảnh trang chủ 1,90 · ảnh liên hệ 2,19 (M13) · ảnh tóm tắt 1,60 (M04) · ảnh kết quả 2,50 (M05).

**Chiều cao banner (gồm header khi header nằm trên ảnh):** M01 ≈ 572 · M11 ≈ 515 · M13 ≈ 380 · M10 ≈ 318 · M12 ≈ 267 · M02 ≈ 227 (dưới header) · M07 ≈ 223 (dưới header) · M09 ≈ 176.

## 5. Header (QUAN SÁT, đã đo mép dưới)

Chung: trái là biểu tượng cọ + tên hai dòng (serif; dòng hai in hoa giãn chữ); giữa là menu sans, mục đang chọn gạch chân xanh; phải là icon địa cầu + "EN" + mũi tên, rồi nút xanh bo nhỏ.

| Biến thể | Ảnh | Đặc điểm |
| --- | --- | --- |
| **Đặc** (nền kem, nằm trên ảnh banner) | M02, M03, M04, M05, M07, M10 | M03 có đường kẻ mảnh; M05 bóng nhẹ |
| **Dải mờ gần đặc** trên ảnh | M09, M12 | Mép dưới rõ |
| **Dải mờ nhạt** trên ảnh | M08, M11 | Mép dưới thấy một phần |
| **Trong suốt** trên ảnh | M01, M06, M13 | Không mép; chữ tối trên trời sáng |

**Menu:** 6 mục Home, Rooms, Gallery, About, Location, Contact; **M07 thêm "My Booking"**; **M08 thay "Book Now" bằng nút "My Booking"**. Mục đang chọn không nhất quán (M06 chọn Home; M04, M08, M09 không chọn).

## 6. Footer (QUAN SÁT)

Mẫu đa số (M01, M03, M05, M06, M07, M09…M13): nền xanh đậm; hàng trên: lockup trái, menu giữa, icon mạng xã hội + vạch + "EN | VI" phải; đường kẻ mảnh; hàng dưới: bản quyền trái, khẩu hiệu phải (nghiêng ở M03, M05). M08: 4 cột (giới thiệu, liên hệ, liên kết nhanh, theo dõi). M02, M04: không có footer.

## 7. Thành phần (QUAN SÁT)

| Thành phần | Hình thức |
| --- | --- |
| Nút chính | Đặc xanh, chữ trắng đậm vừa, thường có icon trái hoặc mũi tên phải |
| Nút phụ | Viền xanh mảnh, nền trong, chữ xanh (M05, M06, M09) |
| Nút tròn | Nền be, mũi tên xanh, góc phải dưới thẻ (M01, M03) |
| Chip | Bo tròn hết; đang chọn nền xanh (M10) |
| Liên kết mũi tên | Chữ đậm + "→" ở góc phải tiêu đề mục |
| Ô nhập | Nhãn đậm phía trên, dấu `*` đỏ, icon trong ô, viền mảnh, nền trắng ấm |
| Thanh tìm phòng | Khối nổi chồng mép banner; ba ô icon + nhãn nhỏ + giá trị đậm, vạch ngăn; nút bên phải |
| Thẻ phòng dọc | Ảnh trên, nhãn số khách nền tối mờ ở góc trái dưới ảnh; thân trắng: tên, mô tả, giá; nút tròn (M01) |
| Hàng phòng | Ảnh trái, thông tin giữa, vạch dọc, giá + nhãn + nút phải (M02) |
| Thẻ phòng ngang gọn | Ảnh trái, tên, meta, giá, nút tròn (M03) |
| Khối tóm tắt | Tiêu đề serif, ảnh + tên, dòng meta icon trái giá trị phải, bảng giá, hàng tổng nền xanh nhạt, hộp lưu ý, nút rộng (M04) |
| Nhãn trạng thái | Bo tròn, icon + chữ (M05, M06, M09); thẻ giải thích có vòng tròn icon (M07) |
| Hộp thông báo | Nền nhạt, icon tròn trái, tiêu đề đậm (M04, M05, M06) |
| Dải tính năng | Cột icon nét mảnh + tiêu đề đậm + dòng phụ, vạch ngăn (M01, M11, M13) |
| Trang trí | Lá cọ mờ ở mép (M02, M04, M05, M08) |
| Icon | Nét mảnh, một màu xanh đậm |

**Không có trong bất kỳ ảnh nào:** hover, focus, disabled, lỗi trường, loading, empty, error, 404, hộp thoại, menu di động, bộ chọn ngày và khách khi mở.
