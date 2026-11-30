# UI-01, UI-02, UI-03 — Đối chiếu và câu hỏi PO

**Ngày:** 2026-11-29 · [Đặc tả](01-business-spec.md)

## 1. Đối chiếu

| ID | Điểm lệch | Cách xử lý đề xuất |
| --- | --- | --- |
| ML-C01 | Yêu cầu gợi ý Caveat; Caveat không có subset tiếng Việt | Oooh Baby (ML-D2) |
| ML-C02 | Yêu cầu "preview theo cơ chế hiện tại"; cơ chế hiện tại chỉ là API có token, không có màn xem trước ở Admin hay website (FE-02 PO-5 chưa có chủ) | Trường mới có trong preview API; **không** dựng màn mới. PO cần màn xem trước thì là task riêng |
| ML-C03 | "Không nhập lại nội dung" và chính sách hủy bất biến: thêm tiếng Anh cho bản đang áp dụng cần revision mới | Nút điền từ bản đang áp dụng (ML-Q02) |
| ML-C04 | Q-01 của FE-01: "nội dung PMS nguyên văn" | UI-02 thay; cập nhật tài liệu sau nghiệm thu |
| ML-C05 | "Không đổi Homepage ngoài hai thành phần" và ADR 022 (khối chữ cách header ≥ 80 px) so với vị trí eyebrow trên mockup | ML-D3 |
| ML-C06 | `hotel/CLAUDE.md` mục 16 yêu cầu working tree sạch trước Issue mới; hiện không sạch. Chỉ thị PO của task này yêu cầu giữ thay đổi cũ | Làm theo chỉ thị PO ở M0; ML-Q07 cho M1 |
| ML-C07 | `hotel` quản lý task V2 bằng GitHub Issue và Project; task này chưa có Issue | Không tạo Issue (chưa được yêu cầu). PO cho số Issue nếu muốn tham chiếu `Refs #N` |
| ML-C08 | Dữ liệu cục bộ: tên loại phòng tiếng Anh, nội dung khác tiếng Việt | Trường tên website VI và EN (ML-Q03) |
| ML-C09 | `heroCtaLabel` được lưu và công bố nhưng website không hiển thị | Dịch theo yêu cầu, không thêm nút |
| ML-C10 | UI-03 và Q4-04, V4-02, `DV-23` (đã duyệt 2026-11-28: ẩn lưới, đoạn và nút sang cột phải) | UI-03 thay: có nguồn tiện ích; khối chữ luôn bên trái. Đóng backlog FE-04 B-1 |
| ML-C11 | `client-specs` 3.1: "tiện nghi cấp khách sạn chưa có nguồn" | Cập nhật sau nghiệm thu |
| ML-C12 | Heading "Simple Pleasures, Meaningful Moments" là chuỗi giao diện, không nhập từ PMS | Giữ nguyên; UI-03 không yêu cầu trường mới |
| ML-C13 | Chữ Hero ở 1440 thấp hơn mockup khoảng 25–31 px, hơi nhiều hơn ước tính 24 px của ML-D3 | Giữ ADR 022; PO xem khi nghiệm thu |
| ML-C14 | Bộ chuyển ngôn ngữ của Cài đặt website: đặt trên đầu form làm lệch hàng card đầu với menu (bố cục đã duyệt) | Đặt dưới menu ở cột trái (xếp chồng hai nút); màn hẹp lặp lại trong từng card có trường dịch |
| ML-C15 | `WebsiteSettingsBrowserTest`: `policyRevision`, `publishFlow`, `publishAfterRefusedSave`, `noRedundantBanners` lỗi trên cả hai trình duyệt, giống HEAD gốc (test còn dựa vào form chính sách đã bỏ ở BE-16) | Không sửa trong task này; đề xuất task riêng |
| ML-C16 | Eyebrow, Slogan màu kem chỉ đạt 4,28–4,34:1 trên ảnh trắng giả lập với lớp tối 0,22 | Lớp riêng 0,26 cho hai đoạn chữ này |
| ML-C17 | Kiểm tra ranh giới lớp tối dưới header trên WebKit lệch tới 10 mức ở một hàng điểm ảnh do dither (trang không eyebrow, slogan cũng 6–8) | Ngưỡng riêng WebKit 10, Chromium giữ 7; ngưỡng mới vẫn bắt được lỗi chồng mép đã sửa (11–12) |
| ML-C18 | Lỗi có sẵn: một điểm nổi bật chứa dấu phẩy, khi là mục duy nhất, bị tách thành nhiều mục lúc lưu | Đã sửa trong task này (binder của trang) |
| ML-C19 | Slogan dài (chữ xoay) đè lên dòng mô tả 5–19 px vì đệm trên cố định | Lề trên theo tỷ lệ chiều rộng chữ; thêm test nội dung dài tối đa |

## 2. Bảng quyết định

