# PMS-WEB-03 VietQR: phía Website, M5A và M5B

> **2026-12-04 (PMS-SEPAY M6):** các câu "không polling / không tự hỏi lại" dưới đây đã được thay bằng việc tự kiểm tra trạng thái cọc có giới hạn theo D8: xem [05-m6-deposit-auto-refresh.md](05-m6-deposit-auto-refresh.md). Các quy tắc QR khác giữ nguyên.

**Ngày:** 2026-12-02 · **Nguồn thiết kế:** `hotel/docs/specs/PMS-WEB-03/03-m4a-vietqr-verification-and-design.md` (PMS M4A, chờ PO duyệt; PMS M4B đang làm) · **Trạng thái:** **M5A đã làm; M5B đã làm ngày 2026-12-03 sau khi PMS M4B công bố hợp đồng cuối: xem [02](02-m5b-integration-and-local-acceptance.md).** Mục 6 và 7 dưới đây là kế hoạch ban đầu; hợp đồng cuối của PMS và 02 thay thế khi khác. **Không bật VietQR trên STAGING hay PRODUCTION.**

## 1. Chia M5

| Mốc | Nội dung | Trạng thái |
| --- | --- | --- |
| **M5A** | Thành phần trình bày `VietQrCode` độc lập: vẽ QR cục bộ, lưu ảnh, VI/EN, đầu vào hỏng, không mạng. Dữ liệu tổng hợp, chưa nối vào trang nào | **Xong** (mục 3 đến 5) |
| **M5B** | Hợp đồng cuối của PMS M4B: schema canonical, kiểu sinh, validator, fixture, view model, nối vào kết quả đặt phòng và quản lý đặt phòng, E2E | **Xong (2026-12-03), chờ nghiệm thu kỹ thuật** ([02](02-m5b-integration-and-local-acceptance.md)) |

Không sửa schema canonical, kiểu sinh hay validator sống trong M5A; không bịa hợp đồng tạm cho production. Mục 3.5 của yêu cầu PO được giữ nguyên.

## 2. Đánh giá thư viện `qrcode.react` 4.2.0

| Tiêu chí | Kết quả |
| --- | --- |
| Giấy phép | **ISC**, kèm mã QR Code Generator của Nayuki đóng gói theo **MIT** (đọc tệp `LICENSE` của gói: `This product bundles QR Code Generator … MIT`). Cả hai cho phép dùng thương mại, chỉ đòi giữ thông báo bản quyền |
| Tương thích | `peerDependencies.react`: `^16.8.0 \|\| … \|\| ^19.0.0`; website dùng React **19.3.1**, Next.js **16.4.6**. Build và chạy ở bản build production và `next dev` không lỗi. Là hook (`useMemo`, `useEffect`) nên dùng trong Client Component (thành phần của ta là `'use client'`) |
| Phụ thuộc | **0** phụ thuộc chạy; 1 gói được thêm vào `pnpm-lock.yaml` |
| Kích thước | 115 KB giải nén (CJS, ESM và `.d.ts`); chỉ vào bundle của trang nào import thành phần. **Hiện không trang nào import**, nên bundle của khách chưa đổi |
| Bảo trì | Bản mới nhất **4.2.0 ngày 2024-12-11** (`dist-tags.latest`); kho `zpao/qrcode.react`. Nhịp phát hành thưa nhưng gói nhỏ, ổn định, một nguồn; **R-4** của M4A (theo dõi cập nhật bảo mật) vẫn áp dụng |
| SVG hay Canvas | Có cả hai: `QRCodeSVG` (hiển thị, co giãn rõ nét) và `QRCodeCanvas` (dựng PNG để lưu). Hỗ trợ `marginSize` (viền yên tĩnh 4 module), mức sửa lỗi, màu nền và nét |
| Chạy cục bộ, không mạng | **Có.** Mã nguồn không có `fetch`/`XMLHttpRequest`; chỉ nạp `imageSettings.src` nếu ta truyền logo (ta không truyền). Kiểm: không request ra ngoài ở Chromium và WebKit khi CSP đang bật (mục 5), test đơn vị không gọi `fetch` |
| Lưu ảnh trên điện thoại | Thư viện chỉ vẽ canvas; việc lưu do ta làm (mục 3.3). Đã kiểm tải PNG ở Chromium và WebKit, và đường chia sẻ tệp (`navigator.share`) ở điện thoại giả lập. **Chưa kiểm trên iOS và Android thật** |

**Kết luận: phù hợp, đã cài `qrcode.react@4.2.0` (`--save-exact`).**

