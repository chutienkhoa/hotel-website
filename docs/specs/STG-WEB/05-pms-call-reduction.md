# STG-WEB-BUG-03 — Giảm lời gọi PMS và xử lý giới hạn tần suất

**Ngày:** 2026-12-02 · **Mức:** Major, ưu tiên cao · **Trạng thái:** PO đã **chấp nhận implementation** (2026-12-02); **chờ nghiệm thu STAGING**. Chưa commit, chưa deploy; PO kiểm LOCAL và phê duyệt trước.

## 1. Hiện tượng

Trên STAGING, sau khi chuyển trang, đổi ngôn ngữ và bấm nhiều lần, website hiện "Website tạm thời gián đoạn". Log website: `getSiteConfig` `pms-error:RATE_LIMITED` (429); log PMS: `PUBLIC_API_RATE_LIMITED scope=CLIENT`; 5 lỗi 429 có request ID khớp hai phía trong 00:28:20–00:28:27 UTC ngày 2026-12-02. Container khỏe (RAM 316 MiB trên 768 MiB, không OOM, không restart): không phải thiếu tài nguyên.

## 2. Nguyên nhân

### Đã xác nhận (đo trên bản build production local, PMS mock, một địa chỉ khách)

| # | Nguyên nhân | Bằng chứng |
| --- | --- | --- |
| C1 | **Mỗi lần dựng trang đều hỏi PMS.** Thiết kế PO-4 hỏi lại có điều kiện (`If-None-Match`) ở *mỗi* lần đọc, không TTL. PMS trả `304` nhưng vẫn tính vào giới hạn 60 lời gọi/phút cho mỗi khách ([FE-02/03](../FE-02/03-api-integration.md)). Đây là lý do log toàn `304` mà vẫn bị 429 | `src/lib/pms/etag-store.ts` cũ: "Không TTL: mỗi lần đọc đều hỏi PMS". Log mock có `if-none-match` ở mọi lời gọi lặp |
| C2 | **Mỗi trang gọi lại cấu hình.** Layout không dựng lại khi chuyển trang client-side nên mỗi trang tự gọi `loadSite()` (1 lời gọi `site-config`) cộng nội dung trang | Số lời gọi mỗi lần xem trang: trang chủ 6, `/rooms` 5, thư viện ảnh 2, giới thiệu 2 |
| C3 | **N+1 loại phòng.** Danh sách loại phòng của PMS không có `description` và `amenities` nên mỗi thẻ phòng gọi thêm chi tiết: trang chủ 3, `/rooms` 3 (bằng số phòng) | Schema `room-type-list-localized` không có hai trường đó nên website không bỏ được N+1 nếu không đổi hợp đồng PMS (mục 7) |
| C4 | **429 làm cả website gián đoạn.** `getSiteConfig` lỗi (kể cả 429) ⇒ `loadSite()` trả `unavailable` ⇒ không dựng được vỏ trang; PO-4 cấm bản cũ | `load-site.ts` cũ |
| C5 | Hệ quả của C1–C3: 22 lượt xem trang trong ~30 giây (Home → Rooms → Gallery → About → Home, hai lần, rồi VI/EN liên tục) tốn **93 lời gọi PMS**. Một khách chạm 60/phút sau chừng 10–12 lượt xem | Bảng ở mục 5 |

### Đã loại trừ

| Giả thuyết | Kết quả |
| --- | --- |
| Link tải trước (prefetch) và RSC tạo lời gọi dư | **0 request tải trước** trong cả phiên đo; `Link` của `src/i18n/navigation.ts` mặc định `prefetch={false}`, bộ đổi ngôn ngữ cũng `prefetch={false}`. Mỗi lần chuyển trang client-side đúng một lượt dựng phía server |
| Gọi trùng giữa layout, page, metadata, component | Không: `cache()` của React gộp lời gọi giống nhau trong một lần render; số đo đúng bằng số tài nguyên khác nhau của trang (không có tài nguyên nào bị gọi hai lần trong một render) |
| Website không chuyển địa chỉ khách | Local: header `X-Forwarded-For` tới PMS đúng địa chỉ khách đã gửi qua `x-client-ip` (mọi lời gọi đo) |

