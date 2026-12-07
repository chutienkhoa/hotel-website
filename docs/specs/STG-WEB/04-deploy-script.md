# STG-WEB-03: script deploy

Ngày 2026-12-01, trên `develop` `bca9d35`. Không SSH vào VPS, không push GHCR, không deploy, không đổi DNS, không sửa repo PMS. **PO đã nghiệm thu implementation local** (2026-12-01); cùng lượt, quy tắc P4 được làm rõ và áp vào script (mục 5).

## 1. Thay đổi

| Tệp | Nội dung |
| --- | --- |
| `deploy-production.sh` | Script deploy STAGING, theo cấu trúc script PMS; không có phần Java, PostgreSQL, migration |
| `deploy/compose.yaml` | Compose project `hotel-website`, network ngoài `hotel-web`, không publish port, 768 MiB (không swap), 1 vCPU, heap 512 MiB |
| `deploy/.env.example` | Bốn giá trị đặt trên VPS |
| `scripts/deploy/test-deploy.sh` | Thử script bằng "VPS" giả trên máy |
| [Runbook](../../deployment/staging-runbook.md) | Chuẩn bị, cách dùng, rollback |

Cách dùng, tham số, các phase và rollback: [runbook](../../deployment/staging-runbook.md#3-deploy). Thiết kế ban đầu: [01 mục 5](01-survey-report.md#5-script-deploy-website-thiết-kế-cho-stg-web-03).

Điều kiện [C6, C7](02-decisions-and-deployment-sequence.md#4-điều-kiện-bắt-buộc): script dừng khi có khóa của website hoặc của PMS (kiểm lại ngay trước khi đổi bản; rollback không bị khóa PMS chặn); chỉ đọc network, Caddy và danh sách container ngoài project; chỉ ghi trong `/opt/hotel-website`; không `down`, `prune`, không tạo hay xóa network, không xóa image trên VPS.

## 2. Kết quả kiểm tra

| Kiểm | Kết quả |
| --- | --- |
| Cú pháp shell: bash 3.2 (Mac), bash 5 (Linux, cả đoạn chạy trên VPS); cú pháp JavaScript smoke; script chỉ có ký tự ASCII | Đạt. Máy không có `shellcheck` |
| `docker compose config` với `deploy/compose.yaml` | Hợp lệ; thiếu biến thì lỗi nêu tên biến, không lộ giá trị |
| `scripts/deploy/test-deploy.sh` | **149/149** (91 trước STG-WEB-BUG-02; xem [mục 6](#6-chế-độ-truy-cập-staging-stg-web-bug-02)) |
| Build thật qua đường của script (`git archive` của bản sao đã commit + ảnh instance) | Đạt; image `linux/amd64`, non-root, không `.env`, có banner |

Bộ thử gồm: dry-run khi hạ tầng chưa sẵn sàng và khi sẵn sàng (không ghi gì); từ chối khi môi trường khác STAGING, thiếu secret, publish port, có khóa PMS hoặc website (không xóa khóa của lượt khác), site công khai sai chế độ truy cập (mở khi chọn `--basic-auth`, đòi mật khẩu ở chế độ mặc định, thiếu `noindex`), domain không tới được, thiếu ảnh instance, cây Git bẩn, thiếu `--first-deploy`; lần đầu lỗi thì hoàn nguyên; deploy thành công; bản mới crash hoặc smoke lỗi thì rollback; package công khai và pull lỗi không đổi website; không secret trong log; container và thư mục PMS giả không đổi; lệnh chạy phía "VPS" chỉ gồm lệnh đọc, pull và `up`/`rm`/`exec` của website.

**Giới hạn của bộ thử:** `ssh`, `curl` công khai và GHCR là giả; build được thay bằng một tầng mỏng trên image STG-WEB-02; registry là bản tạm cục bộ; PMS không có TLS nên chỉ thử nhánh "PMS không gọi được". Chưa thử trên Ubuntu thật (`sudo -n docker`, `python3`, GNU tools), chưa thử push và kiểm riêng tư với GHCR thật. **Lần `--dry-run` đầu tiên trên VPS là phép thử thật đầu tiên.** Nhánh "phản hồi PMS sai hợp đồng thì rollback" chưa có phép thử riêng (nhánh PMS từ chối khóa và nhánh Caddy không tới được website đã có).

## 3. Cấu hình Caddy

Cấu hình site và log do repo PMS giữ. Bản dự thảo của phiên website (cùng nội dung chính: Basic Auth, `noindex`, ghi đè `X-Client-IP`, bỏ `Authorization`, che `idempotencyKey`) đã kiểm bằng Caddy 2.11.9 cục bộ: hợp lệ, 401 có `noindex`, mật khẩu không tới ứng dụng, `X-Client-IP` giả bị ghi đè, log lỗi không có khóa, phiên, địa chỉ hay `idempotencyKey`. **Tệp của repo PMS không được kiểm ở phiên website** (runbook PMS mục 11 ghi phần họ đã thử); phải `caddy validate` trên đúng phiên bản của VPS.

Các tên script cần khớp, đã đối chiếu với phiên PMS: `hotel-web`, `hotel-website:3000` tại `172.19.0.10`, `hotel-pms-caddy` với alias `pmshotelvietnam.com`, `/opt/hotel-website`. Thứ tự: [runbook mục 2](../../deployment/staging-runbook.md#2-hạ-tầng-một-lần-làm-đúng-thứ-tự).

## 4. Điều kiện trên VPS

DNS `customer`; network `hotel-web`; `/opt/hotel-website` (`compose.yaml`, `.env`, `backups/`) ghi được bởi tài khoản SSH; `sudo -n docker`, `python3`; quyền pull package; cấu hình phía PMS. Chi tiết: [runbook mục 2](../../deployment/staging-runbook.md#2-hạ-tầng-một-lần-làm-đúng-thứ-tự).

## 5. Quyết định của PO (2026-12-01)

| # | Quyết định |
| --- | --- |
| P1 | Giữ tài khoản SSH và địa chỉ VPS mặc định trong script như script PMS |
| P2 | Chốt network và địa chỉ: `hotel-web` `172.19.0.0/16`, gateway `.0.1`, IPv6 tắt; Caddy `172.18.0.4` và `172.19.0.2`; website `172.19.0.10`; Caddy tin `172.19.0.10/32`; PMS `LOGIN_THROTTLE_TRUSTED_PROXIES=172.18.0.4,172.19.0.10`. Mạng `172.30.77.0/24` trong `test-deploy.sh` chỉ là mạng tạm của bộ thử trên máy |
| P3 | Chép `compose.yaml` lên VPS bằng tay; script chỉ cảnh báo khi khác |
| P4 | PMS tạm thời không khả dụng: giữ bản mới và cảnh báo. Lỗi do website hoặc cấu hình triển khai: rollback. Không ghi nhận tích hợp thành công khi PMS API chưa hoạt động |

Cách script thực hiện P4: rollback khi health hay smoke lỗi, phản hồi PMS sai hợp đồng, PMS từ chối (`UNAUTHENTICATED`, `FORBIDDEN`, `PAYLOAD_TOO_LARGE`) hay website tự thấy request sai, trang công khai trả 200 không cần mật khẩu khi chạy `--basic-auth`, hoặc Caddy trả 502/503/504 (kiểm bằng `netrc` ở chế độ `--basic-auth`; kiểm thẳng qua HTTPS ở chế độ mặc định, [mục 6](#6-chế-độ-truy-cập-staging-stg-web-bug-02)). Các lỗi PMS khác giữ bản mới với trạng thái `DEPLOYED, PMS INTEGRATION NOT VERIFIED`, mã thoát 0. Rollback chỉ đổi image: lỗi nằm ở `.env`, Caddy hay PMS vẫn phải sửa tay.

## 6. Chế độ truy cập STAGING (STG-WEB-BUG-02)

**Nguyên nhân.** Lần deploy `bf9560e` dừng ở phase B với `FATAL https://customer.pmshotelvietnam.com answered 200 without a password; STAGING must require Basic Auth (expected 401)`. Script coi `401` là điều kiện duy nhất của site công khai (phase B) và coi `200` không mật khẩu là lỗi phải rollback (phase I), còn `netrc` chỉ phục vụ kiểm Basic Auth. PO đã tạm tắt Basic Auth trên Caddy để truy cập từ nhiều thiết bị (HTTPS và `X-Robots-Tag: noindex, nofollow` giữ nguyên), nên script chặn đúng ở bước đọc, trước khi đổi VPS. Image đang chạy vẫn là `v20261201-143943-6b85375`; không cần rollback.

**Cập nhật 2026-12-07 (WEB-FINAL-A1):** PO đã khôi phục Basic Auth trên STAGING, nên lệnh chuẩn là `./deploy-production.sh --basic-auth`. Cột "mặc định" dưới đây là mặc định bên trong script (`WEB_BASIC_AUTH=off`, không đổi), không phải trạng thái STAGING hiện tại.

**Cách sửa.** Hai chế độ, script chỉ kiểm chứ không đổi Caddy:

| | Basic Auth tắt (mặc định của script) | Basic Auth bật (trạng thái hiện tại) |
| --- | --- | --- |
| Chọn | `./deploy-production.sh` hoặc `--no-basic-auth` hoặc `WEB_BASIC_AUTH=off` | `--basic-auth` hoặc `WEB_BASIC_AUTH=on` |
| Phase B | `200` và `noindex, nofollow` (thiếu header: BLOCKER); `502`/`503`/`504` chấp nhận vì Caddy và TLS đã trả lời mà website chưa chạy; `401`, không tới được, mã khác: BLOCKER | `401` như trước |
| Phase I | `/api/health`, `/`, `/en`, `/robots.txt` qua HTTPS, không `netrc`: không tới được hoặc `502`/`503`/`504` → rollback; thiếu header, `401`, mã khác → cảnh báo | như trước: `401` giữ; `200` không mật khẩu → rollback; `netrc` kiểm `200`, `noindex`, `502`/`503`/`504` |
| `netrc` | không cần, không dùng | tùy chọn |

Không đổi ở cả hai chế độ: SSH, kiểm VPS, DNS và TLS (curl luôn xác minh chứng chỉ), health, smoke trong container, kiểm PMS, khóa deploy, backup, phase J rollback. Hai tham số cùng lúc → mã thoát 64; giá trị `WEB_BASIC_AUTH` khác `on`/`off` → 64. Tóm tắt cuối ghi dòng `Basic Auth`. Hướng dẫn dùng: [runbook](../../deployment/staging-runbook.md#chế-độ-truy-cập-staging).

**Vì sao thiếu header hay `401` sau deploy chỉ là cảnh báo.** Rollback chỉ đổi image; nó không sửa được Caddy, nên rollback một bản website tốt vì lỗi Caddy chỉ thêm rủi ro. Trước khi đổi gì (phase B), thiếu `noindex, nofollow` trên site mở là BLOCKER.

**Không đổi:** Caddy, PMS, cấu hình VPS, nghiệp vụ website.

**Kiểm tra** (`scripts/deploy/test-deploy.sh`, chỉ script deploy; không chạy test ứng dụng, không build image): **149/149** đạt (trước đó 91; chạy 2026-12-02 trên Docker cục bộ với image `hotel-website:stg-web-02`, không build, không SSH, không chạm VPS). Các ca mới: Basic Auth bật mong đợi `401` (và `200` bị chặn); Basic Auth tắt mong đợi `200` (và `401`, không tới được, mã lạ `418`, thiếu `noindex` bị chặn ở phase B); sau deploy: `503`/không tới được → rollback, thiếu `noindex`, `401`, `418` → cảnh báo không rollback, site bị mở bởi lần chuyển → rollback ở chế độ bật; định tuyến công khai không `netrc` (không có yêu cầu `--netrc-file` nào được gửi, kể cả khi tệp `netrc` tồn tại); hai tham số xung đột và `WEB_BASIC_AUTH` sai → mã 64; rollback các nhánh cũ (crash, smoke, PMS từ chối, Caddy 502) vẫn đạt. Dọn sạch sau khi chạy (không còn container hay network của bộ thử). Cú pháp kiểm bằng bash 3.2 (Mac). Một lượt `curl` chỉ đọc tới `https://customer.pmshotelvietnam.com/api/health` xác nhận STAGING hiện trả `200` với `x-robots-tag: noindex, nofollow` và bộ phân tích phản hồi của script đọc đúng.

**Giới hạn:** `ssh`, `curl` công khai và GHCR vẫn là giả trong bộ thử; chưa chạy `--dry-run` hay deploy thật trên VPS (cần PO chạy).
