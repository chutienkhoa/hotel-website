# FE-07 — Bản ghi nghiệm thu và tổng hợp thay đổi

**Ngày ghi:** 2026-12-01 · **Người duyệt:** Product Owner (chủ repo) · **Người ghi:** Claude Code, theo chỉ thị "FE-07 — M4/M5 Implementation Acceptance" · **Issue:** `hotel-website#8` (đang mở)

**Kết quả: M4, M5 ACCEPTED về phạm vi implementation. FE-07 CHƯA được nghiệm thu toàn bộ. M6 chưa bắt đầu.**

Đây không phải chữ ký trên GitHub: bằng chứng là chỉ thị của PO trong phiên làm việc. Lượt ghi này chỉ sửa tài liệu; không audit lại, không chạy lại test, không sửa mã. Mã, tài liệu và mockup FE-07 chưa commit (`develop`, base `3db2726`).

Bộ tài liệu: [01](01-business-spec.md) · [02](02-technical-design.md) · [03](03-api-integration.md) · [04](04-test-plan.md) · [05](05-tasks-and-readiness.md) · [06](06-reconciliation-and-open-questions.md) · [07](07-design-gate5-requirements.md) · [08](08-content-vi-en.md) · **09**.

## 1. Chỉ thị (nguyên văn, trích)

"PO chấp nhận kết quả implementation M4 và M5 dựa trên báo cáo hiện tại."

- "M4/M5: Accepted về phạm vi implementation."
- "Instant không đặt cọc và Recovery với PMS Local: Accepted."
- "Instant có đặt cọc và Request: Pending Real PMS Acceptance."
- "Chưa nghiệm thu toàn bộ FE-07."
- "Chưa bắt đầu M6."

"Không cần audit lại, không chạy lại toàn bộ test." · "Không sửa thêm source code." · "Không triển khai M6 hoặc FE-08." · "Không stage, commit, push, deploy hoặc đóng Issue."

## 2. Trạng thái mốc

| Mốc | Trạng thái | Quyết định |
| --- | --- | --- |
| M0 | APPROVED WITH CONDITIONS | PO 2026-12-01 (D1–D14) |
| Design Gate 5 | ACCEPTED | [bản ghi Cổng 5](../GOV-05/12-gate-5-acceptance-record.md) |
| M1 | ACCEPTED FOR NEXT MILESTONE | PO 2026-12-01 |
| M2, M3 | ACCEPTED WITH DEFERRED INTEGRATION CHECKS | PO 2026-12-01 |
| M4, M5 | **ACCEPTED (phạm vi implementation)** | chỉ thị mục 1 |
| M6 | chưa bắt đầu | điều kiện ở mục 4 |
| FE-07 | **chưa nghiệm thu** | |

## 3. Nghiệm thu tích hợp với PMS thật

