# Runbook: FE-09 M5, gia cố hạ tầng STAGING

**Trạng thái (2026-12-07): đã áp dụng trên STAGING, PO xác nhận hoạt động đúng.** Các kịch bản NOT VERIFIED giữ nguyên. Bản sao lưu `/opt/hotel-pms/backups/m5-20261207-105102`; kết quả ở [FE-09/01 mục 9.4](../specs/FE-09/01-spec-and-status.md#94-triển-khai-và-kiểm-trên-staging-2026-12-07-1051-utc). Các mục dưới giữ để tra cứu, hoàn tác và dựng lại. Chỉ dành cho STAGING. Không đổi mã website, mã PMS, Compose, `.env` hay CSDL. Không tắt Basic Auth.

Phạm vi và bằng chứng: [FE-09/01 mục 9](../specs/FE-09/01-spec-and-status.md#9-m5-gia-cố-hạ-tầng-2026-12-07).

## 1. Thay đổi trên VPS

| Tệp trong `/opt/hotel-pms` | Thay đổi | Nguồn trong repo website |
| --- | --- | --- |
| `caddy-sites/hardening-pms.snippet` | tệp mới | [`deploy/caddy/hardening-pms.snippet`](../../deploy/caddy/hardening-pms.snippet) |
| `caddy-sites/hardening-website.snippet` | tệp mới | [`deploy/caddy/hardening-website.snippet`](../../deploy/caddy/hardening-website.snippet) |
| `Caddyfile` | thêm **một dòng** `import sites/hardening-pms.snippet` trong khối PMS | [`build-candidate.sh`](../../deploy/caddy/build-candidate.sh) |
| `caddy-sites/website.caddy` | thêm **một dòng** `import hardening-website.snippet` | như trên |

Áp dụng bằng `caddy reload`: không tạo lại container, không gián đoạn dự kiến. Access log ghi vào volume `caddy_data` sẵn có (`/data/access-logs/`), nên không cần mount mới.

## 2. Quyết định và hệ quả

| # | Điểm | Hệ quả |
| --- | --- | --- |
| 1 | HSTS (PO, 2026-12-07): hai tên miền PMS **giữ nguyên** `max-age=31536000; includeSubDomains` do PMS gửi; chỉ website thêm `max-age=300`; không `preload` | `hardening-pms.snippet` không đặt HSTS. Câu trả lời do Caddy tự viết trên tên miền PMS (404 bị chặn, 502) không có HSTS, như trước M5 |
| 2 | Website là tên miền con của `pmshotelvietnam.com` | Trình duyệt đã từng vào `https://pmshotelvietnam.com` đã ép HTTPS cho `customer.` trong một năm nhờ `includeSubDomains` của tên miền cha. `max-age=300` của website chỉ có tác dụng với trình duyệt chưa vào tên miền cha và không rút ngắn chính sách kế thừa. Gỡ M5 không gỡ được HSTS kế thừa đó |
| 3 | Mọi nơi gọi `https://pmshotelvietnam.com/api/public/v1` từ ngoài container website nhận `404`, kể cả có service key | Gồm website chạy trên Mac trỏ `PMS_ORIGIN` vào STAGING (tệp `.env.staging` cục bộ). LOCAL với `PMS_ORIGIN=http://localhost:8080` không đổi |
| 4 | Chỉ địa chỉ `172.19.0.10` được gọi public API | Đổi `WEBSITE_INTERNAL_IP` phải sửa cả `hardening-pms.snippet` (hai bản), `trusted_proxies` trong `Caddyfile` và `LOGIN_THROTTLE_TRUSTED_PROXIES` |
| 5 | `Caddyfile` nay phụ thuộc `caddy-sites/hardening-pms.snippet` | Xóa tệp hoặc bỏ mount `caddy-sites` khi dòng `import` còn đó thì Caddy không reload và không khởi động được |
| 6 | Header bí mật giữa Caddy và website chưa làm (PO, 2026-12-07) | Còn trong [danh sách sẵn sàng production](production-readiness-checklist.md), cổng G-2 |

**M5 sống qua các lần deploy:** script deploy PMS chỉ tạo lại `app`, script deploy website chỉ tạo lại `website`; không script nào ghi `Caddyfile` hay `caddy-sites/`. Rủi ro duy nhất là bước làm tay dựng lại tệp Caddy từ mẫu: tệp mẫu và runbook hạ tầng ở repo PMS (`scripts/deploy/caddy/`, `docs/operations/website-staging-infrastructure.md`) đã có hai dòng `import` và hai snippet. `scripts/deploy/test-caddy-hardening.sh` báo lỗi khi hai repo lệch nhau.

## 3. Chuẩn bị (không ảnh hưởng dịch vụ)

Trên Mac, gõ `bash` trước khi dán các khối lệnh (`zsh` mặc định không nhận chú thích `#` cuối dòng).

Trên Mac, trong repo website (tệp chưa commit vẫn chép được):

```bash
H=ubuntu@51.161.153.23; K=~/.ssh/ovh_hotel_pms
ssh -i $K $H 'mkdir -m 700 /opt/hotel-pms/m5-candidate'
scp -i $K deploy/caddy/build-candidate.sh deploy/caddy/hardening-pms.snippet deploy/caddy/hardening-website.snippet $H:/opt/hotel-pms/m5-candidate/
shasum -a 256 deploy/caddy/*
```

Trên VPS:

```bash
cd /opt/hotel-pms
sha256sum m5-candidate/*                       # bằng các mã in trên Mac
mkdir .deploy.lock && mkdir /opt/hotel-website/.deploy.lock && echo "đã giữ hai khóa"
sha256sum Caddyfile caddy-sites/website.caddy
# Khảo sát 2026-12-07: Caddyfile dcd8981f…, website.caddy a4fa9f05…. Khác: DỪNG và báo lại.
```

Lấy mốc trước khi đổi, trên Mac:

```bash
for u in https://pmshotelvietnam.com/login https://www.pmshotelvietnam.com/login \
  https://pmshotelvietnam.com/email-assets/theme/v1/hotel-banner.jpg \
  https://pmshotelvietnam.com/api/integrations/sepay/m5-probe/webhook \
  https://customer.pmshotelvietnam.com/; do curl -sS -m 15 -o /dev/null -w "%{http_code} $u\n" "$u"; done | tee /tmp/m5.before
```

Và trên VPS, đường website → PMS (chỉ in mã trạng thái, không in khóa):

```bash
sudo docker exec -i hotel-website node - <<'JS'
const call = (h) => fetch(process.env.PMS_ORIGIN + '/api/public/v1/site-config?locale=vi', { headers: h }).then((r) => r.status)
Promise.all([call({}), call({ 'X-PMS-Service-Key': process.env.PMS_PUBLIC_SERVICE_KEY })])
  .then(([a, b]) => console.log('không khóa', a, '| có khóa', b))
JS
# kỳ vọng: không khóa 401 | có khóa 200
```

## 4. Dựng bản ứng viên và kiểm cấu hình

```bash
cd /opt/hotel-pms
B="backups/m5-$(date -u +%Y%m%d-%H%M%S)" && mkdir -m 700 "$B" &&
  cp -p Caddyfile "$B/Caddyfile.bak" && cp -p caddy-sites/website.caddy "$B/website.caddy.bak" &&
  cmp Caddyfile "$B/Caddyfile.bak" && cmp caddy-sites/website.caddy "$B/website.caddy.bak" &&
  echo "$B" > backups/m5-latest && echo "backup khớp: $B"
bash m5-candidate/build-candidate.sh /opt/hotel-pms /opt/hotel-pms/m5-candidate/out
diff Caddyfile m5-candidate/out/Caddyfile                              # đúng 1 dòng thêm
diff caddy-sites/website.caddy m5-candidate/out/caddy-sites/website.caddy   # đúng 1 dòng thêm
CIMG=$(sudo docker inspect hotel-pms-caddy --format '{{.Image}}')
sudo docker run --rm --network none \
  -v "$PWD/m5-candidate/out/Caddyfile":/etc/caddy/Caddyfile:ro \
  -v "$PWD/m5-candidate/out/caddy-sites":/etc/caddy/sites:ro \
  -v "$PWD/email-assets.caddy":/etc/caddy/email-assets.caddy:ro \
  "$CIMG" caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile      # Valid configuration
```

Cảnh báo "input is not formatted" đã có từ khối PMS hiện tại. Không `Valid configuration` hoặc `diff` khác một dòng: **dừng**.

## 5. Áp dụng

Chỉ dùng `cp` (ghi tại chỗ). Không `mv`, không `sed -i` trên `Caddyfile`: container sẽ giữ tệp cũ.

```bash
cd /opt/hotel-pms
cp m5-candidate/out/caddy-sites/*.snippet caddy-sites/
cp m5-candidate/out/caddy-sites/website.caddy caddy-sites/website.caddy
cp m5-candidate/out/Caddyfile Caddyfile
sha256sum Caddyfile
sudo timeout 60 docker compose exec -T --interactive=false caddy sha256sum /etc/caddy/Caddyfile </dev/null   # bằng dòng trên
sudo timeout 60 docker compose exec -T --interactive=false caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile </dev/null
```

Gọi API quản trị Caddy trong container bằng `127.0.0.1:2019`, không dùng `localhost` (`wget` chọn `::1` và bị từ chối).

Reload lỗi thì Caddy giữ cấu hình cũ đang chạy; làm mục 7 để tệp trên đĩa khớp lại.

## 6. Kiểm sau khi áp dụng

**Từ Internet (trên Mac):**

```bash
for h in pmshotelvietnam.com www.pmshotelvietnam.com; do
  for p in /api/public/v1 /api/public/v1/site-config '/api;x/public/v1/site-config'; do
    curl -sS -m 15 --path-as-is -o /dev/null -w "%{http_code} $h$p\n" "https://$h$p"; done; done          # tất cả 404
curl -sS -m 15 -o /dev/null -w '%{http_code}\n' -H 'X-Forwarded-For: 172.19.0.10' -H 'X-Client-IP: 172.19.0.10' \
  -H 'Forwarded: for=172.19.0.10' https://pmshotelvietnam.com/api/public/v1/site-config                    # 404
read -rp 'Tên Basic Auth: ' WU
curl -sS -m 15 -u "$WU" -o /dev/null -w '%{http_code}\n' https://customer.pmshotelvietnam.com/api/public/v1/site-config   # hỏi mật khẩu, 404
for h in pmshotelvietnam.com www.pmshotelvietnam.com customer.pmshotelvietnam.com; do
  echo "== $h"; curl -sS -m 15 -o /dev/null -D - "https://$h/" | grep -i '^strict-transport'; done
# hai tên miền PMS: max-age=31536000 ; includeSubDomains (như trước); customer: max-age=300. Mỗi nơi đúng một dòng
for u in $(awk '{print $2}' /tmp/m5.before); do curl -sS -m 15 -o /dev/null -w "%{http_code} $u\n" "$u"; done | diff /tmp/m5.before - && echo "như trước"
```

**Trên VPS:**

```bash
curl -sS -m 15 -o /dev/null -w '%{http_code}\n' --resolve pmshotelvietnam.com:443:127.0.0.1 https://pmshotelvietnam.com/api/public/v1/site-config   # 404
# chạy lại khối node ở mục 3: không khóa 401 | có khóa 200
sudo docker logs hotel-pms-app 2>&1 | grep -c 'Ignoring X-Forwarded-For'          # 0
sudo docker exec hotel-pms-caddy tail -n 3 /data/access-logs/website.log          # có dòng; địa chỉ kết thúc bằng .0
sudo docker exec hotel-pms-caddy grep -cE '"headers"|"remote_ip"|"user_id"|\?' /data/access-logs/website.log      # 0
```

**Bằng trình duyệt (PO):** website `/` và `/en`, trang phòng và ảnh, tìm phòng, Liên hệ; đăng nhập PMS Admin. Sau đó đọc `sudo docker logs --since 15m hotel-website 2>&1 | grep '"event":"pms_call"' | grep -vcE '"outcome":"(success|not-modified)"'` (kỳ vọng `0`). Webhook SePay: xác nhận lần giao kế tiếp trên trang quản trị SePay thành công; **không** tạo giao dịch chỉ để thử.

Một mục không đạt: hoàn tác ngay. Xong thì xóa `/opt/hotel-pms/m5-candidate` (có bản sao `website.caddy` chứa hash Basic Auth) và nhả khóa: `rmdir /opt/hotel-website/.deploy.lock /opt/hotel-pms/.deploy.lock`.

## 7. Hoàn tác

```bash
cd /opt/hotel-pms; B=$(cat backups/m5-latest)
cp "$B/Caddyfile.bak" Caddyfile
cp "$B/website.caddy.bak" caddy-sites/website.caddy
sudo timeout 60 docker compose exec -T --interactive=false caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile </dev/null
curl -sS -m 15 -o /dev/null -w '%{http_code}\n' https://pmshotelvietnam.com/login      # 200
```

Hai tệp `.snippet` có thể để lại (không còn được import). Trình duyệt nhớ HSTS mới của website tối đa 5 phút (HSTS kế thừa từ tên miền cha không đổi). Tệp access log ở lại trong volume.

Có thể hoàn tác riêng từng phần bằng cách xóa khối tương ứng trong snippet rồi reload.

## 8. Vận hành

| Việc | Cách |
| --- | --- |
| Đọc access log | `sudo docker exec hotel-pms-caddy tail -n 100 /data/access-logs/website.log`; tệp cũ nén `.gz` cùng thư mục |
| Xoay và lưu | tệp mới mỗi ngày hoặc khi đạt 10 MiB; tối đa 14 tệp cũ, không giữ quá 14 ngày. Dọn dẹp xảy ra lúc xoay, nên không có truy cập thì tệp cũ còn lại tới lần ghi sau |
| Trần dung lượng | khoảng 150 MiB nếu không nén được; bị gửi dồn dập thì số ngày giữ ngắn lại, dung lượng không tăng |
| Tăng HSTS website | sửa `max-age` trong `hardening-website.snippet` (hai bản) rồi reload. Đề xuất: 300 → 86400 → 2592000 → 31536000, mỗi bước PO duyệt sau vài ngày ổn định. `includeSubDomains` và `preload` là quyết định riêng |
