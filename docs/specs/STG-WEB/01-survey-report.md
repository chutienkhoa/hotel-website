# STG-WEB-01: khảo sát triển khai Hotel Website lên STAGING

Ngày khảo sát: 2026-12-01. Cập nhật cùng ngày theo kết quả PO khảo sát VPS và quyết định Q1–Q8. **Kiến trúc đã được PO chấp thuận**; quyết định, điều kiện và trình tự ở [02](02-decisions-and-deployment-sequence.md), kết quả đóng gói ở [03](03-packaging.md).

**Phạm vi của lượt khảo sát:** đọc mã, cấu hình, tài liệu hai repo (PMS `develop-v2` `fb3fb80e`, website `develop` `bca9d35`), tra DNS công khai. Không SSH vào VPS, không thay đổi VPS, DNS hay repo PMS. Mục 1 mô tả website **trước** STG-WEB-02.

## 1. Kiến trúc triển khai khi khảo sát

### 1.1 PMS trên VPS

```text
Internet ─443/80─▶ caddy (Docker) ─▶ app:8080 (Spring Boot 3.5, Java 21) ─▶ postgres
                    network hotel-pms_backend
```

| Mục | Hiện trạng | Nguồn |
| --- | --- | --- |
| Thư mục | `/opt/hotel-pms`: `compose.yaml`, `.env`, `Caddyfile`, `backups/`, `data/`; file Compose thật chỉ nằm trên VPS | PO, tài liệu PMS |
| Container | `hotel-pms-app`, `hotel-pms-caddy`, `hotel-postgres` | PO |
| Image đang chạy | `ghcr.io/chutienkhoa/hotel-system:v20261201-120251-fb3fb80`. Đuôi tag trùng commit `fb3fb80e` của repo PMS; phiên bản migration và tương thích API **chưa xác minh** | PO |
| Port | Caddy publish 80, 443 TCP và 443 UDP. `app` publish `127.0.0.1:8080` | PO |
| Network | `hotel-pms_backend` (bridge). `hotel-web` chưa tồn tại | PO |
| Caddy | Chạy trong Docker, upstream `app:8080`. Quan sát 2026-10-25: không có `trusted_proxies` | PO, tài liệu PMS |
| Volume | Bind mount cho PostgreSQL và ảnh, giấy tờ; named volume `caddy_data`, `caddy_config` | tài liệu PMS |
| GitHub Actions | `ci.yml`, `publish-image.yml` (thủ công). Script deploy **không** dùng Actions | repo PMS |
| Môi trường | STAGING; script từ chối `HOTEL_DEPLOYMENT_ENVIRONMENT` khác `STAGING` | repo PMS |
| Public API | `/api/public/v1/**`, header `X-PMS-Service-Key`. Giới hạn mỗi phút: 60/khách, 300 ảnh/khách, 600/toàn website. Địa chỉ khách theo `LOGIN_THROTTLE_TRUSTED_PROXIES` | repo PMS |
| Link Manage Booking | `HOTEL_MAIL_MANAGE_LINK_TEMPLATE`; STAGING yêu cầu `https`, một `{token}`, kết thúc `#token={token}`; cần mail, scheduler, SMTP, `HOTEL_MAIL_ASSET_BASE_URL` | repo PMS |

Lưu ý: hướng dẫn PMS (mục 5.3, quyết định 25/10/2026) yêu cầu `app` **không** publish port, kể cả `127.0.0.1`. VPS đang publish `127.0.0.1:8080`: sai lệch cần PO và phiên PMS quyết, không chặn đóng gói website.

### 1.2 `scripts/deploy-production.sh` của PMS

Phụ thuộc: `scripts/lib/{smoke-redirect,startup-diagnostics,required-env-check,email-assets-deploy}.sh`, `scripts/deploy/email-assets-*.sh`, `scripts/deploy/caddy/email-assets.caddy`, `Dockerfile`; test ở `scripts/test/`.

| # | Câu hỏi | Trả lời |
| --- | --- | --- |
| 1 | Chạy ở đâu | Máy Mac; lệnh trên VPS gửi qua SSH |
| 2 | Build ở đâu | Mac: `git archive HEAD` vào thư mục tạm → `mvn package` → `docker build` |
| 3 | CPU architecture | `uname -m` của VPS → `--platform`; kiểm lại kiến trúc image |
| 4 | Transfer | `docker push` GHCR, VPS `docker pull`; kiểm digest và SHA-256 của JAR |
| 5 | SSH | Khóa riêng, `BatchMode`, `StrictHostKeyChecking`; Docker qua `sudo -n docker`. Giá trị mặc định nằm trong script, ghi đè bằng biến môi trường |
| 6 | Env, secret | Chỉ trên VPS. Script đọc tên và độ dài biến bắt buộc trong cấu hình Compose đã resolve; log che secret |
| 7 | Cập nhật container | Chỉ sửa dòng `PMS_IMAGE=` → `docker compose up -d --no-deps --pull never app` |
| 8 | Kiểm thành công | Health trên container → smoke trực tiếp và qua Caddy → service khác không bị restart → ảnh email |
| 9 | Version, rollback | Tag `v<UTC>-<sha7>`; backup cấu hình và `rollback.info`; tự quay lại image trước; khóa local và remote; `--dry-run`; migration không được revert |
| 10 | Tái sử dụng | Bảng dưới |