| Luồng | Trạng thái | Bằng chứng đã có |
| --- | --- | --- |
| Instant không đặt cọc | **Accepted** (PMS Local) | [04 mục 3.4](04-test-plan.md#34-kết-quả-m4-và-m5-2026-12-01), [03 mục 8](03-api-integration.md#8-đã-kiểm-với-pms-thật-local-m4-m5) |
| Khôi phục khi mất phản hồi | **Accepted** (PMS Local) | như trên: một lượt gửi, một đặt phòng, tìm lại đúng mã |
| Instant có đặt cọc | **Pending Real PMS Acceptance** | chỉ PMS giả lập |
| Request Booking | **Pending Real PMS Acceptance** | chỉ PMS giả lập |

Kiểm tự động đã chạy trước khi nghiệm thu (không chạy lại): lint, typecheck, định dạng đạt; unit 1809/1810 (mục 7); E2E Chromium và WebKit `result` 46, `checkout` 60, `booking` + `shell` + `navigation` 226, `node-checks` 18 đều đạt; kiểm ranh giới đạt.

### Đặt phòng thử ở PMS Local (giữ nguyên)

Không xóa, không sửa nếu PO không yêu cầu. Đọc chỉ-đọc lúc 16:09 ngày 2026-12-01 (giờ máy).

| Mã website | Mã PMS | Reservation ID | Nội dung | Trạng thái lúc ghi |
| --- | --- | --- | --- | --- |
| `EX159DZ30A` | `R20261201-000001` | `20f7419c-9949-44a1-bd3f-1d68148bf8e1` | PO tạo; 01/12 → 20/12/2026; 38.000.000 VND | `CHECKED_IN` (khi điều tra là `CONFIRMED`; đổi ngoài phiên website) |
| `48MYYFRMVA` | `R20261201-000002` | `92d66ebc-9ba8-4a38-af87-1f122e09a6c6` | Claude Code tạo, "FE07 TEST Recovery"; 16/03 → 17/03/2027; 1.000.000 VND | `CONFIRMED` |

## 4. Điều kiện còn lại của M6

| ID | Điều kiện | Phụ thuộc |
| --- | --- | --- |
| M6-C1 | Instant có đặt cọc với PMS thật (F7-F6-2), kể cả quyết định cách nghiệm thu "còn gia hạn" và "chờ hủy" (mục 6, L-D1) | PO cấu hình PMS Local ([04](04-test-plan.md#bật-instant-có-cọc-và-request-trên-pms-local-po-thực-hiện)); PMS-WEB-03 |
| M6-C2 | Request Booking với PMS thật (F7-F6-1) | PO đổi chế độ; PMS-WEB-02. **2026-12-02:** gửi và đọc lại `PENDING_APPROVAL` đạt ở PMS Local; chờ PO duyệt/từ chối để kiểm trạng thái đổi |
| M6-C3 | F7-F6-3…7: quy tắc lưu trú, đóng đặt phòng, hết phòng, giá đổi và `429`, bàn giao báo giá | chuẩn bị dữ liệu ([04](04-test-plan.md#f7-f6-cần-chuẩn-bị-m6)) |
| M6-C4 | Hành vi chưa kiểm với PMS thật: báo giá hết hạn, gửi trùng đồng thời, khóa trùng nội dung khác, số điện thoại và email biên ([03 mục 7](03-api-integration.md#7-cần-kiểm-với-pms-thật-m4-m6)) | instance PMS có `quote-ttl` ngắn cho ca hết hạn |
| M6-C5 | **AC-F7-19:** nhân viên PMS tìm được đặt phòng bằng `public_reference` và quản lý được đặt phòng từ website | PMS-WEB-01, 02, 03 |
| M6-C6 | AC-F7-01…18, gồm VI, EN, 320…1440 và bàn phím (AC-F7-17) | — |
| M6-C7 | Regression đầy đủ | PO cho phép |
| M6-C8 | P4 (mục 7) và P7 (lệch hydration, chưa tái hiện ở M4, M5) | **2026-12-02:** P4 đã sửa; P7 không tái hiện ([04 mục 8](04-test-plan.md#8-m6-2026-12-02-kiểm-với-pms-local-thật-và-p4)) |
| M6-C9 | *Thêm sau nghiệm thu M4, M5:* trang kết quả hiện trạng thái hiện tại khi tải lại và đổi ngôn ngữ ([06 mục 16](06-reconciliation-and-open-questions.md#16-trạng-thái-booking-result-sau-khi-tải-lại-po-2026-12-01)) | PMS-WEB-04 xong, website đã tích hợp (chưa commit); **chờ nghiệm thu với đặt phòng thật** ([06 mục 17](06-reconciliation-and-open-questions.md#17-tích-hợp-pms-web-04-2026-12-01)) |

Điều kiện trước production không thuộc M6 giữ ở [05 mục 4](05-tasks-and-readiness.md#4-trước-m6-và-production), gồm không mở đặt phòng production trước FE-08 (D9).

## 5. Phụ thuộc PMS

Website không sửa PMS. Mỗi việc dưới đây là task của repo PMS.

| ID | Nội dung | Căn cứ | Trạng thái website biết | Chặn |
| --- | --- | --- | --- | --- |
| PMS-WEB-01 | Mã đặt phòng trực tuyến trên PMS Admin: tìm theo và hiển thị `public_reference` (đóng backlog P5) | đặc tả kỹ thuật PMS, mục 97 | đặc tả PMS ghi "đã triển khai cục bộ, chờ PO nghiệm thu"; chưa commit ở PMS; **website chưa kiểm** | M6-C5 |
| PMS-WEB-02 | *Nội dung chờ PO xác nhận.* Suy luận của Claude Code: màn xem, duyệt, từ chối Booking Request (P6) | không có định nghĩa trong hai repo hay Issue; mục 97.5 của PMS để Booking Request ngoài PMS-WEB-01 | chưa rõ | M6-C2, C5 |
| PMS-WEB-03 | *Nội dung chờ PO xác nhận.* Suy luận của Claude Code: màn cấu hình đặt cọc và tài khoản nhận (phần G9) | không có định nghĩa; mục 97.5 của PMS để Deposit ngoài PMS-WEB-01 | chưa rõ | M6-C1, C5 |
| PMS-WEB-04 | *Thêm 2026-12-01:* `GET /api/public/v1/bookings/status`, trạng thái hiện tại của đặt phòng vừa gửi ([03 mục 9](03-api-integration.md#9-trạng-thái-hiện-tại-pms-web-04)) | PO đồng ý bổ sung 2026-12-01 | PO chấp nhận hợp đồng; website đã tích hợp | M6-C9 |

## 6. Giới hạn hiện tại

| ID | Nhóm | Giới hạn |
| --- | --- | --- |
| L-R1 | Khôi phục | Trang tự hỏi tối đa 5 lần cách 2 giây rồi dừng; gửi lại tối đa 3 lần sau lần đầu, chỉ khi server cho phép và trang còn đúng nội dung đã gửi |
| L-R2 | Khôi phục | Chỉ kết luận "không có đặt phòng" khi PMS từ chối, sổ lần gửi chứng minh chưa gửi, hoặc sau hạn báo giá cộng 2 phút (và trong 47 giờ): khách có thể chờ tới khoảng 17 phút. PMS kẹt "đang xử lý" hoặc hết lượt thì khách liên hệ khách sạn |
| L-R3 | Khôi phục | Sổ lần gửi và giới hạn tần suất ở bộ nhớ của một tiến trình: V2A một instance, không chạy chồng (Q7-3) |
| L-C1 | Cookie | `hb_attempt` (`HttpOnly`, chỉ gửi tới `/api/booking`): 24 giờ khi chưa có kết quả cuối; mỗi trình duyệt một lượt đặt |
| L-C2 | Cookie | Mất cookie khi chưa rõ rồi lấy báo giá mới: không phát hiện được, có thể thành đặt phòng thứ hai (L1, Q7-2; P3 trước production) |
| L-C3 | Cookie | Đổi `BOOKING_ATTEMPT_SECRET` làm mất khả năng theo dõi lượt đang mở; bí mật bắt buộc ở môi trường ngoài local trước khi triển khai |
| L-T1 | Tải lại | Mất thông tin khách và báo giá (chủ ý, D5); không gửi lại được sau khi tải lại |
| L-T2 | Tải lại | Kết quả và màn chưa rõ ở bản rút gọn, không kỳ nghỉ; đổi ngôn ngữ cũng hiện bản rút gọn |
| L-T3 | Tải lại | Từ chối sau khi tải lại hoặc đổi ngôn ngữ: chỉ còn lý do của PMS và lối chọn phòng |
| L-T4 | Tải lại | Trang kết quả không hỏi được (mạng, quá giới hạn): hiện gián đoạn hoặc đếm giây kèm dặn không đặt lại, chưa phải S10 |
| L-H1 | Header | Chỉ khóa nút đặt phòng ở header và menu di động, khi trang còn nhớ lượt đang gửi, đang kiểm tra hoặc chưa rõ; liên kết khác vẫn dùng được |
| L-H2 | Header | Tải lại ở trang khác khi chưa rõ thì nút mở lại tới khi khách vào lại luồng đặt phòng; server vẫn chặn lượt mới |
| L-V1 | Thời hạn xem kết quả | 30 phút tính từ **lần gần nhất** server trả kết quả (mỗi lần xem lại thành công gia hạn), và không quá thời gian PMS giữ khóa (48 giờ). Sau đó trang kết quả trống; khách dựa vào mã đã lưu và email. Chưa có quản lý đặt phòng (FE-08) |
| L-S1 | Trạng thái | *Thêm 2026-12-01, đã sửa trong mã cùng ngày:* tải lại và đổi ngôn ngữ đọc trạng thái hiện tại; không đọc được (kể cả quá 48 giờ) thì "chưa xác minh". Chờ nghiệm thu M6-C9 |
| L-D1 | Đặt cọc | *Đã đóng 2026-12-01 (PMS-WEB-04):* sau khi tải lại hoặc đổi ngôn ngữ, trang kết quả nhận trạng thái cọc hiện tại, gồm còn gia hạn, chờ hủy, đã đủ cọc, hủy do quá hạn. Chưa nghiệm thu với PMS thật (M6-C1) |

Giới hạn kỹ thuật đầy đủ: [02 mục 11](02-technical-design.md#11-giới-hạn-đã-biết-và-phương-án-tối-thiểu).

## 7. Test thất bại có sẵn

`src/templates/theme.test.ts`, ca "mã màu chỉ nằm trong theme.css": bắt mã màu trong **chú thích** của `src/templates/modern-tropical/editorial.ts`. Trượt từ HEAD `3db2726`, không do FE-07. Ghi backlog **P4**; theo chỉ thị, không sửa trong phạm vi này.

## 8. Tổng hợp thay đổi FE-07

Một cây làm việc chưa commit trên `develop` `3db2726`. Không thêm dependency, không đổi hợp đồng canonical, không đổi PMS hay database từ phía website.

### 8.1 Theo mốc

| Mốc | Thay đổi | Nơi chính |
| --- | --- | --- |
| M0 | Phân tích, quyết định D1–D14, [ADR 034](../../decisions/034-booking-submission-and-recovery.md) | `docs/specs/FE-07/` |
| M1 | Máy trạng thái và bộ nhớ trang; báo giá niêm phong; khóa chống trùng suy từ báo giá; cookie mã hóa; ba cửa `attempt`, `submit`, `status`; sổ lần gửi, quy tắc khôi phục, giới hạn tần suất; kiểm thông tin khách; biến `BOOKING_ATTEMPT_SECRET`; PMS giả lập mất phản hồi | `src/features/booking/`, `src/app/api/booking/`, `src/lib/config/` |
| Cổng 5 | 11 mockup S2…S11, quyết định G5-Q1…Q13, chuỗi VI/EN | `docs/designs/mockups/`, [07](07-design-gate5-requirements.md), [08](08-content-vi-en.md) |
| M2 | Nút tiếp tục và thanh dính đáy (S1); giữ báo giá khi quay lại (D4); `/booking`: biểu mẫu, tóm tắt; báo giá hết hạn (S7); trạng thái vào thẳng, đóng, giới hạn, gián đoạn (S11); giữ thông tin khi đổi ngôn ngữ (D5) | `src/templates/modern-tropical/booking/` |
| M3 | `/booking/review`: thông tin khách, tóm tắt, ba biến thể, ô đồng ý, S7 tại bước xem lại | `checkout/ReviewView.tsx` |
| M4 | Gửi đặt phòng; đang gửi, đang kiểm tra (S4); khóa nút header; giá, điều kiện đã đổi và bảng so sánh (S8); không đặt được (S9); thông báo khi gửi (S11) | `checkout/Processing.tsx`, `Refused.tsx`, `Comparison.tsx`, `flow/reducer.ts` |
| M5 | `/booking/result`; đã xác nhận, đặt cọc (S5); đã tiếp nhận yêu cầu (S6); chưa rõ và khôi phục (S10); trang kết quả trống; bản rút gọn; sao chép | `checkout/ResultView.tsx`, `Result.tsx`, `DepositPanel.tsx`, `Recovery.tsx` |

URL khách dùng: `/rooms` → `/booking` → `/booking/review` → `/booking/result`, và các đường dẫn `/en/…` tương ứng; trang giao dịch `noindex`, ngoài sitemap.

### 8.2 Điều chỉnh UI/UX do PO yêu cầu

| # | Điều chỉnh | Phạm vi | Ghi ở |
| --- | --- | --- | --- |
| U1 | Tổng tiền và nút tiếp tục ghim cuối khối báo giá từ 1280, chi tiết cuộn | `/rooms` | [05 mục 3A](05-tasks-and-readiness.md#3a-m2-follow-up-và-m3-2026-12-01) |
| U2 | Còn mô tả phòng sau đổi ngôn ngữ (tối đa 5 lời gọi API thêm, đã chấp nhận) | `/booking` | như trên |
| U3 | Cỡ chữ tóm tắt đặt phòng: tiêu đề 22, tên phòng 18, nội dung 16, thông tin phụ 15, giãn dòng khoảng 1,5; giữ tổng tiền, bề rộng, sticky | `/booking`, `/booking/review` | [07 mục 2](07-design-gate5-requirements.md#2-quy-chuẩn-chung) |
| U4 | Ô đồng ý chữ 16, dòng 24, ô vuông cạnh dòng đầu; liên kết trong câu cao 24 (đã chấp nhận) | `/booking/review` | [07, S3](07-design-gate5-requirements.md#s3--xem-lại) |
| U5 | Cỡ chữ báo giá và "Kiểm tra kỳ lưu trú": tên phòng 18, nội dung 16, nhãn 15 | `/rooms`, `/rooms/[slug]` | [06 mục 10](06-reconciliation-and-open-questions.md#10-m3-và-m2-follow-up-khác-biệt-khi-triển-khai) (V7-M3-10) |
| U6 | Vùng chi tiết báo giá không hiện thanh cuộn, vẫn cuộn được | `/rooms` desktop | V7-M3-11 |
| U7 | Room Detail: hai vùng độc lập, bỏ ảnh rộng cạnh tab, giá đêm tối đa 5 dòng | `/rooms/[slug]` | [FE-05/05 mục 19](../FE-05/05-tasks-and-readiness.md#19-điều-chỉnh-room-detail-2026-12-01) |
| U8 | Giữ nguyên nội dung chính sách PMS cung cấp, kể cả khi bản EN còn tiếng Việt | luồng đặt phòng | [06 mục 11](06-reconciliation-and-open-questions.md#11-nghiệm-thu-m2-m3-và-chỉ-thị-m4--m5-po-2026-12-01) |

U5, U6, U7 chạm giao diện đã nghiệm thu của FE-06 và FE-05.

Chỉnh sửa của Claude Code khi đối chiếu mockup ở M4, M5 (không phải yêu cầu mới của PO): cảnh báo trong luồng chữ 16; khối hỗ trợ chiếm đủ cột ở trang kết quả; khi một cột, phần đã đổi (S8) đứng trước thông tin khách. Khác biệt với mockup: [06 mục 14](06-reconciliation-and-open-questions.md#14-m4-m5-khác-biệt-khi-triển-khai-so-với-mockup) và các mục 8–10.

### 8.3 Kiểm thử và tài liệu

- E2E mới `checkout.spec.ts`, `result.spec.ts` (đã đăng ký trong `playwright.config.ts`); cập nhật `booking.spec.ts`, kiểm cấu hình, rò bí mật, ranh giới; PMS giả lập phát mã báo giá không trùng và có lối bỏ kịch bản đang chờ.
- Tài liệu: bộ FE-07 (01–09), ADR 034, sửa đổi ADR 027 và 033, bản ghi Cổng 5, lộ trình, bảo mật, biến môi trường, triển khai, tích hợp API.

## 9. Nghiệm thu kỹ thuật M6 và quyết định (PO 2026-12-02)

Chỉ thị "FE-07 M6 — Technical Acceptance and Next Feature". Kết quả kiểm: [04 mục 8](04-test-plan.md#8-m6-2026-12-02-kiểm-với-pms-local-thật-và-p4). Không chạy lại test.

| Mục | Quyết định |
| --- | --- |
| P4 | **Accepted** |
| P7 | Không tái hiện; ghi nhận, mở lại nếu tái phát |
| Q7-8 / P3 | Chấp nhận: một báo giá chỉ tạo một đặt phòng thành công. Xử lý phía PMS ở task riêng **PMS-WEB-06** (Quote Single Consumption). Website không đổi tới khi hợp đồng PMS thống nhất |
| Validation họ tên, email, điện thoại | Chỉ áp dụng ở Website Client. Giữ nguyên website và PMS. **Hủy PMS-WEB-07 và PMS-G3.** Không đổi hợp đồng, database. Không kiểm lại BUG-01 |
| Trạng thái FE-07 | **Technical implementation accepted.** PO acceptance **còn pending** với các tiêu chí cần thao tác PMS Admin (M6-C1, C2 phần duyệt/từ chối, C3, C5, C9). **Không đánh dấu hoàn thành toàn bộ; Issue `#8` không đóng** |
| Giữ nguyên | kết quả kiểm và danh sách đặt phòng thử ([04 mục 8](04-test-plan.md#8-m6-2026-12-02-kiểm-với-pms-local-thật-và-p4)) |
| Tiếp theo | FE-08 M4 được phép tiến hành, không chờ PO nghiệm thu thủ công FE-07 |
