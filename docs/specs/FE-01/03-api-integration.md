# FE-01 — Ranh giới tích hợp API (M0)

**Ngày:** 2026-11-27 · **Trạng thái:** phần chuẩn bị ở mục 2 đã triển khai (xem [02 mục 11](02-technical-design.md#11-kết-quả-triển-khai-và-sai-khác-so-với-m0)); ranh giới FE-02 giữ nguyên. Quy ước nhãn và nguồn: [01](01-business-spec.md#quy-ước-nguồn-và-trạng-thái).

> **FE-01 không triển khai adapter PMS, Route Handler hay lời gọi PMS nào.** Toàn bộ điều đó thuộc **FE-02** (`hotel-website#3`) và các task sau. Tài liệu này chỉ chuẩn bị nền: ranh giới server-only, cấu hình cần có và những gì FE-02 phải nhận bàn giao. Không có API thứ hai nào được thêm.

## 1. Kiến trúc tích hợp đã duyệt (nhắc lại, không mở lại)

| Nội dung | Nguồn | Trạng thái |
| --- | --- | --- |
| Trình duyệt không gọi PMS. Next.js gọi PMS bằng client phía server | ADR 008, S06, S01 | ĐÃ DUYỆT |
| Xác thực service-to-service; không đưa thông tin xác thực hay API quản trị ra trình duyệt | ADR 008, S10 | ĐÃ DUYỆT |
| Server Component gọi adapter trực tiếp; thao tác từ trình duyệt đi qua Route Handler cùng origin, mỗi handler chỉ một thao tác, trả DTO công khai | S06, S07 | TÀI LIỆU ĐỀ XUẤT |
| PMS là nguồn sự thật về giá, tồn, chế độ, kết quả booking | ADR 003, S01 | ĐÃ DUYỆT |
| Chỉ dùng các operation của hợp đồng công khai; không dùng route quản trị của PMS | S06 | TÀI LIỆU ĐỀ XUẤT |
| Dữ liệu giao dịch `no-store` | S01, S06 | ĐÃ DUYỆT |

Cơ chế xác thực cụ thể (từ hợp đồng PMS và BE-22, S15): header `X-PMS-Service-Key`; khóa khác nhau theo môi trường; PMS không có CORS cho chuỗi công khai (chỉ server Next.js gọi); sai khóa nhận `401 UNAUTHENTICATED`.

## 2. Những gì FE-01 làm cho ranh giới này

| Hạng mục | Mô tả | Nguồn |
| --- | --- | --- |
| Thùng chứa cấu hình server-only | `src/lib/config/server.ts` có `import 'server-only'`; là nơi duy nhất đọc `PMS_ORIGIN` và `PMS_PUBLIC_SERVICE_KEY` | ĐỀ XUẤT M0 (02 mục 7, 8) |
| Kiểm tra cấu hình lúc khởi động | Sai hay thiếu thì server không phục vụ; lỗi nêu tên biến, không nêu giá trị | ĐỀ XUẤT M0 |
| Kiểm chứng ranh giới bằng build | Test âm: import module cấu hình từ Client Component làm build thất bại | ĐỀ XUẤT M0 (AC-5) |
| Kiểm chứng không rò bí mật | Bản build production không chứa giá trị bí mật mẫu trong HTML, `.next/static` hay response | ĐỀ XUẤT M0 (AC-6) |
| Quy tắc chặn `process.env` rải rác | ESLint chỉ cho phép đọc ở module cấu hình và tệp cấu hình công cụ | ĐỀ XUẤT M0 |

FE-01 **không** có: HTTP client, `fetch` tới PMS, timeout, ánh xạ lỗi, schema response, fixture, mock server, Route Handler, thư mục `lib/pms/`.

## 3. Yêu cầu cấu hình cho tích hợp (đã chuẩn bị, FE-02 sử dụng)

| Biến | Vai trò trong tích hợp | Ghi chú |
| --- | --- | --- |
| `PMS_ORIGIN` | Origin cố định của PMS; FE-02 ghép với đường dẫn hợp đồng | Đường dẫn gốc `/api/public/v1` là **hằng số của hợp đồng** (S06, hợp đồng PMS mục 1), không phải biến môi trường (ĐỀ XUẤT M0) |
| `PMS_PUBLIC_SERVICE_KEY` | Giá trị header `X-PMS-Service-Key` | Tên trùng tên bên PMS (S15). Quy tắc khóa phản chiếu quy tắc PMS để lệch cấu hình lộ ra ngay lúc khởi động. PMS lưu băm, chỉ so sánh; website là bên giữ giá trị gốc |
| `CANONICAL_ORIGIN`, `ALLOWED_HOSTS` | Không dùng để gọi PMS. Chỉ dùng để dựng URL tuyệt đối và đối chiếu Host (FE-04, FE-09) | S10: "Host từ request chỉ dùng để đối chiếu allowlist, không chọn khách sạn hoặc PMS upstream" |

Bảng đầy đủ, định dạng và quy tắc: [02 mục 7](02-technical-design.md#7-cấu-hình-môi-trường). Tên biến là ĐỀ XUẤT M0 vì S08 xác nhận chưa có tên biến nào được duyệt.

Chưa quyết ở FE-01 (thuộc FE-02 hay FE-09): timeout và số lần thử lại của lời gọi PMS; giới hạn kích thước body ở Route Handler; chuyển tiếp IP khách tới PMS. Chuỗi website → Caddy → PMS cho địa chỉ khách còn là mục **OPS-2 chưa xác minh** của BE-22, PO đã hoãn tới FE-09 và FE-11 (S15, `BE-22/06-gaps-and-deferred-work.md`). FE-01 không giải quyết mục đó.

## 4. Bàn giao cho FE-02: hợp đồng và sai lệch đã biết

Hợp đồng canonical nằm ở `docs/development/contracts/public-api-v1/` (chủ sở hữu: GOV-04, `hotel-system#126`, vẫn OPEN). FE-01 **không sửa** hợp đồng và **giữ nguyên** các thay đổi BE-19 chưa commit trong cây làm việc (P).

| ID | Sai lệch (S03 mục 6) | Tác động lên FE-01 | Điều kiện |
| --- | --- | --- | --- |
| D-01 | Hợp đồng canonical thiếu các trường đặt cọc của BE-17 trong quote và submit: `quote.deposit`, `acceptedDepositPolicyRevision`, lỗi `DEPOSIT_POLICY_CHANGED`, `deposit` trong kết quả đặt phòng. PMS đã triển khai chúng | **Không chặn FE-01** (P) | Phải được xử lý **trước khi nghiệm thu FE-02**. Đặt cọc thuộc phạm vi V2A (P, R-28) |
| D-06 | `website-content` (`GET /website-content`, `/website-content/preview`) chưa có schema và fixture trong hợp đồng canonical. Endpoint đã triển khai (BE-05) | **Không chặn FE-01** (P) | Phải được xử lý trước khi nghiệm thu FE-02 |

Hai việc trên thuộc chủ sở hữu hợp đồng (GOV-04) và cần quyết định của PO. FE-01 chỉ ghi lại.

Điểm cần FE-02 xem lại khi nhận nền tảng này (ghi để không mất, không phải quyết định):

- Lựa chọn Zod hay `ajv` cho schema response: xem [02 mục 3.1](02-technical-design.md) và [06 Q-07](06-reconciliation-and-open-questions.md).
- Phong bì lỗi của PMS chứa `message` tiếng Việt; i18n nên ánh xạ theo `code` ([02 mục 9](02-technical-design.md#9-i18n-khuyến-nghị-cho-po-chưa-duyệt)).
- Cache: nội dung công bố cache có điều kiện bằng `ETag`; còn tồn, quote, submit, reconcile, manage dùng `no-store` (S06, hợp đồng mục 3.3). Nhớ rằng `cacheComponents` **không bật** ở FE-01 (TD-5); bật nó đổi mô hình cache của Next.js và cần ADR riêng.
- Ảnh phòng đi qua Route Handler cùng origin và `images.localPatterns` có `search` do Next.js 16 yêu cầu (FE-05).
- `NEXT_PUBLIC_*` được inline lúc build; mọi cấu hình theo môi trường phải đọc phía server lúc chạy.

## 5. Không phạm vi

Xác nhận sau triển khai: repo **không có** `lib/pms/`, `fetch` tới PMS, Route Handler, fixture hay mock server; hợp đồng canonical và các thay đổi BE-19 chưa commit không bị sửa.

Không tạo bản sao hợp đồng trong mã, không tạo fixture, không dựng mock server, không gọi PMS test, không thêm lớp trung gian cho một "API thứ hai". Mọi điều trên là FE-02.
