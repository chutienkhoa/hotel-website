# FE-04 — API và dữ liệu PMS

**Ngày:** 2026-11-28 · **Trạng thái:** đã triển khai · [Đặc tả](01-business-spec.md) · Nguồn: [hợp đồng canonical](../../development/contracts/public-api-v1/README.md), [FE-02/03](../FE-02/03-api-integration.md), mã PMS `32091c75` (chỉ đọc)

**Không thêm operation, trường hay thay đổi backend.** Mọi lời gọi qua `@/lib/pms`, phía server.

## 1. Operation

| Operation | Adapter | Mỗi lượt render trang chủ | Bắt buộc |
| --- | --- | --- | --- |
| `GET /site-config` | `getSiteConfig` | 1 | Có |
| `GET /website-content` | `getWebsiteContent` | 1 (khử trùng giữa metadata và trang) | Có |
| `GET /room-types` | `listRoomTypes` | 1 | Không |
| `GET /room-types/{slug}` | `getRoomType` | 0–3 | Không |
| `GET /room-types/{slug}/images/{imageId}?variant=` | `getRoomTypeImage` | Qua route ảnh, khi cache chưa có | Không |

Không dùng preview, availability, quote, booking, manage. Hotel Gallery không đi qua API (ADR 020).

## 2. Ánh xạ trường

| Giao diện | Nguồn | Ràng buộc ở PMS | Khi thiếu |
| --- | --- | --- | --- |
| Lockup, title, `siteName` | `site-config.hotelName` | Đọc sống | Tạm gián đoạn |
| Mô tả hero, khẩu hiệu footer | `site-config.tagline` | ≤ 120; `""` | Ẩn |
| H1 | `website-content.content.heroTitle` | ≤ 80; bắt buộc để công bố (xem mục 7) | Sai schema ⇒ tạm gián đoạn |
| Giới thiệu, meta description | `…aboutText` | ≤ 600; `null` | Ẩn / dùng `tagline` |
| Điểm nổi bật | `…highlights[]` (4 mục đầu) | ≤ 6, mỗi mục ≤ 60 | Ẩn dải |
| Địa chỉ | `site-config.contact.address` | `""` | Ẩn |
| Chỉ đường | `…content.mapUrl` | `https` ≤ 500; `null` | Ẩn nút |
| Thẻ phòng | `room-types[].{slug,name,capacity,coverImage}` (3 đầu) | Thứ tự website | Rỗng ⇒ ẩn mục |
| Mô tả thẻ | `roomType.description` | `""` | Bỏ dòng |
| Alt, URL ảnh phòng | `coverImage.{altText,imageId,contentVersion}` | `contentVersion` của **ảnh** | Khung thay thế |

Website không dựa vào giới hạn độ dài của PMS để bảo đảm bố cục. Chưa dùng: `bookingMode`, `cancellationPolicy`, `heroCtaLabel`, `receptionHours`, `privacyText`, `termsText`, `displayDomain`, `roomTypeCode`, `amenities`, `gallery`, `width`, `height`.

## 3. Cache

Theo FE-02 PO-4: hỏi lại bằng `If-None-Match` mỗi lần, dùng thân đã lưu chỉ khi `304`, không TTL, không bản cũ. Ảnh: URL bất biến (hợp đồng 3.2).

## 4. Ma trận lỗi

"Lỗi" = `pms-error` khác `NOT_FOUND`, `transport`, `invalid-response`.

| Operation | Kết quả | Khách thấy | Chỉ mục |
| --- | --- | --- | --- |
| `site-config` | `NOT_FOUND` hoặc lỗi | Trang tạm gián đoạn, không dữ liệu khách sạn | `noindex` |
| `website-content` | `NOT_FOUND` hoặc lỗi | Vỏ giữ nguyên; tạm gián đoạn và "Thử lại" | `noindex` |
| `room-types` | Rỗng | Ẩn mục phòng | `index` |
| `room-types` | Lỗi | Tiêu đề mục và "Chưa tải được danh sách phòng" | `index` |
| `room-types/{slug}` | `NOT_FOUND` | Bỏ thẻ | `index` |
| `room-types/{slug}` | Lỗi | Thẻ không mô tả | `index` |
| Ảnh | Mọi lỗi | Khung thay thế cùng kích thước | — |

Không hiển thị `code`, `message`, `requestId`.

**Log (CL-1).** Khi phản hồi của PMS (hoặc body gửi đi) sai schema, bản ghi `pms_call` có thêm `invalidPaths`: JSON path của trường vi phạm, ví dụ `["/content/heroTitle"]`. Không ghi giá trị, thân phản hồi, tên thuộc tính lạ, tên tham số hay khóa dịch vụ. Validator dừng ở vi phạm đầu tiên nên thường chỉ có một đường dẫn; phán quyết và kết quả trả cho người gọi không đổi.

## 5. Ngân sách lời gọi và giới hạn tần suất

