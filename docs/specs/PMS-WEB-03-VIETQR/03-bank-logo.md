# PMS-WEB-03: logo ngân hàng trong hướng dẫn chuyển khoản (Website)

**Ngày:** 2026-12-03 · **Quyết định PO:** duyệt trường tùy chọn `recipient.bankCode`, duyệt dùng logo nhãn hiệu thật của ngân hàng, ô logo 56 × 28 px · **Trạng thái:** PMS đã hiện thực `bankCode` (PO nghiệm thu kỹ thuật); Website đã đồng bộ hợp đồng canonical và nối logo (mục 7). Chờ PO kiểm LOCAL và lệnh commit; **Website phát hành trước, PMS sau**. Chưa commit.

## 1. Lỗi MBBank (đặt phòng `EFF361RD1B`), trước khi PMS có `bankCode`

**Nguyên nhân đã xác nhận:** PMS **chưa phát** `recipient.bankCode`. `ManageBookingDepositView.instruction` và `PublicBookingService` (PMS, `develop-v2`, commit `8665100c`) chỉ ghi `bankName`, `accountNumber`, `accountHolder`, `branch` và `qr`. Schema canonical của Website cũng **chưa có** trường này (bộ kiểm tra chặt từ chối trường lạ), đúng theo thứ tự đã duyệt: PMS hiện thực theo bàn giao ở mục 4, rồi hai bên đồng bộ hợp đồng. Vì không có mã, Website hiện biểu tượng ngân hàng chung, đúng quy tắc dự phòng. Đây là thiếu tích hợp, không phải lỗi ánh xạ: logo `MB.png` có trong bộ của Website và khớp từng byte với PMS.

- Không đọc được bản lưu tài khoản của `EFF361RD1B` trong cơ sở dữ liệu PMS (quyền đọc cơ sở dữ liệu bị từ chối trong phiên này). PO có thể kiểm ở PMS Admin rằng tài khoản ngân hàng của khách sạn là MBBank (BIN `970422`, mã danh mục `MB`).
- `:3000` của PO đang chạy mã mới (đã hiện biểu tượng chung, tức thành phần `BankName` đã có).
- Không thêm cách vòng nào (không suy từ tên hiển thị, không đọc chuỗi VietQR).

## 2. Luồng xác định logo

1. PMS: bản lưu tài khoản đóng băng của đặt phòng (`HotelBankAccountRevision.bankBin`, `null` với "Ngân hàng khác").
2. PMS tra BIN trong danh mục `vietqr/banks.json` ra mã danh mục (`code`) và phát `deposit.instruction.recipient.bankCode`.
3. Website kiểm schema canonical (đã có trường, mục 7) và kiểu sinh ra có `bankCode?: string`.
4. View model chuyển tiếp mã nguyên văn: `result-view.ts` (bản đọc trạng thái hiện tại) và `manage-booking/view.ts`.
5. Bảng logo `src/features/payment/bank-logos/index.ts`: chỉ tra bảng theo mã (không dựng đường dẫn từ dữ liệu nhận).
6. Ảnh đi cùng bản build (import tĩnh, phục vụ ở `/_next/static/media/…`), không gọi mạng ngoài.
7. `BankName` (`src/templates/modern-tropical/payment/BankName.tsx`): logo trước tên, ô 56 × 28 px, `object-fit: contain`, `alt` rỗng; không mã, mã lạ hoặc ảnh lỗi thì biểu tượng chung. Tên ngân hàng luôn là tên PMS gửi.

Kết quả gửi đặt phòng (`POST /bookings`) không mang mã: trang Kết quả hiện logo sau lần hỏi trạng thái hiện tại vốn có (cùng lần lấy mã QR, không thêm lời gọi). Nếu lần hỏi đó thất bại, trang giữ kết quả gửi và hiện biểu tượng chung.

## 3. Logo và nguồn

- **Bộ ảnh:** 48 PNG (mỗi ngân hàng chọn được của danh mục PMS, `napas247 = true`), `generic.svg` và `SOURCES.txt`, chép từng byte từ `hotel/src/main/resources/static/images/banks/` vào `src/features/payment/bank-logos/`. Tên tệp là mã danh mục ổn định. Tổng khoảng 270 KB, mỗi PNG tối đa 120 × 64 px.
- **Nguồn (theo `SOURCES.txt` của PMS):** logo mà danh sách ngân hàng VietQR công bố (`https://api.vietqr.io/v2/banks`, trường `logo`), tải ngày 2026-12-03, ghép với danh mục theo BIN; chỉ cắt lề trắng và thu nhỏ, không vẽ lại hay đổi màu. `generic.svg` là biểu tượng do dự án vẽ.
- **Hạn chế:** mỗi logo là nhãn hiệu của ngân hàng; trang VietQR không nêu giấy phép phân phối lại. PO đã duyệt dùng logo thật (2026-12-03) để nhận diện ngân hàng nhận tiền. Thay hoặc gỡ tệp nếu chủ sở hữu yêu cầu.
- **Checksum:** `bank-logos/PROVENANCE.sha256` (SHA-256 của 50 tệp). Lúc chép, các tệp PMS còn chưa commit (nguồn tạm); sau đó PMS commit `8665100c` ("fix bank") và 50 tệp vẫn trùng từng byte với bản của Website. **Đối chiếu lại trước khi phát hành.** Test `bank-logos.test.ts` giữ bảng mã khớp thư mục và mọi tệp khớp checksum.
- **Đối chiếu toàn bộ mã:** 48 mã có logo của Website trùng đúng 48 mã chọn được của `banks.json` (kiểm ngày 2026-12-03); 28 tổ chức không chọn được không có logo và sẽ hiện biểu tượng chung nếu xuất hiện.

