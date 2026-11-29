# UI-01, UI-02, UI-03 — Kế hoạch kiểm thử

**Ngày:** 2026-11-29 · **Trạng thái:** đã chạy, kết quả ở [mục 4](#4-kết-quả-2026-11-29). [Tiêu chí](01-business-spec.md#8-tiêu-chí-nghiệm-thu)

Dữ liệu ghi chỉ trên database thử hoặc bản sao. Không gọi PMS production. Ảnh chụp chỉ tạm, ngoài repo, rồi xóa; kết quả ghi bằng chữ.

## 1. PMS

Phân loại LARGE (migration, hợp đồng, nhiều module). Chỉ chạy test theo phạm vi qua `python3 scripts/test/pms_test.py --size … --tests …`; không chạy toàn bộ khi PO chưa cho phép. Test trình duyệt chạy với `-Dresponsive.screenshots=false`.

| ID | Nội dung | Mức | AC |
| --- | --- | --- | --- |
| TP-ML-P01 | Migration: chuỗi sạch; nâng cấp từ V97 có dữ liệu giữ nguyên từng giá trị; kiểm định nghĩa CHECK, trigger append-only còn nguyên; `check_migration_integrity.py` | migration | 01 |
| TP-ML-P02 | Quy tắc: giới hạn, markup, ký tự điều khiển, 2 dòng slogan, cặp điểm nổi bật (bỏ cặp trống, EN không VI) | unit | 02, 07 |
| TP-ML-P03 | Nháp → publish: trường mới vào snapshot; sửa riêng EN tính là thay đổi; nháp không xuất hiện ở API công khai; chống trùng, 409, audit | integration | 02 |
| TP-ML-P04 | Quyền: không quyền không sửa được trường mới; chỉ Publish xem, không sửa | integration | 02 |
| TP-ML-P05 | Fallback: bảng trường × `vi`/`en` × có/thiếu; `fallbackFields` | unit | 09 |
| TP-ML-P06 | API: không `locale` giống hệt trước (thân và `ETag`); `locale` lạ 400; `ETag` hai locale khác nhau, `304` đúng; preview theo token; phản hồi thật khớp schema | integration | 10, 11, 13 |
| TP-ML-P07 | Loại phòng: lưu tên và mô tả EN, khóa phiên bản, audit; chưa đủ điều kiện vẫn `404` | integration | 08 |
| TP-ML-P08 | Chính sách hủy: revision có EN; bất biến; `UNCHANGED`; quote, đặt phòng, hủy không đổi hành vi | integration | 14 |
| TP-ML-P09 | Trình duyệt, ba màn hình: đổi tab, huy hiệu thiếu, giữ dữ liệu, lỗi ở tab ẩn, bàn phím, không JS, 1440 và 390 | browser | 07 |
| TP-ML-P10 | Drift hợp đồng (`PublicApiContractDriftTest`) | unit | 13 |

| TP-ML-P11 | Tiện ích: validation (icon lạ, thiếu tên VI, giới hạn, 13 mục, dòng trống), thứ tự, ẩn, nháp không lộ, publish, audit, fallback, quyền | unit + integration | 18, 19 |
| TP-ML-P12 | Admin card tiện ích: thêm, xóa, lên xuống, công tắc, tab, lỗi | browser | 19 |

## 2. Website

`pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm test:e2e`, `pnpm test:pms-build`, `pnpm test:boundary`.

| ID | Nội dung | AC |
| --- | --- | --- |
| TP-ML-W01 | Validator, fixture, negative control, kiểu sinh (25 schema) | 13 |
| TP-ML-W02 | Adapter: URL có `locale`; kho `ETag` tách theo locale, `304` không lẫn; khử trùng lặp theo locale | 11, 12 |
| TP-ML-W03 | View model và component: có/thiếu eyebrow, slogan; `lang="vi"` khi fallback; không phần tử rỗng; khối báo pháp lý | 04, 09 |
| TP-ML-W04 | E2E mock: `/` và `/en` hiện nội dung tương ứng; đổi ngôn ngữ không tải tài liệu, không tải trước, Back/Forward đúng; đếm lời gọi PMS bằng trước | 08, 12 |
| TP-ML-W05 | E2E: phông Slogan chỉ ở Slogan; mọi phần tử khác dùng phông menu; không request phông ra ngoài | 05 |
| TP-ML-W06 | PMS trả hình dạng cũ: website hiện gián đoạn, không lỗi trắng | 13 |
| TP-ML-W07 | Regression FE-01…FE-04, GN: toàn bộ unit và E2E hiện có | 15 |

| TP-ML-W08 | Khối About: 0, 1, 3, 6, 8 mục; khối chữ một chỗ; icon theo khóa, khóa lạ; `lang` fallback | 16, 18, 19 |
| TP-ML-W09 | E2E: lưới 3 × 2 ở 1440, không tràn ở 320, 390, 768; số lời gọi PMS không đổi | 17, 20 |

## 3. Tích hợp và nghiệm thu (M4)

Trên PMS local theo môi trường chọn ở ML-Q06, Chromium và WebKit:

| ID | Nội dung |
| --- | --- |
| TP-ML-I01 | Nhập VI/EN thật qua Admin, publish, thấy trên `/` và `/en`; sửa bản dịch, publish lại, nội dung mới hiện ngay |
| TP-ML-I02 | So trực tiếp với mockup trang chủ ở 1440; xem 320, 390, 768, 1280: không tràn ngang, không chồng lên header hay thanh tìm phòng |
| TP-ML-I03 | Đo tương phản Eyebrow, Slogan trên điểm ảnh nền thật và trên nền trắng thử; so gradient, lớp tối với bản cũ |
| TP-ML-I04 | Thiếu eyebrow, thiếu slogan, thiếu cả hai; nội dung dài tối đa; dấu tiếng Việt chồng cao (ặ, ễ, ỵ) không bị cắt |
| TP-ML-I05 | Thiếu từng bản dịch; chính sách chưa dịch; điểm nổi bật dịch một phần |
| TP-ML-I06 | Gọi API trực tiếp không `locale` so với bản chụp trước nâng cấp |
| TP-ML-I07 | So khối About với mockup; cấu hình tiện ích thật ở Admin, ẩn một mục, đổi thứ tự, publish, xem `/` và `/en` |

## 4. Kết quả 2026-11-29

PMS chạy test trên bản sao cô lập của working tree, database Testcontainers dùng một lần. Không đụng PMS đang chạy, database cục bộ, PMS production.

### 4.1 PMS (`python3 scripts/test/pms_test.py`)

| Phạm vi | Kết quả |
| --- | --- |
| 40 lớp test không dùng trình duyệt thuộc phạm vi ảnh hưởng (website, loại phòng, chính sách hủy, API công khai, BE-17…19, migration, hợp đồng) | **639/639 đạt** |
| `CancellationPolicyEditor`, `CancellationPolicyPageHeader`, `RoomTypeDetailAjax`, `RoomTypeWebsite` (trình duyệt) | 33/33 đạt |
| `WebsiteSettingsBrowserTest` (Chromium, WebKit) | 30/38 đạt. **8 lỗi có sẵn từ HEAD gốc** (ML-C15); test mới về ngôn ngữ và tiện ích đạt |
| `scripts/flyway/check_migration_integrity.py` | Đạt: 58 migration được bảo vệ không đổi |

Không chạy toàn bộ bộ test PMS (cần PO cho phép). TP-ML-P09: chưa kiểm bằng trình duyệt tắt JavaScript.

### 4.2 Website

| Lệnh | Kết quả |
| --- | --- |
| `pnpm typecheck`, `pnpm lint`, `pnpm format:check` | Đạt |
| `pnpm test` | 1110/1110 (35 tệp) |
| `pnpm test:e2e` (build production; Chromium, WebKit, node-checks; mock PMS) | **305/305** (gồm nội dung Hero dài tối đa ở 5 bề rộng) |
| `pnpm test:boundary`, `pnpm test:pms-build` | Đạt (route thử của `pms-build-check` được cập nhật truyền `locale`) |
| `pnpm test:pms-live` | Không chạy: cần PMS thật đang phục vụ bản mới |

Thay đổi test cần PO biết: kiểm tra ranh giới lớp tối dưới header nới ngưỡng **riêng WebKit** từ 7 lên 10 (ML-C17); kiểm tra tương phản trên ảnh trắng đo Eyebrow, Slogan theo đúng màu kem (chặt hơn trước).

### 4.3 Tích hợp M4: PMS thật + website bản build

Một test tạm (ngoài repo) khởi động PMS của working tree ở cổng ngẫu nhiên với database dùng một lần, nạp dữ liệu giả lập, rồi chạy website bản build trên Chromium và WebKit. **232 kiểm tra, 0 lỗi.**

| Nội dung | Kết quả |
| --- | --- |
| `vi`, `en` ở 320, 390, 768, 1280, 1440 | Slogan đúng ngôn ngữ; sáu tiện ích đúng thứ tự (mục ẩn và mục thứ bảy không hiện); không tràn ngang; chữ Hero giữa header và thanh tìm phòng |
| Chiều cao banner (px) | 1280, 1440: 572; 768: 556–560; 390: 555–576; 320: 576–597 |
| Tương phản thấp nhất trên ảnh khách sạn / ảnh trắng giả lập | Eyebrow 6,0 / 4,6; Slogan 5,8 / 4,6; mô tả 5,3 / 4,78; tiêu đề (cần 3) 4,3 / 3,29 |
| Đổi ngôn ngữ | Không tải lại tài liệu; nội dung, tên phòng, footer cùng đổi; mục chưa dịch hiện bản gốc với `lang="vi"` |
| Lời gọi PMS mỗi lượt trang chủ | 6 (`site-config`, `website-content`, danh mục, 3 chi tiết); ảnh phòng qua proxy tải lần đầu. Không tăng |
| Admin (Chromium) | Nháp không lộ; publish đổi `ETag` và website hiện ngay; đổi thứ tự tiện ích; tên phòng EN; chính sách hủy: điền từ bản đang áp dụng, thêm EN, chỉ có hiệu lực sau kích hoạt; không `locale` giữ 10 trường; `locale` lạ 400; 390 và 768 không tràn ngang |

TP-ML-I06: so hình dạng và `ETag` không `locale` bằng integration test và fixture canonical; **chưa** so từng byte với phản hồi chụp từ PMS trước nâng cấp trên dữ liệu cục bộ.

Lỗi phát hiện và đã sửa trong M4: bộ chuyển ngôn ngữ bị cắt nút "Tiếng Việt" ở cột trái Cài đặt website (1440); tương phản chữ kem dưới 4,5:1 trên ảnh trắng; Slogan dài đè lên dòng mô tả 5–19 px ở mọi bề rộng. Ảnh chụp tạm đã xóa.

