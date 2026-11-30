# GOV-05 — Độ phủ màn hình và yêu cầu responsive (T3)

**Ngày:** 2026-11-27 · Mã mockup ở [01](01-mockup-inventory.md); quyết định `D5-xx` ở [05](05-approval-and-fe03-readiness.md#3-quyết-định-và-ảnh-hưởng-của-chính-sách).

## 1. Quy tắc bắt buộc hiện hành

| Nguồn | Yêu cầu |
| --- | --- |
| Issue `hotel-website#1` | Mỗi màn hình của `mockup-requirements-issue-30.md` mục 1 có mockup trong `docs/designs/mockups/` đúng quy tắc đặt tên; mỗi mockup ghi rõ "đã duyệt"; ghi nguồn và quyền ảnh; dữ liệu giả |
| [mockup-requirements](../../designs/mockup-requirements-issue-30.md) mục 1 | Danh sách màn hình, trạng thái và viewport: **mobile 390, tablet 768, desktop 1440** |
| [designs/README](../../designs/README.md) | Tên `<màn hình>-<viewport>-v0X-<draft\|approved>.png`; ghi trạng thái duyệt và nguồn |
| ADR 012, plan (Definition of Ready) | Không làm UI khi mockup **tương ứng** chưa duyệt |
| Chỉ thị PO "Mockup Fidelity" (2026-11-27) | Mockup hiện có là chuẩn hình thức; tablet, mobile thích ứng từ desktop và ghi hành vi bằng văn bản nơi không có mockup; duyệt màn hình vẫn áp dụng |

Các quy tắc **không nói** trạng thái phải là ảnh toàn màn hình hay được đặc tả ở mức component. Đề xuất cho phép đặc tả chữ cho tablet và trạng thái component (D5-09, [05 mục 2](05-approval-and-fe03-readiness.md#2-mô-hình-duyệt-theo-đợt-d5-09-đã-chấp-nhận)). **Có hiệu lực từ 2026-11-27** ([ADR 019](../../decisions/019-website-visual-baseline-and-staged-mockup-gates.md)).

## 2. Độ phủ theo danh sách bắt buộc

✔ có ảnh (chưa duyệt, còn sai lệch) · ✖ thiếu · — không bắt buộc.

| # | Màn hình | Trạng thái bắt buộc | Desktop | Tablet | Mobile | Ảnh hiện có | Còn thiếu |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Trang chủ | Mặc định, branding theo PMS | ✔ | ✖ | ✖ | M01 | tablet, mobile |
| 2 | Room Catalog | Đủ dữ liệu; thiếu ảnh; có Sold Out | ✖ | ✖ | ✖ | Không (M02 là kết quả tìm theo ngày) | toàn bộ |
| 3 | Room Type Detail | Gallery đủ; một ảnh | ✔ (đủ) | ✖ | ✖ | M03 | một ảnh; tablet, mobile |
| 4 | Search / Select Rooms | Loading; có phòng; Sold Out; lỗi tải | ✔ (có phòng) | ✖ | ✖ | M02 | loading, Sold Out, lỗi; chọn số lượng; tablet, mobile |
| 5 | Guest Info | Lỗi validate | ✖ | ✖ | ✖ | M04 chỉ có trạng thái đã điền, không lỗi | lỗi validate ở ba viewport |
| 6 | Review & Confirm | Giá đổi; chế độ đổi | ✖ | — | — | Không | toàn bộ (desktop tối thiểu) |
| 7 | Kết quả Instant | Đã xác nhận | ✖ | ✖ | ✖ | Không | toàn bộ, gồm khối cọc và "chưa rõ cọc" |
| 8 | Kết quả Request | Đã nhận, chờ duyệt | ✔ | ✖ | ✖ | M05 | tablet, mobile |
| 9 | Kết quả chưa rõ | Timeout | ✖ | — | — | Không | toàn bộ (desktop tối thiểu) |
| 10 | Manage — tra cứu | Form; thông báo chung | ✔ (form) | ✖ | ✖ | M07, M08 | thông báo sau gửi; tablet, mobile |
| 11 | Manage — chi tiết và hủy | Còn hạn; quá hạn | ✖ | ✖ | ✖ | M09 là nháp, trái quy tắc | toàn bộ |
| 12 | Gallery / Contact / Location | Mặc định | ✔ ✔ ✔ | ✖ | ✖ | M10, M13, M12 | tablet, mobile |
| 13 | Trạng thái chung | empty, loading, error cho mọi màn hình | ✖ | ✖ | ✖ | Không | toàn bộ |

**Cách đếm (hàng 1–12):** mỗi trạng thái × viewport bắt buộc là một ô, tổng **63 ô**; có ảnh **8 ô** (đều desktop), thiếu **55**; **0 ô đã duyệt**. Hàng 13 không đếm vì phạm vi "mọi màn hình" chưa định lượng.

## 3. Màn hình và trạng thái ngoài danh sách nhưng cần có

| Mục | Nguồn bắt buộc | Task cần | Ảnh | Mức đặc tả đề xuất |
| --- | --- | --- | --- | --- |
| Header, footer, điều hướng (gồm menu di động mở) | Issue #4; client-specs 3.2 | FE-03 | Desktop (không nhất quán) | Tablet, mobile, menu mở |
| 404, tạm gián đoạn | Issue #4, #5; kiến trúc client; PO-4 (không bản cũ) | FE-03, FE-04 | ✖ | Một mẫu dùng chung |
| Đặt trực tuyến tạm đóng | `bookingEnabled`; `BOOKING_UNAVAILABLE` | FE-03, FE-06, FE-07 | ✖ | Component |
| Privacy, Terms, Cancellation Policy (gồm chưa có chính sách) | client-specs 3.1 mục 8; Issue #6 | FE-05 | ✖ | Một mẫu trang văn bản |
| Giới thiệu | Không có (xem G5-24) | FE-05 nếu giữ | M11 | D5-06 |
| Giỏ nhiều loại phòng, chọn số lượng | AC-05…07; Issue #7 | FE-06 | ✖ | Trong màn 4 |
| Báo giá hết hạn, giá/chế độ/chính sách đổi, hết phòng, sức chứa, quy tắc đặt, quá tần suất | Hợp đồng; Issue #8 | FE-06, FE-07 | ✖ | Component + Review |
| Đối soát: đang xử lý, bị từ chối, thử lại | `reconcile-response` | FE-07 | ✖ | Biến thể màn 9 |
| Điều khoản cọc (Review) | BE-17; Issue #13 | FE-07, PAY-F1 | ✖ | Component |
| Hướng dẫn chuyển khoản, trạng thái cọc | BE-17; Issue #13, #14 | PAY-F1, PAY-F2 | ✖ | Component ở màn 7 và 11 |
| Đổi liên kết, liên kết sai hoặc hết hạn, phiên hết hạn | BE-19 | FE-08 | ✖ | Một mẫu trạng thái |
| Xác nhận hủy (có cảnh báo chuyển khoản), đã hủy, không hủy được | BE-20; Issue #9 | FE-08 | ✖ | Hộp thoại + trạng thái |
| 8 trạng thái đặt phòng | `manage-detail-response` | FE-08 | một phần | Bảng nhãn |
| Trang xem trước (preview) | FE-02 PO-5: chưa có chủ | — | ✖ | Ngoài GOV-05 |

## 4. Responsive

**QUAN SÁT:** 13/13 ảnh là desktop; **0 ảnh tablet, 0 ảnh mobile.**

**ĐÃ DUYỆT (chính sách trung thực):** desktop mockup là chuẩn; thích ứng sang tablet và mobile giữ nhận diện, không đưa vào thiết kế mobile khác; nơi không có mockup thì ghi hành vi bằng văn bản. Bảng thích ứng đề xuất: [06 mục 11](06-gate-1-design-specification.md#11-responsive-thích-ứng-từ-desktop-không-thiết-kế-mới). Chỉ thị không nói văn bản này có thay yêu cầu ảnh 390 và 768 của GOV-05 hay không (U-9).

**Yêu cầu kiểm chứng đã có:** 320, 390, 768, 1440; CTA dễ thấy trên mobile; không cuộn ngang; vùng an toàn; bàn phím; Chromium và WebKit (AC-21, WEB-09).

**Nội dung phải thử:** tiếng Việt, tên khách sạn và loại phòng dài, số tiền VND lớn, nhiều đêm trong bảng giá, thiếu ảnh, trường trống.

## 5. Phân bổ theo cổng duyệt

63 ô của mục 2 gồm 23 desktop, 20 tablet, 20 mobile. Desktop có ảnh 8 ô, **thiếu 15**.

| Cổng | Hàng của mục 2 | Ô bắt buộc | Desktop | Desktop đã có ảnh | Desktop thiếu | Tablet và mobile |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Vỏ và component (ngoài danh sách), hàng 13 | không đếm | 13 mockup làm chuẩn thành phần | — | trạng thái không có trong ảnh | theo [06 mục 12](06-gate-1-design-specification.md#12-hình-ảnh-cần-có-cho-fe-03) |
| 2 | 1 | 3 | 1 | 1 | 0 | 2 |
| 3 | 2, 3, 12 | 24 | 8 | 4 | 4 | 16 |
| 4 | 4 | 12 | 4 | 1 | 3 | 8 |
| 5 | 5…9 | 12 | 6 | 1 | 5 | 6 |
| 6 | 10, 11 | 12 | 4 | 1 | 3 | 8 |
| **Tổng** | 1…12 | **63** | **23** | **8** | **15** | **40** |

Nếu U-9 được chấp nhận, 40 ô tablet và mobile được phủ bằng đặc tả chữ ở từng cổng. 15 ô desktop thiếu **không** được tự suy diễn: cần mockup hoặc đặc tả được duyệt ở cổng tương ứng. Hàng 13 được định nghĩa một lần ở Cổng 1.