**Thư viện giải mã cho test (PO duyệt 2026-12-03, đã cài):** để có test vòng tròn mã hoá → giải mã **nằm trong repo**, cần một bộ giải mã chạy được trong test. Đề xuất `jsqr@1.4.0` (Apache-2.0, không phụ thuộc, 280 KB, chỉ `devDependency`, không vào bản build; bản mới nhất ra 2021-04). Tôi chưa cài vì thêm phụ thuộc cần PO duyệt (cài bị chặn khi thử). Bù lại, vòng tròn đã được kiểm **ngoài repo** bằng bộ giải mã QR của macOS (CoreImage, không thêm phụ thuộc): mục 5. Không có `BarcodeDetector` ở Chromium và WebKit của Playwright nên không dùng được.

## 3. Thiết kế thành phần

### 3.1 Tệp

| Tệp | Vai trò |
| --- | --- |
| `src/templates/modern-tropical/payment/VietQrCode.tsx` | Thành phần `'use client'`, dùng token Modern Tropical (`border-border-soft`, `rounded-control`, `text-primary`, nút `buttonClass`). Khối "Quét mã VietQR" nằm **trong** thẻ chuyển khoản hiện có |
| `src/features/payment/qr-input.ts` | `renderableQr`: kiểm đầu vào để vẽ |
| `src/features/payment/qr-image.ts` | Lưu ảnh: `canvasToPng`, `savePng`, `browserSaveEnvironment` (tiêm được để test) |
| `messages/vi.json`, `messages/en.json` | `payment.vietQr`: `title`, `amountLabel`, `imageLabel`, `verifyHolder`, `manualFallback`, `save`, `saved`, `saveFailed` |

### 3.2 Giao diện lập trình

```tsx
<VietQrCode payload={string | undefined} amount={string | undefined} />
```

- `payload`: chuỗi **mờ** do PMS cấp. Website **không** đọc, không dựng lại TLV, BIN, CRC hay nội dung chuyển khoản, và không so khớp với số tiền.
- `amount`: số tiền còn thiếu **PMS đã tính** và định dạng sẵn (view model đã có `outstanding`). Website không tự tính.
- Thiếu hoặc sai đầu vào ⇒ **không vẽ gì** (`null`); hướng dẫn chuyển khoản bằng chữ của trang vẫn nguyên vẹn. Không log, không ném lỗi.

### 3.3 Hành vi

| Hạng mục | Quy tắc |
| --- | --- |
| Đầu vào hợp lệ để vẽ | `payload` là chuỗi ASCII in được (`0x20`–`0x7E`), không rỗng, tối đa **512** ký tự; `amount` không rỗng. Đây là **kiểm an toàn khi vẽ**, không phải hợp đồng: độ dài, mẫu và `format` do M4B chốt, vào schema ở M5B |
| Hiển thị | Số tiền cạnh mã; nền **trắng**, nét **đen** (`white`, `black`: tên màu CSS vì mã không đổi theo giao diện và `theme.test` cấm mã màu ngoài `theme.css`), viền yên tĩnh **4 module**, mức sửa lỗi **M**, không logo. Lời nhắc kiểm tên chủ tài khoản trên ứng dụng ngân hàng; lời nhắc mã chỉ đúng với số tiền lúc tải trang |
| Bố cục | Cột QR tối đa 17,5 rem, co theo khung. 320 px: QR 218 px (thẻ đệm 12 px dưới 26 rem, 16 px từ 26 rem); 390 px trở lên: 270 px. Không tràn ngang ở 320, 390, 768, 1440 |
| Trợ năng | Khung `role="img"` với nhãn nêu số tiền (SVG của thư viện đặt `aria-hidden`); nút lưu thật (`<button>`, ≥ 45 px); trạng thái "Đã lưu / không lưu được" trong `role="status"` |
| Lưu ảnh | Bấm mới dựng canvas **768 px × tỉ lệ điểm ảnh** (không tốn gì lúc tải trang), PNG nền trắng thuần QR. Điện thoại (`pointer: coarse`) và hệ điều hành cho chia sẻ tệp ảnh ⇒ bảng chia sẻ ("Lưu ảnh"); ngược lại tải xuống `vietqr.png`. Khách đóng bảng chia sẻ ⇒ không báo lỗi. Lỗi ⇒ thông báo nhẹ nhắc chụp màn hình hoặc dùng thông tin chuyển khoản. Không tên tệp theo nội dung QR; địa chỉ `blob:` thu hồi sau 1 giây; canvas gỡ sau khi lưu |
| Riêng tư | Không `fetch`, không `console.*`, không `localStorage`/`sessionStorage`, payload không xuất hiện ở chữ hay thuộc tính nào ngoài hình vẽ (kiểm bằng test) |
| Độ mới | Thành phần không giữ trạng thái giữa các payload: `key` theo payload nên mã mới **thay hẳn** mã cũ và xóa trạng thái "đã lưu". Bên dùng bỏ `payload` ⇒ mã **biến mất**. Quy tắc cho bên dùng ở mục 6 |
| CSP | `img-src 'self' data: blob:` (FE-09 M1) đủ cho ảnh dựng cục bộ; tải xuống bằng liên kết `blob:` không bị CSP chặn |

