# ADR 021 — Một phông cho Modern Tropical, theo thanh menu

**Trạng thái** — **Đã chốt** theo quyết định Product Owner ngày 2026-11-29 (các chỉ thị "FE-04 — Final Typography…" và "FE-04 — Revert Image Edge Fade"). **Thay** phần chữ của [GOV-05/06 mục 5](../specs/GOV-05/06-gate-1-design-specification.md#5-chữ) và phần chọn phông của U-5, D5-08 (cách đóng gói cục bộ không đổi). Sửa đổi một phần [ADR 019](019-website-visual-baseline-and-staged-mockup-gates.md): chữ serif trên mockup không còn là chuẩn. Ngoại lệ duy nhất: chữ giới thiệu trên banner ảnh dùng phông viết tay ([ADR 027](027-photo-banner-standard.md), mở rộng [ADR 024](024-hero-slogan-script-font.md)). Câu "banner giữ line-height 1,15" nay chỉ còn đúng cho tiêu đề banner.

## Bối cảnh

Mockup vẽ tiêu đề bằng serif (website dùng Newsreader làm xấp xỉ), còn menu và thân bằng sans (Reddit Sans). PO quyết định đồng bộ theo phông đang dùng ở thanh menu.

## Quyết định

1. **Một phông:** Reddit Sans, đóng gói cục bộ, cho toàn template: header, tên khách sạn, tiêu đề banner, tiêu đề mục và thẻ, nội dung, nút, ô nhập, footer và mọi màn hình làm sau. Không dùng serif. Không thêm phông hay dependency.
2. **Khai ở token chung,** không đặt phông ở từng component: `fonts.ts` gán cùng một chuỗi phông cho `--ds-font-heading` và `--ds-font-body`; `theme.css` khai `--ds-heading-weight: 600`, `--ds-heading-tracking: -0.01em`, `--ds-heading-leading: 1.25`; `globals.css` áp cho `h1`–`h3` và `.font-heading` (chữ vai trò tiêu đề không phải thẻ tiêu đề). Cỡ chữ theo vai trò giữ nguyên; banner giữ line-height 1,15.
3. **Mép ảnh giữ nguyên bản.** Không thêm hiệu ứng làm mềm mép ảnh hay chuyển tiếp mới giữa các mục; PO đã xem thử và quyết định không dùng. Lớp tối sau chữ trên banner và ảnh cọ nhạt dần vào nền theo mockup đã có từ trước, không thuộc quyết định này.
4. Mockup gốc không sửa. Ngoài phông, mockup vẫn là chuẩn hình thức.

## Hệ quả

- Ba tệp Newsreader còn trong repo nhưng không được nạp nên không vào bản build; xóa là quyết định riêng.
- Với nội dung đang công bố ở máy cục bộ, chiều cao các mục và số dòng tiêu đề không đổi ở 320–1440.
- `e2e/shell.spec.ts` kiểm mọi phần tử của trang dùng đúng phông của menu.
