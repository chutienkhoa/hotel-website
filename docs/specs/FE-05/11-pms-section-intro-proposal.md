# B5-9 — Khách sạn tự sửa phần mở đầu Thư viện ảnh và khối đặc trưng trang Giới thiệu

**Ngày:** 2026-12-01 · **Trạng thái:** **backlog**. PO đã chốt phương án ngày 2026-12-01 ("Public Pages UI/UX Enhancement – Final Handover"); thực hiện bằng task riêng gồm PMS và website, **sau FE-07**. Chưa triển khai, chưa sửa repo PMS, chưa tạo Issue.

## 1. Hiện trạng

Eyebrow, tiêu đề và mô tả của hai khối đang là chữ giao diện của website (`messages/`, khóa `gallery.*` và `about.features.*`). PMS không quản lý được.

| Nguồn PMS | Có gì | Dùng lại cho hai khối này |
| --- | --- | --- |
| `gallery` (`include=gallery`) | `categories`, `images` | không có trường chữ mở đầu |
| `about` (`include=about`) | `story`, `features`, `hospitality` | không có trường cho phần mở đầu của khối đặc trưng |
| `content` | khẩu hiệu, giới thiệu ngắn, Hero Eyebrow, Slogan… | đã dùng ở trang chủ hoặc banner; mượn sẽ đổi cả nơi đó |

Cần đổi hợp đồng API và mở rộng PMS Admin. **Không cần migration database.** Dùng lại được: Lưu nháp, Bỏ thay đổi, Xuất bản; hai cột JSONB `gallery`, `about_page`; `include` sẵn có (không thêm lời gọi); quy tắc VI/EN và `fallbackFields`.

## 2. Quyết định của PO (2026-12-01)

| # | Quyết định |
| --- | --- |
| D1 | Mở task riêng, gồm cả PMS và website; ưu tiên hoàn thành FE-07 trước |
| D2 | Tiếng Anh chưa nhập thì lấy tiếng Việt theo quy tắc hiện có |
| D3 | Chữ nhập từ PMS hiển thị nguyên văn; không tự chèn tên khách sạn |
| D4 | PMS không cung cấp giá trị thì giữ nội dung mặc định hiện tại |
| D5 | Ghi nhận rủi ro thứ tự phát hành, tương thích ngược và hoàn tác ([mục 5](#5-rủi-ro-đã-ghi-nhận)) |

## 3. Phạm vi task

Thêm một khối tùy chọn vào mỗi tài liệu: `gallery.intro` và `about.featuresIntro`, cùng dạng `{ eyebrow, title, description }`, VI và EN. Giới hạn đề xuất: 60, 80, 200 ký tự. Mỗi trường độc lập: trường nào không có giá trị thì website dùng chữ mặc định của trường đó.

| Phần | Thay đổi |
| --- | --- |
| Database | không migration: ràng buộc `CHECK` của V101, V102 cho phép khóa mới |
| Hợp đồng (repo website giữ bản gốc) | `common.schema.json`: `publishedGallery`, `publishedAbout` (đang `additionalProperties: false`) và mẫu `localization.fallbackFields`; fixture, negative control, README; kiểu sinh tự động |
| Repo PMS (`develop-v2`) | `WebsiteGallery`, `WebsiteAbout` và nơi dựng hai kiểu này; `WebsiteSettingsRules`; form, `WebsiteContentService`, `WebsiteSettingsPageController`; `PublicWebsiteContentMapper` và DTO công khai; thẻ `gallery.html`, `about.html`; `messages*.properties`; test; bản sao hợp đồng và `PROVENANCE.sha256` |
| Repo website | view model và loader của hai trang; `GalleryView`, `FeatureColumns`; PMS giả lập; test |
| Giao diện website | không đổi |

Ngoài phạm vi: bố cục, typography, ảnh, `include` mới, nội dung các khối khác.

## 4. Tiêu chí nghiệm thu đề xuất

| ID | Tiêu chí |
| --- | --- |
| AC-B59-1 | Nhân viên nhập VI, EN trong Website Settings; website chỉ đổi sau Xuất bản |
| AC-B59-2 | Không có giá trị: hai trang hiển thị đúng chữ mặc định hiện tại |
| AC-B59-3 | Có VI, không có EN: trang EN hiện chữ Việt, đánh dấu ngôn ngữ theo `fallbackFields` |
| AC-B59-4 | Chữ PMS hiển thị nguyên văn, không chèn tên khách sạn |
| AC-B59-5 | Website mới chạy với PMS cũ không đổi hành vi |
| AC-B59-6 | Phương án hoàn tác đã được thử trước khi nhập nội dung mới trên môi trường thật |

## 5. Rủi ro đã ghi nhận

| Rủi ro | Nội dung | Xử lý bắt buộc trong task |
| --- | --- | --- |
| Thứ tự phát hành | Website bản hiện tại từ chối trường lạ: PMS công bố khối mới trước thì Thư viện ảnh và Giới thiệu báo gián đoạn | Phát hành **website trước, PMS sau** |
| Tương thích ngược | Website mới phải nhận cả phản hồi không có khối mới | Khối tùy chọn trong schema; test với phản hồi của PMS cũ |
| Hoàn tác website | Sau khi nội dung mới đã công bố, website bản cũ lại từ chối phản hồi | Hoàn tác website thì phải xử lý phía PMS trước |
| Hoàn tác PMS | Bản cũ nhiều khả năng không đọc được JSON đã có khóa mới (**chưa kiểm**), trong khi bản xuất bản không sửa được | Kiểm khi thiết kế; có phương án và backup trước khi nhập nội dung mới |