## 4. Giới hạn đã biết

- **QR đã lưu không thu hồi được và không dùng một lần** (M4A R-1). Giao diện nói rõ mã chỉ đúng với số tiền lúc tải trang; thu hồi, chống chuyển lặp là việc của PMS (PMS-PAY-01).
- Giải mã tự động thành công **không chứng minh** ứng dụng ngân hàng Việt Nam chấp nhận (M4A B-1, B-2, U-1…U-7). Dữ liệu thử đều là chuỗi tổng hợp **không thanh toán được**, không phải payload VietQR.
- Chưa kiểm lưu ảnh và quét trên **iOS, Android thật**; chưa kiểm Firefox.

## 5. Kiểm thử M5A

Dữ liệu tổng hợp (`SYNTHETIC-NON-PAYABLE-QR-PAYLOAD-0001` và một chuỗi 8 khối dài ~330 ký tự cho mã dày).

| Kiểm | Kết quả |
| --- | --- |
| Vitest `VietQrCode.test.tsx` (21): vẽ VI/EN; hai bộ chuỗi cùng khóa; số tiền nguyên văn; đầu vào thiếu, rỗng, điều khiển, có dấu, quá dài, sai kiểu; bỏ payload ⇒ mã biến mất; payload mới đặt lại trạng thái; lưu ảnh trên máy tính, điện thoại (chia sẻ), điện thoại không chia sẻ được, đóng bảng chia sẻ, PNG không tạo được, tải xuống lỗi; không `fetch`/log/storage | đạt |
| Vitest `qr-input.test.ts` (17), `qr-image.test.ts` (8) | đạt |
| `tsc`, `eslint --max-warnings 0`, `prettier --check .`; `theme.test` (mã màu) | sạch |
| **Vòng tròn giải mã**, trang thăm dò **chỉ trong bản sao ngoài repo**, build production, CSP bật: bấm "Lưu ảnh QR" ở Chromium (320, 390, 768, 1440; cả mã ngắn và dày) và WebKit (320, 768, 1440), rồi giải mã PNG đã tải bằng CoreImage của macOS | **tất cả đều giải ra đúng chuỗi gốc** (ảnh lưu 768 px, 1536 px ở 320 px DPR 2, 2304 px ở 390 px DPR 3) |
| Giải mã **ảnh chụp phần tử đang hiển thị** (mô phỏng camera quét từ màn hình), cùng ma trận | đạt, kể cả 320 px (QR 218 px) và mã dày |
| Bố cục 320, 390, 768, 1440 trên Chromium và WebKit | không tràn ngang, khung nằm trong thẻ, QR 218 px (320) và 270 px (≥ 390) |
| Không request ra ngoài | 0 request ngoài `localhost`/`data:`/`blob:`; 0 lỗi hay cảnh báo console với CSP đang bật |
| Đường dự phòng thủ công | không có `payload` ⇒ 0 QR, 0 tiêu đề VietQr, phần thông tin chuyển khoản bằng chữ còn nguyên |
| WebKit điện thoại giả lập (390 px, `pointer: coarse`) | đi đường chia sẻ (`navigator.share`), báo "Đã lưu" và không có sự kiện tải xuống, đúng thiết kế |

Ảnh chụp tạm nằm ngoài repo và đã xóa; chỉ giữ tóm tắt này.

## 6. Điểm tích hợp (cho M5B)

