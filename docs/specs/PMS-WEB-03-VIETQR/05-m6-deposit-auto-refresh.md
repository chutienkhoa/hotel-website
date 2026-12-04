# PMS-SEPAY M6: Website tự kiểm tra trạng thái cọc — triển khai và nghiệm thu

**Ngày:** 2026-12-04 · **Căn cứ:** D8 (PO APPROVED 2026-12-03, `hotel/docs/specs/PMS-SEPAY/02-architecture-proposal.md` mục 8 và D8), chỉ thị M6 của PO (2026-12-04) · **Trạng thái:** đã triển khai cục bộ, kiểm có phạm vi và nghiệm thu đầu cuối trên PMS SePay Sandbox; PO chấp nhận kỹ thuật và 13 kịch bản Sandbox (2026-12-04), duyệt các quyết định ở mục 8; **PO ACCEPTED (2026-12-04, giao diện đạt trên Sandbox, đặt phòng `AK8NKEHDYS`)**. PO đã commit/push `7c5afe5`; chưa deploy STAGING (deploy trước PMS, `hotel/docs/specs/PMS-SEPAY/15-staging-deployment-runbook.md` mục 1). Tài liệu PMS tương ứng: `hotel/docs/specs/PMS-SEPAY/14-m6-website-refresh-and-acceptance.md`.

