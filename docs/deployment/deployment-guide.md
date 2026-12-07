# Hướng dẫn triển khai Hotel Website V2A

**Runbook đề xuất.** Cần chốt hosting, Next.js runtime, cách build và quyền vận hành trước khi chạy. Kiến trúc yêu cầu môi trường hỗ trợ render phía server và Route Handler cho giao dịch booking. Static export chỉ cung cấp tài nguyên tĩnh và không hỗ trợ những phần này. [Kiến trúc client](../coding-rules/client-architecture.md), [Triển khai Next.js](https://nextjs.org/docs/app/getting-started/deploying#static-export)


> **Cập nhật 2026-12-07 (FE-09 M8), thay câu "chưa triển khai lên STAGING" dưới đây:** image STAGING ghi nhận sau đó (`d7df264`) đã chứa giới hạn Liên hệ theo khách và trần cache ảnh ([FE-09/02 mục 7](../specs/FE-09/02-final-security-acceptance-report.md#7-trạng-thái-staging)).
>
> **Trạng thái 2026-12-07 (WEB-FINAL-A8):** mã Website V1 (gồm giới hạn Liên hệ theo khách và trần cache ảnh 256 MB) hoàn thành phát triển và nghiệm thu LOCAL, **chưa triển khai lên STAGING**; việc triển khai cần chỉ thị riêng của PO, lệnh chuẩn `./deploy-production.sh --basic-auth`, giữ Basic Auth. Không đổi biến môi trường, không migration. Thứ tự: PMS đích đã có PMS-WEB-06 (V105) và PMS-WEB-08, rồi Website. Chi tiết và tác động: [WEB-FINAL/02 mục 7.3](../specs/WEB-FINAL/02-website-v1-closeout.md). Triển khai production **chưa được phép**: các cổng thương mại còn mở.

## 1. Chuẩn bị bản phát hành và đích triển khai

- **Thứ tự từ UI-01…UI-03 (2026-11-29): triển khai PMS trước, website sau; quay lui website trước, PMS sau.** Website đọc nội dung bằng `?locale=`; PMS cũ bỏ qua tham số và trả hình dạng cũ, website từ chối theo schema và hiện trạng thái gián đoạn. Website cũ chạy đúng trên PMS mới.
- Ghi revision và định danh bản build, phiên bản hợp đồng PMS tương thích, môi trường đích, người phê duyệt và bản đã xác minh để quay lui. Dùng lệnh build và kiểm tra từ repo sau khi chúng được thiết lập.
- Đối chiếu bản đồ **khách sạn → canonical domain → instance Next.js → PMS upstream**. Xác minh quyền sở hữu custom domain, HTTPS, alias và danh sách host hợp lệ. Kiểm tra kết nối từ runtime Next.js tới đúng PMS qua cấu hình tin cậy. [Cấu hình môi trường](../development/environment-variables.md)
- Xác nhận cơ chế giới hạn truy cập staging và cô lập staging với production. Xác nhận cách cấp bí mật, xoay khóa, làm mới cache nội dung công bố và kiểm tra cache giao dịch. [Bảo mật](../security/README.md)

## 2. Kiểm tra bản phát hành trên staging

1. Triển khai bản dự kiến phát hành với cấu hình staging. Kiểm tra khả năng phục vụ trang công khai, đúng thương hiệu và kết nối tới PMS test. Kiểm tra log ứng dụng và proxy theo nhóm lỗi đã lọc.
2. Chạy các ca nghiệm thu liên quan với dữ liệu giả lập. Kiểm tra canonical và sitemap theo cấu hình đích. Luồng gửi và kết quả booking nằm ngoài sitemap. Trang kết quả dùng `noindex` nếu có. Kiểm tra các phản hồi giao dịch có `Cache-Control: no-store` và CDN tôn trọng chỉ thị.
3. Xác minh trước cơ chế ngừng nhận booking và quay lui website. Ghi các lỗi hoặc ca chưa xác minh còn chặn việc mở booking. Xin phê duyệt cho bản build, cấu hình đích và phạm vi phát hành trước khi chuyển traffic. [Tiêu chí nghiệm thu](../requirements/acceptance-criteria.md)

### 2.1 Cổng kiểm bắt buộc trước phát hành

Bổ sung 2026-11-29 (FE-04 Closeout, CL-2). Chạy với đúng PMS của bản phát hành; mục chưa đạt thì **không phát hành**.

| # | Kiểm | Đạt khi |
| --- | --- | --- |
| 1 | Nội dung đã công bố đúng [schema canonical](../development/contracts/public-api-v1/README.md): trên staging, mở trang chủ và mọi trang công khai **ở cả `vi` và `en`** (gồm chi tiết từng loại phòng khi đã có), rồi đọc log website | Không bản ghi `pms_call` nào có `outcome` bắt đầu bằng `invalid-response`. Nếu có `invalid-response:schema`, `invalidPaths` nêu trường sai (mỗi lần thường một trường): sửa tại PMS, công bố lại và kiểm lại. Operation chưa có trang nào gọi tới thì ghi rõ là chưa kiểm |
| 2 | `heroTitle` của bản đã công bố hợp lệ và không rỗng (lệnh bên dưới) | Lệnh thoát mã 0 |
| 3 | `bookingEnabled` ở `site-config` | `false` cho tới khi luồng đặt phòng (FE-06, FE-07) hoàn thành. PO yêu cầu ngày 2026-11-30: nếu FE-07 chưa xong thì **tạm đóng đặt phòng trước khi phát hành website**, cả Staging; PO đặt trong PMS Admin |
| 4 | Giới hạn tần suất theo từng khách ([mục 2.2](#22-địa-chỉ-khách-và-giới-hạn-tần-suất-adr-032), [số đo](../specs/FE-04/03-api-integration.md#5-ngân-sách-lời-gọi-và-giới-hạn-tần-suất)) | Các bước kiểm ở mục 2.2 đạt trên staging bằng hai mạng thật. **Chặn phát hành production**; phần chống bot còn lại đánh giá ở FE-09, kiểm ở FE-11 |

Lệnh cho mục 2. Đặt `PMS_ORIGIN` và `PMS_PUBLIC_SERVICE_KEY` trong shell từ nơi giữ bí mật của môi trường đó; không gõ khóa vào dòng lệnh (khóa đi qua stdin của `curl`):

```bash
printf 'header = "X-PMS-Service-Key: %s"\n' "$PMS_PUBLIC_SERVICE_KEY" |
  curl -sS --fail -K - "$PMS_ORIGIN/api/public/v1/website-content?locale=vi" |
  node -e 'const t=JSON.parse(require("fs").readFileSync(0,"utf8")).content?.heroTitle;
    if(typeof t!=="string"||!t.trim()){console.error("heroTitle không hợp lệ");process.exit(1)}
    console.log("heroTitle hợp lệ")'
```

Từ [FE-09 M5](staging-hardening-m5.md) (2026-12-07), STAGING chỉ cho container website gọi public API: lệnh này nhận `404` từ máy khác. Khi đó chạy trong container website, nơi đã có sẵn hai biến:

```bash
sudo docker exec -i hotel-website node - <<'JS'
fetch(process.env.PMS_ORIGIN + '/api/public/v1/website-content?locale=vi', { headers: { 'X-PMS-Service-Key': process.env.PMS_PUBLIC_SERVICE_KEY } })
  .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
  .then((b) => { const t = b.content?.heroTitle; if (typeof t !== 'string' || !t.trim()) throw new Error('heroTitle không hợp lệ'); console.log('heroTitle hợp lệ') })
  .catch((e) => { console.error(e.message); process.exit(1) })
JS
```

### 2.2 Địa chỉ khách và giới hạn tần suất (ADR 032)

Bổ sung 2026-11-30 (FE-06.1; PO nghiệm thu ở phạm vi Local ngày 2026-12-01). Áp dụng khi triển khai website cùng VPS với PMS (FE-11). **Chưa áp dụng cho production.** Trên STAGING, phần cấu hình phía PMS đã áp dụng và được PO nghiệm thu ngày 2026-12-01; website chưa deploy. Các điều kiện bắt buộc trước production: F11-IP-1…6 ở [lộ trình mục 29](../specs/frontend/01-implementation-roadmap.md#29-nghiệm-thu-fe-061-2026-12-01).

```text
Khách ─▶ Caddy ─▶ website:3000 ─▶ Caddy (tên miền PMS, mạng nội bộ) ─▶ app:8080
          ghi đè X-Client-IP        giữ X-Forwarded-For của website        PMS tin Caddy và website
```

Cấu hình đầy đủ (Caddyfile, Compose, `.env`) và cùng bộ điều kiện F11-IP-1…6 do **repo PMS** giữ: `docs/deployment/HOTEL_PMS_OVHCLOUD_DEPLOYMENT_GUIDE.md` mục 14.11, `scripts/deploy/caddy/website.Caddyfile.example`, `scripts/deploy/compose.website.example.yaml`.

| Nơi | Giá trị |
| --- | --- |
| Caddy, site website | `header_up X-Client-IP {remote_host}` |
| Caddy, khối toàn cục | `trusted_proxies static <IP website>/32` |
| Caddy, log | **bắt buộc** bỏ `request>headers` và địa chỉ khỏi log (nếu không, lỗi upstream ghi khóa dịch vụ PMS và địa chỉ khách); khối `log` có trong tệp mẫu |
| Mạng Docker | `web` (IPv4): chỉ Caddy và website; website không có `ports:`; Caddy mang bí danh tên miền PMS trong `web` |
| Website | `TRUSTED_CLIENT_IP_HEADER=x-client-ip`, `PMS_ORIGIN=https://<tên-miền-PMS>`, `CANONICAL_ORIGIN=https://<tên-miền-website>`, `ALLOWED_HOSTS`, `PMS_PUBLIC_SERVICE_KEY`, `BOOKING_ATTEMPT_SECRET` ([mục 2.3](#23-đặt-phòng-adr-034)), `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` ([mục 2.5](#25-chống-bot-turnstile-fe-09-m4)) |
| PMS | `LOGIN_THROTTLE_TRUSTED_PROXIES=<IP Caddy mạng backend>/32,<IP website>/32` |

Cấu hình phía website cần: **image website** (`Dockerfile` ở gốc repo, [mục 2.4](#24-image-website-stg-web-02)).

Cập nhật 2026-12-01 (STG-WEB, PO chấp thuận): website chạy **Compose project riêng** trên network ngoài `hotel-web`, không gộp vào Compose của PMS như tệp mẫu; log Caddy phải che thêm `idempotencyKey` trong URL. Cấu hình đề xuất, điều kiện và trình tự: [STG-WEB/01](../specs/STG-WEB/01-survey-report.md#3-kiến-trúc-được-chấp-thuận), [STG-WEB/02](../specs/STG-WEB/02-decisions-and-deployment-sequence.md).

| Giới hạn | Mức mỗi phút | Ghi chú |
| --- | --- | --- |
| PMS theo khách: dữ liệu · ảnh | 60 · 300 | không đổi |
| PMS cả khóa dịch vụ | 600 | không đổi |
| Website theo khách: tìm · báo giá | 20 · 6 (và 30 báo giá/giờ) | áp ở hai cửa đặt phòng (FE-06) |
| Website cả instance: tìm · báo giá | 100 · 30 | như trên |
| Website theo khách: mở lần đặt · gửi · kiểm tra | 10 · 5 (và 20 lượt gửi/giờ) · 30 | ba cửa đặt phòng (FE-07) |
| Website cả instance: mở lần đặt · gửi · kiểm tra | 30 · 15 · 60 | như trên |
| Website theo khách: gửi lời nhắn liên hệ | 2 (và 5/giờ) | F9-CON-1, WEB-FINAL-A3; khách không xác định dùng chung một bộ đếm |
| Website cả instance: gửi lời nhắn liên hệ · PMS cả khách sạn | 5 · 20/giờ | không đổi |

**Một instance website** trong phạm vi V1 (PO, 2026-12-01). Bộ đếm website nằm trong bộ nhớ: nhiều instance thì mỗi instance đếm riêng và khởi động lại thì xóa. Không chạy nhiều instance khi chưa có quyết định mới.

**Kiểm log cũ trước khi áp cấu hình** (F11-IP-3). Làm **trước** `docker compose up -d`: tạo lại container Caddy thì log của container cũ mất. Chỉ đếm, không in dòng log hay khóa:

```bash
sudo docker compose logs caddy | grep -ci 'x-pms-service-key'
```

Kiểm cả bản log đã sao lưu hoặc gom đi nơi khác. Kết quả khác `0` là khóa đã bị ghi: đổi `PMS_PUBLIC_SERVICE_KEY` ở cả PMS và website, rồi xử lý bản log chứa khóa cũ.

**Bắt buộc kiểm trên staging trước production** (RL-09; các bước chi tiết ở hướng dẫn PMS mục 14.11): (0) khởi động lại `app` khi có truy cập rồi tìm trong log Caddy: không có khóa, header hay địa chỉ; (1) không cổng website nào được publish; (2) danh sách tin cậy đúng hai `/32`; (3) không có log `Ignoring X-Forwarded-For` ở PMS và `client_ip_unavailable` ở website; (4) hai mạng có IP công khai khác nhau, một bên vượt mức không ảnh hưởng bên kia; (5) tự gửi `X-Client-IP`, `X-Forwarded-For` giả không thoát được giới hạn; (6) kiểm lại giới hạn đăng nhập quản trị. Xác minh NAT: Caddy nhận địa chỉ công khai thật của khách, không phải địa chỉ gateway Docker. Có IPv6 thì lặp (4) bằng IPv6; chưa kiểm thì không tạo bản ghi AAAA.

### 2.3 Đặt phòng (ADR 034)

Bổ sung 2026-12-01 (FE-07 M1). PO chấp nhận **một instance website** cho V2A cùng ngày (Q7-3). **Chưa áp dụng cho môi trường nào.**

| Điều kiện | Vì sao |
| --- | --- |
| Đặt `BOOKING_ATTEMPT_SECRET` (khác nhau giữa các môi trường, khác khóa dịch vụ) **trước khi** triển khai bản website có mã FE-07 | thiếu biến thì website ngoài localhost **không khởi động** |
| PMS giữ khóa idempotency ≥ 48 giờ, báo giá ≤ 1 giờ (`security.public-api` của PMS); đồng hồ hai bên đồng bộ (NTP, lệch dưới 2 phút) | quy tắc khôi phục dựa vào các điều này |
| Không mở đặt phòng production trước khi FE-08 hoàn thành, chống bot (`hotel-system#154`) đã xử lý, hạng mục đặt trùng khi mất cookie (P3) đã xử lý. **Cập nhật 2026-12-07:** P3 đã xử lý ở PMS bằng PMS-WEB-06 (V105, mỗi báo giá một đặt phòng; xem [WEB-FINAL/01](../specs/WEB-FINAL/01-gap-reconciliation-and-scope-freeze.md)); còn lại là xác nhận V105 đã chạy trên môi trường đích | D9, D13, Q7-2 |

**Ràng buộc một instance.** Sổ lần gửi chống đặt trùng và bộ đếm giới hạn nằm trong bộ nhớ của **một tiến trình** Node.

| Ràng buộc | Cụ thể |
| --- | --- |
| Đúng một tiến trình phục vụ website | một container, một `next start`; không `replicas` > 1, không chế độ cluster, không cân bằng tải qua nhiều bản, không nền tảng serverless tự nhân bản |
| Thay bản khi đặt phòng đang mở | **dừng bản cũ rồi mới chạy bản mới**; không blue-green hay rolling có hai bản cùng phục vụ. Muốn chạy chồng: đóng đặt phòng trong PMS Admin trước, chờ ≥ 1 giờ |
| Khởi động lại | an toàn nhưng khách đang chưa rõ kết quả phải chờ lâu hơn (website hỏi lại PMS và chờ hết hạn báo giá); bộ đếm giới hạn về 0 |
| Quay lui về bản không có FE-07 | đóng đặt phòng trước, chờ ≥ 1 giờ: bản cũ không kiểm tra được lượt đang mở |
| Đổi `BOOKING_ATTEMPT_SECRET` | đóng đặt phòng, chờ ≥ 1 giờ: lượt đang mở mất khả năng theo dõi |
| Cần hơn một instance | quyết định mới: sổ lần gửi và bộ đếm phải chuyển sang kho dùng chung |

**Kiểm trước khi mở đặt phòng:** số container website đang phục vụ bằng 1; hai giá trị của PMS ở bảng trên đúng; biến bí mật đã đặt (không in giá trị).

### 2.4 Image website (STG-WEB-02)

```bash
docker buildx build --platform linux/amd64 --load -t hotel-website:<tag> .
```

- Build từ thư mục có `public/instance/` của đúng instance (ảnh không nằm trong Git). Thiếu `hero.json`, liên kết hỏng hay thiếu tệp được khai thì build thất bại; instance không có banner dùng `--build-arg INSTANCE_ASSETS=none`.
- Không biến cấu hình hay secret nào cần lúc build. Container nhận các biến [cấu hình](../development/environment-variables.md) lúc chạy.
- Chạy `node server.js` bằng người dùng `node`, cổng 3000; health check gọi `/api/health` (không gọi PMS).
- Chi tiết và kết quả kiểm: [STG-WEB/03](../specs/STG-WEB/03-packaging.md). Deploy STAGING (đang bật Basic Auth) bằng `./deploy-production.sh --basic-auth` theo [runbook](staging-runbook.md). STAGING đã được triển khai và PO nghiệm thu hạ tầng ngày 2026-12-01; **production chưa có đích triển khai**.

### 2.5 Chống bot Turnstile (FE-09 M4)

| Điều kiện | Vì sao |
| --- | --- |
| Tạo widget Turnstile (chế độ **Managed**) cho đúng tên miền website của môi trường, trước khi triển khai bản có M4 | Hostname không khớp `ALLOWED_HOSTS` thì mọi lượt gửi bị từ chối |
| Đặt `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` thật **trước khi** triển khai | Thiếu hoặc là khóa thử thì website ngoài localhost **không khởi động** |
| Mạng của máy chủ website gọi ra được `https://challenges.cloudflare.com` | Không gọi được thì gửi đặt phòng và lời nhắn bị từ chối |
| Chính sách quyền riêng tư công bố (VI, EN) nêu việc dùng Cloudflare Turnstile | Trình duyệt khách gọi bên thứ ba |
| Sau triển khai, **tự gửi thử** một lời nhắn và (khi đặt phòng mở) một đặt phòng thử | Smoke test chỉ đọc, không phát hiện được khóa bí mật sai. Log website `turnstile_unverified` nêu lý do |

Quay lui về bản trước M4 không cần bỏ hai biến (bản cũ bỏ qua). STAGING: [runbook](staging-runbook.md#turnstile-fe-09-m4).

## 3. Đưa vào phục vụ và theo dõi

- Sau phê duyệt, triển khai bản đã xác minh với cấu hình production. Nếu phải build riêng cho production, ghi định danh bản build từ revision đã duyệt và kiểm tra phần bị ảnh hưởng bởi cấu hình build trước khi chuyển traffic. Kiểm tra DNS/TLS, domain chính và alias, branding, danh mục công bố, canonical, sitemap và khả năng kết nối đúng PMS. Thực hiện smoke production bằng thao tác chỉ đọc.
- Trước khi mở booking thật, đối chiếu bằng chứng tích hợp PMS test, biện pháp chống lạm dụng và quy trình hỗ trợ khách khi kết quả chưa rõ. Theo dõi lỗi, timeout và khả năng kết nối theo nhóm thao tác. Chốt ngưỡng và kênh cảnh báo cùng bên vận hành.

## 4. Dừng mở booking hoặc quay lui

1. Nếu sai khách sạn/upstream, sai trạng thái booking, có dấu hiệu lộ dữ liệu hoặc lỗi giao dịch nghiêm trọng, dùng biện pháp ngừng nhận booking đã duyệt. Ghi thời điểm, revision và nhóm lỗi đã lọc.
2. Quay về bản website và cấu hình tương thích đã xác minh theo quy trình của hạ tầng. Giữ khóa hiện hành hợp lệ. Kiểm tra lại domain, upstream, cache và smoke test. Việc quay lui website chỉ tác động đến bản website đang phục vụ. PMS quản lý các giao dịch đã ghi.
3. Phối hợp với PMS để đối soát các lượt gửi chưa rõ kết quả theo hợp đồng. Dùng bằng chứng sau quay lui để quyết định khi nào mở lại booking. [Tích hợp PMS](../development/api-integration.md)

**Cần chốt để vận hành** — Nền tảng hosting và runtime, quy trình build/phát hành, DNS/TLS, lưu bí mật, cơ chế làm mới cache, kiểm tra trạng thái ứng dụng, cảnh báo, ngừng nhận booking và rollback.