| Tái sử dụng gần nguyên | Điều chỉnh | Không đem sang |
| --- | --- | --- |
| Cấu trúc phase, trap rollback, tóm tắt cuối | Danh sách biến bắt buộc của website | Maven, Java, JAR |
| SSH options, kiểm input, chạy lệnh remote | Guard STAGING: biến riêng và `CANONICAL_ORIGIN` đúng domain | Cổng migration Flyway, truy vấn PostgreSQL |
| Khóa local và remote (đường dẫn riêng) | Health `/api/health`, mẫu lỗi `Cấu hình không hợp lệ` | Email assets và rollback gate |
| Tag, OCI label, kiểm platform | Smoke cho website, tách lỗi website và lỗi PMS | Kiểm redirect `/login` |
| Sửa đúng một dòng image, `--no-deps --pull never` | Bản riêng của che log và kiểm biến | |
| `--dry-run` | Thêm lần deploy đầu (script PMS từ chối khi chưa có container) | |

### 1.3 Website trước STG-WEB-02

| Mục | Kết quả |
| --- | --- |
| Phiên bản | Next.js 16.4.6, React 19.3.1, Node 24.22.3 (`engineStrict`), pnpm 12.23.0 |
| Triển khai | Chưa có Dockerfile, `.dockerignore`, script deploy, CI, health check |
| Adapter PMS | Chỉ `src/lib/pms/transport/send.ts` gọi `fetch`: server-only, `redirect: 'error'`, `no-store`, timeout 5–20 giây |
| Build gọi PMS | Không. Trang gọi `connection()`; `sitemap`, `robots` là `force-dynamic` |
| Cấu hình | 6 biến, đọc lúc chạy; sai thì thoát mã 1. Không có `NEXT_PUBLIC_*` |
| Ảnh | `public/images` được Git quản lý. `public/instance/` không commit, gồm liên kết tượng trưng tới `public/images` |
| Secret đặt phòng | `BOOKING_ATTEMPT_SECRET` → khóa dẫn xuất; cookie `hb_attempt`, `hb_manage` mã hóa, `HttpOnly`, `SameSite=Strict`, `Secure` khi https |
| Rate limit | Trong bộ nhớ một tiến trình. **Đúng một instance** |
| Proxy | Chỉ đọc header `TRUSTED_CLIENT_IP_HEADER`; bắt buộc ngoài localhost. `POST` kiểm `Origin` theo `ALLOWED_HOSTS` |

## 2. VPS STAGING (PO khảo sát 2026-12-01)

| Mục | Giá trị |
| --- | --- |
| Kiến trúc | x86_64 (`linux/amd64`) |
| CPU, RAM | 2 vCPU; 3,7 GiB, đang dùng 1,6, còn 2,1 |
| Swap | 2 GiB, dùng 22 MiB |
| Đĩa | 38 GB, còn 31 GB (dùng 19%) |
| Docker, Compose | 29.9.1; v5.6.0 |
| Bộ nhớ container | `hotel-pms-app` 888,2 MiB; Caddy 26,57 MiB; PostgreSQL 47,22 MiB |

DNS tra ngày 2026-12-01: `pmshotelvietnam.com` có bản ghi A, không AAAA; **`customer.pmshotelvietnam.com` chưa có bản ghi**.

## 3. Kiến trúc được chấp thuận

```text
                     DNS A customer → cùng địa chỉ với pmshotelvietnam.com
Khách ─TLS─▶ caddy ──(network hotel-web)──▶ hotel-website:3000      [project hotel-website]
               ▲                               │
               └──TLS, alias pmshotelvietnam.com┘   (gọi PMS trong Docker)
             caddy ──(network backend)──▶ app:8080 ──▶ postgres      [project hotel-pms]
```

- Website chỉ ở `hotel-web`: không tới thẳng được `app`, `postgres`; không publish port.
- Không gọi `http://app:8080`: website bắt buộc `https` ngoài localhost, và muốn tới `app` phải vào `backend`.
- Hai Compose project độc lập. `hotel-web` tạo một lần bằng tay, IPv6 tắt, dải địa chỉ kiểm trống trên VPS trước; cả hai khai `external: true`.
- Lý do tách Compose: script PMS coi mọi service khác trong project của nó là "không được restart"; nếu website nằm chung, deploy website trùng lúc có thể làm PMS deploy bị đánh lỗi và rollback.
- Điều này thay phần "gộp vào Compose của PMS" trong tệp mẫu của repo PMS (hướng dẫn PMS mục 14.11, [ADR 032](../../decisions/032-trusted-client-ip-and-booking-limits.md)); chuỗi proxy và quy tắc tin cậy giữ nguyên.

