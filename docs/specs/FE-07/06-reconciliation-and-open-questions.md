# FE-07 — Đối chiếu, quyết định, backlog và câu hỏi còn mở

**Ngày:** 2026-12-01.

Bộ tài liệu: [01](01-business-spec.md) · [02](02-technical-design.md) · [03](03-api-integration.md) · [04](04-test-plan.md) · [05](05-tasks-and-readiness.md) · **06** · [07](07-design-gate5-requirements.md) · [08](08-content-vi-en.md) · [09](09-acceptance-record.md).

## 1. Quyết định đã có

M0 **APPROVED WITH CONDITIONS** (PO 2026-12-01): D1–D14 ở [01 mục 5](01-business-spec.md#5-quyết-định-của-po-2026-12-01), kèm điều chỉnh chống đặt trùng và khôi phục ("FE-07 M0 Decision & M1 Foundation", mục 2).

### Nghiệm thu M1 và quyết định kèm theo (PO 2026-12-01, "FE-07 M1 – Acceptance & Design Gate 5 Preparation")

| Việc | Quyết định |
| --- | --- |
| M1 | **ACCEPTED FOR NEXT MILESTONE**; chấp nhận kết quả triển khai và kiểm thử; không chạy thêm regression, không Codex audit |
| ADR 034 | chấp nhận hướng thiết kế |
| Q7-2 | ghi nhận khả năng đặt trùng khi mất cookie rồi lấy báo giá mới; phương án phía PMS vào backlog **trước production**, không triển khai ngay |
| Q7-3 | chấp nhận website **một instance** cho V2A; ghi ràng buộc triển khai |
| Q7-4 | PO và ChatGPT duyệt chuỗi cùng từng mockup |
| P1, P2 | giữ thành task riêng |
| Kiểm | PMS thật từ M4; WebKit khi có giao diện luồng đặt phòng |

### Sign-off Cổng 5 (PO 2026-12-01, "FE-07 — Final Design Gate 5 Sign-off & M2 Implementation")

Cổng 5 **ACCEPTED**: giao diện S1–S11 và điều chỉnh nghiệp vụ của bản bàn giao. G5-Q2, Q8…Q11, Q13 accepted; G5-Q12 điều chỉnh (vô hiệu nút đặt phòng ở header tại S4, S10 khi chưa xác định); V7-05 accepted; V7-10, 20, 21, 33, 38 là điều chỉnh trình bày nên áp dụng. Chi tiết: [bản ghi mục 5, 6](../GOV-05/12-gate-5-acceptance-record.md#5-quyết-định-khi-ký-nguyên-văn-trích-fe-07--final-design-gate-5-sign-off--m2-implementation). Chỉ thị triển khai M2 cùng ngày.

## 2. Khác biệt của thiết kế M1 so với M0

Prompt M1 của PO được ưu tiên khi khác báo cáo M0.

| # | M0 đề xuất | M1 làm | Lý do |
| --- | --- | --- | --- |
| K1 | Khóa sinh ngẫu nhiên trước lần gửi đầu, lưu trong cookie | Khóa **suy từ báo giá** (HMAC), cookie không lưu khóa | PMS không đánh dấu báo giá đã dùng; hai tab hay mất cookie không được sinh khóa thứ hai |
| K2 | Mở lần đặt gọi PMS 1 lần | 0 lần; báo giá niêm phong mang sẵn dữ liệu | bớt tải và không đọc lại danh mục |
| K3 | Sau tải lại: `NOT_FOUND` quá 2 phút thì cho đặt lại | Chỉ kết luận sau **hạn báo giá + 2 phút** và trong 47 giờ | PO mục 2; ngữ nghĩa lease và đối soát |
| K4 | Sau tải lại: `FAILED_RETRYABLE` cho đặt lại | Chờ như K3; không tạo khóa mới khi chưa xác định | PO mục 2 |
| K5 | Gửi lại sau tải lại | Không: trang không còn nội dung đã gửi (nội dung khác sẽ bị PMS coi là khóa trùng) | giữ "cùng khóa, cùng nội dung" |
| K6 | — | Thêm sổ lần gửi trong bộ nhớ | chặn gửi chồng, giới hạn lượt, cho đặt lại ngay khi chắc chắn chưa gửi gì |
| K7 | Giữ React context bàn giao | Bộ nhớ trang thay context | giữ thông tin khách khi đổi ngôn ngữ (D5) |
| K8 | D4 chưa gắn mốc rõ | D4 làm ở **M2** | đổi hành vi giao diện FE-06 |

## 3. Sai khác và khoảng trống

| ID | Nội dung | Trạng thái |
| --- | --- | --- |
| G1 | Điện thoại: schema nhận 5–32 ký tự, PMS đòi `^\+?[0-9]{9,14}$` | đóng bằng D1: website chuẩn hóa và kiểm theo PMS; đề xuất siết schema ở lần đổi hợp đồng sau; xem [mục 19](#19-stg-web-bug-01-việc-cho-pms-và-câu-hỏi-còn-mở) |
| G2 | Hợp đồng không có múi giờ khách sạn (trừ khối cọc) | P1 |
| G3 | Submit không có ngôn ngữ; email chỉ tiếng Việt | P2 |
| G4 | Quy tắc lưu trú có thể bị từ chối ở báo giá hoặc gửi | giao diện xử lý ở cả hai |
| G5 | Báo giá thành công không bảo đảm gửi thành công | trạng thái từ chối riêng |
| G6 | Sau 5 lượt chạy, khóa trả `500` | website dừng ở 1 + 3 lượt, mời liên hệ |
| G7 | `PROCESSING` kẹt | giữ "chưa rõ", mời liên hệ (L5) |
| G8 | PMS không phát hiện đặt trùng giữa các khóa | chặn ở website; giới hạn L1, L2 |
| G9 | PMS Admin thiếu màn hình: quy tắc lưu trú, cọc, tài khoản nhận, duyệt Request | cần cho vận hành; ngoài FE-07 |
| G10 | Chính sách hủy chỉ 24/48/72 | D11 chấp nhận cho V2A |
| G11 | Schema cấm trường lạ: thêm trường vào **trả lời** phải phát hành website trước; thêm trường vào **yêu cầu** phải phát hành PMS trước | áp cho P1, P2 |
| G12 | Giữ dữ liệu khi đổi ngôn ngữ khác ADR 033 | đóng bằng D5, sửa đổi ADR 033 |
| G13 | M04, M05 vẽ thuế, "estimated", sửa đặt phòng, "24 giờ" cố định, mã `BK-…`, nút xem trạng thái | M04, M05 được thay bằng mockup FE-07 (Cổng 5); khác biệt của mockup mới ở mục 8 |
| G14 | Issue #8 thiếu cọc; PAY-F1 dùng tên `payment`; lộ trình còn ghi BE cũ đang mở | đề xuất ở mục 6; lộ trình đã bổ sung |

## 4. Câu hỏi còn mở

| ID | Câu hỏi | Cần trước | Đề xuất |
| --- | --- | --- | --- |
| Q7-1 | Lưu bằng chứng đồng ý (thời điểm, phiên bản Điều khoản và Quyền riêng tư) ở đâu? PMS hiện chỉ lưu hai phiên bản chính sách hủy và cọc | production (D6) | task PMS riêng; website không tự lưu |

Q7-2, Q7-3 đã quyết (mục 1). Q7-4 đã quyết cách duyệt (cùng từng mockup), nội dung chuỗi còn là nháp. Cổng 5 đã ký (2026-12-01): G5-Q1…Q13 đã quyết; Q7-4 chấp nhận theo phạm vi ([07 mục 5](07-design-gate5-requirements.md#5-câu-hỏi-cổng-5-đã-quyết)).

## 5. Backlog riêng: P1, P2 và đề xuất

Chưa tạo Issue trên GitHub; không đổi PMS, hợp đồng hay database trong FE-07 M1.

### P1 — Múi giờ khách sạn (D7, task PMS riêng)

- **Mục tiêu:** website hiện hạn của Request và hạn cọc theo giờ khách sạn một cách nhất quán; chặn đúng ngày đã qua.
- **Đề xuất tối thiểu:** trường tùy chọn `timeZone` (IANA) trong trả lời `site-config`; cập nhật schema, fixture, adapter. Không migration.
- **Thứ tự:** website nhận trường mới trước, PMS gửi sau (G11).
- **Liên quan:** B6-1, G2.

### P2 — Ngôn ngữ đặt phòng và email (D8, sau FE-07, trước production)

- **Mục tiêu:** khách đặt ở `/en` nhận thư tiếng Anh.
- **Đề xuất tối thiểu:** `locale` tùy chọn (`vi`\|`en`) trong submit, đưa vào dấu vân tay; migration lưu trên đặt phòng; mẫu thư hai ngôn ngữ; test.
- **Thứ tự:** PMS nhận trường trước, website gửi sau (G11). Đổi dấu vân tay: không triển khai khi còn lượt đang mở.
- **Liên quan:** B6-2, ML-B4, G3.

### P3 — Phát hiện đặt trùng ở PMS (trước production)

**PO 2026-12-01 (Q7-2):** vào backlog trước production; chưa triển khai, chưa chọn cách xử lý.

- **Trường hợp:** khách mất cookie khi lượt trước chưa rõ, lấy báo giá mới và đặt lại (L1).
- **Phương án để cân nhắc khi lập task:** PMS nhận ra đặt phòng trùng khách (email hoặc điện thoại), ngày và phòng trong khoảng ngắn; cảnh báo nhân viên (đề xuất, vì không chặn nhầm lần đặt hợp lệ) hoặc từ chối.
- **Lớp phòng thủ thêm, không đóng được L1:** một báo giá chỉ dùng một lần.

## 6. Nội dung đề xuất cho Issue (chưa cập nhật GitHub)

### `hotel-website#8` — thêm vào cuối mô tả

```markdown
## Cập nhật FE-07 M0/M1 (PO 2026-12-01)

- Phạm vi gồm đặt cọc (D10, gộp phần hiển thị của #13): quote.deposit ở bước xem lại;
  submit gửi acceptedDepositPolicyRevision; xử lý DEPOSIT_POLICY_CHANGED; kết quả CONFIRMED
  có ba trạng thái cọc (không yêu cầu · phải đặt cọc · chưa rõ). Request không có cọc.
- Chống đặt trùng (ADR 034): khóa suy từ báo giá ở server, cookie HttpOnly mã hóa, không tạo
  khóa mới khi lần trước chưa xác định. NOT_FOUND hay FAILED_RETRYABLE chỉ được coi là
  "không đặt được" sau hạn báo giá cộng 2 phút. Thay cho câu "NOT_FOUND ⇒ retry cùng khóa
  an toàn" ở Round 3: retry cùng khóa vẫn đúng, nhưng chưa được tạo khóa mới.
- Quyết định D1–D14: docs/specs/FE-07/01-business-spec.md mục 5.
- Mốc: M1 nền (không giao diện) đã chấp nhận; giao diện Cổng 5 đã duyệt UI/UX, chờ PO ký xác nhận cuối.
- Điều kiện phát hành: không mở đặt phòng production trước khi FE-08 hoàn thành (D9).

### Tiêu chí bổ sung
- [ ] Ba trạng thái cọc; thiếu khối cọc không được hiểu là "không cần cọc".
- [ ] Mở nhiều tab, tải lại, mất phản hồi: tối đa một đặt phòng, trong các giới hạn đã ghi (FE-07/02 mục 11).
```

### `hotel-website#13` (PAY-F1) — thêm vào đầu mô tả

```markdown
> Cập nhật 2026-12-01 (D10): phần hiển thị cọc ở báo giá, xem lại và kết quả chuyển vào FE-07
> (#8) để không làm hai lần. Hợp đồng hiện hành dùng tên "deposit"
> (acceptedDepositPolicyRevision, DEPOSIT_POLICY_CHANGED, DEPOSIT_ACCOUNT_NOT_CONFIGURED),
> không phải "payment" như mô tả dưới đây; Request không yêu cầu cọc, Instant trả thông tin
> chuyển khoản ngay trong kết quả.
> Còn lại cho Issue này: PO xác nhận hạng mục nào ngoài FE-07 (ví dụ chính sách cọc trên trang
> chính sách của FE-05) hoặc đóng Issue sau khi FE-07 nghiệm thu.
```

## 7. D12: PMS tách riêng và database tạm (chưa thực hiện)

M1 không khởi động hay đổi môi trường nào. Đề xuất cho M4:

| Bước | Nội dung |
| --- | --- |
| 1 | Chép repo PMS (`develop-v2`) ra thư mục tạm ngoài repo; build ở đó, không đụng `target/` của ứng dụng đang chạy |
| 2 | Tạo database mới (ví dụ `hotel_fe07_tmp`) trên PostgreSQL cục bộ; để Flyway tạo schema; **không** dùng hay sao chép dữ liệu của PO nếu PO không yêu cầu |
| 3 | Chạy PMS ở cổng khác `8080`, `DATABASE_URL` trỏ database tạm, khóa dịch vụ và tài khoản quản trị tạm sinh riêng; `public-api.quote-ttl: PT1M` cho ca hết hạn |
| 4 | Nạp dữ liệu thử qua API và Admin; email giữ tắt hoặc override |
| 5 | Website: bản sao tách biệt trỏ PMS đó, có `BOOKING_ATTEMPT_SECRET` tạm |
| 6 | Dọn: dừng đúng tiến trình đã mở, xóa database tạm và bản sao |

Cần PO cho phép trước khi tạo database và chạy tiến trình. Không cần đổi mã PMS.

## 8. Cổng 5: sổ sai khác giữa mockup và nghiệp vụ

Đối chiếu 11 ảnh FE-07 (2026-12-01) với 01–03, ADR 034 và quyết định bằng chữ của PO. **PO** = chỉ thị Cổng 5 đã nêu · **Nghiệp vụ** = bắt buộc theo quy tắc đã chốt hoặc dữ liệu PMS · **Áp dụng** = Claude Code đề xuất, PO cho phép khi ký vì chỉ là trình bày. Ảnh không bị sửa.

| ID | Màn | Trên mockup | Triển khai | Trạng thái |
| --- | --- | --- | --- | --- |
| V7-01 | Chung | Menu thiếu "Đặt phòng của tôi", nhãn "Phòng nghỉ", không có footer | header, footer, nhãn menu hiện hành; đường dẫn "Trang chủ › Phòng › Đặt phòng" | PO |
| V7-02 | Chung | Tên khách sạn, giá, email, điện thoại, giờ minh họa | chỉ dữ liệu PMS; thiếu thì ẩn | PO |
| V7-03 | Chung | Ký hiệu "đ", thứ viết đủ "(Thứ Sáu)" | định dạng của website (`₫`, `Th 6`) | PO (quy chuẩn chung) |
| V7-04 | S2, S3 | Nhãn "(Instant)", "Đặt phòng ngay (Instant)" | nhãn chế độ FE-06, không thuật ngữ kỹ thuật | PO |
| V7-05 | S2, S3 | "Xem chi tiết" ở khối đặt cọc | không có trang chính sách cọc: hiện đủ văn bản cọc tại chỗ, không liên kết | PO (chấp nhận khi ký) |
| V7-06 | S2, S3 | Chính sách hủy một dòng | nguyên văn của PMS và liên kết trang Chính sách hủy | Nghiệp vụ |
| V7-07 | S2 | Tóm tắt thu gọn không có hiệu lực báo giá | hiệu lực luôn thấy | PO |
| V7-08 | S2, S6 | Lỗi chữ "dêm", "đơng" | chữ đúng | Nghiệp vụ |
| V7-09 | S3 | "Phòng sẽ được giữ tạm thời…" | "Phòng chưa được giữ cho tới khi đặt phòng được xác nhận." | PO |
| V7-10 | S3 | "Hiệu lực đến 14:25 ngày …" | chỉ số phút còn lại cho tới khi có P1 (G5-Q9) | Áp dụng: chỉ trình bày (PO cho phép) |
| V7-11 | S3 | Khối cọc không có hạn | số tiền, hạn và điều kiện của PMS | PO |
| V7-12 | S4 | "Thường mất 10–30 giây", "đang ghi nhận yêu cầu" | không cam kết thời gian; chỉ nói đang gửi | PO |
| V7-13 | S5 | Mã `BK-…`; nội dung chuyển khoản là mã đặt phòng | mã 10 ký tự; nội dung chuyển khoản 12 ký tự của PMS | PO |
| V7-14 | S5, S6, S10 | "Ngày đặt", "Ngày gửi", "Thời gian gửi" | bỏ: PMS không trả | Nghiệp vụ |
| V7-15 | S5 | "Đã gửi email…", "sẽ gửi email xác nhận" | bỏ | PO |
| V7-16 | S5-B | "Số tiền đặt cọc (50%)" | chỉ số tiền: kết quả không có tỉ lệ | Nghiệp vụ |
| V7-17 | S5-B | "Đặt phòng được giữ sau khi nhận cọc" | đã xác nhận; quá thời gian gia hạn chưa nhận cọc thì tự hủy | Nghiệp vụ |
| V7-18 | S5-B | Thiếu múi giờ, gia hạn, tự hủy, chi nhánh | thêm theo dữ liệu PMS | PO |
| V7-19 | S5-A | Mã không có nút sao chép | thêm nút sao chép | PO |
| V7-20 | S5-A | "Vui lòng xuất trình mã khi nhận phòng" | "Hãy lưu lại mã đặt phòng": khách sạn không công bố quy định đó | Áp dụng: chỉ trình bày (PO cho phép) |
| V7-21 | S5 | Tiêu đề "thành công" cho mọi trường hợp | khi chờ hủy: "Đặt phòng đang chờ hủy" | Áp dụng: chỉ trình bày (PO cho phép) |
| V7-22 | S6 | "Đã gửi yêu cầu đặt phòng!" | "Đã tiếp nhận yêu cầu đặt phòng" | PO |
| V7-23 | S6 | "Mã yêu cầu RQ-…" | "Mã đặt phòng", 10 ký tự | PO |
| V7-24 | S6 | "Sớm liên hệ", "xác nhận qua điện thoại hoặc email" | các bước không hứa kênh hay thời gian | PO |
| V7-25 | S7 | Cảnh báo đỏ | vàng nhạt | PO |
| V7-26 | S7 | Giá cũ ghi "Tổng cộng" | "Giá theo báo giá trước đó" | PO |
| V7-27 | S8, S9 | Thanh bước ở bước 3 | bước 2 | PO |
| V7-28 | S8 | Nhãn chênh lệch "+150.000 ₫/đêm", "+300.000 ₫" | bỏ: website không tự tính | Nghiệp vụ |
| V7-29 | S8 | Một "giá phòng mỗi đêm" | giá từng đêm theo loại phòng, không giá trung bình ([ADR 017](../../decisions/017-nightly-pricing-flat-and-daily-modes.md)) | Nghiệp vụ |
| V7-30 | S8 | Thiếu chế độ đặt, hiệu lực mới, liên kết chính sách | thêm | PO |
| V7-31 | S8 | Nút "Hủy đặt phòng" | bỏ | PO |
| V7-32 | S9 | Cảnh báo đỏ; liệt kê mọi nguyên nhân | vàng nhạt; chỉ nguyên nhân PMS trả | PO |
| V7-33 | S9 | Liên kết "Quay lại chỉnh sửa" | ẩn: không còn báo giá (G5-Q11) | Áp dụng: chỉ trình bày (PO cho phép) |
| V7-34 | S10 | "Chúng tôi đã nhận được yêu cầu", "Hệ thống đang kiểm tra" | không khẳng định đã nhận; "Đang kiểm tra" chỉ khi đang hỏi | PO |
| V7-35 | S10 | Mã `RQ-…`, trạng thái, thời gian | bỏ | PO |
| V7-36 | S10 | "Tổng tiền (dự kiến)" | "Giá theo báo giá trước đó", chỉ khi còn dữ liệu | PO |
| V7-37 | S11 | Một trang gom 5 thẻ, hình minh họa | component riêng từng trạng thái, icon Lucide | PO |
| V7-38 | S11 | "Chúng tôi đang xử lý sự cố" | bỏ: chưa kiểm chứng | Áp dụng: chỉ trình bày (PO cho phép) |
| V7-39 | S11 | "Thử lại sau ít phút" | đếm giây thật rồi mới cho thử lại | PO |
| V7-40 | S11 | Trang kết quả trống: "Tìm phòng khác", "điều chỉnh tiêu chí" | "Chưa có lượt đặt phòng nào…", "Về trang chủ" | PO |
| V7-41 | S11 | Giờ hỗ trợ "08:00 – 22:00" | giờ lễ tân do PMS công bố; không có thì ẩn | PO |

## 9. M2: khác biệt khi triển khai so với mockup

| ID | Màn | Khác biệt | Lý do |
| --- | --- | --- | --- |
| V7-M2-1 | S2 mobile | đường dẫn chỉ hiện mục cha ("Phòng") thay vì cả chuỗi | thành phần `Breadcrumb` hiện hành |
| V7-M2-2 | S2 tablet | tóm tắt mở sẵn hiện đủ giá đêm, chính sách, cọc; ảnh vẽ bản rút gọn | một component cho mọi khung; thu gọn được |
| V7-M2-3 | S2 desktop | cột phải cao hơn màn hình thì cuộn cùng trang; nút nằm dưới khối tóm tắt, không nằm trong khối | nút không bị giấu trong khung cuộn |
| V7-M2-4 | S2 | giá từng đêm là bảng mở, thu theo từng loại phòng; loại đầu mở sẵn | component FE-06 |
| V7-M2-5 | S2 | "Tiếp tục xem lại" báo bước xem lại chưa mở | M3 chưa triển khai |
| V7-M2-6 | S2 sau đổi ngôn ngữ | lấy báo giá mới thì tóm tắt còn ảnh, sức chứa, diện tích nhưng không có mô tả | mô tả theo ngôn ngữ, chỉ đọc ở trang kết quả |
| V7-M2-7 | S1 | trong khối báo giá (cột trái, cuộn riêng như FE-06), nút "Tiếp tục đặt phòng" có thể phải cuộn trong khối mới thấy khi nhiều loại phòng hoặc màn thấp | giữ nguyên giao diện báo giá của FE-06 theo chỉ thị |
| V7-M2-8 | S7 | "Lấy báo giá mới" lấy ngay trên `/booking`; nếu giá hoặc điều kiện khác thì báo kèm tổng cũ và mới. Bảng so sánh đầy đủ là S8 (M4) | PO để thiết kế quyết nơi lấy; S8 thuộc M4 |

## 10. M3 và M2 follow-up: khác biệt khi triển khai

V7-M2-5 (thông báo "chưa mở") đã thay bằng trang xem lại. V7-M2-6 (mất mô tả sau đổi ngôn ngữ) và V7-M2-7 (nút bị khuất trong khối báo giá ở desktop) **đã đóng**.

| ID | Màn | Khác biệt | Lý do |
| --- | --- | --- | --- |
| V7-M3-1 | S1 desktop | tổng tiền chuyển từ giữa khối xuống phần ghim cuối khối; liên hệ và đổi lựa chọn nằm trong phần cuộn | chỉ thị ghim tổng tiền và nút tiếp tục |
| V7-M3-2 | S3 | một cột bốn mục ngày, số đêm, số khách đặt dưới ảnh và tên phòng, không nằm cạnh ảnh; từ nhiều loại phòng vẫn một hàng chung | component tóm tắt dùng chung |
| V7-M3-3 | S3 | "Chi tiết giá" ghi tên loại phòng và "Giá cho một phòng" trên bảng; ngày dạng `Th 6, 18/12` | nhiều loại phòng; định dạng website (V7-03) |
| V7-M3-4 | S3 | khối hiệu lực chỉ số phút còn lại, kèm "Phòng chưa được giữ" | V7-10, G5-Q9 |
| V7-M3-5 | S3 | nút "Chỉnh sửa" viền như nút phụ; yêu cầu đặc biệt chỉ hiện khi khách nhập | component nút hiện hành; chỉ thị M3 |
| V7-M3-6 | S3 | ô đồng ý hai đến ba dòng; liên kết trong câu cao 24 (đạt WCAG 2.2 AA), không đạt 44 vì sẽ lấn sang liên kết dòng kề | PO 2026-12-01: dòng 24, không giãn dòng |
| V7-M3-7 | S7 tại S3 | lời nhắc "giá, chính sách có thể đã thay đổi" nằm trong cảnh báo, không có khối "Lưu ý" riêng; tóm tắt vẫn đủ chính sách và cọc | một cảnh báo cho S2, S3 |
| V7-M3-8 | S7 tại S3 | sau khi lấy báo giá mới: nêu tổng cũ, tổng mới và "đã khác"; chưa có bảng so sánh | S8 thuộc M4 |
| V7-M3-9 | S2, S3 EN | khi chưa có bản tiếng Anh, khối cọc hiện "No deposit required." rồi nguyên văn tiếng Việt kèm báo bản gốc | dữ liệu PMS chỉ có tiếng Việt |
| V7-M3-10 | `/rooms` | tên phòng 18, nội dung báo giá 16, nhãn 15; dòng hiệu lực 16. Tiêu đề khối báo giá giữ 20 (không nêu trong chỉ thị) | PO 2026-12-01 |
| V7-M3-11 | `/rooms` desktop | vùng chi tiết báo giá không hiện thanh cuộn; dấu hiệu còn nội dung chỉ là phần chữ khuất dưới khối ghim | PO 2026-12-01 |
| V7-M3-12 | Room Detail | khác M03: hai vùng độc lập, không ảnh rộng cạnh tab, giá đêm rút gọn sau 5 đêm | PO 2026-12-01 ([FE-05/05 mục 19](../FE-05/05-tasks-and-readiness.md#19-điều-chỉnh-room-detail-2026-12-01)) |

## 11. Nghiệm thu M2, M3 và chỉ thị M4 + M5 (PO 2026-12-01)

Chỉ thị "FE-07 — M2/M3 Acceptance & M4 + M5 Implementation".

| Việc | Quyết định |
| --- | --- |
| M2, M3 | **Accepted with deferred integration checks.** Instant không cọc đã kiểm với PMS Local; Instant có cọc và Request mới kiểm bằng PMS giả lập |
| Liên kết chính sách trong câu đồng ý cao 24 | chấp nhận |
| Tối đa 5 lời gọi API thêm để lấy lại mô tả phòng theo ngôn ngữ (V2A) | chấp nhận |
| Nội dung chính sách do PMS cung cấp, kể cả khi bản EN còn tiếng Việt | giữ nguyên |
| Ca unit có sẵn trượt ở `editorial.ts` | vào backlog (P4) |
| Lệch hydration | theo dõi; tái hiện được thì tìm nguyên nhân thật, không chỉ khởi động lại |

## 12. Điều tra tích hợp: đặt phòng website không tìm thấy ở PMS (2026-12-01)

PO đặt thử `EX159DZ30A` trên website Local; `/reservations?search=EX159DZ30A` của PMS trả 0 kết quả. Kiểm chỉ đọc (mã PMS `develop-v2` `b86876f9`, database Local):

| Kiểm | Kết quả |
| --- | --- |
| Nguồn dữ liệu | website `:3000` → PMS `:8080` → PostgreSQL Local; không dùng PMS giả lập |
| Bản ghi | có: mã PMS `R20261201-000001`, ID `20f7419c-9949-44a1-bd3f-1d68148bf8e1`, `CONFIRMED`, nguồn `HOTEL_WEBSITE`, Single Room 101 và 102, 01/12 → 20/12/2026, 38.000.000 VND, đủ 38 dòng giá đêm, không cọc |
| Chống trùng, email | một bản ghi idempotency `SUCCEEDED` (một lượt); `BOOKING_CONFIRMED` đã gửi (LOCAL chuyển về địa chỉ override) |
| Nguyên nhân | tìm kiếm của PMS chỉ so `reservation_number`, tên và mã khách, mã OTA, số phòng; **không** so `public_reference`. Không màn PMS nào hiện `public_reference`. Hai bên cùng gọi "Mã đặt phòng" cho hai mã khác nhau. Bộ lọc mặc định không loại bản ghi |
| Phía nào | **PMS.** Website hiện đúng `reservationReference` của hợp đồng; hợp đồng không đưa mã `R…` ra ngoài |
| Cách quản lý hiện tại | tìm bằng mã `R…`, tên khách hoặc số phòng ở `/reservations`; chi tiết `/reservations/{id}` |

**PO 2026-12-01:** giữ nguyên cả `reservation_number` và `public_reference`; không sửa PMS trong phiên website; ghi hai thiếu sót vào backlog tích hợp (P5, P6); cho phép tối đa **một** đặt phòng "FE07 TEST" để kiểm khôi phục; không tự xóa dữ liệu thử. **Điều kiện nghiệm thu M6 bổ sung:** [AC-F7-19](01-business-spec.md#8-tiêu-chí-nghiệm-thu).

## 13. Backlog sau M4, M5

| ID | Việc | Phía | Cần trước |
| --- | --- | --- | --- |
| P4 | `theme.test.ts` trượt có sẵn ở HEAD: mã màu trong chú thích của `editorial.ts` | website | **Đã sửa 2026-12-02** ([04 mục 8](04-test-plan.md#8-m6-2026-12-02-kiểm-với-pms-local-thật-và-p4)) |
| P5 | Tìm và hiện `public_reference` ở danh sách đặt phòng (gồm chuyển hướng đúng mã), lễ tân, check-in đặt phòng có sẵn, tra cứu doanh thu phụ; nhãn VI, EN phân biệt hai mã. Không cần migration (cột và chỉ mục unique đã có), không đổi API công khai. **Theo dõi là PMS-WEB-01** (đặc tả PMS mục 97: đã triển khai cục bộ, chờ PO nghiệm thu; website chưa kiểm) | PMS | **M6** |
| P6 | Màn xem, duyệt, từ chối Booking Request: tab `requests` của PMS chưa xem được, chỉ có API `/api/booking-requests`. Chưa bật chế độ Request cho khách thật khi chưa có | PMS | **M6** |
| P7 | Lệch hydration của `next dev` sau nhiều lần sửa mã (ghi ở M3); theo dõi, tìm nguyên nhân khi tái hiện | website | M6: **không tái hiện** ở lượt kiểm 2026-12-02 (luồng đặt phòng đầy đủ trên `next dev` sạch lỗi); đóng, mở lại nếu tái hiện |

## 14. M4, M5: khác biệt khi triển khai so với mockup

| ID | Màn | Khác biệt | Lý do |
| --- | --- | --- | --- |
| V7-M4-1 | S4 | vòng quay Lucide thay vòng chuyển màu; một dòng lưu ý; tiêu đề trang "Đặt phòng" khi gửi, "Kết quả đặt phòng" khi kiểm tra | G5-Q7, V7-12; phân biệt gửi và kiểm tra |
| V7-M4-2 | S4, S5, S6, S10 | hiện ngay trên trang khách đang đứng, địa chỉ đổi thành `/booking/result` mà không tải trang | không mất dữ liệu trang khi mạng đang hỏng; tải lại thì hỏi đúng lượt đặt |
| V7-M4-3 | S8 | vừa bị từ chối chỉ có tổng cũ, tổng mới PMS nêu và nút "Xem giá và điều kiện mới"; bảng so sánh hiện sau khi lấy báo giá mới | G5-Q8: không tự lấy báo giá |
| V7-M4-4 | S8 | so sánh theo từng đêm của từng loại phòng; chính sách đang áp dụng luôn hiện, bản cũ chỉ khi đã đổi; không nhãn chênh lệch, không nút hủy | V7-28, 29, 31 |
| V7-M4-5 | S9 | thẻ thông tin khách không có nút "Chỉnh sửa" (mockup có) | G5-Q11: không còn báo giá |
| V7-M4-6 | S8, S9 | sau khi tải lại hoặc đổi ngôn ngữ: chỉ còn lý do của PMS và lối chọn phòng | trang không còn báo giá và thông tin khách |
| V7-M5-1 | S5-B | không đếm "còn 30 phút"; thêm dòng múi giờ khách sạn | website không tự tính thời hạn |
| V7-M5-2 | S5-B chờ hủy | ẩn tài khoản và nội dung chuyển khoản | không mời chuyển tiền khi đã quá thời gian nhận cọc |
| V7-M5-3 | S5, S6, S10 | tải lại, hoặc đổi ngôn ngữ: bản rút gọn, không kỳ nghỉ | G5-Q5; chữ của báo giá theo ngôn ngữ |
| V7-M5-4 | S11 trang kết quả | tải lại mà không hỏi được (mạng, quá giới hạn): trạng thái gián đoạn hoặc đếm giây, kèm dặn không đặt lại, chưa phải S10 | trang chưa biết có lượt đặt nào |
| V7-M5-5 | Header | nút đặt phòng khóa khi trang còn nhớ lượt chưa rõ; tải lại ở trang khác thì nút mở cho tới khi khách vào lại luồng, server vẫn chặn lượt mới | cookie của lượt đặt chỉ gửi tới `/api/booking` |

## 15. Nghiệm thu M4, M5 (PO 2026-12-01)

Chỉ thị "FE-07 — M4/M5 Implementation Acceptance". Chi tiết: [09](09-acceptance-record.md).

| Việc | Quyết định |
| --- | --- |
| M4, M5 | Accepted về phạm vi implementation |
| Instant không cọc; khôi phục với PMS Local | Accepted |
| Instant có cọc; Request | Pending Real PMS Acceptance |
| FE-07 | chưa nghiệm thu toàn bộ; M6 chưa bắt đầu |
| Phụ thuộc | PMS-WEB-01, 02, 03 ([09 mục 5](09-acceptance-record.md#5-phụ-thuộc-pms)) |
| Hai đặt phòng thử | giữ nguyên |
| Test trượt ở `editorial.ts` (P4) | ghi nhận, không mở rộng phạm vi sửa |

| ID | Câu hỏi | Cần trước | Đề xuất |
| --- | --- | --- | --- |
| Q7-5 | PMS-WEB-02 và PMS-WEB-03 gồm những gì? Chỉ thị nêu mã nhưng hai repo và Issue chưa có định nghĩa | M6 | 02: màn duyệt Booking Request (P6); 03: màn cấu hình đặt cọc và tài khoản nhận |
| Q7-6 | PMS hiện trả trạng thái cọc lúc đặt (L9): nghiệm thu "còn gia hạn", "chờ hủy" bằng PMS giả lập, hay yêu cầu PMS trả trạng thái hiện thời? | M6-C1 | chấp nhận giả lập cho V2A, xem trạng thái hiện thời ở FE-08 |

## 16. Trạng thái Booking Result sau khi tải lại (PO 2026-12-01)

**Hiện tượng:** Request `ZBDHEAT51R` (`R20261201-000004`) đã được duyệt trên PMS (`CONFIRMED`), tải lại `/booking/result` vẫn "Chờ xác nhận", phòng chưa được giữ.

**Nguyên nhân** (đọc mã website và PMS; một truy vấn chỉ đọc ở PMS Local, không lấy dữ liệu khách hay khóa):

| Nơi | Điều xảy ra |
| --- | --- |
| Website | cửa `status` chỉ gọi `GET /bookings/reconcile`; cookie không giữ trạng thái đặt phòng; cache không liên quan (`no-store`) |
| PMS | đối soát trả phản hồi lưu lúc gửi (BE-14, đúng thiết kế); duyệt Request không cập nhật phản hồi đó |
| Dữ liệu (giờ UTC) | phản hồi lưu `PENDING_APPROVAL`, ghi 08:35:30, không đổi; đặt phòng `CONFIRMED`, quyết định 08:36:24 |

Cùng nguyên nhân: đặt phòng Instant đã hủy hoặc đổi trạng thái cọc vẫn hiện như lúc đặt (L-D1). `GET /manage-booking/detail` trả trạng thái hiện tại nhưng cần phiên xác minh của FE-08 nên không dùng cho trang kết quả.

**Quyết định của PO:** đồng ý bổ sung `GET /api/public/v1/bookings/status`, task Backend **PMS-WEB-04**, và:

| # | Quyết định |
| --- | --- |
| 1 | Không sửa tạm Booking Result trước khi API Backend hoàn thành |
| 2 | Giữ nguyên API đối soát và phản hồi đã lưu bất biến |
| 3 | Giữ nguyên thời hạn truy cập Booking Result, không mở rộng (L-V1) |
| 4 | Không polling, không WebSocket |
| 5 | Cập nhật trạng thái khi tải lại hoặc đổi ngôn ngữ |
| 6 | Không cần mockup mới; dùng lại hệ thiết kế Booking Result đã duyệt |
| 7 | Hỗ trợ đủ tám trạng thái đặt phòng và các biến thể cọc thực tế |
| 8 | Không lấy được trạng thái mới thì hiện "chưa xác minh được trạng thái hiện tại"; không trình bày bản cũ như trạng thái hiện tại |
| 9 | Không tự gọi lại submit |
| 10 | Giữ nguyên cơ chế xác minh của FE-08 |

Kèm theo: ghi dependency vào M6; FE-08 M2, M3 làm tiếp, không chờ; chưa sửa application source FE-07 cho việc này tới khi nhận hợp đồng chính thức từ PMS.

**Tác động:**

- Theo quyết định 1, lỗi **còn tồn tại** cho tới khi PMS-WEB-04 và phần website hoàn thành (L-S1).
- Q7-6: PMS-WEB-04 là nguồn trạng thái cọc hiện tại cho trang kết quả; cách nghiệm thu "còn gia hạn", "chờ hủy" ở M6-C1 xác nhận lại khi có hợp đồng.

| ID | Còn mở | Cần trước | Đề xuất |
| --- | --- | --- | --- |
| Q7-7 | Chuỗi VI, EN cho trạng thái mới và "chưa xác minh" (không có mockup mới) | phần giao diện | dùng lại thuật ngữ trạng thái, cọc của FE-08 đã được duyệt; PO xem chữ mới khi nghiệm thu |

## 17. Tích hợp PMS-WEB-04 (2026-12-01)

Chỉ thị "FE-07 — Integrate PMS-WEB-04 Booking Status API". Hợp đồng và ánh xạ: [03 mục 9](03-api-integration.md#9-trạng-thái-hiện-tại-pms-web-04).

| ID | Quyết định khi triển khai | Lý do |
| --- | --- | --- |
| V7-W4-1 | Cookie thêm `reference` (mã công khai) | trang chưa xác minh vẫn nêu được mã mà không cần gọi thêm hay dùng phản hồi cũ |
| V7-W4-2 | Đọc lại trạng thái thì bỏ tóm tắt kỳ nghỉ còn trong bộ nhớ | dữ liệu mới không đi cùng chi tiết lúc gửi |
| V7-W4-3 | Chữ trạng thái và cọc dùng lại của FE-08; chỉ thêm `booking.checkout.result.unverified.*` ([08](08-content-vi-en.md#trạng-thái-hiện-tại-pms-web-04)) | chỉ thị PO |
| V7-W4-4 | Trạng thái mới dùng khối của Booking Result đã duyệt, thêm hai sắc `info`, `neutral` như dải trạng thái FE-08; không mockup mới | PO quyết định 6 (mục 16) |
| V7-W4-5 | Màn chưa xác minh thay nút "Xem phòng khác" bằng "Kiểm tra lại" | không mời đặt mới khi chưa rõ |
| V7-W4-6 | Website không gọi được cửa `status` khi vừa tải trang (mạng, quá giới hạn của website): giữ màn gián đoạn như M5 (V7-M5-4) | trang chưa biết có lượt đặt nào |

Q7-6 đóng: PMS trả trạng thái cọc hiện tại. Q7-7: đã dùng chữ FE-08; bốn chuỗi "chưa xác minh" là chuỗi mới, **chờ PO xem**.

## 18. Trang kết quả v02 (PO 2026-12-01)

Chỉ thị "FE-07 — Booking Result UI Redesign V2". Yêu cầu: [07 mục S5, S6 v02](07-design-gate5-requirements.md#s5-s6--trang-kết-quả-v02-po-2026-12-01).

**PO quyết khi triển khai:** (1) bỏ card "Thông tin đặt phòng" (phòng, ngày, số đêm, số khách) như mockup, kể cả ngay sau khi đặt; trang khôi phục (S10) không đổi. (2) Thêm ngay liên kết "Xem đặt phòng của tôi" (T4.1 của FE-08, Q8-11) dù FE-08 chưa nghiệm thu và PMS Local đang tắt mail.

| ID | Khác mockup hoặc bản trước | Lý do | Trạng thái |
| --- | --- | --- | --- |
| V7-R2-1 | "Không yêu cầu đặt cọc." là dòng nhỏ dưới tổng tiền trong summary card; mockup không có | giữ lời đã duyệt của PMS (mục 17), không cần card riêng | chờ PO xem |
| V7-R2-2 | Quá hạn cọc còn gia hạn: tiêu đề "Đặt phòng đã xác nhận", sắc cảnh báo, không tia chúc mừng (trước: "Đặt phòng thành công!") | chỉ thị PO mục 3: nội dung theo trạng thái | chờ PO xem |
| V7-R2-3 | Quá hạn cọc và chờ hủy không còn câu "Cảm ơn bạn đã đặt phòng" | như trên | chờ PO xem |
| V7-R2-4 | Chờ duyệt hiện tổng tiền: trạng thái hiện tại của PMS, hoặc tổng báo giá vừa gửi (phản hồi lúc gửi không kèm tổng). Thay ánh xạ trước đó không đưa tổng ra trình duyệt | summary card gồm tổng tiền | chờ PO xem |
| V7-R2-5 | Từ chối, hết hạn, hủy, không đến: summary card không có ô tổng tiền (giữ quy tắc mục 17); từ 768 đến 1279 ô cuối chiếm cả hàng | không đổi quy tắc nghiệp vụ | — |
| V7-R2-6 | Icon và nền card "Lưu ý" dùng xanh lá sáng hơn primary (`--ds-result-accent`, `--ds-result-note-bg`) | đúng mockup | — |
| V7-R2-7 | Khối đặt cọc rộng cả hàng, hai cột từ 1280; dưới 416 px nhãn đứng trên giá trị để số tài khoản không bị bẻ dòng | không còn card kỳ nghỉ bên cạnh | — |

**Còn mở:** khách bấm liên kết sang Quản lý đặt phòng chưa nhận được email xác minh cho tới khi PMS bật mail (FE-08 M4).

## 19. STG-WEB-BUG-01: việc cho PMS và câu hỏi còn mở

Đối chiếu 2026-12-02, đọc mã repo PMS ở `b4f3e919` (`GuestContactRules`, `PublicBookingService`, `GuestService`). Website không sửa PMS. Website chặt hơn hoặc bằng PMS ở cả ba ô.

| ID | Quy tắc PO | PMS hiện tại | Việc đề xuất cho PMS |
| --- | --- | --- | --- |
| PMS-G1 | họ tên ≤ 100 | `GUEST_NAME_MAX = 200`; tên trên 100 được tách thành tên và họ khi tạo hồ sơ khách | nếu 100 là quy tắc hệ thống: PMS từ chối trên 100 |
| PMS-G2 | email ≤ 100 | `EMAIL_MAX_LENGTH = 254`, dùng chung cho PMS Admin, tra cứu và email gửi đi | giới hạn 100 cho đặt phòng công khai; không hạ giới hạn chung khi chưa xét địa chỉ đã lưu |
| PMS-G3 | điện thoại ≤ 15 chữ số | `^\+?[0-9]{9,14}$`: số 15 chữ số bị từ chối | nâng lên 15 (cả `guest-contact-validation.js`); sau đó website đổi `PHONE` trong `guest.ts`, test và lời báo lỗi "9 đến 14" |
| PMS-G4 | như trên | schema: `fullName` ≤ 200, `email` không giới hạn độ dài, `phone` 5–32 | siết schema ở lần đổi hợp đồng sau |

**PO đã quyết (2026-12-02):** quy tắc bổ sung về họ tên, email, số điện thoại **chỉ áp dụng phía Website Client**. Giữ nguyên validation của website (tối đa 14 chữ số, đã nêu lý do ở trên) và của PMS; **hủy PMS-G1…G4, đề xuất PMS-WEB-07 và PMS-G3**. Không đổi hợp đồng hay database. Bảng trên chỉ còn là đối chiếu lịch sử. Không kiểm lại BUG-01.


## 20. M6 (PO 2026-12-02): kết luận kiểm với PMS Local

Chỉ thị "Resume FE-07 M6". Kết quả: [04 mục 8](04-test-plan.md#8-m6-2026-12-02-kiểm-với-pms-local-thật-và-p4). Không đổi hợp đồng PMS, không đổi giao diện.

| ID | Nội dung | Cần PO quyết | Đề xuất |
| --- | --- | --- | --- |
| Q7-8 | **ĐÃ QUYẾT (PO 2026-12-02): một báo giá chỉ tạo một đặt phòng thành công; PMS xử lý ở task PMS-WEB-06 (Quote Single Consumption), website không đổi cho tới khi hợp đồng PMS được thống nhất.** P3 đã xác nhận: cùng một `quoteId`, bốn khóa chống trùng khác nhau cho bốn đặt phòng ở PMS Local. Website không chặn được khi khách mất cookie hoặc dùng hai trình duyệt (L-C2). Một báo giá chỉ nên cho một đặt phòng | Đã quyết (xem đầu dòng). **Cập nhật 2026-12-07 (WEB-FINAL-A1): ĐÃ GIẢI QUYẾT ở PMS**: PMS-WEB-06 đã triển khai (migration V105, khóa dòng quote, `422 QUOTE_INVALID` cho báo giá đã dùng; PO nghiệm thu kỹ thuật 2026-12-02, commit PMS `dc9bd6c6`); bằng chứng thực nghiệm P3 ở trên là lịch sử, không còn là phát hiện hiện hành ([WEB-FINAL/01](../WEB-FINAL/01-gap-reconciliation-and-scope-freeze.md)) | PMS: duy nhất theo `quoteId`. Không chặn nghiệm thu M6 |
| Q7-9 | Còn ba việc cần quyền hoặc cấu hình của PO: cọc (ADMIN, API), duyệt Request (PMS Admin, PMS-WEB-02 M1 chờ nghiệm thu), đóng đặt phòng và quy tắc lưu trú | Có: PO chạy hoặc ủy quyền | hướng dẫn ở [05 mục 7](05-tasks-and-readiness.md#7-m6-2026-12-02-hướng-dẫn-po-kiểm-local) |
