# FE-09: nội dung chờ PO đưa lên GitHub

**Ngày:** 2026-12-07 · **Trạng thái:** bản nháp. Chưa tạo, sửa hay đóng Issue nào. Phần dưới mỗi tiêu đề viết để dán thẳng vào GitHub.

---

## A. Bình luận cho `hotel-website#12` (FE-11): nhận phần WEB-10 còn lại từ FE-09

**Đề xuất chuyển từ `hotel-website#10`.** Phần WEB-10 chưa đạt được chuyển nguyên vẹn sang FE-11. Đây vẫn là điều kiện trước khi mở đặt phòng công khai; không mục nào được miễn.

Nguồn yêu cầu: `docs/requirements/acceptance-criteria.md` (WEB-10), `docs/security/README.md` (mục "Kiểm tra trước khi mở booking"), tiêu chí thứ hai của `#10`.

Kiểm trên STAGING hoặc môi trường đích bằng một lần gửi giả lập:

- [ ] **Header của response giao dịch:** dùng `no-store`; ghi lại header đã lọc.
- [ ] **Header an toàn và CSP:** có đủ trên môi trường đích.
- [ ] **URL:** không chứa dữ liệu khách hay token.
- [ ] **Sitemap:** không có route gửi, kết quả hay quản lý đặt phòng.
- [ ] **`noindex`:** trang kết quả có `noindex` do chính website đặt. Caddy của STAGING thêm `X-Robots-Tag` cho cả site, nên header đó không chứng minh được mục này.
- [ ] **Analytics:** không có request analytics hay session replay mang dữ liệu khách.
- [ ] **Log:** log website, access log và log lỗi của Caddy, dịch vụ giám sát (nếu có) không chứa dữ liệu khách, khóa dịch vụ, token.
- [ ] **Cache và CDN:** response giao dịch không bị cache; nếu có CDN thì kiểm CDN tôn trọng `no-store`.
- [ ] **HTML, response API, bundle:** không có bí mật; dữ liệu khách chỉ ở đúng ranh giới.
- [ ] **Bản ghi:** nêu revision, môi trường, lệnh, header đã lọc và kết quả từng mục.

Đã có, không thay cho việc kiểm trên môi trường đích:

- Test tự động ở máy phát triển: `no-store`, `noindex`, sitemap không có `booking`, bí mật không lọt ra bundle và HTML.
- STAGING (FE-09 M5): access log của website không chứa chuỗi đánh dấu ở query, header, cookie, tài khoản, thân request.
- Mã nguồn không có thư viện analytics.

Hai việc STAGING khác của FE-09, kiểm cùng lượt:

- [ ] `Host` lạ bị từ chối và ảnh PMS qua `/_next/image` hiện đúng (FE9-2, STG-WEB-BUG-05).
- [ ] Access log của website xoay và xóa đúng hạn 14 ngày trên thực tế (FE9-13).

**Lưu ý trước khi gửi thử:** theo `docs/deployment/staging-runbook.md`, STAGING đang nối tài khoản nhận tiền và SePay LIVE. Một lần gửi đặt phòng ở đó cần PO cho phép, có cách xử lý dữ liệu thử và không chuyển tiền thật.

---

## B. Issue mới: Website CI Workflow

**Tiêu đề:** `[OPS] Website CI workflow: lint, typecheck, test và build tự động`

### Bối cảnh

Repo `hotel-website` chưa có workflow CI. Mọi kết quả lint, typecheck, test, build đến nay là lượt chạy tay trên máy phát triển. Liên quan: FE-10 (`#11`), checklist FE9-15.

### Phạm vi đề xuất

1. Chạy khi push lên `develop` và khi mở PR vào `main`.
2. Node theo `.nvmrc` (24.22.3), pnpm 12.23.0, `pnpm install --frozen-lockfile`.
3. Bước 1: `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm test`, `pnpm build`.
4. Bước 2: `pnpm test:boundary`, `pnpm test:pms-build`, `pnpm test:e2e` (PMS giả lập; Chromium, WebKit).

### Ngoài phạm vi

- Deploy và mọi thao tác trên VPS.
- `pnpm test:pms-live` (cần PMS thật).
- `scripts/deploy/test-deploy.sh` và `test-caddy-hardening.sh`: cần Docker; tệp sau còn đọc repo PMS.