| Nơi | Cách |
| --- | --- |
| **FE-07 Kết quả đặt phòng** (`DepositPanel`) | `Transfer` hiển thị thông tin chuyển khoản; đặt `<VietQrCode>` ngay dưới, cột phải ở desktop. `POST /bookings` **không** có QR (quyết định D-6 của M4A: phản hồi bị lưu và phát lại tới 48 giờ). Lấy QR bằng **một lời gọi `bookings/status`** đã có (`currentView`/`currentDeposit`); không thêm polling |
| **FE-08 Quản lý đặt phòng** (`DepositCard`, `Transfer`) | cùng cách; dữ liệu từ `manage-booking/detail` đã có |
| View model | `DepositView` (`required`) và `ManageTransfer` mở rộng `qr?: { payload: string }`; `amount` của thành phần lấy từ `outstanding` đã định dạng, **không** tính |
| Điều kiện hiện | Chỉ khi trạng thái là `AWAITING_DEPOSIT` hoặc `GRACE` **và** PMS trả `qr`. Không `qr` ⇒ giao diện hiện tại. Đã đủ cọc, `CANCEL_PENDING`, đã hủy, hết hạn ⇒ không QR (`currentDeposit` đã bỏ hướng dẫn ở các trạng thái này; không đổi) |
| **Độ mới** | Bên dùng chỉ truyền `payload` khi dữ liệu PMS **vừa lấy được trong lần tải hiện tại**. Làm mới lỗi, `429`, mất mạng, trạng thái chưa rõ ⇒ **bỏ `payload`** (mã biến mất), giữ hướng dẫn chữ và thông báo gián đoạn có sẵn. Không giữ QR cũ trong bộ nhớ trang, `sessionStorage`, URL hay cache chia sẻ. Khách muốn mã mới thì dùng hành động làm mới đã có ("Cập nhật" ở quản lý đặt phòng, tải lại trang kết quả) |
| Không lưu | Phản hồi chứa QR đi qua `no-store` như mọi dữ liệu giao dịch; **không** vào cache nội dung công bố (`PMS_CONTENT_CACHE_*`), không vào log, analytics hay `localStorage` |

## 7. Yêu cầu chính xác cho M5B

Chỉ làm khi PMS M4B công bố hợp đồng cuối và PO giao việc.

1. **Hợp đồng.** Lấy từ PMS đúng bản `pms-web-0x` mà M4B xuất (như PMS-WEB-08): schema `manage-detail-response` và `booking-status-response` có `deposit.instruction.qr`; fixture có và không có QR; manifest; chép **từng byte** vào `docs/development/contracts/public-api-v1/`, rồi `pnpm contract:types`. Giữ `qr` **tùy chọn** và **vắng** (không `null`) khi không đủ điều kiện (M4A mục 7).
2. **Xác nhận từ M4B** (các điểm M4A chỉ đề xuất): tên và dạng trường (`qr.format`, `qr.payload`), `maxLength` và mẫu của `payload`, `qr` có ở cả `bookings/status` và `manage-booking/detail`, **không** có ở `POST /bookings` và `reconcile`; ràng buộc "số tiền trong QR bằng `deposit.outstanding`" nằm ở kiểm thử hợp đồng của PMS, không ở website.
3. **Validator.** Giữ `additionalProperties: false`; schema chặt có sẵn từ hợp đồng. Chỉnh `qr_input` theo `maxLength` của PMS nếu khác 512.
4. **Mock PMS** (`e2e/support/mock-pms`): thêm fixture QR **tổng hợp, không thanh toán được**; bảo đảm mock không dùng được làm mã thật.
5. **Thứ tự phát hành:** Website trước, PMS sau (cờ `…vietqr.enabled` của PMS mặc định tắt). Website mới phải nhận được cả phản hồi cũ lẫn mới. Website cũ + PMS mới có QR sẽ lỗi vì validator chặt, nên **không bật cờ PMS khi Website cũ còn chạy**.
6. **Cờ phía Website.** Đề xuất xem có cần công tắc hiển thị riêng phía website (mặc định tắt) để PO bật QR sau khi nghiệm thu bằng ứng dụng ngân hàng (M4A mục 11); **cần PO quyết**. Nếu không, hiển thị phụ thuộc hoàn toàn việc PMS phát `qr`.
7. **Nối vào hai màn hình** theo mục 6; chuỗi VI/EN đã có.
8. **Kiểm:** đơn vị view model (có/không QR, từng trạng thái cọc, lỗi làm mới ⇒ không QR); màn hình; E2E Chromium và WebKit: QR chỉ khi đúng trạng thái, biến mất sau làm mới lỗi, một lời gọi PMS khi mở trang; kiểm Local với PMS thật (`/` và `/en`, không lỗi console); **nghiệm thu bằng ứng dụng ngân hàng thật là việc của PO** (M4A mục 11).
9. **Không làm trong M5B:** tự tính cọc, dựng lại payload, gọi API tạo QR bên ngoài, webhook ngân hàng, tự xác nhận thanh toán, polling tự động, QR trong email.

## 8. Quyết định cần PO

| ID | Nội dung | Đề xuất |
| --- | --- | --- |
| D5-1 | Duyệt `jsqr@1.4.0` làm `devDependency` cho test vòng tròn giải mã trong repo | **PO duyệt 2026-12-03**; đã cài |
| D5-2 | Công tắc hiển thị QR riêng phía website (mục 7.6) | **Không làm:** hợp đồng M4B đã có cờ phía PMS (`HOTEL_VIETQR_ENABLED`, mặc định tắt); Website hiện mã khi và chỉ khi PMS trả `qr` |