### Giả thuyết chưa xác nhận (cần log phía PMS hoặc VPS)

| Giả thuyết | Cần kiểm |
| --- | --- |
| Trên STAGING PMS đếm theo địa chỉ proxy thay vì địa chỉ khách (nếu `TRUSTED_CLIENT_IP_HEADER` hoặc `LOGIN_THROTTLE_TRUSTED_PROXIES` lệch) nên mọi khách chung một bộ đếm | Giá trị khóa khách trong log `PUBLIC_API_RATE_LIMITED` (PMS agent), và có dòng `client_ip_unavailable` trong log website hay không |
| Ảnh phòng (qua `/_next/image`, không kèm địa chỉ khách) tốn thêm hạn mức | Không đo ở đây; ảnh có hạn mức riêng 300/phút ([contract README](../../development/contracts/public-api-v1/README.md)) |

## 3. Chiến lược bộ nhớ

Nội dung công bố (cấu hình, nội dung website, danh sách loại phòng, chi tiết loại phòng; theo ngôn ngữ) qua một bộ nhớ trong tiến trình ([`etag-store.ts`](../../../src/lib/pms/etag-store.ts)). Không Redis, không hạ tầng mới.

| Thành phần | Quy tắc |
| --- | --- |
| Khóa | `operation:locale:segment`: slug của loại phòng và tham số `include` của nội dung nằm trong khóa; `vi` và `en` không bao giờ nhận thân của nhau |
| Còn tươi | **60 giây** từ lần PMS xác nhận gần nhất (`PMS_CONTENT_CACHE_TTL_SECONDS`, mặc định 60, 0 đến 600, 0 là tắt): trả bản lưu, **không gọi PMS** |
| Hết hạn | Hỏi lại có điều kiện bằng `ETag`. `304` gia hạn 60 giây; `200` thay bản lưu |
| Gộp đồng thời | Request đồng thời cùng tài nguyên dùng chung một lời gọi (mỗi người nhận bản sao riêng). Lời gọi có `signal` hủy riêng hoặc `bypassCache` không dùng chung |
| `429` | Ghi nhớ thời gian chờ **theo địa chỉ khách** (`Retry-After`, mặc định 60 giây, tối đa 5 phút) và **không hỏi lại** tới hết thời gian đó; còn bản lưu trong **5 phút sau khi hết hạn** thì trả bản cũ (log `pms_content_stale_served`, không chứa dữ liệu khách); quá 5 phút hoặc không có bản lưu thì trả lỗi |
| Lỗi khác | 500, mất kết nối, timeout, phản hồi sai schema: vẫn trả lỗi, **không** trả bản cũ (chỉ `429` được coi là tạm thời an toàn để phục vụ bản cũ) |
| `NOT_FOUND` | Bỏ bản lưu: nội dung đã gỡ không được phục vụ tiếp |
| Giao dịch | **Không** đi qua bộ nhớ: tìm phòng, báo giá, gửi và trạng thái đặt phòng, quản lý đặt phòng, thông tin khách, cọc, ảnh. Chữ chính sách hủy tiếng Anh trong báo giá đọc với `bypassCache` (luôn do PMS xác nhận, không bản cũ) |

Giới hạn tối đa của website với PMS nhờ bộ nhớ: mỗi tài nguyên tối đa 1 lời gọi/60 giây cho cả instance (khoảng 20 đến 30 tài nguyên tùy số phòng) thay vì mỗi lượt xem trang.

**Hệ quả cần PO biết:** chỉnh sửa trong PMS Admin hiện trên website chậm tối đa 60 giây. `bookingEnabled` và chế độ đặt phòng hiển thị theo bản này (tối đa 60 giây, hoặc 6 phút khi PMS đang giới hạn tần suất); chúng chỉ quyết định cách trình bày, mọi thao tác tìm phòng, báo giá, gửi vẫn do PMS kiểm và từ chối nếu đóng. Thay đổi này **thay một phần quyết định PO-4** (không TTL, không bản cũ) theo chỉ thị của PO; các nơi tài liệu liên quan đã đánh dấu.

## 4. Thay đổi mã

