# PMS-WEB-03 VietQR: Website M5B, tích hợp và hướng dẫn nghiệm thu LOCAL

> **2026-12-04 (PMS-SEPAY M6):** các câu "không polling / không tự hỏi lại" dưới đây đã được thay bằng việc tự kiểm tra trạng thái cọc có giới hạn theo D8: xem [05-m6-deposit-auto-refresh.md](05-m6-deposit-auto-refresh.md). Các quy tắc QR khác giữ nguyên.

**Ngày:** 2026-12-03 · **Nguồn hợp đồng cuối:** `hotel/docs/specs/PMS-WEB-03/04-m4b-vietqr-implementation.md` (mục 10, 11) và `src/test/resources/contracts/public-api-v1/pms-web-03-qr/` · **Trạng thái (PO 2026-12-03):** **M5B: Technical Accepted.** Bố cục thẻ cọc (Kết quả đặt phòng và Quản lý đặt phòng): **Technical Accepted và PO LOCAL Accepted** (mục 10). Nghiệm thu nghiệp vụ LOCAL chung (M6): **chờ**. **M6: chờ** (cần PMS M4C hoàn tất, đang làm ở phiên PMS riêng, và PO ra lệnh chạy chung). **B-1 và B-2 mở.** PMS-WEB-08 tích hợp LOCAL: **chờ**. FE-09 và FE-10: chưa hoàn thành. Chưa commit, chưa deploy. Không bật VietQR trên STAGING hay PRODUCTION. Không tuyên bố tương thích ứng dụng ngân hàng thật.

Hợp đồng cuối của PMS thay các giả định tạm của [01](01-website-m5a-m5b.md). Điểm khác biệt đã xử lý: payload tối đa **255** ký tự (M5A để trần 512 khi vẽ; giữ nguyên làm lớp an toàn khi vẽ, hợp đồng chặt hơn ở validator), `qr` nằm trong `deposit.instruction` nên không thể có khi PMS không phát hướng dẫn chuyển khoản.

## 1. Kết quả theo hạng mục