## 4. Delta hợp đồng và bàn giao cho PMS (đã thực hiện, giữ để đối chiếu)

Delta tối thiểu, dạng máy đọc được: [`bank-code-delta.json`](bank-code-delta.json). Sau đồng bộ, test `src/lib/pms/contract/bank-code.test.ts` kiểm schema canonical có đúng thuộc tính của delta ở đúng hai chỗ; phản hồi PMS cũ (không có mã) vẫn hợp lệ; mã hợp lệ được nhận; `null`, rỗng, chữ thường, ký tự lạ, quá dài, số đều bị từ chối; submit và reconcile không nhận trường; mọi mã có logo khớp mẫu.

- **Trường:** `deposit.instruction.recipient.bankCode`, chuỗi `^[A-Z][A-Z0-9_]{1,19}$`, **tùy chọn, không nullable**.
- **Phạm vi:** chỉ `GET /bookings/status` và `GET /manage-booking/detail` (hai chỗ đã có `recipient`). **Không** đổi `common.schema.json` (`POST /bookings`, `reconcile`, bản idempotency đã lưu).
- **PMS (backend):** trong `ManageBookingDepositView.instruction` (dùng chung cho chi tiết quản lý và trạng thái hiện tại), lấy `bankBin` của **bản lưu tài khoản đóng băng** (`frozen.getBankAccountRevisionId()`), không lấy tài khoản hiện tại của khách sạn; tra danh mục bằng BIN (`VietQrBankCatalog`, như `HotelSettingPageController` đang làm) và ghi `recipient.put("bankCode", code)` khi tìm thấy; vắng BIN hoặc BIN không có trong danh mục thì **bỏ hẳn** trường. Không phụ thuộc cờ `HOTEL_VIETQR_ENABLED` hay việc có `qr`. Không đổi email.
- **Nên tra cả mục không chọn được?** Đề xuất tra theo toàn bộ danh mục (một BIN có trong danh mục là nhận diện được); Website chỉ có logo cho 48 mục chọn được, còn lại hiện biểu tượng chung.
- **Fixture PMS (thư mục mở rộng, ví dụ `pms-web-03-bank-code/`):** hai schema đã áp delta; thêm `bankCode` vào các fixture có `recipient` (gồm `manage-detail.deposit-awaiting`, `manage-detail.deposit-awaiting-qr`, `booking-status.confirmed.deposit-awaiting`, `booking-status.confirmed.deposit-awaiting-qr`, `booking-status.confirmed.deposit-grace-qr`) hoặc thêm fixture mới; một fixture "Ngân hàng khác" không có `bankCode`.
- **Test PMS cần có:** có BIN thì phát đúng mã; "Ngân hàng khác" không phát; tài khoản khách sạn đổi sau khi đặt thì vẫn phát mã của bản lưu cũ; cờ VietQR tắt vẫn phát mã; `POST /bookings` và `reconcile` không có trường.
- **Thứ tự phát hành:** Website chép canonical (byte copy từ thư mục mở rộng của PMS) và phát hành trước; PMS phát trường sau. PMS phát trước khi Website nhận sẽ làm bộ kiểm tra chặt từ chối phản hồi (trang hiện khối gián đoạn). Không bỏ qua hay che lỗi `PublicApiContractDriftTest`.
- **Việc của Website khi PMS xong (đã làm, mục 7):** chép hai schema và fixture vào `docs/development/contracts/public-api-v1/`, chạy `pnpm contract:types`, cập nhật README và manifest, đổi `recipientBankCode` sang dùng kiểu sinh ra (bỏ phép kiểm `in`), chuyển test delta thành test canonical, chạy lại test hợp đồng và kiểm LOCAL với PMS thật.

## 5. Giao diện

- Logo đứng trước tên, cùng hàng, căn giữa theo chiều dọc (lệch tâm đo được dưới 1 px); ô trắng viền mảnh 56 × 28 px, `object-fit: contain`, giữ tỉ lệ gốc; khoảng cách 8 px.
- **Kết quả đặt phòng:** hàng nhãn và giá trị của thẻ cọc nay chia hai cột theo **bề rộng của chính cột** (từ 21 rem) thay vì theo màn hình (26 rem). Lý do: ở 768 và 1024 px cột chuyển khoản chỉ còn khoảng 134 px cho giá trị, không đủ cho logo và "Vietcombank", nên tên bị bẻ giữa chữ. Nay ở hai bề rộng đó nhãn đứng trên giá trị; 320, 390, 1280, 1440 px giữ như cũ. Bố cục ba cột của thẻ không đổi.
- **Quản lý đặt phòng:** hàng vốn tự xuống dòng khi chật nên không cần đổi.

