# STG-WEB-02: đóng gói image Docker

Ngày 2026-12-01, trên `develop` `bca9d35`, chưa commit. Chưa push image, chưa deploy, không chạm VPS hay repo PMS. Không đổi nghiệp vụ hay giao diện. Trạng thái: **PO đã nghiệm thu** (2026-12-01).

## 1. Thay đổi

| Tệp | Nội dung |
| --- | --- |
| `Dockerfile` | Ba tầng deps → build → runtime; health check |
| `.dockerignore` | Danh sách cho phép: chỉ thứ build cần mới vào context |
| `scripts/prepare-instance-assets.mjs` | Chạy lúc build: thay liên kết ảnh instance bằng tệp thật, kiểm `hero.json` |
| `src/app/api/health/route.ts` và test | `GET /api/health`: 200, `no-store`, `noindex`, không gọi PMS |
| `next.config.ts` | `output: 'standalone'` |

## 2. Build và chạy

```bash
docker buildx build --platform linux/amd64 --load -t hotel-website:stg-web-02 .
```

| Mục | Giá trị |
| --- | --- |
| Base | `node:24.22.3-bookworm-slim`, ghim digest của image index; build dừng nếu khác `.nvmrc` |
| pnpm | Phiên bản lấy từ `packageManager`; `pnpm install --frozen-lockfile` |
| Runtime | `node server.js`, người dùng `node` (uid 1000); chỉ `.next/cache` ghi được |
| Biến đặt sẵn | `NODE_ENV=production`, `HOSTNAME=0.0.0.0`, `PORT=3000`, `NEXT_TELEMETRY_DISABLED=1`. Không biến cấu hình, không secret |
| Biến lúc chạy | Sáu biến ở [cấu hình môi trường](../../development/environment-variables.md); đổi giá trị không cần build lại |
| Health check | Mỗi 30 giây, `bash` gọi `/api/health` trong container, hạn 10 giây |
| Kích thước | Nội dung nén khoảng 131 MB; trên đĩa máy phát triển 465 MB |

**Ảnh instance (Q5).** `public/instance/` không được Git quản lý, gồm liên kết tượng trưng tới `public/images`. Build từ thư mục có ảnh đó; image mang tệp thật. Build thất bại khi thiếu `hero.json`, liên kết hỏng, hoặc thiếu tệp được khai. Instance không có banner: `--build-arg INSTANCE_ASSETS=none`. Hiện có 8 vị trí banner; `booking` không khai nên dùng biến thể không ảnh. Thư mục `instance/gallery` (không còn được đọc) vẫn vào image. Chính sách quản lý ảnh không đổi, không commit ảnh instance.

## 3. Kết quả kiểm tra

PMS dùng mock (`e2e/support/mock-pms`, dữ liệu trình diễn, đặt phòng đóng); secret tổng hợp.

| Kiểm | Kết quả |
| --- | --- |
| Build `linux/amd64` trên Mac arm64 | Đạt; lần đầu khoảng 2 phút. `linux/arm64` cũng build được |
| Build context | 25 MB; 12 tệp bẫy (`.env*`, `.pem`, `.key`) trong bản sao đều bị loại |
| Container chạy, health | Healthy sau 2–4 giây, 0 restart; vẫn healthy khi container không có mạng tới PMS |
| Cấu hình kiểu STAGING (HTTPS canonical, header địa chỉ khách) | 22 trang vi/en trả 200 đúng `lang`; 349 tài nguyên không lỗi; 8 banner trả tệp và ảnh tối ưu; `/vi`, `/manage` chuyển hướng đúng; 404 đúng; `robots`, `sitemap`, canonical theo biến; `POST` từ origin lạ 403 |
| Lời gọi tới PMS mock | Đều `success` hoặc `not-modified`; trang gửi đúng `X-Forwarded-For`, lời gọi ảnh của bộ tối ưu không mang địa chỉ (đúng ADR 032) |
| Trình duyệt Chromium, cùng image đổi sang cấu hình localhost | Trang chủ, phòng, chi tiết phòng và 6 trang khác ở vi, en: ảnh và banner hiển thị, đổi ngôn ngữ và chuyển trang chạy, 0 lỗi console, 0 phản hồi lỗi cùng origin. Bản đồ Google bị bài thử chặn |
| Secret | 0 lần trúng với 6 giá trị (từ `.env*` cục bộ và giá trị thử) trong mọi layer; 0 tệp `.env*`; bundle trình duyệt không có tên biến hay header khóa; lịch sử image không có tên secret |
| Cấu hình thiếu | Thoát mã 1, chỉ nêu tên biến và quy tắc |
| `docker stop` | Dừng ngay, mã 143 |
| Build thiếu ảnh | Thiếu `hero.json`, liên kết hỏng, thiếu tệp khai: đều thất bại; `INSTANCE_ASSETS=none` build được |
| Lint, typecheck, Prettier (tệp đổi) | Đạt |
| Vitest `api/health`, `lib/config`, `features/website-config` | 109/109 |
| Playwright `node-checks` (bản build, `next start`) | 18/18; `next start` in cảnh báo về `standalone` nhưng chạy |

