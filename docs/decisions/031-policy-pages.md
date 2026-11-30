# ADR 031 — Ba trang chính sách dùng chung một bố cục văn bản

**Trạng thái** — **Đã chốt** theo Product Owner ngày 2026-11-30 ("FE-05 – Policies: M0 Approval & Implementation": Q-P1…Q-P7 theo đề xuất, Q-P8 cho phép nội dung demo trên Local, Q-P9 bỏ cookie sau khi xác minh). Phân tích và câu hỏi: [FE-05/09](../specs/FE-05/09-policies-m0.md). **PO ACCEPTED / COMPLETED** ngày 2026-11-30 ("FE-05 Final Acceptance & FE-06 M0"). Thay đề xuất P7–P9 và Q5-13.

## Phạm vi và nguồn dữ liệu

| Trang | Nguồn | Công bố |
| --- | --- | --- |
| `/privacy` | `website-content.content.privacyText` (đọc không `include`) | Xuất bản website |
| `/terms` | `website-content.content.termsText` | Xuất bản website |
| `/cancellation-policy` | `site-config.cancellationPolicy.text` | Kích hoạt phiên bản, không qua Xuất bản |

Không đổi PMS, hợp đồng, database hay cơ chế phiên bản, kích hoạt và ảnh chụp điều khoản của đặt phòng (BE-16, [ADR 016](016-po04-legacy-booking-cancellation.md)).

## Quyết định

1. **Một bố cục:** header nền kem, không banner; một cột rộng tối đa 680 căn giữa; breadcrumb, eyebrow, H1, văn bản, liên kết hai trang còn lại. Chữ Reddit Sans; H1 32 / 30 / 26, thân 15, giãn dòng 1,7.
2. **Tên trang:** "Chính sách quyền riêng tư", "Điều khoản và điều kiện", "Chính sách hủy". Chân trang giữ nhãn cũ.
3. **Văn bản thuần:** dòng trống tách đoạn, xuống dòng đơn giữ nguyên; không diễn giải HTML hay Markdown, không tự tạo tiêu đề hay liên kết; không ngày cập nhật. Khách sạn tự đánh số và ghi ngày hiệu lực trong văn bản.
4. **Thiếu bản dịch:** hiện bản gốc với `lang="vi"` và thông báo ([ADR 023](023-bilingual-published-content.md)).
5. **Chưa công bố:** trang vẫn mở (200), thông báo và cách liên hệ, `noindex`, ngoài sitemap, giữ liên kết chân trang. Không nội dung thay thế; không bao giờ hiểu thiếu chính sách hủy là miễn phí. Đọc lỗi là khối tạm gián đoạn trong vỏ, khác với chưa công bố.
6. **Trang hủy** chỉ hiện chính sách đang hiệu lực, kèm câu: áp dụng cho đặt phòng mới, đặt phòng đã có theo điều khoản ghi nhận cho đặt phòng đó. Không diễn giải mức phí hay số giờ ngoài văn bản.
7. **Biểu mẫu Liên hệ:** khi văn bản quyền riêng tư đã công bố thì có liên kết dưới nút gửi, **mở tab mới** để không mất lời nhắn đang gõ. Đây là ngoại lệ có chủ ý của quy tắc chuyển trang client-side.
8. **Không cookie ngôn ngữ:** `localeCookie: false`. Đã kiểm mã next-intl 4.16.2: cookie `NEXT_LOCALE` chỉ được đọc khi `localeDetection` bật, đang tắt.

## Giới hạn đã biết

- Hợp đồng công khai chỉ biểu diễn được chính sách có mức miễn phí đầu 24, 48 hoặc 72 giờ. Chính sách "Miễn phí hủy", "Không hoàn tiền" hay tùy chỉnh khác thành `null`, website hiện "chưa công bố" (chỉ xảy ra khi đặt phòng đang đóng, BE-16 PD-3). **Phải giải quyết trước khi luồng đặt phòng hỗ trợ các loại này** ([lộ trình mục 26](../specs/frontend/01-implementation-roadmap.md#26-ba-trang-chính-sách-của-fe-05-2026-11-30)).
- PMS không kiểm văn bản chính sách hủy có khớp các mức phí hay không.
- Website chưa có xem trước bản nháp; Xuất bản công bố mọi thay đổi đang chờ của nội dung website.
- Nội dung pháp lý do khách sạn soạn và chịu trách nhiệm.
