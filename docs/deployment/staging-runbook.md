# Runbook: deploy Hotel Website lên STAGING

Sau khi chuẩn bị hạ tầng một lần, mỗi lần deploy chỉ cần chạy trên Mac:

```bash
./deploy-production.sh --basic-auth
```

**Lệnh chuẩn hiện tại (PO, 2026-12-07):** STAGING đã bật lại Basic Auth trong Caddy, nên mọi lần deploy dùng `--basic-auth`. Phải giữ Basic Auth: STAGING đang nối tài khoản nhận tiền và SePay LIVE (theo tài liệu PMS), nên Basic Auth là rào chắn truy cập duy nhất của website. **Giá trị mặc định bên trong script không đổi** (`WEB_BASIC_AUTH` mặc định `off`): chạy `./deploy-production.sh` không kèm cờ trên STAGING đang có Basic Auth sẽ dừng ở phase B với `answered 401` trước khi đổi gì (an toàn, chỉ gây nhầm). Không thêm `--no-basic-auth` khi Basic Auth còn bật.

Tên script theo PMS; **đích duy nhất là STAGING** `https://customer.pmshotelvietnam.com`, không có tùy chọn đổi. Production chưa được triển khai. `<user>@<vps>` dưới đây là tài khoản SSH của VPS (mặc định trong script).

## 1. Máy Mac (một lần)

| Cần | Cách |
| --- | --- |
| Docker Desktop đang chạy, có `buildx` | |
| Đăng nhập GHCR | `docker login ghcr.io -u chutienkhoa` (token có `write:packages`, như khi deploy PMS) |
| SSH | Khóa dùng cho PMS (`~/.ssh/ovh_hotel_pms`, quyền 600); host key đã có trong `known_hosts` |
| Mã đã commit | Cây làm việc sạch; script chỉ build `HEAD` |
| Ảnh instance | `public/instance/hero/hero.json` và ảnh nằm trên máy này (không commit) |
| Chế độ truy cập | Basic Auth **bật** (PO khôi phục, 2026-12-07): luôn chạy với `--basic-auth` (mục 3, "Chế độ truy cập STAGING"). Giai đoạn 2026-12-02 đến 2026-12-07 STAGING từng mở không mật khẩu; chế độ đó vẫn còn trong script (`--no-basic-auth`) nhưng không dùng khi Basic Auth còn bật |
| Nên có khi `--basic-auth`: kiểm qua Caddy | Tạo `~/.hotel-website-deploy/netrc` (quyền 600), một dòng `machine customer.pmshotelvietnam.com login <user> password <mật khẩu Basic Auth>`. Có tệp thì script kiểm thêm 200 và `noindex` qua Caddy; không có thì script chỉ cảnh báo "Routing through Caddy to the website was not checked" và việc đó phải làm tay bằng trình duyệt. Khi Basic Auth tắt, tệp này không được dùng |

## 2. Hạ tầng (một lần, làm đúng thứ tự)

Script **không** làm bước nào ở mục này và dừng nếu thiếu.

| Thứ tự | Việc | Theo |
| --- | --- | --- |
| 1 | DNS, kiểm network `hotel-web`, thư mục và `.env` của website | mục 2.1–2.3 |
| 2 | Caddy, trusted proxy, link email, chép service key | runbook PMS, bước A–G (mục 2.4) |
| 3 | Kiểm hạ tầng | mục 2.5 |

### 2.1 DNS

Bản ghi **A** `customer` trỏ cùng địa chỉ với `pmshotelvietnam.com`. Không tạo AAAA.

### 2.2 Network dùng chung

`hotel-web` **đã có trên VPS** (PO xác nhận 2026-12-01): `172.19.0.0/16`, gateway `172.19.0.1`, IPv6 tắt. **Không tạo, xóa hay tạo lại**; cũng **không tạo lại network `backend`** của PMS. Chỉ kiểm:

```bash
sudo docker network inspect hotel-web --format 'ipv6={{.EnableIPv6}} {{range .IPAM.Config}}subnet={{.Subnet}} gateway={{.Gateway}}{{end}}'
```