"A" là phương án đề xuất. **PO nghiệm thu ngày 2026-11-29, các phương án A đang áp dụng đã chốt.** Trạng thái lúc triển khai, giữ để truy vết: PO gửi UI-03 kèm chỉ thị tiếp tục đến khi sẵn sàng nghiệm thu và chỉ hỏi khi có quyết định quan trọng chưa xác định. Claude **áp dụng A cho ML-Q01…Q05, Q07 và ML-D1…D6**; đây **không phải phê duyệt riêng của PO**, PO xác nhận hoặc đổi khi nghiệm thu. Lý do coi là đủ xác định: Q01 là đề xuất mặc định của PO; Q02 giữ nguyên tắc bất biến sẵn có; Q03, Q04 theo đúng yêu cầu và ưu tiên PO đã nêu; Q05 do yêu cầu giao phân tích; Q07 theo chỉ thị bảo toàn thay đổi. Task này không áp V98 vào database bền nào. **ML-Q06 đã đóng (phương án B: PO khởi động lại PMS, [05 mục 5.3](05-tasks-and-readiness.md#53-nghiệm-thu-trên-localhost-2026-11-29-thay-bản-demo-giả-lập)).** Trước đó: M4 đã chạy bằng test tích hợp tạm với database dùng một lần ([04 mục 4.3](04-test-plan.md#43-tích-hợp-m4-pms-thật--website-bản-build)); nghiệm thu tay trên PMS thật vẫn cần PO chọn A hoặc B.

| ID | Câu hỏi | Đề xuất (A) | Phương án khác |
| --- | --- | --- | --- |
| **ML-Q01** | Ngôn ngữ gốc và fallback ([01 mục 6](01-business-spec.md#6-ngôn-ngữ-và-fallback-đề-xuất-ml-q01)) | Nội dung hiện có = tiếng Việt. Thiếu EN: dùng bản gốc **theo từng trường** (điểm nổi bật theo từng mục). Chính sách pháp lý: hiện bản gốc **kèm thông báo** chưa có bản tiếng Anh | B: trang pháp lý EN không hiện chữ, chỉ báo và dẫn sang bản VI · C: điểm nổi bật thiếu một mục thì cả dải dùng tiếng Việt |
| **ML-Q02** | Bản tiếng Anh của chính sách hủy | **Thuộc revision**, nhập khi tạo, bất biến. Bản đang áp dụng (v2) muốn có tiếng Anh: "Điền từ bản đang áp dụng" → thêm EN → Lưu → Kích hoạt. Văn bản khách đã chấp nhận không bao giờ đổi. Quote đang mở nhận `POLICY_CHANGED` như mọi lần đổi revision | B: bảng bản dịch riêng, thêm **một lần** vào revision có sẵn, không cần revision mới; đơn giản cho khách sạn nhưng đặt phòng cũ có thể thấy bản dịch mà khách chưa đọc lúc chấp nhận |
| **ML-Q03** | Tên loại phòng | Thêm **tên website VI và EN**, tùy chọn; trống thì dùng tên PMS. Tên nội bộ không đổi | B: chỉ thêm tên EN; website VI luôn dùng tên PMS |
| **ML-Q04** | Bố cục nhập liệu Admin ([mockup](02-technical-design.md#4-giao-diện-pms-admin-ml-q04)) | **Một bộ chuyển Tiếng Việt / English** cho mỗi trang hoặc nhóm, có "Thiếu N" | B: hai cột VI và EN cạnh nhau · C: tab riêng ở từng card |
| **ML-Q05** | API và phạm vi trường ([03](03-api-integration.md)) | **`?locale=vi\|en`**, không tham số giữ nguyên hợp đồng cũ. **Hoãn**: locale cho quote, kết quả, Manage Booking (FE-06…08); chính sách cọc (FE-07, PAY-F1); alt text ảnh phòng (backlog) | B: trả cả hai ngôn ngữ một phản hồi · C: A nhưng làm thêm alt text ảnh phòng trong task này |
| **ML-Q06** | Môi trường tích hợp M4 | Chạy **PMS thứ hai ở `:8081`** trên **bản sao** database cục bộ, website thử ở cổng riêng. Không đụng PMS đang chạy và dữ liệu hiện có; PO nghiệm thu trên bản này | B: PO tự khởi động lại PMS của mình sau M2 (V98 áp vào database cục bộ, không đảo được) |
| **ML-Q07** | Thay đổi chưa commit của task trước | **PO commit trước M1**: GOV-04 ở `hotel`; GN và FE-05 M0 ở website | B: cho làm tiếp trên cây hiện tại; diff trộn, PO tự tách khi commit |
| ML-D1 | Giới hạn nhập | Eyebrow 50 ký tự một dòng; Slogan 60 ký tự, tối đa 2 dòng; tên tiện ích 40, mô tả 80 | PO cho số khác |
| ML-D2 | Phông Slogan | **Oooh Baby** (OFL, đủ dấu Việt, giống mockup nhất; [trang so sánh](02-technical-design.md#7-tệp-xem-trước-tạm)) | Dancing Script · Birthstone |
| ML-D3 | Vị trí Hero | **Giữ ADR 022**: eyebrow thấp hơn mockup khoảng 24 px; chiều cao banner không đổi với nội dung ngắn, tăng khi nội dung dài | Theo đúng vị trí mockup, nới quy tắc 80 px (đụng vùng chuyển của lớp tối PO yêu cầu giữ) |

| ML-D4 | Số tiện ích cấu hình | Tối đa 12; trang chủ hiện 6 | Tối đa 6 |
| ML-D5 | Danh sách icon | 20 khóa ở [02 mục 3.3](02-technical-design.md#33-tiện-ích-khách-sạn-ui-03) | PO thêm hoặc bớt |
| ML-D6 | About khi không có tiện ích | Khối chữ giữ vị trí trái, phần phải để nền | Khối chữ rộng ra cả hai cột |

## 3. Backlog đề xuất

| ID | Việc |
| --- | --- |
| ML-B1 | Alt text ảnh phòng theo ngôn ngữ |
| ML-B2 | Chính sách cọc theo ngôn ngữ |
| ML-B3 | Màn xem trước website có bảo vệ (PO-5 của FE-02) |
| ML-B4 | Locale cho quote, kết quả, Manage Booking và tên phòng trong đặt phòng |
