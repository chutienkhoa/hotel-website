# FE-07 — Mốc triển khai và độ sẵn sàng

**Ngày:** 2026-12-01.

Bộ tài liệu: [01](01-business-spec.md) · [02](02-technical-design.md) · [03](03-api-integration.md) · [04](04-test-plan.md) · **05** · [06](06-reconciliation-and-open-questions.md) · [07](07-design-gate5-requirements.md) · [08](08-content-vi-en.md) · [09](09-acceptance-record.md).

## 1. Mốc

| Mốc | Nội dung | Cần trước | Tiêu chí | Trạng thái |
| --- | --- | --- | --- | --- |
| M0 | Phân tích, quyết định D1–D14 | — | — | APPROVED WITH CONDITIONS |
| Gate 5 | PO và ChatGPT thiết kế, PO duyệt ([07](07-design-gate5-requirements.md), [bản ghi](../GOV-05/12-gate-5-acceptance-record.md)); chuỗi duyệt cùng từng mockup (Q7-4) | M0 | — | **ACCEPTED** (PO sign-off 2026-12-01) |
| M1 | Nền: tài liệu, bộ nhớ, máy trạng thái, ba cửa, cookie, giới hạn, PMS giả lập | M0 | 09–13, 16 (phần không giao diện) | **ACCEPTED FOR NEXT MILESTONE** (PO 2026-12-01) |
| M2 | S1, S2, S7 ở S2, S11 (vào thẳng, đóng, giới hạn, gián đoạn), D4 | cả Gate 5 và chỉ thị triển khai | 01–05 | **ACCEPTED WITH DEFERRED INTEGRATION CHECKS** (PO 2026-12-01) |
| M3 | S3, S7 ở S3 | M2 | 06–08 | **ACCEPTED WITH DEFERRED INTEGRATION CHECKS** (PO 2026-12-01) |
| M4 | S4, S8, S9, S11 đóng và gián đoạn; gửi; smoke với PMS thật | M3 | 07, 09, 10, 14 | **ACCEPTED — phạm vi implementation** (PO 2026-12-01) |
| M5 | S5, S6, S10, S11 trang kết quả trống | M4 | 11–13, 15 | **ACCEPTED — phạm vi implementation** (PO 2026-12-01); cọc và Request **Pending Real PMS Acceptance** |
| M6 | M6-C1…C9 ([09 mục 4](09-acceptance-record.md#4-điều-kiện-còn-lại-của-m6)) | PMS-WEB-01…04 ([mục 6](#6-dependency-pms-web-04-trạng-thái-booking-result-m6)), chỉ thị PO | 01–19 | **ĐÃ BẮT ĐẦU 2026-12-02**: phần chạy được không cần quyền PO đã xong (P4, Request, gửi trùng, `429`, hết phòng); chờ PO cho phần còn lại ([mục 7](#7-m6-2026-12-02-hướng-dẫn-po-kiểm-local)) |

FE-07 **chưa nghiệm thu toàn bộ**. Bản ghi: [09](09-acceptance-record.md).

## 2. M1 đã làm

| Hạng mục (PO, mục 5) | Ở đâu | Xong |
| --- | --- | --- |
| Máy trạng thái và reducer | `flow/reducer.ts` | ✓ |
| Bộ nhớ trong trang | `flow/store.ts` | ✓ |
| Bàn giao báo giá | `handoff.tsx`, `quote-token.ts`, `quote.ts` | ✓ |
| Kiểm thông tin khách | `guest.ts` | ✓ |
| Khóa chống trùng sinh ở server | `seal.ts` | ✓ |
| Cookie mã hóa | `attempt-cookie.ts` | ✓ |
| Cửa attempt, submit, status | `app/api/booking/*`, `attempt.ts`, `submit.ts`, `status.ts` | ✓ |
| Kiểm tại biên và giới hạn | `checkout-api.ts`, `limit.ts` | ✓ |
| Ánh xạ lỗi | `result-view.ts` | ✓ |
| Trạng thái khôi phục | `ledger.ts`, `recovery.ts`, `client/checkout.ts` | ✓ |
| Fixture PMS giả lập | kịch bản `lost-response` | ✓ |
| Chuỗi VI, EN | `messages/*.json` → `booking.checkout` | ✓ **nháp**, chốt theo Gate 5; chưa màn hình nào dùng |
| Gửi đặt phòng từ giao diện | — | chưa nối (M2+) |

Không đổi giao diện: nút "Liên hệ khách sạn" giữ nguyên tới M2. Thay đổi duy nhất chạm FE-06 là nơi giữ báo giá (hành vi giữ nguyên, TP7-15) và trường `token` trong trả lời báo giá.

## 3. M2 đã làm

Chỉ thị "FE-07 — Final Design Gate 5 Sign-off & M2 Implementation" (2026-12-01).

| Hạng mục | Ở đâu |
| --- | --- |
| S1: "Tiếp tục đặt phòng" (chính), liên hệ (phụ); chỉ khi đặt phòng mở, báo giá còn hạn và có `token` | `QuoteSummary`, `ResultsBody` |
| S1: thanh dính đáy, bấm vùng tổng tiền (mũi tên) mở báo giá | `BookingBar` |
| D4: quay lại kết quả giữ báo giá khi tiêu chí, lựa chọn không đổi và còn hạn; khác thì bỏ | `use-booking-results`, `handoff` |
| Trang `/booking`, `/en/booking`: đường dẫn, thanh ba bước, biểu mẫu, lỗi theo ô, focus ô sai đầu tiên | `app/[locale]/booking`, `templates/…/booking/checkout/` |
| Tóm tắt: nhiều loại phòng, ảnh, sức chứa, diện tích, mô tả khi có; giá từng đêm; chính sách hủy, cọc; hiệu lực luôn thấy; thu gọn dưới 1280 | `BookingSummary`; `facts` trong bộ nhớ trang |
| S7: hết hạn thì khóa, giá cũ ghi rõ, "Lấy báo giá mới" theo bấm; phân biệt giá cũ, mới | `use-requote`, `GuestView` |
| S11: vào thẳng, đóng đặt phòng, quá giới hạn (đếm giây), gián đoạn | `BookingState` (dùng lại cho M3–M5) |
| D5: đổi ngôn ngữ giữ thông tin khách, mời lấy báo giá mới | máy trạng thái (`last`, `facts`) |

Ở M2, "Tiếp tục xem lại" kiểm thông tin rồi báo bước xem lại chưa mở; thông báo đó đã bỏ ở M3. Không mở lần đặt, không gửi đặt phòng, không gọi đối soát. Lời gọi PMS khi chuyển tới `/booking`: `site-config` và nội dung Liên hệ (giờ lễ tân); lấy báo giá mới như FE-06.

## 3A. M2 follow-up và M3 (2026-12-01)

Chỉ thị "FE-07 — M2 Follow-up & M3 Implementation" và hai điều chỉnh giao diện gửi thêm trong phiên. PO chấp nhận kết quả kỹ thuật M2; giao diện M2 nghiệm thu cùng M3.

| Hạng mục | Ở đâu |
| --- | --- |
| `/rooms` từ 1280: tổng tiền và nút chính ghim cuối khối báo giá, chi tiết cuộn; tablet, mobile như G5-Q10 | `QuoteSummary` (`pinned`), `ResultsBody` |
| Mô tả phòng sau đổi ngôn ngữ: `/booking` đọc chi tiết từng loại phòng trên URL (tối đa 5) theo ngôn ngữ trang; API và PMS không đổi | `loadRoomDescriptions`, `checkout-page.ts` |
| Trang `/booking/review`, `/en/booking/review`; "Tiếp tục xem lại" chuyển sang trang này | `app/[locale]/booking/review`, `GuestView` |
| Điều kiện vào: có báo giá đúng URL, đã qua bước thông tin khách và thông tin còn hợp lệ. Thiếu thì về `/booking`; không có báo giá thì "chọn phòng trước" | `ReviewView` |
| S3: thông tin khách, hai lối chỉnh sửa, lưu ý theo chế độ, tóm tắt dùng chung (biến thể `review`), ba biến thể đặt, ô đồng ý | `ReviewGuest`, `BookingSummary`, `ConsentBlock` |
| S7 tại S3: khóa nút, ẩn ô đồng ý, "Giá theo báo giá trước đó", lấy báo giá mới theo bấm; báo giá mới khác thì nêu thay đổi, lời đồng ý "giá và điều kiện mới" | `shared.tsx`; bộ nhớ trang giữ `replaced` |
| Bấm "Đặt phòng" / "Gửi yêu cầu": báo **bước gửi chưa mở**. Không gọi `attempt`, `submit`, `status` | `ReviewView` |
| Cỡ chữ tóm tắt đặt phòng (S2, S3) và ô đồng ý theo điều chỉnh PO | `BookingSummary`, `NightlyRates` (`large`), `CheckboxField` (`align`) |
| Cỡ chữ đồng bộ ở báo giá `/rooms` và "Kiểm tra kỳ lưu trú" | `summary-type.ts`, `QuoteSummary`, `StayCheck` |
| Vùng chi tiết báo giá ở `/rooms` (desktop) cuộn được, không hiện thanh cuộn | `QuoteSummary` |
| Room Detail: hai vùng độc lập, bỏ ảnh rộng cạnh tab, giá đêm tối đa 5 dòng ([FE-05/05 mục 19](../FE-05/05-tasks-and-readiness.md#19-điều-chỉnh-room-detail-2026-12-01)) | `RoomDetailView`, `Tabs`, `StayNights` |

## 3B. M4 và M5 (2026-12-01)

Chỉ thị "FE-07 — M2/M3 Acceptance & M4 + M5 Implementation", làm liền một phiên. Trong phiên PO gửi thêm yêu cầu điều tra tích hợp ([06 mục 12](06-reconciliation-and-open-questions.md#12-điều-tra-tích-hợp-đặt-phòng-website-không-tìm-thấy-ở-pms-2026-12-01)).

| Hạng mục | Ở đâu |
| --- | --- |
| Gửi đặt phòng qua ba cửa M1; bấm lặp không gửi hai lần | `ReviewView` → `client/instance.ts`, `client/checkout.ts` |
| S4 đang gửi, đang kiểm tra | `checkout/Processing.tsx` |
| Header khóa nút đặt phòng khi chưa xác định (G5-Q12) | `Header`, `MobileMenu`, `BookingLink` |
| S8 giá, điều kiện đã đổi; so cũ và mới | `checkout/Refused.tsx`, `Comparison.tsx`; `quote-compare.ts` |
| S9 không đặt được; S7 khi PMS từ chối báo giá; lượt khép lại | `checkout/Refused.tsx` |
| Trang `/booking/result`, `/en/booking/result` | `app/[locale]/booking/result`, `checkout/ResultView.tsx` |
| S5-A, S5-B (chờ cọc, còn gia hạn, chờ hủy, chưa rõ), S6, bản rút gọn, sao chép | `checkout/Result.tsx`, `DepositPanel.tsx`, `CopyButton.tsx`, `StaySummary.tsx` |
| S10 mọi biến thể | `checkout/Recovery.tsx` |
| S11 khi gửi và ở trang kết quả; vừa đặt phòng; lượt bị thay | `ReviewView`, `ResultView`, `shared.tsx` |
| Máy trạng thái: giữ báo giá bị từ chối, giữ kỳ nghỉ sau thành công, trang kết quả trống, định dạng lại | `flow/reducer.ts` |
| PMS giả lập: mã báo giá không trùng, lối bỏ kịch bản đang chờ | `e2e/support/mock-pms/` |

Các dòng "Mã M1 cần đổi" của M3 đã làm xong.

### Còn chờ

| Việc | Ai |
| --- | --- |
| Chỉ thị tiếp theo (M6 chưa bắt đầu; không làm FE-08) | PO |
| Cấu hình PMS Local và nghiệm thu thật Instant có cọc, Request (M6-C1, C2) | PO, rồi M6 |
| PMS-WEB-01: nghiệm thu và commit ở repo PMS, rồi kiểm từ phía website | PO, task PMS |
| Xác nhận nội dung PMS-WEB-02, PMS-WEB-03 ([09 mục 5](09-acceptance-record.md#5-phụ-thuộc-pms)) | PO |
| Giữ hai đặt phòng thử ở PMS Local tới khi PO quyết | PO |
| `BOOKING_ATTEMPT_SECRET` ở môi trường ngoài local, trước khi triển khai mã này (F11-BK-1) | vận hành |

## 4. Trước M6 và production

Admin PMS còn thiếu màn hình cho quy tắc lưu trú, cọc, tài khoản nhận (G9) và duyệt Request (P6); tìm theo `public_reference` (P5) thuộc PMS-WEB-01, chưa nghiệm thu. Trước production: `hotel-system#154`, F11-IP-1…6, mail và scheduler, văn bản chính sách chính thức VI/EN, bằng chứng đồng ý (D6), P2, FE-08, FE-10, F11-STG-1, một instance (L3).

## 5. Bàn giao

- **Phạm vi:** FE-07 M1, PO chấp nhận 2026-12-01; không yêu cầu Codex audit hay chạy thêm regression. **Base:** `develop` `3db2726`, thay đổi chưa stage. PMS không đổi.
- **Xem kỹ khi review:** quy tắc tạo lần đặt mới ([02 mục 5.1, 7](02-technical-design.md#7-khôi-phục)), ghi sổ, cookie, giới hạn L1–L3.
- **Kiểm đã chạy:** [04 mục 2](04-test-plan.md#2-kết-quả-m1-2026-12-01-node-24-cây-làm-việc-chưa-commit-trên-3db2726). Chưa có kiểm với PMS thật.
- **M2 follow-up và M3 (2026-12-01):** cùng base, thay đổi chưa stage; PMS không đổi. Kiểm: [04 mục 3.2](04-test-plan.md#32-kết-quả-m2-follow-up-và-m3-2026-12-01). Xem kỹ khi review: điều kiện vào `/booking/review`, đặt lại đồng ý khi báo giá đổi, khối ghim ở `/rooms`.
- Chưa commit, push, deploy; Issue #8 không đổi.
- **M4 và M5 (2026-12-01):** cùng base, thay đổi chưa stage; PMS không đổi. Kiểm: [04 mục 3.4](04-test-plan.md#34-kết-quả-m4-và-m5-2026-12-01). Xem kỹ khi review: điều kiện hiện màn và đổi địa chỉ (`checkout/Outcome.tsx`, `address.ts`), `flow/reducer.ts` (`done`, `ended`, `resumesReview`), nút "Gửi lại", khóa nút header.

- **Nghiệm thu M4, M5 (2026-12-01):** chỉ cập nhật tài liệu; không sửa mã, không chạy lại test, không audit. [09](09-acceptance-record.md).

## 6. Dependency PMS-WEB-04: trạng thái Booking Result (M6)

PO 2026-12-01. Nguyên nhân và quyết định: [06 mục 16](06-reconciliation-and-open-questions.md#16-trạng-thái-booking-result-sau-khi-tải-lại-po-2026-12-01); khi tích hợp: [06 mục 17](06-reconciliation-and-open-questions.md#17-tích-hợp-pms-web-04-2026-12-01). Hợp đồng: [03 mục 9](03-api-integration.md#9-trạng-thái-hiện-tại-pms-web-04).

| Việc | Phía | Trạng thái |
| --- | --- | --- |
| PMS-WEB-04: `GET /api/public/v1/bookings/status` và hợp đồng chính thức | PMS | PO chấp nhận hợp đồng; chạy ở PMS Local |
| Hợp đồng canonical, adapter, PMS giả lập | website | xong, chưa commit |
| Cửa `status` đọc trạng thái hiện tại khi tải lại và đổi ngôn ngữ | website | xong, chưa commit |
| Trang kết quả: tám trạng thái, các biến thể cọc, chưa xác minh | website | xong, chưa commit |
| Test mục tiêu ([04 mục 5](04-test-plan.md#5-kết-quả-tích-hợp-pms-web-04-2026-12-01-node-24223-cây-chưa-commit-trên-aa362a4)) | website | đạt |
| Nghiệm thu với đặt phòng thật trên localhost (M6-C9) | PO | **chờ**: cần phiên trình duyệt đã gửi đặt phòng |

Phụ thuộc commit: trang kết quả dùng lại chữ `manageBooking.status`, `manageBooking.deposit`, `booking.status` và màu `info`, `neutral` của FE-08, nên commit cùng hoặc sau FE-08.

## 7. M6 (2026-12-02): hướng dẫn PO kiểm LOCAL

Kết quả đã chạy: [04 mục 8](04-test-plan.md#8-m6-2026-12-02-kiểm-với-pms-local-thật-và-p4). Chỉ đổi mã ở `editorial.ts` (chú thích, P4).

| Bước | PO làm | Kỳ vọng |
| --- | --- | --- |
| 1 | Bật `pnpm dev` ở `:3000`. PMS `:8080` đang ở chế độ Request | `/rooms?...` báo giá hiện nút "Gửi yêu cầu" ở bước xem lại |
| 2 | PMS Admin → Reservations → tab **Yêu cầu đặt phòng**, tìm `N9NPNFMYHT` | thấy `R20261202-000001`, chờ duyệt (M6-C5, PMS-WEB-01, 02) |
| 3 | Mở `http://localhost:3000/booking/result` trong **phiên trình duyệt đã gửi** (nếu không còn phiên, đặt một yêu cầu mới ở website) | "Đã tiếp nhận yêu cầu đặt phòng", chờ xác nhận |
| 4 | Ở PMS Admin duyệt (hoặc từ chối) yêu cầu, quay lại trang kết quả, **tải lại** rồi bấm đổi VI/EN | "Đã xác nhận" (hoặc "Không được chấp nhận"), đúng trạng thái hiện tại (M6-C9) |
| 5 | Instant có cọc (M6-C1): chạy hai lệnh API ở [04, "Bật Instant có cọc"](04-test-plan.md#bật-instant-có-cọc-và-request-trên-pms-local-po-thực-hiện), đổi chế độ về Instant, đặt thử, rồi **trả lại** | khối đặt cọc, tài khoản, nội dung chuyển khoản; trang kết quả đọc lại đúng trạng thái cọc |
| 6 | Đóng đặt phòng trong PMS Admin, chờ tối đa 60 giây (bộ nhớ nội dung, STG-WEB-BUG-03), mở `/rooms` và `/booking` | trạng thái đóng, không gửi được (F7-F6-4) |

Năm đặt phòng thử của lượt này nằm ở PMS Local, giữ nguyên: dùng cho bước 2 và 4.

**Còn lại sau M6:** quy tắc lưu trú, giá đổi, báo giá hết hạn (cần cấu hình PMS), WebKit và responsive trên PMS thật, regression đầy đủ (M6-C7, chỉ khi PO cho phép).

**Đề xuất sau M6:** PO nghiệm thu M6 → chuyển FE-08 M4 (tích hợp, cần mail PMS và dữ liệu thử); PMS-WEB-06 (một báo giá một đặt phòng, Q7-8) là task PMS riêng. PMS-WEB-07 và PMS-G3 đã **hủy** (PO 2026-12-02: validation bổ sung chỉ ở website).
