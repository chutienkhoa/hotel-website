# FE-07 — Thiết kế kỹ thuật

**Ngày:** 2026-12-01 · **Trạng thái:** phần nền (M1) đã triển khai, PO chấp nhận cùng hướng thiết kế ADR 034 (2026-12-01); trang M2…M5 đã triển khai; M4, M5 được nghiệm thu về phạm vi implementation ([09](09-acceptance-record.md)). Quyết định: [ADR 034](../../decisions/034-booking-submission-and-recovery.md).

Bộ tài liệu: [01](01-business-spec.md) · **02** · [03](03-api-integration.md) · [04](04-test-plan.md) · [05](05-tasks-and-readiness.md) · [06](06-reconciliation-and-open-questions.md) · [07](07-design-gate5-requirements.md) · [08](08-content-vi-en.md) · [09](09-acceptance-record.md).

## 1. Thành phần

```text
Trình duyệt                                    Server website                              PMS
flow/reducer.ts, flow/store.ts  ──POST──▶  /api/booking/attempt ─▶ attempt.ts ─┐
client/checkout.ts                         /api/booking/submit  ─▶ submit.ts  ─┼─▶ lib/pms ─▶ POST /bookings
handoff.tsx (báo giá đang dùng)            /api/booking/status  ─▶ status.ts  ─┘             GET /bookings/reconcile
                                           checkout-api.ts (biên) · seal.ts · quote-token.ts · attempt-cookie.ts
                                           ledger.ts (sổ lần gửi) · recovery.ts (quy tắc) · result-view.ts
guest.ts, checkout-model.ts: tệp thuần, dùng ở cả hai phía
```

Tất cả trong `src/features/booking/`. Mô-đun server khai `server-only` và nằm trong danh sách cấm import của ESLint. Chỉ `lib/pms` gọi PMS. Không dependency mới.

## 2. Đường dẫn và trang (M2+)

