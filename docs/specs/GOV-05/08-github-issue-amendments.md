# GOV-05 — Văn bản sửa đổi GitHub Issue (soạn cục bộ)

**Ngày:** 2026-11-27 · **Trạng thái:** **chưa áp dụng trên GitHub.** Claude Code không tạo hay sửa Issue; Product Owner tự dán nội dung dưới đây nếu đồng ý. Nguồn: [A7](05-approval-and-fe03-readiness.md#4-sửa-đổi-cần-thiết), [ADR 019](../../decisions/019-website-visual-baseline-and-staged-mockup-gates.md), [bản chấp nhận Cổng 1](07-gate-1-acceptance-record.md).

Các phần dưới đây viết bằng tiếng Việt có dấu để dán nguyên văn. Phần của cổng 2–6 chỉ ghi phụ thuộc và tiêu chí trực quan, **không** duyệt sai khác của cổng đó.

## Dòng chung thêm vào Acceptance Criteria của `#4`…`#9`, `#13`, `#14`

```markdown
- [ ] Khớp sát mockup được duyệt (12 ảnh -approved, không dùng bản nháp); đã kiểm trên website chạy thật và ghi tóm tắt chữ, không lưu ảnh chụp; thiết kế mới và sai khác đáng kể phải được PO duyệt (ADR 019, docs/coding-rules/frontend.md).
```

## `hotel-website#1` (GOV-05)

Thay mục Acceptance Criteria:

```markdown
## Acceptance Criteria

- [x] Cổng 1 (vỏ, token, chữ, component, trạng thái chung — FE-03): chấp nhận 2026-11-27 (docs/specs/GOV-05/07-gate-1-acceptance-record.md).
- [ ] Cổng 2 (trang chủ — FE-04).
- [ ] Cổng 3 (danh mục, chi tiết, Gallery, About, Location, Contact, chính sách — FE-05).
- [ ] Cổng 4 (tìm phòng, chọn phòng, báo giá — FE-06).
- [ ] Cổng 5 (đặt phòng, đặt cọc — FE-07, PAY-F1).
- [ ] Cổng 6 (Manage Booking, hủy — FE-08, PAY-F2).
- [ ] Mỗi cổng ghi người duyệt, ngày, tệp và SHA-256, đặc tả, danh sách sai khác (ADR 019).
- [ ] Ảnh tablet và mobile được thay bằng đặc tả responsive chữ nơi không có mockup (U-9).
- [ ] Nguồn và quyền ảnh sản phẩm được ghi trước khi dùng; ảnh cắt từ mockup chỉ dùng tạm ở máy cục bộ.
- [ ] Chỉ 12 ảnh -approved được duyệt; chi tiết đặt phòng (bản nháp) cần mockup được duyệt trước cổng 6.
- [ ] Mockup dùng dữ liệu giả, không chứa thông tin khách hàng thật.
```

## `hotel-website#4` (FE-03)

Thay mục Dependencies:

```markdown
## Dependencies

- Cổng 1 của GOV-05 (chutienkhoa/hotel-website#1): **đã chấp nhận 2026-11-27**; FE-01 (chutienkhoa/hotel-website#2).
```

Thay câu "Mockup website (GOV-05) phải được duyệt trước khi implement vỏ giao diện Modern Tropical." bằng:

```markdown
Cổng 1 của GOV-05 (ADR 019) là điều kiện bắt đầu và đã được chấp nhận.
```

Thay mục Acceptance Criteria:

```markdown
## Acceptance Criteria

- [ ] AC-F3-01 Header (ba biến thể), banner, footer, nút, ô nhập, room card khớp sát ảnh chuẩn tại 1440; không còn sai khác đáng kể chưa duyệt.
- [ ] AC-F3-02 Đã so trên website chạy thật với mockup được duyệt, có tóm tắt chữ; ảnh chụp chỉ dùng tạm và đã xóa.
- [ ] AC-F3-03 Ở 768 và 390 khớp đặc tả responsive; không cuộn ngang ở 320…1440 với tên dài, cả `vi` và `en`.
- [ ] AC-F3-04 Token là biến theme của Modern Tropical; component không viết mã màu trực tiếp.
- [ ] AC-F3-05 Phông đóng gói cục bộ qua `next/font/local`, đủ tiếng Việt và ₫; trình duyệt không gọi máy chủ phông ngoài.
- [ ] AC-F3-06 Registry: mã lạ ⇒ Modern Tropical và cảnh báo vận hành; dữ liệu thiết yếu sai ⇒ tạm gián đoạn.
- [ ] AC-F3-07 Menu, hộp thoại: bàn phím, Escape, giữ và trả focus; focus nhìn thấy.
- [ ] AC-F3-08 Chuyển ngôn ngữ giữ trang; hai tệp bản dịch đủ khóa.
- [ ] AC-F3-09 Không hardcode tên, giá, địa chỉ, chính sách hay dữ liệu mockup; template không import `lib/pms`.
- [ ] AC-F3-10 Loading, empty, error, not-found, tạm gián đoạn, đặt phòng đóng; không lộ lỗi nội bộ.
- [ ] AC-F3-11 lint, typecheck, format:check, test, build, test:boundary, E2E Chromium và WebKit đạt.
- [ ] AC-F3-12 Chỉ thêm phụ thuộc đã duyệt.
- [ ] AC-F3-13 Chỉ dựa vào mockup -approved; thiết kế không có mockup và sai khác chưa duyệt được liệt kê để PO duyệt; mockup gốc không đổi.
```

## `hotel-website#5` (FE-04)

```markdown
- Phụ thuộc thêm: Cổng 2 của GOV-05.
- Bỏ "favicon và logo từ branding": logo và favicon từ PMS không thuộc V2A (BE-08); favicon là trang trí template (FE-03).
```

## `hotel-website#6` (FE-05)

```markdown
- Phụ thuộc thêm: Cổng 3 của GOV-05.
- Thêm trang About (`/about`); Location (`/location`) và Contact (`/contact`) là hai trang riêng.
- Bỏ "giá tham khảo khi hợp lệ" cho tới khi hợp đồng có giá ở danh mục (cách xử lý chờ Cổng 3).
```

## `hotel-website#7` (FE-06)

```markdown
- Phụ thuộc thêm: Cổng 4 của GOV-05.
```

## `hotel-website#8` (FE-07) và `#13` (PAY-F1)

```markdown
- Phụ thuộc thêm: Cổng 5 của GOV-05.
- #13: dùng tên `deposit`, `acceptedDepositPolicyRevision`, `DEPOSIT_POLICY_CHANGED` theo hợp đồng canonical; bỏ yêu cầu hiển thị chính sách cọc ở trang chính sách (site-config không có depositPolicy).
```

## `hotel-website#9` (FE-08) và `#14` (PAY-F2)

```markdown
- Phụ thuộc thêm: Cổng 6 của GOV-05.
- Đường dẫn trang quản lý đặt phòng: `/manage-booking` (D5-04).
- #14: dùng `detail.deposit` thay cho `detail.payment`.
```