Thay điểm "không polling" của [01 mục 6, 7.9](01-website-m5a-m5b.md) và [02 mục 2](02-m5b-integration-and-local-acceptance.md#2-kết-quả-đặt-phòng-fe-07): từ M6, khi cọc đang chờ, trang tự đọc lại trạng thái theo D8. Các quy tắc khác của M5B (QR chỉ từ PMS, không dựng lại payload, không giữ QR cũ khi đọc lỗi) giữ nguyên.

## 1. Hợp đồng (M6A)

- **Không đổi hợp đồng PMS, không thêm API công khai, không migration.** `bookings/status` và `manage-booking/detail` đã có đủ: `deposit.state`, `required`, `received`, `outstanding`, `instruction.transferReference`, `instruction.qr.payload`.
- Thay đổi duy nhất ở biên là cửa nội bộ của Website `POST /api/booking/status`: thêm trường tùy chọn `watch: true` (schema chặt, giá trị khác `true` là `invalid`). Với `watch`:
  - chỉ đọc đặt phòng đã được PMS ghi nhận trong cookie (`resolved = booked`); lần đặt chưa rõ trả `superseded`, **không đối soát** (luồng khôi phục kết quả không dùng làm luồng đối soát ngân hàng);
  - **không ghi `Set-Cookie`**: thời hạn xem kết quả (30 phút) không được gia hạn. Lần đọc thường (tải lại, đổi ngôn ngữ, nút kiểm tra) giữ hành vi cũ;
  - cùng giới hạn `status` của Website (30/phút/khách, 60/phút toàn site), `no-store`.
- `manage-booking/detail` vốn không ghi lại cookie, nên không gia hạn phiên 20 phút; không đổi gì ở server.

## 2. Bộ tự kiểm tra (`src/features/payment/client/deposit-watch.ts`)

| Quy tắc D8 | Cách làm |
| --- | --- |
| 15 giây + 0–2 giây ngẫu nhiên, không chồng | Lần sau tính từ lúc lần trước **xong**; không bao giờ hai lần đọc cùng lúc |
| Tối đa 20 lần đọc, tính cả lần đọc ban đầu, trong 5 phút | Ngân sách theo phiên xem, bắt đầu từ lần đọc đã đưa màn hình lên (lần đọc lấy QR sau khi đặt, hoặc lần đọc khi mở trang). Hết 20 lượt hoặc 5 phút thì dừng |
| Phiên xem | Kết quả đặt phòng: mã đặt phòng. Quản lý đặt phòng: `viewId`. Giữ trong **bộ nhớ trang**: chuyển trang, đổi ngôn ngữ, ẩn/hiện, dựng lại không cấp lại ngân sách. Tải lại toàn trang là phiên xem mới. Không dùng `localStorage`, `sessionStorage`, URL hay cookie đọc được bằng JavaScript |
| Phối hợp tab | Web Locks `hotel-deposit-status`, chung cho hai màn trong cùng hồ sơ trình duyệt. Tab giữ khóa và đang hiện mới đọc; tab khác báo "đang kiểm tra ở tab khác" và xếp hàng. Tab được khóa sau khi chờ thì đợi đủ một chu kỳ trước lần đọc đầu (không đọc liền sau tab trước). Trình duyệt không có Web Locks: không tự đọc, chỉ còn nút kiểm tra |
| Tab ẩn | Nhả khóa ngay, không đọc. Hiện lại: không đọc bù; nếu đã quá chu kỳ thì đọc **một** lần (sau 0–2 giây), rồi theo chu kỳ |
| Dừng | Đủ cọc, hủy, chờ hủy, đổi đặt phòng/phiên, hết phiên, đang gửi hoặc còn lệnh hủy chưa rõ, đóng phiên, rời trang, hết ngân sách, lỗi, `429` |
| Lỗi, `429` | Dừng hẳn cho phiên xem đó (không tự mở lại). `429`: nút kiểm tra bị khóa tới hết `Retry-After` |
| Nút kiểm tra của khách | Đang có lần tự đọc thì dùng chung kết quả, không gửi thêm; lần tự đọc tới hạn trong lúc khách kiểm tra thì chờ. Sau đó lần tự đọc kế tiếp cách ít nhất một chu kỳ. Không mở lại tự kiểm tra đã dừng |
| Không ghi | Chỉ đọc; không bao giờ gửi lại đặt phòng, lệnh hủy, đổi liên kết, và không gọi SePay |

Chi phí PMS lớn nhất cho một phiên xem: Kết quả đặt phòng 1 lời gọi/lần (≤ 4/phút), Quản lý đặt phòng tới 2 lời gọi/lần (chi tiết + danh mục phòng, ≤ 8/phút). Không đổi giới hạn của Website hay PMS. Đây là mức trên mỗi phiên xem, không phải bảo đảm năng lực khi nhiều khách cùng chờ: khi chạm giới hạn chung (ví dụ `detail` 30/phút toàn site) khách nhận `429`, tự kiểm tra dừng và còn nút kiểm tra.

## 3. Hành vi theo trạng thái PMS (M6B, M6C, M6D)

Giao diện chỉ thêm một dòng trạng thái gọn trong thẻ cọc sẵn có (`DepositWatchNotice`), dưới tiêu đề thẻ ở Kết quả đặt phòng và dưới dải trạng thái cọc ở Quản lý đặt phòng; không đổi bố cục ba cột đã duyệt.

| Trạng thái | Hiển thị |
| --- | --- |
| Đang chờ cọc, đang tự kiểm tra | QR và thông tin chuyển khoản như cũ; dòng "Đang tự động kiểm tra trạng thái thanh toán." kèm chấm nhấp nháy (tắt khi giảm chuyển động) và nút "Kiểm tra trạng thái" |
| Tab khác đang kiểm tra | "Trạng thái thanh toán đang được tự động kiểm tra ở một tab khác." kèm nút |
| Cọc một phần | Đã nhận, còn thiếu và **QR mới của PMS** thay tại chỗ; mã chuyển khoản giữ nguyên. Website không tính, không sửa payload |
| Đủ cọc | Khối "Đã đặt cọc" sẵn có; QR, hướng dẫn chuyển khoản và dòng trạng thái biến mất; dừng tự kiểm tra |
| Nhân viên đang xem xét (REVIEW ở PMS) | PMS vẫn trả cọc đang chờ: giữ nguyên thông tin; **không** báo đã thanh toán; không nêu lý do nội bộ. Khi hết 5 phút: thông báo đã dừng bên dưới |
| Hết 5 phút / 20 lượt | "Đã dừng tự động kiểm tra trạng thái thanh toán." + "Nếu bạn đã chuyển khoản, đừng chuyển lại: trạng thái sẽ cập nhật khi khách sạn ghi nhận khoản tiền." QR giữ như lần đọc cuối (như M5B) |
| Đọc lỗi, `429`, hết phiên xem kết quả | Giữ đặt phòng và thông tin cọc đang hiện, **bỏ QR** (quy tắc độ mới của M5B), thông báo "Chưa kiểm tra được… điều này không có nghĩa là thanh toán không thành công" + nhắc không chuyển lại. `429`: nút "Thử lại sau N giây" |
| Hết phiên Quản lý đặt phòng (đọc thấy) | Như mọi lần đọc: bỏ dữ liệu, màn "chưa xác minh / yêu cầu liên kết" sẵn có |

Sau khi khách bấm kiểm tra: thành công thì thông báo lỗi đổi thành "đã dừng" (QR mới trở lại); đọc lỗi thì theo hành vi cũ của từng màn (Kết quả: "chưa xác minh"; Quản lý: khối gián đoạn, BR8-08).

**Khác với hành vi trước M6 (cần PO lưu ý):**
- Kết quả đặt phòng có thêm nút "Kiểm tra trạng thái" trong thẻ cọc (trước đây chỉ tải lại trang). Nút dùng đường đọc lại sẵn có (như đổi ngôn ngữ), nên lần bấm này vẫn gia hạn cookie như tải lại trang.
- Quản lý đặt phòng: lần **tự** đọc lỗi không bỏ cả đặt phòng như "Cập nhật" lỗi (BR8-08), chỉ bỏ QR và báo; lý do: chỉ thị M6 "giữ thông tin đặt phòng và cọc", không ngụ ý thanh toán thất bại, và dữ liệu đang hiện không cũ hơn khi không có tự kiểm tra.
- Chú thích dưới QR đổi "tại thời điểm tải trang" thành "tại lần cập nhật gần nhất" (VI, EN), vì QR nay đổi mà không tải lại.
- Chưa có mockup riêng cho dòng trạng thái; thay đổi nhỏ theo chỉ thị M6 ("subtle indication", giữ nút kiểm tra). **Cần PO duyệt bằng mắt.**

## 4. Tệp thay đổi

| Nhóm | Tệp |
| --- | --- |
| Bộ tự kiểm tra | `src/features/payment/client/deposit-watch.ts`, `use-deposit-watch.ts` (mới) |
| Kết quả đặt phòng | `features/booking/checkout-api.ts`, `status.ts`, `checkout-model.ts` (cờ `watch`); `client/checkout.ts` (`poll`, `awaitingDeposit`, `depositWatchKey`) |
| Quản lý đặt phòng | `features/manage-booking/client/controller.ts` (`poll`, `awaitingDeposit`, `depositWatchKey`) |
| Giao diện | `templates/modern-tropical/payment/DepositWatchNotice.tsx`, `DepositPaidAnnouncement.tsx` (mới); `booking/checkout/DepositPanel.tsx`, `Result.tsx`; `manage-booking/blocks.tsx`, `BookingView.tsx` |
| Chữ | `messages/vi.json`, `messages/en.json`: `payment.depositWatch.*`, `payment.vietQr.manualFallback` |
| Test | `deposit-watch.test.ts`, `DepositWatchNotice.test.tsx`, `DepositPaidAnnouncement.test.tsx` (mới); thêm ca trong `checkout.test.ts`, `checkout-routes.test.ts`, `controller.test.ts`, `outcome.test.tsx`, `manage-booking/screens.test.tsx` |

Không thêm dependency, không đổi hạ tầng (không WebSocket, SSE, Redis), không cache phản hồi trạng thái.

## 5. Kiểm thử tự động (có phạm vi)

| Lệnh | Kết quả |
| --- | --- |
| `vitest run src/features/payment/client/deposit-watch.test.ts` | 22 đạt: lịch 15 s + jitter, 20 lượt gồm lần đầu, 5 phút, không chồng, lượt bỏ qua không tốn, dừng khi hết điều kiện/lỗi/ném lỗi/`429` (hạn Retry-After), rời màn nhả khóa, không Web Locks, dựng lại không cấp lại ngân sách, phiên xem khác có ngân sách riêng, ẩn/hiện không đọc bù, mở khi đang ẩn, hai tab (một tab đọc, tiếp quản sau một chu kỳ, tổng ≤ 19 lượt tự đọc khi mở cùng lúc, tab ẩn nhả khóa), nút kiểm tra dùng chung/dời lịch/đổi lỗi thành đã dừng/chờ không chồng |
| `vitest run src/features/booking/client/checkout.test.ts` | 47 đạt (16 mới): điều kiện, khóa, một lời đọc `watch`, một phần thay QR, đủ cọc, hủy quá hạn, 6 ca lỗi giữ thông tin bỏ QR, nhường lần đọc của khách, bản đọc cũ bị bỏ, chỉ đọc `status` |
| `vitest run src/features/booking/checkout-routes.test.ts -t watch` | 5 đạt (mock PMS): không `Set-Cookie`, không đối soát, không cookie thì không gọi PMS, PMS lỗi là "chưa xác minh", `watch` sai là `invalid` |
| `vitest run src/features/manage-booking/client/controller.test.ts` | 64 đạt (13 mới): điều kiện, khóa, không hiện "đang cập nhật", một phần, đủ cọc, hết phiên, lỗi/`429` giữ thông tin bỏ QR, nhường "Cập nhật", bản cũ bị bỏ vẫn tính lượt, đổi ngôn ngữ, không gia hạn phiên, không gửi lệnh ghi |
| `vitest run DepositWatchNotice.test.tsx` | 12 đạt: mọi trạng thái, VI/EN, không chữ "thất bại"/"đã thanh toán", đếm ngược `429`, nút bận |
| `vitest run src/features src/templates src/i18n` + `src/lib/config/hygiene.test.ts` | 1453 + 20 đạt |
| `tsc --noEmit`, `eslint --max-warnings 0` và `prettier --check` trên tệp đổi | sạch |
| `pnpm build` (bản sao cô lập) | đạt |
| `node e2e/boundary-check.mjs` | **lỗi có sẵn, không do M6**: bản sao sạch của script chỉ chép `docs/development/contracts`, còn `bank-code.test.ts` và `transfer-reference.test.ts` (đã commit) import JSON từ `docs/specs/PMS-WEB-03-VIETQR/` |

Chưa thêm E2E Playwright với PMS giả lập cho tự kiểm tra (đường thật đã kiểm trên Sandbox, mục 6).

## 6. Nghiệm thu đầu cuối trên PMS SePay Sandbox (M6E, 2026-12-04 01:10–01:27 UTC)

Môi trường: Website build production cô lập (bản sao ngoài repo, `localhost:3100`) nối PMS Sandbox `127.0.0.1:8081`; giao dịch giả lập của SePay Sandbox qua `sepay sandbox simulate payment_in`, Webhook thật chuyển tiếp bằng `sepay webhook listen`. Đặt phòng qua giao diện thật của Website (Instant, cọc 20.000 ₫). Không tiền thật. Đo bằng Playwright, không lưu ảnh.

| # | Kịch bản | Kết quả |
| --- | --- | --- |
| 1 | Đặt phòng có cọc và VietQR | Đạt: QR hiện, "đang tự kiểm tra" |
| 2–4 | Thanh toán đủ qua Webhook thật | Đạt: Webhook 200 lúc 01:12:30, Payment `sepay.automation` 01:12:35, trang tự đổi sang "Đã đặt cọc" 01:12:41 không tải lại, QR biến mất, dừng đọc |
| 5–6 | Một phần rồi phần còn lại (EN, WebKit 390 px) | Đạt: 5.000 ₫ → trang tự đổi Đã nhận ₫5,000 / Còn thiếu ₫15,000, QR mới, mã chuyển khoản giữ nguyên; 15.000 ₫ → "Deposit received". Hai Payment |
| 7 | Gửi trùng Webhook (`sepay webhook replay`, giao lại thật của SePay) | Đạt: 200, `delivery_count = 2`, vẫn một Payment |
| 8 | Cần nhân viên xem xét (50.000 ₫ > cọc còn thiếu) | Đạt: REVIEW `EXCEEDS_DEPOSIT_OUTSTANDING`, không Payment; trang vẫn chờ cọc, không báo thành công; hết 5 phút hiện "đã dừng… đừng chuyển lại" |
| 9 | Tắt tự động, nhân viên ghi | Đạt: REVIEW `AUTOMATIC_DISABLED`; nhân viên ghi ở màn Giao dịch ngân hàng 01:18:53 → trang tự đổi 01:18:55 |
| 10 | Hết thời gian và kiểm tra tay | Đạt: dừng đúng 5 phút (18 lượt tự đọc + 1 lần đầu), cách nhau 15,0–16,8 s; nút kiểm tra gửi một lời đọc thường |
| 11 | Hết phiên | Kết quả (xóa cookie, WebKit): lần tự đọc tiếp theo dừng, bỏ QR, giữ thông tin; bấm kiểm tra → "chưa xác minh". Quản lý (xóa cookie phiên): lần tự đọc thấy hết phiên → màn "chưa xác minh / yêu cầu liên kết" |
| 12 | Nhiều tab | Đạt: tab 2 "đang kiểm tra ở tab khác", chỉ tab 1 đọc; đóng tab 1 → tab 2 tiếp quản sau 16 s |
| — | `429` (giả lập ở trình duyệt) | Dừng, bỏ QR, nút khóa tới hết Retry-After 20 s; kiểm tra tay đưa QR mới trở lại, không tự đọc lại |
| — | Quản lý đặt phòng (liên kết thật qua tra cứu Website) | Một phần 5.000 ₫ → tự cập nhật; "Cập nhật" dời lần tự đọc kế 16 s; đổi VI → EN giữ nhịp, không cấp lại ngân sách; đủ cọc → "Đã đặt cọc", dừng đọc |
| 13 | VI/EN, desktop/mobile | VI và EN ở cả hai màn; Chromium 1440, WebKit 1440, 390, 320: không tràn ngang |

Mọi lần đọc tự động không có `Set-Cookie`; không request ra ngoài; lỗi console chỉ có `404` của `/_next/image` (Sandbox không có ảnh phòng) và `429` cố ý giả lập.

**Chưa kiểm:** quét QR bằng ứng dụng ngân hàng thật (B-2, PO), thiết bị iOS/Android thật, Firefox, nghiệm thu trên localhost của PO (`:3000` + `:8080`) — xem mục 7.

## 7. Nghiệm thu của PO và việc còn mở

1. PO xem dòng trạng thái trong thẻ cọc (VI/EN, desktop/mobile) và duyệt chữ, vị trí (mục 3).
2. Nghiệm thu trên localhost của PO cần VietQR và SePay ở PMS `:8080`; M6 chỉ kiểm trên Sandbox `:8081` theo chỉ thị. Không khởi động lại `:8080`.
3. ~~Chưa có thông báo riêng cho trình đọc màn hình khi cọc chuyển sang "đã đặt cọc"~~: đã làm theo yêu cầu PO (mục 8.2).
4. `boundary-check` lỗi có sẵn (mục 5): ghi nợ kỹ thuật **TD-3** (`hotel/docs/requirements/master-backlog.md`), không sửa trong M6.

Mục 2 được thay bằng chiến lược ở mục 8.3: PO không yêu cầu cấu hình SePay trên `:8080`.

## 8. Chuẩn bị nghiệm thu cuối (chỉ thị PO "Final Acceptance Preparation", 2026-12-04)

### 8.1 Quyết định PO đã duyệt

| Quyết định | Trạng thái |
| --- | --- |
| Nút "Kiểm tra trạng thái" trong thẻ cọc của Kết quả đặt phòng | Duyệt hướng; **chờ PO duyệt bằng mắt** (8.4) |
| Lần tự đọc lỗi giữ thông tin đặt phòng (Kết quả và Quản lý) | Duyệt |
| Ẩn QR khi tự đọc lỗi hoặc `429` | Duyệt |
| Tab ẩn rồi hiện lại: không đọc bù (một lần ngay nếu đã quá chu kỳ) | Duyệt |
| Tab tiếp quản khóa chờ đủ một chu kỳ trước khi đọc | Duyệt |
| Chữ lưu ý QR "tại lần cập nhật gần nhất" / "as of the latest update" | Duyệt |

### 8.2 Thông báo cho trình đọc màn hình khi cọc đủ

`templates/modern-tropical/payment/DepositPaidAnnouncement.tsx`: một đoạn ẩn (`sr-only`) `aria-live="polite"`, `aria-atomic="true"`, có sẵn từ lần render đầu ở Kết quả đặt phòng (`Result.tsx`, `ConfirmedResult`) và Quản lý đặt phòng (`BookingView.tsx`, `Detail`). Chỉ có chữ khi cọc đang chờ trên trang chuyển sang đủ theo PMS (tự đọc hoặc kiểm tra tay); dùng lại đúng chữ của khối đã có: "Đã đặt cọc. Khách sạn đã xác nhận nhận tiền cọc." / "Deposit received. The hotel has confirmed your deposit.". Không đọc ở mỗi lần tự kiểm tra (chữ không đổi), không đọc khi mở trang đã đủ cọc, không dời focus, không đổi giao diện thẻ cọc, không thêm khóa chữ.

Test: `DepositPaidAnnouncement.test.tsx` 6 ca (vùng sẵn có và trống; nhiều lần chờ không đọc; chuyển sang đủ đọc một lần VI/EN; mở trang đã đủ không đọc; chuyển sang trạng thái khác không đọc; không `tabindex`); `outcome.test.tsx` 3 ca (Kết quả: `result/enriched` và `result/refreshed` đọc một lần, focus giữ trên phần tử còn lại; mở khi đã đủ không đọc); `manage-booking/screens.test.tsx` 2 ca ("Cập nhật" chờ → chờ không đọc, chờ → đủ đọc, focus giữ trên nút; mở khi đã đủ không đọc).

| Lệnh (2026-12-04) | Kết quả |
| --- | --- |
| `vitest run src/features/booking src/features/manage-booking src/features/payment src/templates src/i18n` | 46 tệp, 1221 đạt |
| `tsc --noEmit`; `eslint` trên `templates/modern-tropical/{payment,booking/checkout,manage-booking}` và test đổi; `prettier --check` mọi tệp đổi | sạch |
| `pnpm build` (bản sao cô lập dùng cho 8.4) | đạt |
| Trình duyệt thật, Sandbox: đặt `9KP1S1GEAA`, nhân viên ghi 5.000 rồi 15.000 ở màn "Thanh toán trước" | chờ → một phần (QR mới, mã chuyển khoản giữ nguyên) → đủ cọc (QR ẩn, dừng sau 3 lượt tự đọc); vùng `aria-live` có đúng một câu VI ở trên; không lỗi console |

### 8.3 Tương thích LOCAL (`:3000` + PMS `:8080`, không SePay)

Theo chỉ thị: không tạo kết nối SePay trên LOCAL, không xác nhận Payment lịch sử, không lặp 13 kịch bản Sandbox. PMS `:8080` không bị khởi động lại; Website `:3000` chưa chạy nên được mở bằng `next dev` từ repo. LOCAL trước và sau: không kết nối SePay, không giao dịch ngân hàng, Payment 41 → 41; VietQR bật, cọc cố định 10.000 ₫.

| Kiểm tra (Chromium 1440, 2026-12-04 07:17–07:20 UTC) | Kết quả |
| --- | --- |
| Trang chủ `/`, `/en` | Đạt |
| Đặt phòng Instant có cọc qua giao diện (`VXN7JX36X7`, `deluxe-double`) | Đạt: Kết quả "chờ cọc", VietQR, đã nhận 0 ₫ / còn thiếu 10.000 ₫, mã chuyển khoản, dòng "đang tự động kiểm tra" |
| Tự đọc trên Kết quả | Đạt: 2 lượt `watch` cách 16 s, `200`, không `Set-Cookie`; "Kiểm tra trạng thái" gửi một lời đọc thường; đổi sang `/en` đọc lại một lần và tiếp tục |
| Quản lý đặt phòng (tra cứu Website → liên kết thật → xác nhận) | Đạt: thẻ cọc rộng, QR, dòng tự kiểm tra; tự đọc mỗi ~16 s; "Cập nhật" đọc ngay; `/en` giữ trạng thái |
| Lỗi console, request ra ngoài | 0 / 0 |

`next dev` gọi `detail` hai lần khi vào trang và khi đổi ngôn ngữ (React StrictMode chỉ ở dev); bản build production trên Sandbox gọi một lần, nên không do M6. Dữ liệu tạo trên LOCAL: một đặt phòng `VXN7JX36X7` chưa cọc (job hủy quá hạn cọc sẽ xử lý theo hạn) và hai email (`BOOKING_DEPOSIT_REQUIRED`, `MANAGE_BOOKING_LINK`) gửi tới địa chỉ nhận thay của LOCAL. Liên kết quản lý được đọc chỉ-đọc từ outbox trước khi job xóa bí mật chạy và không in ra.

### 8.4 Nghiệm thu giao diện trên Sandbox

Website build production cô lập `http://localhost:3100` nối PMS Sandbox `127.0.0.1:8081` (VietQR bật trên Sandbox cho đợt này; Automatic Payment TẮT; không chạy CLI listener). Hướng dẫn, URL và dữ liệu: `hotel/docs/specs/PMS-SEPAY/14-m6-website-refresh-and-acceptance.md` mục 8.4. Kết quả đặt phòng gắn với cookie của trình duyệt đã đặt, nên PO tự đặt một phòng cho phần Kết quả; Quản lý đặt phòng dùng các đặt phòng thử sẵn có.

