# Hotel Website

Website công khai cho một khách sạn: xem thông tin, tìm phòng và đặt phòng trực tiếp (Issue #30 / PMS-0034, V2A). Next.js App Router, TypeScript và Tailwind CSS. Một instance phục vụ đúng một khách sạn.

**Trạng thái (2026-12-07, WEB-FINAL-A8):** phát triển Website V1 hoàn thành trong phạm vi đóng băng: trang công khai VI/EN, Booking Engine (Instant, Request, cọc, VietQR), Manage Booking và liên hệ, nối PMS thật. Có bằng chứng nghiệm thu kỹ thuật và chức năng trên LOCAL; **phê duyệt cuối của PO ghi riêng**; **chưa triển khai mã mới lên STAGING** (Basic Auth giữ nguyên); **chưa sẵn sàng phát hành thương mại**, các cổng ở [checklist production](docs/deployment/production-readiness-checklist.md) còn mở. Chi tiết: [WEB-FINAL/02](docs/specs/WEB-FINAL/02-website-v1-closeout.md). Website cần PMS (hoặc mock) để đọc cấu hình, nếu không sẽ hiện trạng thái tạm gián đoạn. Tài liệu: [docs/README.md](docs/README.md). Quy trình làm việc và Git: [docs/development/workflow.md](docs/development/workflow.md).

## Yêu cầu

| Công cụ | Phiên bản | Ghi chú |
| --- | --- | --- |
| Node.js | **24.22.3** (LTS 24) | Khóa trong `.nvmrc` và `engines`. Cần ≥ 24.15.0 vì `jsdom`. Cài đặt thất bại nếu sai (`engineStrict`) |
| pnpm | **12.23.0** | Khóa trong `packageManager` và `engines`. Dùng `pnpm`, không dùng `npm` hay `yarn` |

Cài Node bằng trình quản lý sẵn có, ví dụ `nvm install` rồi `nvm use` trong thư mục repo (đọc `.nvmrc`). Cài pnpm theo [hướng dẫn chính thức](https://pnpm.io/installation); Corepack không đi kèm Node từ v25.

## Bắt đầu

```bash
pnpm install --frozen-lockfile        # cài đúng phiên bản trong pnpm-lock.yaml
cp .env.example .env.local            # rồi sửa giá trị, xem "Cấu hình" bên dưới
pnpm dev                              # http://localhost:3000 (tiếng Việt), /en (tiếng Anh)
```

`pnpm dev` và `pnpm start` cần cấu hình hợp lệ, nếu không sẽ báo lỗi nêu tên biến sai và không phục vụ. `pnpm build` **không** cần cấu hình.

Next.js gửi telemetry ẩn danh theo mặc định. Đặt `NEXT_TELEMETRY_DISABLED=1` để tắt (xem [Next.js telemetry](https://nextjs.org/telemetry)).

## Lệnh

| Lệnh | Việc |
| --- | --- |
| `pnpm dev` | Chạy server phát triển (Turbopack) |
| `pnpm build` | Build production |
| `pnpm start` | Chạy bản build production |
| `pnpm lint` | ESLint, không cho phép cảnh báo |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm format:check` / `pnpm format` | Kiểm tra / áp dụng Prettier (chỉ mã và cấu hình, không động vào `docs/` hay `*.md`) |
| `pnpm test` | Unit và component test (Vitest, React Testing Library, jsdom) |
| `pnpm test:e2e` | E2E Playwright trên bản build production: Chromium, WebKit và kiểm tra tiến trình |
| `pnpm test:boundary` | Kiểm tra ranh giới server/client bằng build thật trên bản sao tạm |
| `pnpm test:pms-build` | Adapter PMS trong bản build production, nối với mock |
| `pnpm test:pms-live` | Xác minh với PMS test cục bộ (cần `PMS_LIVE_*`, xem [FE-02/04](docs/specs/FE-02/04-test-plan.md#8-bằng-chứng-với-pms-thật-cục-bộ)) |
| `pnpm contract:types` | Sinh lại kiểu TypeScript từ JSON Schema canonical |
| `pnpm mock:pms` | Mock PMS tại `127.0.0.1:3999` (cần `MOCK_PMS_SERVICE_KEY` trùng khóa của website) |

Lần đầu chạy E2E: `pnpm exec playwright install chromium webkit`. Trên Linux cần thêm thư viện hệ thống (`pnpm exec playwright install-deps`); chưa kiểm chứng ở repo này.

Image Docker: `docker buildx build --platform linux/amd64 --load -t hotel-website:local .` (cần `public/instance/` trên máy build; xem [hướng dẫn triển khai mục 2.4](docs/deployment/deployment-guide.md#24-image-website-stg-web-02)). Bản build dùng `output: 'standalone'` nên `pnpm start` in một cảnh báo của Next.js nhưng vẫn chạy.

Deploy **STAGING** (đang bật Basic Auth): `./deploy-production.sh --basic-auth` ([runbook](docs/deployment/staging-runbook.md)); thử script trên máy: `scripts/deploy/test-deploy.sh`.

## Cấu hình

Mọi biến chỉ đọc **phía server lúc chạy**, qua `src/lib/config/server.ts`. Không có biến `NEXT_PUBLIC_*`. Chi tiết, quy tắc và cách kiểm tra: [docs/development/environment-variables.md](docs/development/environment-variables.md).

| Biến | Ý nghĩa |
| --- | --- |
| `PMS_ORIGIN` | Origin của PMS, dạng `scheme://host[:port]` |
| `PMS_PUBLIC_SERVICE_KEY` | Khóa dịch vụ gửi tới PMS. **Bí mật**; ≥ 32 ký tự, không chứa mẫu giữ chỗ |
| `CANONICAL_ORIGIN` | Origin công khai của website |
| `ALLOWED_HOSTS` | Danh sách host được chấp nhận, phải chứa host của `CANONICAL_ORIGIN` |
| `TRUSTED_CLIENT_IP_HEADER` | Header địa chỉ khách do reverse proxy ghi đè. Bắt buộc ngoài localhost; cục bộ để trống |
| `BOOKING_ATTEMPT_SECRET` | Bí mật của bước đặt phòng (ADR 034). **Bí mật**; bắt buộc ngoài localhost; cục bộ để trống thì các cửa đặt phòng đóng |

Chạy cục bộ: đặt `http://localhost:3000` cho `CANONICAL_ORIGIN`, `localhost:3000` cho `ALLOWED_HOSTS`. `.env.example` chỉ chứa giá trị mẫu; giá trị khóa mẫu cố ý không hợp lệ để buộc bạn thay bằng khóa thật. Không commit `.env*` (trừ `.env.example`).

Hành vi khi cấu hình sai (đã đo trên Next.js 16.4.6): `next start` ở production in lỗi (tên biến và quy tắc, không giá trị) và **thoát mã 1**; `next dev` hiển thị lỗi; `next build` không đọc cấu hình nên không thất bại.

## Chạy và debug trong VS Code

1. **Mở repo:** `File ▸ Open Folder…` và chọn thư mục `hotel-website` (hoặc `code .` trong thư mục repo). Mở đúng thư mục này để `.vscode/` được áp dụng. Cho phép tác vụ khi VS Code hỏi.
2. **Cấu hình cục bộ (một lần):** `cp .env.example .env.local` rồi sửa bốn biến như mục "Cấu hình" ở trên (giữ `CANONICAL_ORIGIN=http://localhost:3000` và `ALLOWED_HOSTS=localhost:3000`, dùng khóa tổng hợp, không dùng khóa PMS thật). Nếu thiếu, cấu hình Run & Debug sẽ in hướng dẫn này và không chạy. Việc kiểm tra cấu hình của ứng dụng không bị bỏ qua.
3. **Chọn cấu hình:** mở `Run and Debug` (`⇧⌘D`) và chọn trong danh sách thả xuống:
   - **Hotel Website: Development**: chạy `pnpm dev` (hot reload) trong terminal tích hợp, tự mở trình duyệt mặc định khi server sẵn sàng.
   - **Hotel Website: Debug Full Stack**: như trên và gắn debugger cho mã server (Next.js) và mã React trên trình duyệt (mở Chrome bằng debugger của VS Code, cần cài Google Chrome).
   - **Hotel Website: Production Preview**: chạy `pnpm build`, **chỉ khi build thành công** mới chạy `pnpm start`, rồi mở trình duyệt. Chỉ chạy cục bộ, không triển khai gì.
4. **Chạy:** nhấn `F5` (cấu hình đang chọn). Website ở `http://localhost:3000` (tiếng Việt) và `http://localhost:3000/en` (tiếng Anh). Ba cấu hình dùng chung cổng 3000, nên chỉ chạy một cấu hình mỗi lần.
5. **Breakpoint:** bấm lề trái của dòng mã (hoặc `F9`) trong tệp `.ts` hay `.tsx`. Dùng cấu hình **Debug Full Stack**: Server Component, `proxy.ts`, `instrumentation*.ts` dừng ở debugger phía server; Client Component dừng ở debugger của trình duyệt. Source map do Next.js dev tạo ra.
6. **Dừng:** nhấn nút dừng (`⇧F5`) trên thanh debug, hoặc `Ctrl+C` trong terminal. Đóng terminal cũng dừng server.

Node và pnpm luôn đúng phiên bản khóa của dự án (Node từ `.nvmrc`, pnpm từ `packageManager`), kể cả khi VS Code mở từ Dock: `.vscode/with-node.sh` nạp nvm (`$NVM_DIR`, mặc định `~/.nvm`) và chạy `nvm use` theo `.nvmrc`, không dựa vào Node mặc định của máy và không đổi alias nvm. Nếu chưa có Node 24.22.3, chạy `nvm install` trong thư mục repo. Giới hạn: chỉ hỗ trợ nvm (hoặc Node đúng phiên bản sẵn có trong `PATH`); các cấu hình dùng terminal tích hợp nên trên Windows cần Git Bash hoặc WSL.

## Ngôn ngữ (i18n)

Tiếng Việt (`vi`, mặc định, URL không tiền tố) và tiếng Anh (`en`, `/en/...`) với `next-intl`. Bản dịch UI tĩnh nằm ở `messages/vi.json` và `messages/en.json`; hai tệp phải có cùng tập khóa (có test). Khóa thiếu ở `en` dùng chuỗi `vi`. Nội dung khách sạn từ PMS (sau này) hiển thị nguyên văn, không tự dịch. Không dò ngôn ngữ theo trình duyệt: một URL luôn cho một ngôn ngữ.

## Cấu trúc

```text
src/
├── app/[locale]/        # layout (vỏ website), trang chủ, 404, lỗi
├── templates/           # registry và template Modern Tropical
├── components/ui/       # component dùng chung
├── features/            # website-config, booking
├── i18n/                # routing, request, navigation, tải bản dịch
├── lib/config/          # schema (thuần), server (server-only): cấu hình và bí mật
├── lib/pms/             # ranh giới duy nhất tới PMS (server-only), import từ '@/lib/pms'
├── instrumentation*.ts  # kiểm tra cấu hình khi server khởi động
├── proxy.ts             # định tuyến locale (Next.js 16 đổi tên từ middleware)
└── types/
messages/                # bản dịch vi, en
e2e/                     # Playwright, kiểm ranh giới và bản build, mock PMS, xác minh PMS cục bộ
scripts/                 # sinh kiểu từ hợp đồng
docs/development/contracts/  # hợp đồng canonical, ĐẦU VÀO CỦA BUILD
.vscode/                 # Run & Debug dùng chung: launch.json, tasks.json, with-node.sh
```

Kiến trúc: [docs/coding-rules/client-architecture.md](docs/coding-rules/client-architecture.md). Ảnh banner của một instance (không commit) đặt ở `public/instance/hero/` kèm `hero.json` ([FE-03/02](docs/specs/FE-03/02-technical-design.md#3-giao-diện)).

## Giới hạn đã biết

- ESLint 9.39.5 đã hết hỗ trợ (EOL 2026-08-06). ESLint 10 chưa dùng được vì các plugin trong `eslint-config-next` chỉ khai báo tương thích tới ESLint 9. Xem [06](docs/specs/FE-01/06-reconciliation-and-open-questions.md), D-30.
- Chưa có CI; E2E chưa chạy trên Linux; Firefox chưa được kiểm tra (Tailwind 4 yêu cầu Firefox 128+).
- Chưa có trang nghiệp vụ và đặt phòng (các task FE-04 trở đi). Một số trạng thái của vỏ chờ duyệt thiết kế ([FE-03/06](docs/specs/FE-03/06-reconciliation-and-open-questions.md#2-thiết-kế-chờ-po-duyệt)). Các luồng ghi của adapter PMS (đặt phòng, Manage Booking, hủy) mới kiểm với mock.
- Địa chỉ khách và giới hạn tần suất qua PMS chưa xác minh trên staging (OPS-2, chặn phát hành production).