| Tệp | Thay đổi |
| --- | --- |
| [`src/lib/pms/etag-store.ts`](../../../src/lib/pms/etag-store.ts) | Viết lại: tươi 60 giây, gộp đồng thời, `429` và bản cũ có giới hạn |
| [`src/lib/pms/operations/published.ts`](../../../src/lib/pms/operations/published.ts) | Truyền địa chỉ khách, `bypassCache` và việc dùng chung lời gọi |
| [`src/lib/pms/result.ts`](../../../src/lib/pms/result.ts) | `PmsRequestContext.bypassCache` |
| [`src/features/booking/quote.ts`](../../../src/features/booking/quote.ts) | Chữ chính sách hủy khi báo giá: `bypassCache` |
| [`src/lib/config/schema.ts`](../../../src/lib/config/schema.ts), [`.env.example`](../../../.env.example), [biến môi trường](../../development/environment-variables.md) | Biến tùy chọn `PMS_CONTENT_CACHE_TTL_SECONDS` (mặc định 60; không cần đổi `compose.yaml`) |
| [`e2e/support/env.ts`](../../../e2e/support/env.ts) | E2E đặt `0` để mỗi ca thấy ngay dữ liệu mock vừa đổi |
| Tài liệu | PO-4 trong FE-02, kiến trúc client, mục này |

Không đổi: Caddy, PMS, `compose.yaml`, idempotency, khôi phục đặt phòng, hủy, giới hạn tần suất của PMS (không tăng hay tắt).

## 5. Số lời gọi PMS, trước và sau

Bản build production (standalone, `NODE_ENV=production`), mock PMS, một khách, Chromium, đi bằng chuột trên liên kết thật: tải trang chủ, rồi `Rooms → Gallery → About → Home` hai lần, chuyển sang EN, `Rooms → Gallery → About → Home`, rồi VI/EN xen kẽ 3 vòng. Không tải trước, 1 lần tải tài liệu.

| Bước | Trước | Sau |
| --- | --- | --- |
| Tải trang chủ (nguội) | 6 | 6 |
| 8 lần chuyển trang vi | 5+2+2+6+5+2+2+6 = 30 | 1 (lần đầu vào About) |
| Sang EN (trang chủ) | 6 | 6 |
| 4 lần chuyển trang en | 5+2+2+6 = 15 | 1 (lần đầu vào About en) |
| 6 lần đổi VI/EN | 36 | 0 |
| **Tổng (22 lượt xem trang)** | **93** | **14** |

14 lời gọi còn lại là lần nạp đầu của mỗi tài nguyên (vi: 7, en: 7). Lượt xem thứ hai trở đi trong 60 giây: 0 lời gọi.

Kịch bản `429` (TTL đặt 3 giây để quan sát được; PMS giả trả `429` `Retry-After: 2` cho mọi đọc công bố):

| Tình huống | Kết quả |
| --- | --- |
| Có bản lưu, hết hạn, PMS trả 429, bấm `Rooms` | Trang vẫn dựng đủ vỏ và danh sách phòng; **1** lời gọi (bị 429), 0 lời gọi tiếp theo trong 6 lượt chuyển trang; sau `Retry-After` thử lại đúng 1 lần |
| Máy chủ nguội (chưa có bản lưu), PMS trả 429 | Hiện "Website tạm thời gián đoạn" (chưa có gì để dựng vỏ); 1 lời gọi, 4 lần tải lại tiếp theo: 0 lời gọi; PMS hồi phục thì trang lên lại |

## 6. Kiểm tra

Chỉ các phần liên quan; không chạy toàn bộ.

| Phạm vi | Kết quả |
| --- | --- |
| Test đơn vị mới [`content-cache.test.ts`](../../../src/lib/pms/content-cache.test.ts): TTL, hết hạn và `304`, nội dung PMS đổi sau khi hết hạn, khóa vi/en/slug/include, gộp đồng thời (và cách ly bản sao), `429` có và không có bản lưu, `Retry-After` và mặc định 60 giây, bản cũ quá 5 phút, chờ theo từng khách, lỗi khác không trả bản cũ, `bypassCache`, cấu hình 0 và 120 giây, log không có dữ liệu khách, tìm phòng và báo giá không đi qua bộ nhớ | 25/25 |
| `src/lib`, loader `website-config`, `home`, `rooms`, `content`, `booking`, `manage-booking`, `src/app` | 51 tệp, 1899 test đạt |
| `typecheck`, `lint`, `prettier` | Đạt |
| E2E Chromium trên bản build production (mock PMS, TTL 0): điều hướng, chuyển trang, trang chủ, phòng, thư viện ảnh, đặt phòng, thông tin khách, kết quả, nội dung, vỏ trang | **398/398** đạt (9,9 phút, bản sao cô lập, build mới) |

