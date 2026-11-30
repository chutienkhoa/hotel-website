# ADR 023 — Nội dung công bố song ngữ VI/EN và cách dự phòng

**Trạng thái** — **Đã chốt**: Product Owner nghiệm thu UI-01, UI-02, UI-03 ngày 2026-11-29, gồm phương án A của [bảng quyết định](../specs/UI-01-02/06-reconciliation-and-open-questions.md#2-bảng-quyết-định). **Thay** phần "nội dung PMS hiển thị nguyên văn ở cả hai ngôn ngữ" của quyết định Q-01 ([FE-01/06](../specs/FE-01/06-reconciliation-and-open-questions.md#0-quyết-định-của-po-2026-11-27)); VI mặc định, EN ở `/en` giữ nguyên.

## Bối cảnh

Website hai ngôn ngữ nhưng PMS chỉ giữ một bộ nội dung, nên `/en` hiện chữ tiếng Việt của khách sạn.

## Quyết định

1. Nội dung hiện có là bản tiếng Việt (bản gốc). Bản tiếng Anh nhập ở PMS Admin, không bắt buộc, xuất bản cùng phiên bản với bản gốc.
2. Website đọc `?locale=vi|en`. PMS chọn chữ; thiếu bản dịch thì trả bản gốc **theo từng trường** và liệt kê ở `localization.fallbackFields`.
3. Website không tự dịch. Chữ đang là bản gốc ở trang tiếng Anh gắn `lang="vi"` (`features/localization`). Văn bản pháp lý dùng bản gốc phải kèm `LegalFallbackNotice`.
4. Tiếng Anh của chính sách hủy thuộc revision và bất biến.
5. Tên loại phòng có tên website VI và EN tùy chọn; trống thì dùng tên PMS.

## Hệ quả

- Hợp đồng công khai có các schema `*-localized`; phát hành PMS trước, website sau ([UI-01-02/03 mục 6](../specs/UI-01-02/03-api-integration.md#6-tương-thích-và-thứ-tự-triển-khai)).
- Alt text ảnh phòng chưa theo ngôn ngữ (backlog ML-B1).