Kiểm HTTP, trình duyệt, secret và tải chạy trên các bản build của cùng phiên; sau đó chỉ đổi health check và định dạng script. Image cuối được build lại và smoke ngắn (healthy, 4 trang và health trả 200). Không chạy full regression, WebKit hay `test:pms-live`.

Next.js tự sinh khóa chế độ preview (và khóa Server Actions) cho mỗi bản build và để trong image. Ứng dụng không dùng draft mode hay Server Actions; đây không phải secret của dự án, nhưng package GHCR nên để riêng tư.

## 4. Giới hạn tài nguyên

Container `--memory 768m --memory-swap 768m --cpus 1`, `NODE_OPTIONS=--max-old-space-size=512`.

| Bài thử | Bộ nhớ đỉnh | Kết quả |
| --- | --- | --- |
| Smoke trình duyệt, `amd64` giả lập | 447 MiB | healthy, không OOM |
| Dồn tải cache rỗng: 840 ảnh (20 song song) và 200 trang, `amd64` giả lập | 750 MiB | mọi request 200, healthy mọi lần lấy mẫu, không OOM; ảnh p95 10,7 giây |
| Cùng bài, `arm64` native | 651 MiB | như trên; ảnh p95 8,2 giây |
| Nghỉ | 58 MiB (`arm64`), 100 MiB (`amd64` giả lập) | |

Cache ảnh sau bài dồn tải: 48 MB. Trên Mac, Docker chạy `amd64` qua Rosetta và tắt bộ biên dịch tối ưu của V8 (`--no-opt`), nên độ trễ và bộ nhớ `amd64` ở đây **không đại diện cho VPS**. Một lượt dồn tải đầu, dùng health check bằng Node, bị `unhealthy` vì kiểm tra vượt hạn 5 giây và chạm trần bộ nhớ (không OOM); đã đổi sang kiểm bằng `bash`.

Kết luận: giới hạn 768 MiB, 1 vCPU, heap 512 MiB dùng được cho STAGING; khoảng trống bộ nhớ còn ít khi nhiều ảnh được tối ưu cùng lúc.

## 5. Rủi ro và việc còn lại

| ID | Việc | Task |
| --- | --- | --- |
| F11-RES-1 | Đo bộ nhớ và độ trễ trên VPS thật; chỉnh giới hạn nếu cần | FE-11 |
| F11-RES-2 | Bộ nhớ gần trần khi tối ưu nhiều ảnh cùng lúc và không giảm ngay; nếu gặp OOM, thử `MALLOC_ARENA_MAX`, tăng giới hạn hoặc giảm biến thể ảnh | FE-11 |
| F11-RES-3 | Sau mỗi lần deploy cache ảnh rỗng; ảnh phòng, thư viện qua bộ tối ưu dùng chung một hạn mức ảnh của PMS (300/phút), có thể bị `429` nhất thời | FE-11 |
| F11-RES-4 | Chưa đặt trần đĩa cho cache ảnh; route ảnh nhận mọi `v` (B-5) làm cache tăng tùy ý | FE-09, FE-11 |
| F10-16 | Kiểm tải và thời gian hiển thị ảnh với lưu lượng thực tế trên phần cứng đích | FE-10 |

Cho STG-WEB-03:

- Build từ `git archive` không có `public/instance`: script phải chép thư mục đó từ máy deploy (giữ nguyên liên kết tương đối; bước build tự thay bằng tệp) và ghi manifest SHA-256.
- `buildx` mặc định kèm attestation, đẩy lên là một image index: quyết định `--provenance=false` hoặc kiểm digest theo index.
- `NODE_OPTIONS`, giới hạn tài nguyên và `init` đặt ở Compose.