`/booking` (**M2**), `/booking/review` (**M3**), `/booking/result` (đã là đường dẫn riêng tư, `noindex`, ngoài sitemap). Template `templates/modern-tropical/booking/checkout/`: StepIndicator, GuestForm, StaySummary, ConsentBlock, ReviewView, SubmitState, ConfirmedView, RequestReceivedView, RecoveryView. Tái dùng `components/ui`, bảng giá đêm và `LegalFallbackNotice`. Không banner ảnh; vỏ website hiện hành (Cổng 5, [07](07-design-gate5-requirements.md)). M2 đã tạo `GuestView`, `GuestForm`, `BookingSummary`, `BookingSteps`, `BookingState`; M3 thêm `ReviewView`, `ReviewGuest`, `ConsentBlock` và `shared.tsx` (báo giá đang dùng, đầu trang, trạng thái S11, thông báo S7 dùng chung); phần còn lại ở M4–M5. `StaySummary` là `BookingSummary` (`variant`). Thay đổi mã M1 mà thiết kế đòi đã làm ở M2…M5 ([05 mục 3B](05-tasks-and-readiness.md#3b-m4-và-m5-2026-12-01)); tên component thực tế ở đó và [mục 12](#12-màn-của-lượt-đặt-m4-m5).

**Dữ liệu cho trang đặt phòng (M2):** bộ nhớ trang giữ thêm `last` (tiêu chí và phòng của báo giá gần nhất, còn sau khi đổi ngôn ngữ) và `facts` (ảnh, sức chứa, diện tích, mô tả theo slug, lấy từ kết quả tìm; mô tả bỏ khi đổi ngôn ngữ). Không có dữ liệu của khách. Trang `/booking` chỉ hiện báo giá khi tiêu chí trên URL (nếu có) khớp. **D4:** trang kết quả dùng lại báo giá còn hạn khi tiêu chí và lựa chọn khớp, và bỏ báo giá khi trang mới dựng cho tiêu chí khác. `client/use-requote.ts` lấy báo giá mới theo thao tác của khách.

**M3:** `/booking` đọc thêm chi tiết từng loại phòng trên URL (tối đa 5, `getRoomType`) để có mô tả theo ngôn ngữ trang; đây là lời gọi PMS thêm ở mỗi lượt mở. `/booking/review` chỉ đọc cấu hình site và nội dung Liên hệ. **Điều kiện vào trang xem lại** (kiểm ở trình duyệt): báo giá đúng ngôn ngữ và URL, `phase = review`, thông tin hợp lệ; thiếu thì `replace` về `/booking`. Trang `/booking` không còn rời bước xem lại khi mở lại: Back rồi Forward không đổi gì thì giữ đồng ý; sửa thông tin hoặc nhận báo giá mới thì bỏ. Bộ nhớ trang giữ `replaced` (báo giá vừa bị thay) để hai trang nêu thay đổi giá hoặc điều kiện (`quote-compare.ts`).

## 3. Báo giá niêm phong

Cửa báo giá (FE-06) thêm `quote.token` khi `BOOKING_ATTEMPT_SECRET` đã cấu hình. Nội dung: `quoteId`, `issuedAt` (website), `expiresAt` (PMS), tiêu chí lưu trú, phòng `{slug, roomTypeCode, quantity}`, chế độ, hai phiên bản chính sách. Mã hóa AES-256-GCM, khóa suy riêng bằng HKDF-SHA256.

- Trình duyệt chỉ giữ trong bộ nhớ và gửi lại; không đọc được `roomTypeCode`, không sửa được nội dung đã báo giá.
- Nhờ đó mở lần đặt không cần gọi lại PMS (M0 dự kiến 1 lời gọi).
- Không chứa thông tin khách.

## 4. Cookie của lần đặt

| Thuộc tính | Giá trị |
| --- | --- |
| Tên, đường dẫn | `hb_attempt`, `/api/booking` |
| Cờ | `HttpOnly`, `SameSite=Strict`, `Secure` khi `CANONICAL_ORIGIN` là https |
| Thời hạn | 24 giờ khi chưa có kết quả cuối (ngắn hơn 48 giờ PMS giữ khóa); 30 phút sau kết quả cuối |
| Nội dung (mã hóa) | `{id, quote (như mục 3), createdAt, resolved?: booked \| refused \| not-booked, reference?}`; `reference` (mã đặt phòng công khai) ghi khi biết đã đặt được |
| Không chứa | thông tin khách, khóa chống đặt trùng, trạng thái đặt phòng |
| Cỡ | ≤ 3800 ký tự; giỏ nhiều dòng thì bỏ slug (chỉ mất tên loại phòng trong thông báo hết phòng) |

Mỗi trình duyệt giữ **một** lần đặt. `id` ngẫu nhiên được trả cho trang; cửa gửi đòi đúng `id` của cookie, nên tab giữ lần cũ nhận `superseded`.

**Khóa chống đặt trùng** = HMAC-SHA256(khóa suy riêng, `quoteId`), base64url 43 ký tự. Server suy lại khi cần, không lưu đâu cả. Cùng báo giá luôn cùng khóa: hai tab, mất cookie, ghi đè cookie hay khởi động lại không tạo được khóa thứ hai cho báo giá đó (PMS không đánh dấu báo giá đã dùng, nên đây là bắt buộc).

## 5. Biên của ba cửa

Thứ tự, trước khi gọi PMS: cùng origin (403) → JSON (415) → thân ≤ 16 KB (413) → bí mật đã cấu hình (503) → schema chặt (400) → thông tin khách (400, lỗi theo ô) → giới hạn tần suất (429). Mọi phản hồi `no-store`, `noindex`. Yêu cầu sai không dùng lượt. Chi tiết trả lời: [03 mục 2](03-api-integration.md#2-trình-duyệt-và-website).

### 5.1 `attempt`: mở lần đặt, không gọi PMS trong trường hợp thường

| Cookie đang có | Báo giá gửi lên | Xử lý |
| --- | --- | --- |
| không | còn hạn | tạo lần đặt → `ready` |
| không | hết hạn | `new-quote` |
| cùng báo giá, chưa kết thúc | — | trả lại đúng lần đó (`ready`); đã hết hạn và chắc chắn chưa gửi gì thì `new-quote` |
| cùng báo giá, đã thành công | — | `previous-booked`; có `acknowledge` thì `new-quote` |
| khác, đã thành công | — | `previous-booked` cho tới khi khách xác nhận (`acknowledge`) |
| khác, đã từ chối hoặc không đặt được | — | tạo mới |
| khác, **chưa kết thúc** | — | đang gửi → `pending`. Sổ đủ và không lần nào có thể đã đặt → bỏ lần cũ, tạo mới. Còn lại **đối soát lần cũ một lần**: `SUCCEEDED` → `previous-booked`; `REJECTED` → tạo mới; `NOT_FOUND`, `FAILED_RETRYABLE` chỉ tạo mới khi thỏa [mục 7](#7-khôi-phục); mọi trường hợp khác → `pending` |

### 5.2 `submit`: đúng một lời gọi PMS

Đọc cookie (`none`, `superseded`, đã kết thúc) → giữ chỗ trong sổ (`pending` khi đang gửi, `exhausted` khi hết lượt) → `submitBooking` với dữ liệu **từ cookie** và thông tin khách từ trình duyệt → ghi sổ → trả lời, cập nhật cookie khi có kết quả cuối. Không tự gửi lại. Gửi lại sau khi báo giá hết hạn vẫn được phép: PMS quyết.

Nếu một lần trước **có thể đã đặt được** (hoặc sổ không đủ), mọi lỗi "chưa xử lý" của lần này được trả là `unknown`, để giao diện không bao giờ nói như chưa có gì xảy ra.

### 5.3 `status`: trạng thái hiện tại (PMS-WEB-04), tối đa hai lời gọi

Đang gửi → `pending` (không gọi PMS). Không có `attemptId` (trang mới mở) mà sổ đủ và chưa lần nào có thể đã đặt → `not-booked` ngay, không gọi PMS, và lần đặt bị bỏ để request cũ tới muộn không gửi được. Lần đã `booked` → chỉ đọc `GET /bookings/status` (một lời gọi). Còn lại đối soát trước: `SUCCEEDED` → đọc tiếp trạng thái hiện tại rồi `booked`; `REJECTED` → `refused`; `PROCESSING` → `pending`; không trả lời được → `unknown`; `NOT_FOUND`, `FAILED_RETRYABLE` → `not-booked` nếu thỏa mục 7, nếu không `retryable` (hoặc `exhausted`). Dùng cả sau khi tải lại (không cần `attemptId`).

**Mã QR (PMS-WEB-03, 2026-12-03).** Phản hồi gửi đặt phòng không bao giờ có mã (PMS phát lại nó từ kho chống trùng). Khi kết quả vừa gửi là đã xác nhận và đang chờ cọc (`AWAITING_DEPOSIT`/`GRACE`), `createCheckout.submit` hỏi `/api/booking/status` **đúng một lần** (`addQr`): cùng mã đặt phòng và vẫn đã xác nhận thì kết quả được thay tại chỗ bằng bản hiện tại có `deposit.qrPayload` (`result/enriched`, giữ kỳ nghỉ đã nhớ). Lỗi, `429`, chưa xác minh, đặt phòng khác hoặc kết quả đã đổi trong lúc chờ: giữ nguyên kết quả thành công, không mã, không hỏi lại. Không polling, không gửi lại. Chi tiết: [PMS-WEB-03-VIETQR/02](../PMS-WEB-03-VIETQR/02-m5b-integration-and-local-acceptance.md).

`booked` chỉ mang trạng thái vừa đọc. Lỗi, quá hạn chờ, trả lời sai hợp đồng hay `NOT_AVAILABLE` → `result.kind = unverified` (kèm mã nếu cookie hoặc đối soát có), **không** lấy phản hồi lúc gửi và không kết luận "chưa đặt". Cookie: đọc được thì ghi lại như trước (30 phút); lượt đã `booked` mà không đọc được thì không ghi lại; lượt vừa được đối soát xác nhận thì ghi `booked` như trước. Trang kết quả đọc lại khi tải lại, đổi ngôn ngữ (kết quả cũ bị đánh dấu phải đọc lại và không được hiện trong lúc chờ) và khi khách bấm "Kiểm tra lại"; không polling. Nếu cookie nay thuộc đặt phòng khác với trang đang hiện thì trang nói chưa xác minh.

## 6. Sổ lần gửi

Trong bộ nhớ của tiến trình, theo báo giá: đang gửi hay không, số lượt đã dùng, **có thể đã đặt** hay không, các lần đặt đã bỏ.

- Chặn hai lần gửi chồng nhau; tối đa 1 lần gửi và 3 lần gửi lại có dùng lượt của PMS (PMS cho 5).
- "Sổ đủ" chỉ với báo giá phát hành sau khi tiến trình chạy và chưa bị bỏ khỏi sổ. Khởi động lại hay đầy sổ làm mất độ đủ, và hệ thống quay về hỏi PMS rồi chờ.
- Dùng chung giữa các Route Handler qua `globalThis` (đã kiểm trên bản build chạy thật).
- **Chỉ đúng với một tiến trình** (mục 11, L3).

## 7. Khôi phục

### Ngữ nghĩa PMS đã đối chiếu (đọc mã, `b86876f9`)

| Điều | Mã PMS |
| --- | --- |
| Giữ khóa trong transaction riêng (`INSERT … ON CONFLICT DO NOTHING`); khác nội dung → `IDEMPOTENCY_KEY_REUSED` (xét trước trạng thái); trạng thái cuối → phát lại; còn lease → `REQUEST_IN_PROGRESS` | `PublicIdempotencyService` |
| Chỉ `FAILED_RETRYABLE` hoặc hết lease được chạy lại, tối đa 5 lượt; lease 60 giây; giữ 48 giờ | cùng tệp; `application.yml` `public-api.idempotency` |
| Transaction nghiệp vụ khóa bản ghi trước, ghi thành công cùng transaction; từ chối nghiệp vụ được lưu `REJECTED`; lỗi khác `FAILED_RETRYABLE` (không để lại gì) | `PublicIdempotentExecutor`, `PublicBookingService` |
| Sai đầu vào bị chặn **trước** khi giữ khóa | `PublicBookingService.validated` |
| Hạn báo giá kiểm trong transaction nghiệp vụ (`now >= expiresAt`) | `PublicQuoteValidationService` |
| Đối soát đọc không khóa; `NOT_FOUND` = chưa từng giữ khóa **hoặc đã dọn** | `PublicBookingReconcileService` |
| Báo giá **không** bị đánh dấu đã dùng: hai khóa cùng một báo giá có thể tạo hai đặt phòng | `PublicBookingService` (không lưu `quoteId` trên đặt phòng) |

Hệ quả: PMS bảo đảm tối đa một đặt phòng **theo khóa**. `NOT_FOUND` hoặc `FAILED_RETRYABLE` chưa chứng minh gì khi báo giá còn hạn, vì một request đang trên đường vẫn có thể chạy.

### Khi nào được kết luận "không có đặt phòng"

1. PMS trả `REJECTED`; hoặc
2. Sổ đủ và không lần gửi nào có thể đã đặt (gồm chưa từng gửi); hoặc
3. PMS trả `NOT_FOUND` hay `FAILED_RETRYABLE` **và** đã quá `expiresAt` của báo giá **thêm 2 phút** **và** chưa quá **47 giờ** từ lúc mở lần đặt.

Với (3): mọi lần chạy bắt đầu sau hạn đều bị từ chối `QUOTE_EXPIRED`; lần đang chạy dở thì PMS trả `PROCESSING`; trong 47 giờ bản ghi chưa bị dọn. Không dùng ngưỡng "2 phút sau khi gửi" (chặt hơn M0 mục 5.4).

### Các tình huống PO nêu

| Tình huống | Hành vi | Kiểm |
| --- | --- | --- |
| Nhiều tab, cùng báo giá | cùng khóa; lượt chồng nhau trả `pending`; PMS phát lại một kết quả | TP7-05 |
| Nhiều tab, báo giá khác nhau | lần đang gửi hoặc chưa rõ chặn lần mới; trình duyệt tuần tự hóa mở và gửi bằng Web Locks (L2) | TP7-05, 11 |
| Tải lại khi đang gửi | server chạy tiếp; trang mới hỏi `status` bằng cookie → `pending` rồi kết quả | TP7-05, 06 |
| PMS đã ghi, mất phản hồi | `unknown` → đối soát cùng khóa → `booked`; một lần gửi | TP7-06 |
| Cookie bị ghi đè | chỉ bị ghi đè khi lần cũ chắc chắn không đặt được hoặc đã kết thúc; tab cũ nhận `superseded`; nếu tab đó đang chưa rõ thì giao diện báo liên hệ khách sạn | TP7-02, 07 |
| Cookie mất hoặc hết hạn khi chưa rõ | cùng báo giá vẫn cùng khóa; **báo giá mới thì không phát hiện được** (L1) | TP7-05 |
| Gửi lại | cùng khóa, cùng nội dung (trang giữ đúng bản đã gửi); khác nội dung → PMS trả khóa trùng → vẫn `unknown` | TP7-06, 12 |
| Chưa xác định lần trước | không tạo khóa mới (mục 5.1) | TP7-06, 07 |

## 8. Máy trạng thái và bộ nhớ trang

`flow/reducer.ts` (hàm thuần): `editing → review → submitting → done | unresolved`, `checking`; thông báo (`refused`, `new-quote`, `previous-booked`, `stay-past`, `limited`, `unavailable`, `closed`, `superseded`); lý do chưa rõ (`pending`, `unknown`, `retryable`, `exhausted`, `lost`).

- Gửi chỉ từ `review` (có báo giá, đã đồng ý, thông tin hợp lệ) hoặc từ `unresolved/retryable` khi còn đúng nội dung đã gửi.
- Chưa rõ thì khóa biểu mẫu; báo giá mới đến sau không thay nội dung đã gửi.
- Thành công thì xóa thông tin khách khỏi bộ nhớ.
- `flow/store.ts`: một bộ nhớ của trang, sống qua điều hướng và đổi ngôn ngữ, mất khi tải lại; **server không ghi được** (tránh lẫn dữ liệu giữa khách).
- `handoff.tsx` đọc, ghi báo giá qua bộ nhớ đó, thay React context của FE-06; hành vi FE-06 không đổi (đổi ngôn ngữ vẫn mất báo giá). D4 làm ở M2.

## 9. Bộ điều khiển trình duyệt

`client/checkout.ts`: một thao tác bấm → `attempt` rồi `submit` trong Web Lock `hotel-booking-attempt`; lượt hỏi đầu khi mở lại trang cũng chờ khóa đó. Hạn chờ 30 giây cho gửi (dài hơn 20 giây phía PMS), 20 giây cho phần còn lại. Không nhận được câu trả lời đúng dạng sau khi gửi → `unknown`. Chưa rõ thì **tự hỏi** tối đa 5 lần cách 2 giây rồi dừng; **không bao giờ tự gửi lại**.

## 10. Cấu hình

`BOOKING_ATTEMPT_SECRET` ([biến môi trường](../../development/environment-variables.md)): ≥ 32 ký tự như khóa dịch vụ, khác khóa PMS, bắt buộc ngoài loopback (thiếu thì server không khởi động). Cục bộ không đặt: ba cửa trả `unavailable` (503), báo giá không kèm `token`, FE-06 không đổi.

## 11. Giới hạn đã biết và phương án tối thiểu

| ID | Giới hạn | Giảm thiểu hiện có | Phương án tối thiểu nếu muốn đóng |
| --- | --- | --- | --- |
| L1 | Mất cookie (xóa, chặn, hết 24 giờ) khi chưa rõ, rồi khách lấy **báo giá mới**: lần mới không biết lần cũ, có thể thành đặt phòng thứ hai | cookie 24 giờ; thông báo "đừng đặt lại"; khách sạn thấy hai đặt phòng trong PMS | PMS phát hiện trùng theo nghiệp vụ (cùng email hoặc điện thoại, cùng ngày, cùng phòng trong khoảng ngắn) → cảnh báo hoặc từ chối. Đánh dấu báo giá đã dùng **không** đóng được trường hợp này (báo giá mới là `quoteId` mới). **PO 2026-12-01 (Q7-2):** đưa vào backlog **trước production** ([P3](06-reconciliation-and-open-questions.md#p3--phát-hiện-đặt-trùng-ở-pms-trước-production)), không triển khai ngay |
| L2 | Hai tab mở lần đặt cho hai báo giá **gần như cùng lúc** khi trình duyệt không có Web Locks | Web Locks tuần tự hóa trên trình duyệt hiện hành | như L1 |
| L3 | Sổ lần gửi và giới hạn tần suất chỉ đúng trong **một tiến trình** | V2A một instance mỗi khách sạn (ADR 032); sau khởi động lại sổ tự coi là không đủ | **PO chấp nhận một instance cho V2A (Q7-3, 2026-12-01).** Ràng buộc triển khai: [hướng dẫn triển khai mục 2.3](../../deployment/deployment-guide.md#23-đặt-phòng-adr-034). Nhiều instance cần kho chung (quyết định mới) |
| L4 | Quy tắc mục 7 dựa vào PMS giữ khóa ≥ 48 giờ và báo giá ≤ 1 giờ. PMS chỉ tự ép giữ khóa dài hơn hạn báo giá | giá trị hiện hành 48 giờ, 15 phút | đổi cấu hình PMS thì rà lại `DEFINITIVE_WINDOW_MS`, hạn cookie; đồng hồ website và PMS phải đồng bộ (lệch dưới 2 phút); đưa vào cổng phát hành |
| L5 | PMS kẹt `PROCESSING` (G7) hoặc hết 5 lượt của khóa (G6): khách không tự giải quyết được | website dừng ở 3 lần gửi lại, mời liên hệ | khách sạn tra trong PMS |
| L6 | Đổi `BOOKING_ATTEMPT_SECRET` làm mất khả năng theo dõi lượt đang mở và đổi khóa suy ra | — | đóng đặt phòng ở PMS, chờ quá hạn báo giá dài nhất (1 giờ), rồi đổi |
| L7 | Sau khi tải lại, kết quả "PMS chưa ghi nhận" không gửi lại được; khách chờ tới hạn báo giá cộng 2 phút | — | chấp nhận (an toàn hơn M0) |
| L8 | Định dạng tiền của kết quả theo ngôn ngữ lúc hỏi; đổi ngôn ngữ cần hỏi lại | — | **đã xử lý ở M5**: trang kết quả đọc lại một lượt |
| L9 | *Đã đóng 2026-12-01 (PMS-WEB-04).* Trạng thái và cọc sau khi tải lại hoặc đổi ngôn ngữ là bản PMS đọc lúc đó. Trang đang mở không tự đổi (không polling); quá 48 giờ kể từ lần gửi thì chỉ còn "chưa xác minh" | nút "Kiểm tra lại" khi chưa xác minh; hạn cọc theo giờ khách sạn luôn hiện | Manage Booking (FE-08) |
| L10 | Kết quả xem lại được 30 phút kể từ lần trả lời thành công gần nhất (mỗi lần xem lại gia hạn cookie), không quá 48 giờ PMS giữ khóa | mã đặt phòng có nút sao chép; email của PMS | Manage Booking (FE-08) |

## 12. Màn của lượt đặt (M4, M5)

| Điều | Cách làm |
| --- | --- |
| Màn nào hiện | `flow/reducer.ts`: `outcomeScreen` → đang gửi, đang kiểm tra, chưa rõ, đã xong; dùng chung cho `/booking`, `/booking/review`, `/booking/result` (`checkout/Outcome.tsx`) |
| Địa chỉ | hiện màn tại chỗ rồi đổi địa chỉ thành `/booking/result` bằng History API (`checkout/address.ts`): không request nào, bộ nhớ trang còn nguyên kể cả khi mạng hỏng; tải lại thì trang kết quả hỏi `status` bằng cookie |
| Trang kết quả | chỉ dựng từ câu trả lời của server hoặc bộ nhớ trang, không đọc URL. Mở mới thì `resume` một lượt (chờ Web Lock). Cấu hình site không đọc được vẫn dựng trang, chỉ thiếu liên hệ |
| Từ chối | giữ báo giá đã gửi (`replaced`) cho S8, S9 ở bước xem lại; sau tải lại hoặc đổi ngôn ngữ chỉ còn lý do PMS. Báo giá mới cho đúng kỳ nghỉ và phòng đưa về bước xem lại, chưa đồng ý |
| So sánh | `quote-compare.ts` (`quoteChanges`): chỉ so giá trị PMS, không tính chênh lệch |
| Thành công | xóa dữ liệu khách; giữ báo giá đã gửi và dữ liệu phòng (`booked`) cho tóm tắt. Đổi ngôn ngữ thì hỏi lại một lượt để định dạng (đóng L8), bản rút gọn |
| Vừa đặt phòng | `previous-booked`: nút gửi khóa tới khi khách chọn "Đặt thêm"; "Xem kết quả đặt phòng" hỏi `status` |
| Header | `bookingPending` khóa nút đặt phòng (gồm menu di động) khi đang gửi, đang kiểm tra hoặc chưa rõ; liên hệ không khóa |
| Hạn cọc | chỉ định dạng mốc của PMS theo `timeZone` (`formatHotelTime`); không đếm ngược |