| Hạng mục | Kết quả |
| --- | --- |
| M5B.1 Hợp đồng | Chép từng byte hai schema, ba fixture, thêm ba dòng `manifest.json` (123 dòng); kiểu sinh lại bằng `pnpm contract:types`; PMS cũ không có `qr` vẫn nhận. Chi tiết và SHA-256 ở [README hợp đồng](../../development/contracts/public-api-v1/README.md#mã-qr-vietqr-trong-hướng-dẫn-chuyển-khoản-pms-web-03-2026-12-02) |
| M5B.2 Kết quả đặt phòng | `DepositPanel` hiện `VietQrCode` dưới thông tin chuyển khoản; mã chỉ đến từ **một** lần hỏi `bookings/status` sau khi đặt (mục 2) |
| M5B.3 Quản lý đặt phòng | `DepositCard` hiện mã theo phản hồi `manage-booking/detail` hiện tại; "Cập nhật" đổi hoặc bỏ mã; làm mới lỗi bỏ cả mã (mục 3) |
| M5B.4 Trình bày | dùng lại `VietQrCode` (M5A) và `qrcode.react@4.2.0`; thêm `role="presentation"` cho SVG để không có hai "ảnh" lồng nhau |
| D5-1 | `jsqr@1.4.0` cài làm `devDependency` (PO duyệt 2026-12-03); không file chạy thật nào import (`hygiene.test.ts` canh) |

## 2. Kết quả đặt phòng (FE-07)

- `POST /bookings` **không bao giờ** có mã (kể cả phát lại từ kho chống trùng): kết quả vừa gửi không có `qrPayload`.
- Sau khi gửi xong ở trạng thái đã xác nhận và **đang chờ cọc** (`AWAITING_DEPOSIT`/`GRACE`), `createCheckout.submit` gọi **một lần** `/api/booking/status` (cơ chế sẵn có: cookie `hb_attempt`, một lời gọi `GET /bookings/status`). Kết quả mới thay kết quả vừa gửi tại chỗ (`result/enriched`, giữ kỳ nghỉ đã nhớ) khi cùng mã đặt phòng và vẫn là "đã xác nhận".
- **Không lặp, không polling, không gửi lại đặt phòng:** thất bại, `429`, chưa xác minh, đặt phòng khác, hoặc khách đã đổi ngôn ngữ trong lúc chờ ⇒ **giữ nguyên kết quả đặt phòng thành công** (thông tin chuyển khoản bằng chữ, không mã). Không hỏi thêm khi không chờ cọc (không cọc, cọc chưa rõ, đã đủ, chờ hủy, Request).
- Không có mã cũ nào có thể sống sót: mã chỉ nằm trong kết quả lấy từ trạng thái hiện tại; mọi lần đọc lại (đổi ngôn ngữ, tải lại, "Kiểm tra") thay hoặc bỏ nó, và đọc lỗi cho "chưa xác minh" **không giữ bản cũ** (hành vi sẵn có, nay có test cho mã).
- Mỗi đặt phòng có cọc thêm đúng một lời gọi PMS (PMS giới hạn 60 lời gọi mỗi phút cho cả khóa dịch vụ; giới hạn `status` của website vẫn áp dụng).

## 3. Quản lý đặt phòng (FE-08)

- `ManageTransfer.qrPayload` lấy từ `deposit.instruction.qr.payload` của **phản hồi hiện tại**; chỉ khi đặt phòng đã xác nhận và cọc `AWAITING_DEPOSIT`/`GRACE` (không bao giờ ở chờ hủy dù PMS gửi). Số tiền hiển thị cạnh mã là `outstanding` PMS đã tính.
- "Cập nhật" gọi lại `detail`: mã mới thay mã cũ, phản hồi không có `qr` thì mã biến mất. `session`, token, hủy giữ nguyên: không đổi mã nguồn của chúng.
- BR8-08 sẵn có: đọc lại **không đọc được, bị giới hạn, hết phiên** ⇒ bỏ cả đặt phòng đang hiện, nên không còn mã cũ. Trong lúc đang đọc lại (vài trăm mili giây) dữ liệu cũ còn hiện như mọi phần khác của trang; hết hạn phiên 20 phút cũng bỏ dữ liệu.
- Rời trang chi tiết: bộ nhớ không còn mã (có test).

## 4. Tệp thay đổi trong M5B

| Nhóm | Tệp |
| --- | --- |
| Hợp đồng | `docs/development/contracts/public-api-v1/`: 2 schema, 3 fixture mới, `manifest.json`, `README.md`; `src/lib/pms/contract/generated/{booking-status-response,manage-detail-response}.ts` (sinh lại) |
| View model | `features/booking/checkout-model.ts`, `result-view.ts`, `flow/reducer.ts`, `client/checkout.ts`; `features/manage-booking/model.ts`, `view.ts` |
| Giao diện | `templates/modern-tropical/booking/checkout/DepositPanel.tsx`, `manage-booking/blocks.tsx`, `payment/VietQrCode.tsx` |
| Test dùng chung | `src/test/qr-raster.ts` (SVG → điểm ảnh → `jsqr`), `e2e/support/qr-decode.ts` (PNG đã lưu → `jsqr`) |
| Phụ thuộc | `package.json`, `pnpm-lock.yaml`: `jsqr@1.4.0` (dev) |

## 5. Kiểm thử M5B (có phạm vi)

| Kiểm | Kết quả |
| --- | --- |
| Hợp đồng: bộ fixture, manifest 123 dòng, adapter nhận `qr` và bản cũ, 11 biến thể `qr` sai bị từ chối, `qr` không có ở submit và reconcile | đạt (`src/lib/pms`: 967 test) |
| Vòng tròn giải mã `jsqr` trên SVG đang hiển thị (mã ngắn, dày, payload fixture PMS, 255 ký tự) | đạt |
| View model: có/không `qr`, mọi trạng thái cọc, chờ hủy, thiếu hướng dẫn, đã hủy, đã đủ (cả hai luồng) | đạt |
| Luồng đặt phòng ở trình duyệt: một lần hỏi sau đặt, giữ kết quả khi hỏi lỗi, không hỏi thêm khi không chờ cọc, đổi ngôn ngữ trong lúc chờ, đọc lại lỗi bỏ mã | đạt (9 test mới) |
| Màn hình: `DepositPanel` và `DepositCard` có/không mã, VI/EN, "Cập nhật" đổi, bỏ, lỗi, hết cọc, chờ hủy | đạt |
| E2E chromium (bản build production, PMS giả lập): `result` (gồm 4 ca QR), `manage-booking`, `vietqr-manage` (2 ca), `checkout`, `booking`, `csp` | đạt (lượt `result` + `manage-booking` + `vietqr-manage`: 63 đạt, riêng hook chờ hết phút của `vietqr-manage` quá 30 giây nên đã nâng thời hạn; chạy lại `vietqr-manage` và `csp`: 16 đạt; lượt `checkout`, `booking`, `csp`: 106 đạt) |
| E2E WebKit: `result` và `manage-booking` | đạt (61, một ca QR dài quá 30 giây nên nâng thời hạn; chạy lại các ca QR ở cả hai trình duyệt: 10 đạt) |
| E2E: PNG đã lưu bấm từ trang thật giải ra **đúng chuỗi PMS cấp** (và chuỗi một phần), ở cả Kết quả đặt phòng và Quản lý đặt phòng | đạt |
| Không request ra ngoài; không mã trong URL, `localStorage`, `sessionStorage`; không lỗi console; không cuộn ngang ở 320, 390, 768, 1440; QR ≥ 200 px ở 320 và ≥ 232 px từ 390 | đạt |

Các kịch bản nghiệp vụ của yêu cầu và nơi được kiểm: (1) cờ tắt, (7) thiếu BIN, (8) PMS cũ: cùng một dấu hiệu với Website là **không có `qr`** ⇒ không mã, chuyển khoản bằng chữ (cả hai luồng, đơn vị và E2E); (2) cờ bật: E2E có mã; (3) một phần: E2E tải lại và "Cập nhật" đổi số tiền và chuỗi; (4) mã chuyển khoản không đổi: khẳng định trong cùng ca; (5) đủ cọc: E2E Kết quả đặt phòng, màn hình Quản lý; (6) hủy, chờ hủy: đơn vị, màn hình, E2E; (9) đọc lỗi: E2E cả hai luồng; (10) phát lại: test hợp đồng và route, kết quả vừa gửi không có mã; (11) lưu ảnh và giải mã: E2E; (12) VI/EN và đáp ứng: E2E, màn hình.

**Chưa kiểm:** ứng dụng ngân hàng thật (B-2, M6), lưu ảnh trên iOS và Android thật, PMS thật với cờ bật (PMS M4B đã kiểm phía PMS), Firefox. Giải mã tự động chỉ chứng minh hình vẽ ra đúng chuỗi, **không** chứng minh ứng dụng ngân hàng chấp nhận.

## 6. Hướng dẫn nghiệm thu LOCAL (PO; Claude không khởi động lại PMS)

**Chuẩn bị**
1. Website: khởi động lại `next dev` ở `:3000` (có phụ thuộc mới, cấu hình header và `proxy.ts` mới). Mở `/` và `/en`: không lỗi console. Website phải chạy trước khi bật cờ PMS.
2. PMS (PO tự làm): sao lưu cơ sở dữ liệu theo quy trình, khởi động lại để áp dụng V106. Trong Hotel Settings → Tài khoản nhận tiền, chọn một **ngân hàng của danh mục** và nhập tài khoản thử do PO kiểm soát; kiểm thẻ "Xem trước mã QR" của PMS (chưa cần Website).
3. Đặt `HOTEL_VIETQR_ENABLED=true` trong `.env` của PMS và khởi động lại PMS. Chỉ ở LOCAL.
4. Chính sách cọc đang bật. **Đặt phòng mới** sau bước 2 (đặt phòng cũ đã đóng băng vào tài khoản không BIN nên sẽ không có mã).

**Kịch bản**

| # | Làm | Kỳ vọng |
| --- | --- | --- |
| 1 | Đặt phòng Instant có cọc trên `/rooms` rồi `/en/rooms` | Trang kết quả hiện thẻ cọc, thông tin chuyển khoản bằng chữ **và** khối "Quét mã VietQR" với số còn thiếu bằng số cọc; DevTools Network: **một** `submit`, **một** `status`, không lặp, không request tới host ngoài |
| 2 | "Lưu ảnh QR" (máy tính; rồi trên điện thoại cùng mạng nếu có) | Tải `vietqr.png` hoặc mở bảng chia sẻ; quét ảnh trên màn hình khác |
| 3 | Nhân viên ghi **một phần** cọc ở PMS (Prepayments); tải lại trang kết quả, hoặc mở liên kết email và bấm "Cập nhật" ở Quản lý đặt phòng | Số còn thiếu giảm, mã đổi, **mã chuyển khoản không đổi** |
| 4 | Ghi nốt tiền cọc; làm mới | Mã biến mất, hiện "Đã đặt cọc", không còn hướng dẫn chuyển khoản |
| 5 | Đặt phòng khác rồi hủy hoặc để qua hạn gia hạn (chờ hủy) | Không có mã |
| 6 | Dừng PMS (PO tự dừng), bấm "Cập nhật" ở Quản lý đặt phòng; ở trang kết quả tải lại | Khối gián đoạn, **không còn mã cũ** (kết quả "chưa xác minh" ở trang kết quả) |
| 7 | Đặt `HOTEL_VIETQR_ENABLED=false`, khởi động lại PMS, đặt phòng mới | Không mã, chuyển khoản bằng chữ như cũ, mọi thao tác sao chép còn |
| 8 | Quét bằng ứng dụng ngân hàng thật theo bảng P-1…P-13 của PMS M4A | **M6**, ghi kết quả bằng văn bản; B-1 và B-2 chỉ đóng khi có văn bản NAPAS hoặc miễn trừ và bài quét đạt |

## 7. Việc phía PMS sau khi nghiệm thu kỹ thuật

Đồng bộ `canonical/` từng byte, tái tạo `PROVENANCE.sha256`, bỏ `pms-web-03-qr/` và dòng phủ trong `PublicApiContractSupport.current`; danh sách tệp và SHA-256 ở README hợp đồng. Cần commit Website trước để có "commit nguồn". PMS không sửa trong phiên này.

## 8. Rủi ro còn lại

| ID | Nội dung |
| --- | --- |
| R-1 | QR đã lưu không thu hồi, không dùng một lần (PMS-PAY-01); giao diện nói rõ mã chỉ đúng với số tiền lúc tải trang |
| R-2 | Mỗi đặt phòng có cọc thêm một lời gọi `status` ngay sau khi đặt; bình thường nhỏ so với 60 lời gọi mỗi phút nhưng cần quan sát lúc nhiều khách đặt đồng thời |
| R-3 | Phát hành sai thứ tự (bật cờ PMS khi Website cũ còn chạy) làm trang trạng thái và chi tiết lỗi vì schema chặt: luôn Website trước |
| R-4 | Trình duyệt đóng bảng chia sẻ hay chặn tải xuống: có thông báo nhẹ; khách vẫn có thông tin bằng chữ |
| R-5 | B-1 (đặc tả NAPAS), B-2 (quét thật), BIN chưa đối chiếu danh sách chính thức: thuộc PMS và PO |

## 9. Chuẩn bị M6 (nghiệm thu LOCAL chung)

M6 chạy chung PMS VietQR (M4B), Website (M5B), email VietQR của PMS (M4C) và hiển thị múi giờ, hạn của PMS-WEB-08. **Chưa bắt đầu**: chờ M4C hoàn tất và PO ra lệnh. Dùng lại bảng ở mục 6, không lập thêm danh sách; phần ghép dưới đây chỉ chỉ ra kịch bản nào của M6 nằm ở đâu.

| Nội dung M6 | Nơi đã có hướng dẫn |
| --- | --- |
| Backend VietQR, tài khoản nhận, BIN, cờ | PMS `04-m4b-vietqr-implementation.md` mục 11; mục 6 bước chuẩn bị 2 đến 4 |
| Kết quả đặt phòng, Quản lý đặt phòng, nhiều lần chọn VI/EN | mục 6 kịch bản 1, 2 |
| Cọc một phần, đủ cọc | mục 6 kịch bản 3, 4 |
| Hủy, chờ hủy, không thể trả | mục 6 kịch bản 5 |
| Cờ tắt | mục 6 kịch bản 7 |
| Thiếu BIN | đặt phòng đóng băng vào tài khoản không BIN (PMS M4B mục 11 bước 7): không mã, chuyển khoản bằng chữ |
| Gián đoạn PMS | mục 6 kịch bản 6 |
| Ứng dụng ngân hàng thật (B-2) | mục 6 kịch bản 8; PMS M4A mục 11 (P-1…P-13) |
| Hạn và múi giờ (PMS-WEB-08) | [FE-08/08 mục 7](../FE-08/08-po-acceptance.md#7-p1-hạn-theo-giờ-khách-sạn-pms-web-08-2026-12-02) |
| Email VietQR | **thuộc M4C ở PMS**: Website không dựng hay gửi email; khi M4C xong, thêm kịch bản "email → liên kết → Quản lý đặt phòng hiện QR theo trạng thái hiện tại" vào M6 theo tài liệu M4C. Lưu ý quyết định cũ "không QR trong email" của M4A đổi theo M4C |

**Trước M6:** Website đã commit (PO ra lệnh riêng) và PMS đồng bộ `canonical/` bằng đúng "commit nguồn" của Website (README hợp đồng); trước đó lỗi lệch hợp đồng của PMS (`PublicApiContractDriftTest`) là **đã biết, không được bỏ qua hay làm im**. `next dev` ở `:3000` do PO khởi động lại.

## 10. Tinh chỉnh bố cục ba cột của thẻ cọc (PO chọn phương án 2, 2026-12-03)

**Bằng chứng một phần cho M6:** PO đã xem VietQR hiển thị đúng trên PMS và Website LOCAL thật (đặt phòng `SJWKPM7PD9`, Instant: cọc 120.000 ₫, đã nhận 0 ₫, còn thiếu 120.000 ₫, thông tin ngân hàng và VietQR cùng hiện). Đây chỉ là bằng chứng một phần: **M6, B-1, B-2 và R-5 chưa hoàn thành**; chưa quét bằng ứng dụng ngân hàng.

Thẻ cọc hai cột cũ để trống nhiều ở cột trái vì cột phải mang cả chuyển khoản lẫn QR. Bố cục mới, chỉ về trình bày (không đổi hợp đồng, tính toán, payload, vẽ QR, xuất PNG, đặt phòng, phiên, làm mới, cờ, quy tắc nghiệp vụ):

| Cột | Nội dung |
| --- | --- |
| 1 Chi tiết cọc | số tiền cọc, đã nhận, còn thiếu, hạn, múi giờ khách sạn (Quản lý đặt phòng còn có tổng tiền đặt phòng và hạn gia hạn như trước) |
| 2 Chuyển khoản | ngân hàng, số tài khoản kèm sao chép, chủ tài khoản, chi nhánh khi có, nội dung kèm sao chép |
| 3 VietQR | tiêu đề và biểu tượng, số còn thiếu, QR ở giữa, "Lưu ảnh QR"; không viền hay khoảng đệm lồng thêm |
| Chân thẻ | một vùng cảnh báo gọn rộng hết bề ngang: gia hạn (hoặc quá hạn) và tự hủy theo đúng điều kiện cũ, rồi hai lưu ý về mã khi có mã |

- Thực hiện bằng `DepositColumns` dùng chung (Kết quả đặt phòng và Quản lý đặt phòng), bố cục theo **bề rộng của thẻ** (container query), không theo màn hình: hẹp một cột (chi tiết, chuyển khoản, VietQR, lưu ý); vừa (từ 36 rem) hai cột kèm VietQR ở giữa hàng sau; rộng (từ 56 rem) ba cột. Cột nào vắng thì không chừa chỗ: **không có VietQR là hai cột**, không có hướng dẫn chuyển khoản thì cột 2 chỉ còn lời mời liên hệ, chờ hủy và các trạng thái đã đủ cọc hoặc đã hủy giữ nguyên cách hiện cũ. Tiêu đề ba cột cùng kiểu và cùng mép trên (thêm tiêu đề "Chi tiết khoản cọc" cho cột 1). `VietQrCode` có thêm `variant="column"` và `VietQrNotes`; biến thể mặc định giữ nguyên.
- Không thêm phụ thuộc; không đổi `jsqr`, `qrcode.react`, mức sửa lỗi, viền yên tĩnh hay kích thước ảnh lưu.

**Đo trên bản build production, PMS giả lập (Chromium, VI và EN, chiều cao thẻ cọc, cũ → mới):**

| Màn | Kết quả đặt phòng, có QR | Không QR | Quản lý đặt phòng, có QR | Không QR |
| --- | --- | --- | --- | --- |
| 1440 | 915 → **681** px, ba cột | 348 → 419 px, hai cột | 1318 → 1167 px, hai cột + QR hàng sau | 751 → 621 px |
| 1280 | 935 → **681** px, ba cột | 348 → 419 px | 1338 → 1187 px | 751 → 621 px |
| 1024 | 1156 → **681** px, ba cột | 590 → 419 px | 1318 → 726 px, ba cột | 751 → 621 px |
| 768 | 1176 → 1055 px, hai cột + QR | 590 → 490 px | 1338 → 1187 px | 751 → 621 px |
| 390 | 1488 → 1552 px, một cột | 870 → 948 px | 1547 → 1611 px | 928 → 1005 px |
| 320 | 1500 → 1546 px, một cột | 894 → 948 px | 1585 → 1655 px | 978 → 1055 px |

- Có QR ở màn rộng: thẻ ngắn hơn khoảng 25 đến 41 %; QR 253 px ở ba cột, 270 px ở các màn còn lại, 244 px ở 320 px; luôn vuông. Không tràn ngang và không phần tử nào vượt mép thẻ ở 320, 390, 768, 1024, 1280, 1440; ca thông tin ngân hàng rất dài (tên ngân hàng, chủ tài khoản, chi nhánh dài) và ca cọc một phần (còn thiếu 300.000 ₫) cũng đạt.
- **Hai điểm cần biết:** (1) ở một cột (320 đến 390 px) thẻ dài hơn khoảng 3 đến 8 % vì có thêm tiêu đề cột 1 và chân thẻ; (2) không có QR ở màn rộng thẻ cao hơn 348 → 419 px vì cảnh báo nay nằm ở chân thẻ rộng hết bề ngang thay vì dưới cột trái, và vì có thêm tiêu đề.
- **Quản lý đặt phòng ở 1280 và 1440 px (đã giải quyết bằng mục 10.1 bên dưới):** trước đó thẻ nằm ở cột chính rộng khoảng 750 đến 800 px nên chỉ ra hai cột kèm QR ở hàng sau.
- Kiểm thử: đơn vị và màn hình (số cột, lưu ý ở chân thẻ một lần, không chừa cột thứ ba) đạt trong 1308 test của `features` và `templates`; E2E Chromium và WebKit ca QR (tiêu đề ba cột cùng mép trên và khác cột, hai cột khi không QR, số cột 3, 2, 1 ở 1440, 768, 320, QR vuông, không tràn ngang, lưu ảnh giải đúng chuỗi) và Chromium `manage-booking`, `vietqr-manage` đạt. `vietqr-manage` nay chờ hết phút cả khi bắt đầu lẫn khi xong vì thứ tự chạy phụ thuộc tệp trước nó (trần 30 lượt `detail` mỗi phút).

### 10.1 Thẻ cọc rộng hết bề ngang ở Quản lý đặt phòng (PO duyệt 2026-12-03)

- **Thứ tự trang khi cọc đang thu được** (chờ đặt cọc, gia hạn, cọc một phần còn thiếu, chuyển khoản bằng chữ khi không có QR): tiêu đề và nút "Cập nhật", dải trạng thái, **thẻ cọc rộng hết bề ngang**, rồi lưới chính (thông tin phòng, kỳ lưu trú, chi tiết đặt phòng, mã đặt phòng, mã, chính sách, thao tác, hỗ trợ). Dải trạng thái đứng ngay trên thẻ cọc, ngoài lưới, để thứ tự "trạng thái, rồi cọc" không đổi. Thẻ vẫn dùng `DepositColumns` với các ngưỡng 36 rem và 56 rem; không có QR thì hai cột.
- **Điều kiện** là đúng điều kiện đã có của thẻ (cọc đang mở, đặt phòng đã xác nhận, không phải chờ hủy); không thêm phép tính trạng thái mới. Đã nhận cọc, chờ hủy, hủy do thiếu cọc và các trạng thái khác giữ nguyên vị trí và hiển thị cũ. Thẻ được dựng đúng một lần ở mọi trạng thái.
- **Đo (build production, mock PMS, Chromium, VI):** chiều cao thẻ có QR ở 1440 và 1280 px từ 1167 và 1187 xuống **726 px** (ba cột, thẻ rộng 1296 và 1216 px); 1024 px vẫn 726 px; 768 px hai cột kèm QR ở hàng sau (1187 px); 390 và 320 px một cột (1611 và 1655 px). Không có QR: 518 px ở 1440, 544 px ở 1280 (hai cột). Đã nhận cọc ở lại cột chính (280 px). Không tràn ngang ở 1440, 1280, 1024, 768, 390, 320.
- **Kiểm thử:** `screens.test.tsx` thêm ca vị trí (hai nhóm trạng thái, đúng một thẻ, thứ tự trước lưới chính). `e2e/vietqr-manage.spec.ts` kiểm số hàng và cột của thẻ ở 1440, 1280, 768, 390, 320 (EN), ba cột ở 1440 (VI), hai cột khi không QR, QR vuông, không tràn ngang; sao chép và lưu ảnh QR vẫn đạt. `manage-booking.spec.ts` (Chromium, 30 ca) đạt.
- **Trạng thái:** M5B UI Refinement: **Technical Accepted và PO LOCAL Accepted** (2026-12-03; bố cục thẻ cọc của Kết quả đặt phòng và Quản lý đặt phòng đã chốt về kỹ thuật, không tinh chỉnh thêm trừ khi PO báo lỗi cụ thể). PO nghiệm thu LOCAL bố cục cọc: **Accepted** (2026-12-03; Kết quả đặt phòng: Accepted; Quản lý đặt phòng, thẻ cọc rộng hết bề ngang: Accepted). Giao diện cọc đã chốt, không tinh chỉnh hay kiểm thử thêm trừ khi PO báo lỗi cụ thể. M6 (nghiệm thu nghiệp vụ): **Pending**. B-1, B-2 và R-5: **Open**. Chưa commit.