Kết quả khác các giá trị trên thì dừng và đối chiếu lại địa chỉ trước khi làm tiếp.

| Địa chỉ cố định (PO xác nhận) | Giá trị |
| --- | --- |
| Caddy trên `backend` | `172.18.0.4` (duy trì) |
| Caddy trên `hotel-web` | `172.19.0.2` |
| Website (`WEBSITE_INTERNAL_IP`) | `172.19.0.10` |

Script không kiểm địa chỉ website thuộc dải của network: sai thì bước tạo container lỗi và lần deploy đầu được hoàn nguyên.

**Trusted proxy** (PO xác nhận 2026-12-01; áp dụng theo runbook PMS):

- PMS `.env`: giữ giá trị hiện tại `LOGIN_THROTTLE_TRUSTED_PROXIES=172.18.0.4`, **chỉ nối thêm** `172.19.0.10`, thành `172.18.0.4,172.19.0.10`. Địa chỉ không có `/` là đúng một địa chỉ.
- Caddyfile đang chạy giữ nguyên (gồm `www`); chỉ thêm ở đầu khối toàn cục có `trusted_proxies static 172.19.0.10/32` và bộ lọc log, kèm `import` site website.

Cả hai chỗ đều cần để PMS thấy đúng địa chỉ khách: thiếu một chỗ thì cả website chung một bộ đếm 60 lời gọi dữ liệu mỗi phút (một lượt trang chủ dùng khoảng 15–18), 300 ảnh và 5 yêu cầu link Manage Booking mỗi phút.

### 2.3 Thư mục và `.env` của website

Làm **trước** runbook PMS: bước B của nó tạo khóa trong thư mục này, bước F3 điền service key vào `.env`.

Trên VPS:

```bash
sudo mkdir -p /opt/hotel-website/backups && sudo chown -R "$USER": /opt/hotel-website
```

Trên Mac, trong repo website:

```bash
scp -i ~/.ssh/ovh_hotel_pms deploy/compose.yaml deploy/.env.example <user>@<vps>:/opt/hotel-website/
```

Trên VPS (secret không hiện ra màn hình; **chỉ chạy khi chưa có `.env`**):

```bash
cd /opt/hotel-website
if [ -e .env ]; then echo ".env đã có: không ghi đè"; else
  ( umask 077
    { grep -v '^BOOKING_ATTEMPT_SECRET=' .env.example
      printf 'BOOKING_ATTEMPT_SECRET=%s\n' "$(openssl rand -base64 48 | tr -d '\n')"
    } > .env )
fi
chmod 600 .env
```