## 6. Kiểm tra (2026-12-03)

- Vitest: `features/payment`, `features/booking`, `features/manage-booking`, `templates`, `lib/pms/contract`: 1425 đạt (một test thời gian chờ PMS trong `routes.test.ts` trượt một lần khi chạy song song, đạt khi chạy lại riêng và chạy lại cả bộ). `tsc`, `eslint --max-warnings 0`, `prettier --check` sạch.
- Trình duyệt (Chromium, bản build production, PMS giả lập; **bản sao ngoài repo có áp delta** để PMS giả lập gửi được `bankCode`): Kết quả đặt phòng với VCB, ICB, MB, ACB, TCB, không mã và mã lạ; Quản lý đặt phòng với VCB (VI và EN), ICB, MB, ACB (EN), TCB và không mã; có và không có VietQR; 1440, 1280, 1024, 768, 390, 320 px. Logo đúng mã, tải được, ô 56 × 28, tên một dòng, không tràn ngang, không yêu cầu ra ngoài origin, không lỗi console; ba cột giữ nguyên; lưu ảnh QR và sao chép số tài khoản vẫn chạy.
- Chưa kiểm với PMS thật vì PMS chưa phát `bankCode`.

## 7. Đồng bộ hợp đồng và nối logo (2026-12-03, sau khi PMS hiện thực)

- **Nguồn:** `hotel/src/test/resources/contracts/public-api-v1/pms-web-03-bank-code/` (README SHA-256 `777a2e079135a0f1`). Lúc chép thư mục này **chưa commit** ở PMS: nguồn tạm, đối chiếu lại với commit PMS trước khi phát hành.
- **Chép từng byte** (đã `cmp`): hai schema (`manage-detail-response`, `booking-status-response`; mỗi tệp khác bản trước đúng ở `bankCode`, thay đổi QR và múi giờ PMS-WEB-08 giữ nguyên) và bảy fixture (`*-bank-code` mang `VCB`, `*-other-bank` không có mã). Nối bảy dòng vào cuối `manifest.json` (130 dòng). Chạy `pnpm contract:types`: chỉ hai tệp kiểu sinh ra đổi, mỗi tệp thêm `bankCode?: string`. Giá trị băm ghi ở [README hợp đồng](../../development/contracts/public-api-v1/README.md#mã-ngân-hàng-của-tài-khoản-nhận-pms-web-03-logo-ngân-hàng-2026-12-03).
- **Nối:** `result-view.ts` và `manage-booking/view.ts` đọc thẳng `recipient.bankCode` theo kiểu sinh ra (bỏ hàm đọc tạm `bank-code.ts`); `BankName` không đổi. Không suy mã từ tên hay chuỗi VietQR; không đổi tính cọc, QR, đặt phòng, thanh toán hay hoàn tiền.
- **Kiểm tra:**
  - Vitest `lib/pms`, `features/payment`, `features/booking`, `features/manage-booking`, `templates`: 2113 đạt (gồm số fixture mới: 23 trạng thái, 15 chi tiết, manifest 130). `tsc`, `eslint --max-warnings 0`, `prettier --check` sạch.
  - Playwright Chromium, bản build production, PMS giả lập, **hợp đồng canonical thật**: `result.spec` và `vietqr-manage.spec` nhóm "mã QR VietQR" 14 đạt. Ca mới: Kết quả đặt phòng với VCB (có VietQR), MB (không VietQR, như cờ tắt), ACB (EN), TCB (gia hạn), mã chưa có logo, ngân hàng khác (EN); Quản lý đặt phòng với VCB, MB, ACB (EN), TCB (EN), mã chưa có logo, ngân hàng khác. Mỗi ca: đúng logo, ảnh tải từ cùng origin, ô 56 × 28 `contain`, logo trước tên một dòng và căn giữa, tên ngân hàng của PMS, không tràn ngang ở 320, 768, 1440 px, không yêu cầu ra ngoài, không lỗi console.
  - Chưa chạy WebKit; chưa kiểm với PMS thật (cần PMS chạy bản có `bankCode`, và PMS chỉ được bật sau khi Website có hợp đồng mới).
- **Sẵn sàng LOCAL:** cần khởi động lại `next dev` của PO ở `:3000` (hợp đồng là JSON import lúc build) và PMS LOCAL chạy bản có `bankCode`. Khi đó đặt phòng mới (hoặc `EFF361RD1B`, nếu bản lưu tài khoản có BIN `970422`) hiện logo MB ở cả hai trang.
- **Đồng bộ ngược về PMS:** chỉ dùng đúng commit Website PO cho phép (README hợp đồng, mục "Việc của phía PMS"). Không che `PublicApiContractDriftTest`.