### Cần xử lý trước hoặc trong khi làm

- `format:check` từng báo 8 tệp của mã PERF-1C (ghi nhận 2026-12-07, `docs/specs/WEB-FINAL/02`).
- `test:boundary` chưa chạy lại sau khi sửa `e2e/support/temp-project.mjs`.
- E2E chạy lâu và nhạy với tải máy; cần quyết chạy toàn bộ ở mỗi PR hay theo lịch.
- Xác định biến môi trường giả lập mà build và test cần; workflow không chứa bí mật thật.

### Quyết định của PO

CI có là cổng bắt buộc trước Commercial Release không; ngân sách phút chạy của GitHub Actions.

### Tiêu chí nghiệm thu

- [ ] Workflow chạy đúng sự kiện và đạt trên `develop`.
- [ ] Một lỗi lint, kiểu hoặc test làm workflow thất bại.
- [ ] Không dùng service key, khóa Turnstile thật hay thông tin truy cập VPS.
- [ ] Không gọi PMS, STAGING hay production.
- [ ] Tài liệu ghi cách chạy lại ở máy phát triển và phần nào không nằm trong CI.

---

## C. Issue mới: Caddy-to-Website Secret Header Protection

**Tiêu đề:** `[SEC] Header bí mật giữa Caddy và Website`

### Bối cảnh

Website tin địa chỉ khách do header `TRUSTED_CLIENT_IP_HEADER` mang tới (ADR 032). Hiện rào chắn là container không publish cổng và chỉ ở mạng `hotel-web`. Một container khác nối vào mạng đó có thể gọi thẳng website: đi vòng qua Basic Auth và tự đặt địa chỉ khách. Đây là phần còn lại của cổng G-2 (F9-PROXY); PO để trong backlog production ngày 2026-12-07.

### Phạm vi đề xuất

1. Caddy ghi đè một header bí mật ở mọi request chuyển tới website, bỏ giá trị khách gửi.
2. Website từ chối request thiếu hoặc sai giá trị, so sánh theo thời gian cố định, trả `no-store`.
3. Bí mật lấy từ cấu hình của môi trường, không nằm trong repo, log, bundle hay response. Có cách đổi khóa.

### Điểm phải xử lý trong thiết kế

| Điểm | Lý do |
| --- | --- |
| `/api/health` | `HEALTHCHECK` của Docker gọi HTTP/1.0 không có header nào |
| Lời gọi lại nội bộ của bộ tối ưu ảnh (`/media/*` không có `Host`) | Không mang header; bỏ sót sẽ lặp lại STG-WEB-BUG-05 |
| Smoke test của `deploy-production.sh` | Gọi `127.0.0.1` trong container, phải mang bí mật hoặc có ngoại lệ |
| Phạm vi `matcher` của `proxy.ts` | Hiện bỏ qua `/_next/*` và đường dẫn có dấu chấm, gồm `/sitemap.xml` (có gọi PMS kèm địa chỉ khách) |
| Cấp bí mật cho Caddy | Dùng biến môi trường thì phải tạo lại container Caddy (dùng chung với PMS), không chỉ `reload` |
| Hai repo | Cấu hình Caddy có bản ở cả `hotel-website` và `hotel-system`; `test-caddy-hardening.sh` đòi khớp |
| Thứ tự triển khai | Caddy gửi header trước, website mới bắt buộc; hoàn tác website trước |
| LOCAL | Chạy không có proxy phải dùng được; ngoài loopback thiếu bí mật thì quyết định có cho khởi động không |

### Ngoài phạm vi

Giới hạn tần suất phân tán, mTLS, đổi cấu trúc mạng, triển khai production.

### Tiêu chí nghiệm thu

- [ ] Gọi thẳng website từ container khác trên `hotel-web` không có hoặc sai bí mật bị từ chối.
- [ ] Giá trị khách gửi từ Internet bị Caddy ghi đè.
- [ ] Trang, API, ảnh qua `/_next/image`, `sitemap.xml`, health check và deploy vẫn chạy.
- [ ] Bí mật không xuất hiện trong log website, log Caddy, HTML hay bundle.
- [ ] Có kiểm thử tự động, kiểm trên bản standalone, kiểm trên STAGING và runbook đổi khóa, hoàn tác.
