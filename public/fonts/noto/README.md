# Noto Sans JP, SC, KR (WEB-I18N-01)

Giấy phép SIL Open Font License 1.1: [JP](OFL-notosansjp.txt), [SC](OFL-notosanssc.txt), [KR](OFL-notosanskr.txt).
Tệp do Google Fonts phát hành, tải ngày 2026-12-07 từ `fonts.googleapis.com/css2?family=Noto+Sans+<JP|SC|KR>:wght@400..700`,
**không chỉnh sửa**: bản biến thiên 400–700, cắt lát theo `unicode-range` (JP 124, SC 101, KR 124 tệp; khoảng 13,6 MB).
Nguồn và SHA-256 của từng tệp ở [v1/SHA256SUMS](v1/SHA256SUMS).

- `v1/ja.css`, `v1/zh-CN.css`, `v1/ko.css`: khai báo `@font-face` của Google Fonts, chỉ đổi URL thành đường dẫn tương
  đối và tên họ thành `MT Noto Sans …` để không trùng phông cài sẵn trên máy khách. Layout chỉ gắn tệp của đúng locale.
- Trình duyệt chỉ tải lát chứa ký tự cần vẽ. Không gọi máy chủ phông ngoài (U-5), CSP `font-src 'self'` giữ nguyên.
- Tệp được phục vụ kèm `Cache-Control: immutable`. Đổi nội dung thì tạo thư mục `v2`, không sửa `v1`.