Chưa kiểm: STAGING (không stress test, không SSH), PMS thật, tải lại sau khi PMS hồi phục trên VPS.

## 7. Backlog cho PMS agent (không sửa repo PMS)

PO ghi nhận ngày 2026-12-02. PMS-R2 được xử lý riêng bởi PMS agent.

| # | Ưu tiên | Việc | Lý do |
| --- | --- | --- | --- |
| PMS-R1 | Chưa phân | Đưa `description` (và `amenities` nếu thẻ phòng cần) vào `GET /room-types` hoặc cung cấp đọc theo lô | Bỏ N+1: trang chủ và `/rooms` còn gọi một chi tiết cho mỗi phòng (chỉ 1 lần mỗi 60 giây nhờ bộ nhớ) |
| PMS-R2 | **High** | Cho biết giá trị khóa khách trong log `PUBLIC_API_RATE_LIMITED scope=CLIENT` trên STAGING | Loại trừ giả thuyết "mọi khách chung một bộ đếm" (mục 2) |
| PMS-R3 | Chưa phân | Xác nhận `429` luôn kèm `Retry-After`; xác nhận `304` của đọc công bố có nên tính vào hạn mức khách | Website tôn trọng `Retry-After` và có mặc định 60 giây khi thiếu; việc `304` có tính hay không là quyết định của PMS, website không đòi tăng hạn mức |

## 8. Quyết định của PO (2026-12-02, đã chấp nhận)

Thay PO-4; bộ nhớ nội dung trong tiến trình, TTL mặc định 60 giây; khóa theo ngôn ngữ và tham số; gộp request đồng thời; hỏi lại bằng `ETag` sau TTL; tôn trọng `Retry-After`; bản cũ tối đa 5 phút sau TTL **chỉ khi HTTP 429** (không mở rộng sang 500, lỗi mạng, lỗi schema); chấp nhận độ trễ hiển thị `bookingEnabled` với điều kiện PMS luôn kiểm quy tắc đặt phòng; không cache giao dịch; không Redis; không đổi giới hạn tần suất của PMS. Kết quả 93 xuống 14 lời gọi được chấp nhận. Ba ý dưới đây là bản gốc của đề xuất:

1. **TTL 60 giây và bản cũ tối đa 5 phút khi `429`** là giá trị đề xuất ban đầu của PO; chỉnh được bằng `PMS_CONTENT_CACHE_TTL_SECONDS` (chỉ phần "còn tươi"; 5 phút cố định trong mã).
2. **Chỉ `429` được phục vụ bản cũ.** 500, mất kết nối hay phản hồi sai vẫn hiện gián đoạn (giữ tinh thần PO-4). Mở rộng sang các lỗi tạm thời khác là quyết định riêng.
3. Máy chủ vừa khởi động lại mà PMS đang giới hạn tần suất thì vẫn hiện "gián đoạn" (chưa có bản lưu): nhu cầu giữ bản lưu qua lần khởi động lại cần hạ tầng lưu trữ, ngoài phạm vi.

## 9. Lỗi test chưa giải quyết (ghi nhận, ngoài phạm vi BUG-03)

`src/templates/theme.test.ts` ("mã màu chỉ nằm trong theme.css; component và trang dùng tên ngữ nghĩa") thất bại: bộ quét báo `src/templates/modern-tropical/editorial.ts`. Tệp này không thuộc thay đổi của BUG-03 (không có thay đổi chưa commit). **Chưa kiểm chứng trên `HEAD`, nên chưa kết luận đây là lỗi có từ trước.** Trạng thái: **known unresolved test failure**, chưa có người xử lý.