PMS giới hạn **60 lời gọi/phút cho mỗi địa chỉ khách** và **600/phút cho toàn website**; `304` vẫn tính. Website chưa chuyển tiếp IP khách (FE-09), nên mọi khách chung một bộ đếm 60/phút (OPS-2).

**Đo ngày 2026-11-28** (bản build production, mock trình diễn, Chromium, một lượt mở trang chủ rồi cuộn hết trang):

| Lời gọi | Số lượng |
| --- | --- |
| Render phía server (không trình duyệt) | ≤ 6; đo bằng E2E: 1 + 1 + 1 + 2 với fixture 2 phòng |
| Lượt mở bằng trình duyệt, cache ảnh đã có | **15**: `getSiteConfig` 10, `getWebsiteContent` 1, `listRoomTypes` 1, `getRoomType` 3 |
| Thêm khi cache ảnh chưa có | +1 cho mỗi ảnh và kích thước (3 ảnh ⇒ **18**) |

9 trong 10 lời gọi `getSiteConfig` do trình duyệt tải trước các liên kết của header và footer (không đổi ở FE-04).

**Cập nhật 2026-11-29 (FE-05, nhóm GN):** đã tắt tải trước ở mọi liên kết nội bộ. Đo lại cùng điều kiện (mock trình diễn, bản build production): mở `/` dùng 6 lời gọi, thêm 3 khi ảnh chưa cache (trước: 15 và 18). Bảng đầy đủ ở [FE-05/02 mục 11.9](../FE-05/02-technical-design.md#119-triển-khai-nhóm-gn-2026-11-29). Hệ quả dưới đây tính theo số cũ; với 6–9 lời gọi mỗi lượt mở trang chủ, bộ đếm chung 60/phút đủ khoảng 6–10 lượt mỗi phút nên **vẫn chặn phát hành**.

**Hệ quả:** với bộ đếm chung, khoảng **3–4 lượt mở trang mỗi phút** đã đủ nhận `429` và thấy tạm gián đoạn. **Chặn phát hành production**; cần đo trên PMS thật và xử lý trước phát hành (IP khách tin cậy, tải trước liên kết, hạn mức). Kể cả sau FE-09, 600/phút ứng với khoảng 40 lượt mở trang mỗi phút theo số đo trên.

## 6. Mock và dữ liệu kiểm thử

- Test dùng fixture canonical; ca thiếu, dài, lỗi dựng bằng kịch bản mock, không sửa fixture.
- Chế độ trình diễn (`MOCK_PMS_DEMO=1`, `e2e/support/mock-pms/demo-data.mjs`): 3 phòng tương đương M01, ảnh đã tạo, `bookingEnabled = false`, liên hệ giả. Được kiểm bằng schema canonical qua adapter thật; không vào bản build.

## 7. Kiểm tích hợp với PMS cục bộ (2026-11-28)

**Cách làm.** PMS chạy từ jar có sẵn (schema V97). Lần đầu trỏ vào cơ sở dữ liệu hiện có với phiên chỉ đọc: PMS không khởi động vì ghi một bản ghi khởi tạo `website_content` lúc chạy. Không ép ghi. Thay vào đó dựng Postgres tạm, để PMS tạo schema, rồi chép (chỉ đọc nguồn) các bảng nội dung công bố, cấu hình khách sạn, loại phòng, ảnh và chính sách hủy; **không chép bảng khách, đặt phòng hay tài khoản**; ảnh phòng trỏ vào bản sao tạm. Bộ đếm ghi của cơ sở dữ liệu hiện có không đổi (11 chèn, 0 sửa, 0 xóa trước và sau). Đã gỡ toàn bộ tài nguyên tạm.

| Kiểm | Kết quả |
| --- | --- |
| Dữ liệu nguyên trạng | **Trang chủ hiện tạm gián đoạn trong vỏ, `noindex`.** Bản công bố v1 (2026-11-14) có `heroTitle = null`, trái hợp đồng (adapter báo `invalid-response:schema`) |
| Sau khi thêm tiêu đề giả **chỉ ở bản sao tạm** | Trang chủ hiển thị đúng: 1 phòng, giới thiệu, địa chỉ; `index`; canonical đúng |
| `ETag` | `site-config`, `website-content`, `room-types`, chi tiết: `200` rồi `304` |
| Route ảnh | `200` `image/webp`, cache bất biến; kiểm lại `304`; trình tối ưu ảnh `200` |
| Rò rỉ | HTML không chứa khóa dịch vụ hay origin PMS |

**Việc cần làm ở dữ liệu thật:** nhân viên công bố lại nội dung website trong PMS Admin với tiêu đề trang chủ (quy tắc hiện hành của PMS đã bắt buộc). Bản công bố này có trước quy tắc đó; nên xem như mục kiểm tra dữ liệu trước phát hành (FE-11). Claude không sửa dữ liệu.

`pnpm test:pms-live` không chạy: bộ đó cần nhiều pha cấu hình và tạo báo giá, ngoài phạm vi FE-04.