### 3.1 Compose website

Tạo ở STG-WEB-03: [`deploy/compose.yaml`](../../../deploy/compose.yaml) (cài vào `/opt/hotel-website/compose.yaml`). Health check nằm sẵn trong image; giới hạn đã thử ở [03](03-packaging.md#4-giới-hạn-tài-nguyên).

### 3.2 Caddy (gộp ở STG-WEB-05; phải `caddy validate` trên đúng phiên bản VPS)

Đoạn dưới là bản dự thảo lúc khảo sát; bản chính thức do repo PMS giữ. Khối toàn cục nằm trong `Caddyfile` đang chạy; khối site của website để ở tệp riêng được `import` ([điều kiện C3](02-decisions-and-deployment-sequence.md#4-điều-kiện-bắt-buộc)).

```caddyfile
{
	servers {
		trusted_proxies static <IP website trên hotel-web>/32
	}
	log {
		format filter {
			wrap json
			fields {
				request>headers delete
				request>remote_ip delete
				request>remote_port delete
				request>client_ip delete
				request>uri query {
					replace idempotencyKey REDACTED
				}
			}
		}
	}
}

# Site PMS hiện có: giữ nguyên

customer.pmshotelvietnam.com {
	encode zstd gzip
	header >X-Robots-Tag "noindex, nofollow, noarchive"
	basic_auth {
		<user> <hash do `caddy hash-password` tạo>
	}
	reverse_proxy hotel-website:3000 {
		header_up X-Client-IP {remote_host}
		header_up -Authorization
	}
}
```

Service `caddy` của PMS: thêm network `hotel-web` với IP cố định và alias `pmshotelvietnam.com`. Hash bcrypt chứa `$`: nếu truyền qua `.env` của Compose phải đặt trong nháy đơn.

### 3.3 Thay đổi phía PMS (đợt riêng)

| Nơi | Thay đổi |
| --- | --- |
| `.env`, `compose.yaml` của PMS | `LOGIN_THROTTLE_TRUSTED_PROXIES=<IP Caddy trên backend>/32,<IP website>/32` |
| `compose.yaml`, service `caddy` | network `hotel-web`, IP cố định, alias; kiểm IP backend của Caddy đã được ghim |
| `Caddyfile` | mục 3.2 |
| Email | `HOTEL_MAIL_MANAGE_LINK_TEMPLATE="https://customer.pmshotelvietnam.com/manage-booking#token={token}"` trong `environment:` của `app` |

## 4. Biến môi trường

Không có biến lúc build. Runtime của website:

| Biến | Bí mật | Giá trị STAGING / nguồn |
| --- | --- | --- |
| `PMS_ORIGIN` | không | `https://pmshotelvietnam.com` |
| `PMS_PUBLIC_SERVICE_KEY` | **có** | trùng giá trị PMS trên VPS; chép ngay trên VPS, không qua chat hay log |
| `CANONICAL_ORIGIN` | không | `https://customer.pmshotelvietnam.com` |
| `ALLOWED_HOSTS` | không | `customer.pmshotelvietnam.com` |
| `TRUSTED_CLIENT_IP_HEADER` | không | `x-client-ip` |
| `BOOKING_ATTEMPT_SECRET` | **có** | tạo mới trên VPS (`openssl rand -base64 48`) |
| `NODE_OPTIONS` | không | Compose |

`NODE_ENV`, `HOSTNAME`, `PORT`, `NEXT_TELEMETRY_DISABLED` đặt sẵn trong image. Phía triển khai: `/opt/hotel-website/.env` (quyền 600) giữ `WEBSITE_IMAGE`, `WEBSITE_INTERNAL_IP` và hai secret.

Tệp `.env*` cục bộ của máy phát triển không dùng làm cấu hình VPS: `.env.prod` trỏ loopback và trùng secret với `.env.local`; `.env.staging` có `CANONICAL_ORIGIN` loopback.

## 5. Script deploy website (thiết kế cho STG-WEB-03)

Đã triển khai: [04](04-deploy-script.md); cách dùng hiện hành ở [runbook](../../deployment/staging-runbook.md).

`scripts/deploy-production.sh [--dry-run] [--first-deploy]`. Tên giữ theo PMS; **chỉ triển khai STAGING**, không có tùy chọn ghi đè guard.

| Phase | Việc | Dừng khi |
| --- | --- | --- |
| A Preflight | công cụ, Docker, SSH, cây Git sạch; đọc VPS: kiến trúc, guard STAGING và domain, đủ biến (chỉ tên, độ dài), không `ports:`, chỉ network `hotel-web`, tối đa 1 container website, đĩa trống, không có khóa deploy của PMS | thiếu hoặc sai |
| B Nguồn | `git archive HEAD` vào thư mục tạm; chép `public/instance`, ghi manifest SHA-256 | thiếu ảnh |
| C Build | `docker buildx build --platform linux/amd64`; tag `v<UTC>-<sha7>`; OCI label | lỗi build |
| D Kiểm image | kiến trúc, label, non-root, không `.env*` | sai |
| E Chuyển image | GHCR (package `hotel-website`); khóa remote; kiểm digest | lệch |
| F Backup | `.env`, `compose.yaml`, `rollback.info` | lỗi |
| G Đổi bản | chỉ sửa `WEBSITE_IMAGE=`; `docker compose up -d --no-deps --pull never website` | lỗi → J |
| H Health | chạy, 0 restart, healthy, không dòng lỗi cấu hình | → J |
| I Smoke | bảng dưới | → J hoặc cảnh báo |
| J Rollback | lưu log đã che, trả image cũ, tạo lại chỉ website. Lần đầu: dừng website | báo `ROLLBACK FAILED` |

| # | Smoke | Lỗi thì |
| --- | --- | --- |
| 1 | Image đang chạy đúng ID; đúng 1 container; không port publish | rollback |
| 2 | `/api/health` 200; `/_next/image` của một ảnh tĩnh trả ảnh | rollback |
| 3 | Công khai không đăng nhập: TLS hợp lệ, 401 | cảnh báo cấu hình Caddy |
| 4 | Trong container, `Host` công khai, kèm `X-Client-IP` địa chỉ dành cho tài liệu: `/`, `/en`, `/rooms` 200; `robots.txt` đúng canonical; `/vi`, `/manage` chuyển hướng đúng | rollback |
| 5 | Log có `pms_call` thành công, không `invalid-response`, không `client_ip_unavailable`. Website trả 200 cả khi PMS lỗi nên phải đọc log; PMS đã hỏng từ trước thì báo, không rollback | rollback hoặc báo |
| 6 | Container PMS không đổi ID và giờ khởi động | báo |

Giữ số trang smoke nhỏ: một lượt trang chủ dùng khoảng 15–18 lời gọi trên hạn mức 60/phút. Thứ tự khi đổi cả hai: **PMS trước, website sau; quay lui website trước**. Đang mở đặt phòng: quay về bản thiếu FE-07 hoặc đổi secret thì đóng đặt phòng và chờ ít nhất 1 giờ.

## Phụ lục: lệnh read-only còn cần trên VPS (STG-WEB-04)

Chạy trong `/opt/hotel-pms`. Không in secret; xem lại đầu ra trước khi gửi.

```bash
cd /opt/hotel-pms
sudo docker network inspect $(sudo docker network ls -q) --format '{{.Name}} ipv6={{.EnableIPv6}} {{range .IPAM.Config}}{{.Subnet}} {{end}}'
sudo docker inspect $(sudo docker compose ps -q) --format '{{.Name}} {{range $n,$v := .NetworkSettings.Networks}}{{$n}}={{$v.IPAddress}} {{end}}log={{.HostConfig.LogConfig.Type}} {{.HostConfig.LogConfig.Config}}'
sudo docker compose config | grep -nE '^  [a-z_-]+:$|ipv4_address|subnet:|published:|mem_limit|restart:'
sudo docker compose exec -T caddy caddy version
sudo docker compose exec -T caddy cat /etc/caddy/Caddyfile          # che mật khẩu hoặc hash trước khi gửi
sudo docker compose logs caddy | grep -ci 'x-pms-service-key'
cid=$(sudo docker compose ps -q app)
sudo docker inspect "$cid" --format '{{range .Config.Env}}{{println .}}{{end}}' | grep -E '^(HOTEL_DEPLOYMENT_ENVIRONMENT|HOTEL_MAIL_ENABLED|HOTEL_SCHEDULING_ENABLED|HOTEL_MAIL_MANAGE_LINK_TEMPLATE|HOTEL_MAIL_ASSET_BASE_URL|LOGIN_THROTTLE_TRUSTED_PROXIES)='
sudo docker inspect "$cid" --format '{{range .Config.Env}}{{println .}}{{end}}' | sed 's/=.*//' | grep -E '^(HOTEL_MAIL|PMS_PUBLIC)' | sort
sudo docker compose exec -T postgres sh -c 'PGOPTIONS="-c default_transaction_read_only=on" psql -X -A -t -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT version, success FROM flyway_schema_history ORDER BY installed_rank DESC LIMIT 5"'
```