Giữ dòng `PMS_PUBLIC_SERVICE_KEY=` để trống: runbook PMS bước F3 điền giá trị. `WEBSITE_INTERNAL_IP` giữ `172.19.0.10` ([mục 2.2](#22-network-dùng-chung)).

Package `ghcr.io/chutienkhoa/hotel-website` phải **riêng tư**. VPS cần quyền pull: nếu token đang đăng nhập cho PMS không đọc được package mới, chạy `sudo docker login ghcr.io` với token có `read:packages`.

### Turnstile (FE-09 M4)

Làm **một lần**, trước lần deploy đầu tiên có M4. Script không tự sửa `compose.yaml` hay secret trên VPS; chưa làm bước này thì preflight dừng trước khi build.

1. Cloudflare dashboard → Turnstile: widget chế độ **Managed**, hostname `customer.pmshotelvietnam.com` (không thêm `localhost` vào widget của STAGING). Giữ Site Key và Secret Key; không dán vào chat, Issue hay repo.
2. Trên VPS, thêm hai biến vào `.env` **trước** (bản `compose.yaml` cũ bỏ qua chúng). Secret không hiện ra màn hình:

```bash
cd /opt/hotel-website
cp -p .env backups/env.before-turnstile && cp -p compose.yaml backups/compose.before-turnstile.yaml
grep -q '^TURNSTILE_' .env && echo "đã có biến TURNSTILE: sửa tay, không chạy lệnh dưới"
read -rp 'Turnstile Site Key: ' SITE; read -rsp 'Turnstile Secret Key: ' SECRET; echo
[ -z "$(tail -c1 .env)" ] || echo >> .env
printf 'TURNSTILE_SITE_KEY=%s\nTURNSTILE_SECRET_KEY=%s\n' "$SITE" "$SECRET" >> .env
unset SITE SECRET; chmod 600 .env
```

3. Trên Mac, trong repo website ở đúng commit sẽ deploy, chép `compose.yaml` của repo:

```bash
scp -i ~/.ssh/ovh_hotel_pms deploy/compose.yaml <user>@<vps>:/opt/hotel-website/
```

4. Trên VPS, kiểm (chỉ in tên và độ dài). Chép tệp không tạo lại container nào:

```bash
cd /opt/hotel-website
sudo docker compose config --quiet && echo "compose OK"
awk -F= '/^TURNSTILE_/ { print $1, length($0) - length($1) - 1 }' .env
```

5. Trên Mac: `./deploy-production.sh --dry-run --basic-auth`, rồi `./deploy-production.sh --basic-auth` (giữ Basic Auth).
6. Sau deploy: mở `/contact` và `/en/contact`, chờ nút gửi bật (widget chỉ hiện khi Cloudflare cần khách thao tác), gửi một lời nhắn thử (thư STAGING về địa chỉ override). Bị từ chối thì xem `sudo docker compose logs website | grep turnstile_unverified`.

### Đa ngôn ngữ (WEB-I18N-01)

Hai biến không bí mật, tùy chọn, đặt trong `/opt/hotel-website/.env` ([quy tắc giá trị](../development/environment-variables.md)). Để trống hoặc không đặt thì website chỉ mời chọn `vi`, `en` và dùng hợp đồng PMS `1` như trước.

| Biến | Giá trị để mở 5 ngôn ngữ |
| --- | --- |
| `PUBLISHED_LOCALES` | `vi,en,ja,zh-CN,ko` |
| `PMS_LOCALIZATION_VERSION` | `2`, **chỉ khi PMS trên STAGING đã hỗ trợ** `localizationVersion=2`; trước khi lùi PMS phải đặt lại `1` |

`compose.yaml` trên VPS phải khai hai biến này. Làm **một lần**: trên Mac, trong repo website ở đúng commit sẽ deploy:

```bash
ssh -i ~/.ssh/ovh_hotel_pms <user>@<vps> 'cd /opt/hotel-website && cp -p compose.yaml backups/compose.before-multilingual.yaml'
scp -i ~/.ssh/ovh_hotel_pms deploy/compose.yaml <user>@<vps>:/opt/hotel-website/
ssh -i ~/.ssh/ovh_hotel_pms <user>@<vps> 'cd /opt/hotel-website && sudo docker compose config --quiet && echo "compose OK"'
./deploy-production.sh --basic-auth --dry-run
```

Chép tệp không tạo lại container. Dry-run in giá trị sẽ tới website; script chặn khi `.env` có biến mà `compose.yaml` không truyền, hoặc giá trị sai. Bản dịch nội dung khách sạn là dữ liệu của PMS STAGING: chưa nhập và Publish ở đó thì trang JA, ZH-CN, KO hiện tiếng Anh.

### 2.4 Phía PMS: Caddy, trusted proxy, link email

Làm bước **A–G** của runbook repo PMS `docs/operations/website-staging-infrastructure.md` (giữ cả hai khóa deploy trong lúc làm, nhả ở cuối). Nó cài `/opt/hotel-pms/compose.override.yaml` và `/opt/hotel-pms/caddy-sites/website.caddy`, và tạo lại `caddy` rồi `app` (PMS gián đoạn ngắn). Website cần kết quả sau:

| Cần | Giá trị |
| --- | --- |
| Caddy trên `hotel-web` | alias `pmshotelvietnam.com` |
| Site `customer.pmshotelvietnam.com` | Basic Auth, `X-Robots-Tag "noindex, nofollow"`, `reverse_proxy hotel-website:3000`, ghi đè `X-Client-IP`, bỏ `Authorization` |
| Trusted proxy | PMS và Caddy tin thêm đúng `172.19.0.10`, không dùng cả dải ([mục 2.2](#22-network-dùng-chung)) |
| Log Caddy | không header, địa chỉ khách, chuỗi query (**điều kiện trước khi mở website**) |
| Link Manage Booking | `https://customer.pmshotelvietnam.com/manage-booking#token={token}`; email dùng địa chỉ override |

### 2.5 Kiểm hạ tầng

Trên VPS:

```bash
cd /opt/hotel-website
# Chỉ in tên và độ dài: cả hai phải ≥ 32.
awk -F= '/^(PMS_PUBLIC_SERVICE_KEY|BOOKING_ATTEMPT_SECRET)=/ { print $1, length($0) - length($1) - 1 }' .env
sudo docker compose config --quiet && echo "compose OK"
ls -d .deploy.lock /opt/hotel-pms/.deploy.lock 2>/dev/null     # không có kết quả
```

Trên Mac:

```bash
curl -sS -o /dev/null -D - https://customer.pmshotelvietnam.com/api/health
```

Kỳ vọng theo chế độ:

| Chế độ | Kết quả | Có `x-robots-tag: noindex, nofollow` |
| --- | --- | --- |
| Basic Auth tắt (mặc định của script; **không phải trạng thái STAGING hiện tại**) | `200` khi website đang chạy; `502`/`503`/`504` khi chưa có website (lần đầu), chứng chỉ hợp lệ | có khi `200` |
| Basic Auth bật (`--basic-auth`; **trạng thái STAGING hiện tại**) | `401`, kể cả khi website chưa chạy | có |

## 3. Deploy

### Lần đầu

1. Trong PMS Admin **đóng nhận đặt phòng trực tuyến** (Q7).
2. `./deploy-production.sh --basic-auth --dry-run --first-deploy` và xử lý mọi dòng `BLOCKER`.
3. `./deploy-production.sh --basic-auth --first-deploy`.
4. Mở website bằng trình duyệt (có mật khẩu): trang chủ, phòng, chi tiết phòng, vi và en, banner.
5. Kiểm log Caddy (trong `/opt/hotel-pms`), kỳ vọng `0`:
   `sudo docker compose logs caddy | grep -ciE 'x-pms-service-key|x-manage-session|idempotencyKey=[A-Za-z0-9]|"remote_ip"|"headers"'`
6. Đạt thì PO mở đặt phòng. Chỉ bỏ override email sau khi xác minh dữ liệu STAGING (runbook email PMS mục 1.1).

### Các lần sau

```bash
./deploy-production.sh --basic-auth            # thêm --dry-run để chỉ kiểm
```

| Tham số | Ý nghĩa |
| --- | --- |
| `--dry-run` | Build và kiểm tại máy, đọc VPS; không push, không ghi, không đổi container. Mã thoát 2 nếu bị chặn |
| `--first-deploy` | Bắt buộc đúng một lần, khi VPS chưa có container website |
| `--image <ref>` | Chỉ cùng `--dry-run`: kiểm một image có sẵn thay vì build |
| `--no-basic-auth` | STAGING mở, không mật khẩu (mặc định bên trong script; **không dùng khi Basic Auth đang bật**) |
| `--basic-auth` | STAGING sau Basic Auth của Caddy: site công khai phải trả `401`. **Lệnh chuẩn hiện tại** |
| `-h` | Trợ giúp |

Biến ghi đè (mặc định giống PMS): `WEB_SSH_KEY`, `WEB_SSH_USER`, `WEB_SSH_HOST`, `WEB_SSH_PORT`, `WEB_REMOTE_DIR`, `WEB_REMOTE_DOCKER`, `WEB_IMAGE_REPO`, `WEB_HEALTH_TIMEOUT` (120 giây), `WEB_MIN_FREE_MB` (2048), `WEB_SMOKE_NETRC`, `WEB_BASIC_AUTH` (`on` hoặc `off`, mặc định `off`). Tham số `--basic-auth` / `--no-basic-auth` thắng biến; dùng cả hai tham số cùng lúc thì script thoát với mã 64.

### Chế độ truy cập STAGING

Script chỉ **kiểm** chế độ, không bao giờ đổi Caddy. PO chọn chế độ khớp với cấu hình Caddy hiện có; lệch thì script dừng ở phase B trước khi đổi gì.

| | Basic Auth tắt (mặc định của script, `./deploy-production.sh`; không phải trạng thái hiện tại) | Basic Auth bật (`./deploy-production.sh --basic-auth`; trạng thái và lệnh chuẩn hiện tại) |
| --- | --- | --- |
| Phase B, site công khai | `200` qua HTTPS cùng `X-Robots-Tag` có `noindex` và `nofollow`; `502`/`503`/`504` được chấp nhận vì Caddy và TLS đã trả lời mà website chưa chạy. `401` → BLOCKER nhắc dùng `--basic-auth`; không tới được hoặc mã khác → BLOCKER; thiếu `noindex, nofollow` khi `200` → BLOCKER | `401`; `200` → BLOCKER; không tới được → BLOCKER |
| Phase I, site công khai | Gọi thẳng qua HTTPS (có xác minh chứng chỉ, không `netrc`, không mật khẩu): `/api/health`, `/`, `/en`, `/robots.txt`. `200` và `noindex, nofollow` là đạt. Không tới được hoặc `502`/`503`/`504` → **rollback** (thử lại một lần sau 3 giây). Thiếu header, `401` hoặc mã khác → cảnh báo, không rollback (rollback chỉ đổi image, không sửa được Caddy) | `401` giữ nguyên; `200` không mật khẩu → rollback; có `netrc` thì kiểm `200`, `noindex` và `502`/`503`/`504` qua Caddy như trước |
| `netrc` | Không cần, không dùng | Tùy chọn |

Hai chế độ giống nhau ở mọi phần còn lại: SSH, kiểm VPS, TLS và DNS (curl luôn xác minh chứng chỉ), health, smoke trong container, PMS, khóa deploy, backup và rollback (phase J).

### Script làm gì

| Phase | Việc | Dừng khi |
| --- | --- | --- |
| A | Công cụ, ảnh instance, Git sạch, GHCR, khóa SSH | thiếu |
| B | Đọc VPS: `amd64`, STAGING và đúng domain, biến và độ dài secret, biến đa ngôn ngữ tới được website và đúng giá trị, không port, chỉ `hotel-web`, Caddy có alias, không khóa deploy (website, PMS), đĩa trống, một instance; site công khai đúng chế độ truy cập (tắt: `200` và `noindex, nofollow`; bật: `401`) | sai |
| C | `git archive` của `HEAD` + ảnh instance → build `linux/amd64`, tag `v<UTC>-<sha7>` | build lỗi |
| D | Kiểm kiến trúc, non-root, không `.env`, có server và banner | sai |
| E | Khóa trên VPS, kiểm lại, push, xác nhận package riêng tư | VPS đã đổi, push lỗi, package công khai |
| F | Backup `.env`, `compose.yaml`, `rollback.info` vào `backups/deploy-<UTC>/` | lỗi |
| G | VPS pull, kiểm digest và revision; chỉ sửa dòng `WEBSITE_IMAGE`; tạo lại chỉ `website` (dừng cũ rồi chạy mới) | lỗi |
| H | Healthy, 0 restart | → rollback |
| I | Trang vi/en, `/rooms`, robots, chuyển hướng, ảnh, banner, một instance, không port; PMS không trả phản hồi sai hợp đồng và không từ chối khóa hay cấu hình của website; tắt Basic Auth: định tuyến công khai qua HTTPS (mục "Chế độ truy cập STAGING"); bật Basic Auth: công khai không mật khẩu không được trả 200, có `netrc` thì Caddy phải tới được website | → rollback |
| J | Rollback | |

**Lỗi do website hoặc cấu hình triển khai thì rollback** (phase H, I).

**PMS tạm thời không khả dụng** (không gọi được, chưa công bố nội dung, giới hạn tần suất): giữ bản mới, trạng thái `DEPLOYED, PMS INTEGRATION NOT VERIFIED`. **Không nghiệm thu tích hợp và chưa mở đặt phòng**; khắc phục PMS rồi kiểm lại bằng trình duyệt hoặc deploy lại.

Cảnh báo khác (chưa kiểm được đường qua Caddy, container ngoài project đổi trong lúc deploy) cho trạng thái `SUCCESS WITH WARNINGS`: đọc phần Warnings. `SUCCESS` chỉ nói các trang smoke chạy; nghiệm thu tích hợp vẫn là bước thủ công của PO.

Log: `~/.hotel-website-deploy/logs/`. Mỗi lần build lưu thêm manifest SHA-256 của ảnh instance ở đó.

## 4. Rollback

**Tự động** khi health hoặc smoke lỗi: lưu log container lỗi (đã che secret) vào thư mục backup, trả `WEBSITE_IMAGE` cũ, tạo lại chỉ website. Lần đầu: xóa container website và trả `.env`. PMS không bị đụng.

**Thủ công** (trên VPS):

```bash
cd /opt/hotel-website
ls backups && cat backups/deploy-<UTC>/rollback.info
sed -i 's|^WEBSITE_IMAGE=.*|WEBSITE_IMAGE=<image cũ>|' .env
sudo docker compose config --quiet && sudo docker compose up -d --no-deps --pull never website
```

Tắt website (PMS không ảnh hưởng, domain website trả 502): `sudo docker compose stop website`.

Khi đã mở đặt phòng: đổi `BOOKING_ATTEMPT_SECRET` hoặc quay về bản trước FE-07 thì đóng đặt phòng và chờ ít nhất 1 giờ ([hướng dẫn triển khai mục 2.3](deployment-guide.md#23-đặt-phòng-adr-034)). Đổi cả PMS và website: PMS trước, website sau; quay lui website trước.

## 5. Vận hành

- **Gia cố Caddy (FE-09 M5):** áp dụng, access log của website và hoàn tác ở [runbook M5](staging-hardening-m5.md) (đã áp dụng 2026-12-07). Dựng lại `Caddyfile` hay `website.caddy` phải giữ dòng `import` của M5.
- **Đổi `deploy/compose.yaml`:** script chỉ cảnh báo khi tệp trên VPS khác. Chép tay (backup tệp cũ), `sudo docker compose config --quiet`, rồi deploy.
- **Dọn image cũ:** chỉ xóa theo tag, giữ bản đang chạy và ít nhất một bản trước: `sudo docker images ghcr.io/chutienkhoa/hotel-website`, `sudo docker image rm ghcr.io/chutienkhoa/hotel-website:<tag>`. **Không** `prune`: mất image rollback của PMS.
- Không `docker compose down` trên VPS khi không có lý do; không xóa network `hotel-web`.

| Thông báo | Việc cần làm |
| --- | --- |
| `network 'hotel-web' does not exist`, `Caddy ... not attached`, `no alias` | Mục 2.2, 2.4 |
| `is not reachable` | DNS, chứng chỉ, site Caddy |
| `answered 401: Basic Auth is enabled in Caddy` | Caddy đang bật Basic Auth: chạy `./deploy-production.sh --basic-auth`, hoặc tắt Basic Auth trong Caddy (việc của PMS) |
| `with --basic-auth STAGING must answer 401` / `expected 401` | Chạy với `--basic-auth` nhưng site đang mở: bỏ `--basic-auth`, hoặc bật lại Basic Auth trong Caddy |
| `without X-Robots-Tag 'noindex, nofollow'` | Site mở mà thiếu header chặn lập chỉ mục: sửa site Caddy trước khi deploy |
| `Working tree is not clean` | Commit hoặc bỏ thay đổi |
| `is set in ... .env but compose.yaml does not pass it` | `compose.yaml` trên VPS cũ hơn repo: mục "Đa ngôn ngữ" |
| `deployment lock exists` | Đợi lượt đang chạy; chắc chắn không còn lượt nào mới `rmdir` thư mục khóa (xóa `info` trong đó trước) |
| `could not pull and verify` | `sudo docker login ghcr.io` trên VPS |
| `is PUBLIC` | Đổi package sang private trên GitHub, chạy lại |
| `failed to start`, `Smoke tests failed` | Đã rollback; đọc `backups/deploy-<UTC>/failed-website.log` |
| `ROLLBACK FAILED` | Xem `sudo docker compose ps` và log, rollback thủ công |
