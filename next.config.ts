import type { NextConfig } from 'next'
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants'
import createNextIntlPlugin from 'next-intl/plugin'
import { noReferrerSources, privateSources } from './src/features/seo/public-routes'
import { securityHeaders } from './src/lib/request/security-headers'

// - Không bật `cacheComponents` (quyết định Q-04; dữ liệu giao dịch phải `no-store`).
// - Không khai báo `images.remotePatterns` (quyết định Q-06; mặc định từ chối nguồn ảnh ngoài).
// - Không đọc biến môi trường ở đây: cấu hình ứng dụng chỉ đọc trong src/lib/config/server.ts.
const buildConfig = (development: boolean): NextConfig => ({
  // `next dev` mặc định tự ghi khối chỉ dẫn vào AGENTS.md khi phát hiện agent. AGENTS.md là tài liệu do
  // chủ repo duyệt, nên tắt hành vi này.
  agentRules: false,
  // Ẩn nút chỉ báo của `next dev` (chữ N ở góc dưới bên trái). Lỗi biên dịch và lỗi chạy vẫn hiển thị.
  devIndicators: false,
  // Bản build kèm máy chủ tự chạy `.next/standalone/server.js`, dùng cho image Docker (STG-WEB-02). `public/` và
  // `.next/static` không nằm trong đó: Dockerfile chép kèm. `next start` vẫn chạy ở máy phát triển và in cảnh báo.
  output: 'standalone',
  images: {
    // F11-RES-4, B-5 (PO duyệt 2026-12-07): bộ nhớ ảnh đã tối ưu trên đĩa có trần cố định 256 MB; vượt trần thì
    // bỏ mục dùng lâu nhất (LRU). Không đặt thì Next.js dùng 50% đĩa trống lúc khởi động. Mỗi `v` lạ vẫn là một mục
    // và một lời gọi PMS; phần đó chặn ở reverse proxy (FE-11, G-2), không phải ở đây.
    maximumDiskCacheSize: 256_000_000,
    // Chỉ tối ưu ảnh cùng origin ở bốn nơi này. Ảnh phòng và ảnh thư viện có `?v=` thay đổi theo phiên bản nên không thể
    // cố định `search`; route ảnh tự từ chối tham số lạ.
    localPatterns: [
      { pathname: '/media/room-types/**' },
      { pathname: '/media/gallery/**' },
      { pathname: '/instance/**', search: '' },
      { pathname: '/images/**', search: '' },
    ],
  },
  // Metadata luôn nằm trong `<head>` cho mọi trình đọc (không stream vào `<body>`). Nội dung trang vẫn
  // stream như thường.
  htmlLimitedBots: /.*/,
  // FE-09: không để lộ `X-Powered-By`.
  poweredByHeader: false,
  async headers() {
    return [
      // Header an toàn cho mọi đường dẫn, kể cả `/api` và `/media`. Đặt trước các quy tắc riêng để quy tắc sau
      // ghi đè (Referrer-Policy của trang quản lý đặt phòng).
      { source: '/:path*', headers: securityHeaders({ development }) },
      // Phông CJK nằm trong thư mục có số phiên bản nên được giữ lâu; không đặt thì mỗi lát bị hỏi lại ở mỗi lần tải.
      {
        source: '/fonts/noto/v1/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      ...privateSources().map((source) => ({
        source,
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' }],
      })),
      // Cửa `/api/manage-booking/*` tự đặt `no-referrer`; quy tắc chung ở trên sẽ ghi đè nếu không nêu lại ở đây.
      ...[...noReferrerSources(), '/api/manage-booking/:path*'].map((source) => ({
        source,
        headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }],
      })),
    ]
  },
})

const withNextIntl = createNextIntlPlugin()

const config = (phase: string): NextConfig =>
  withNextIntl(buildConfig(phase === PHASE_DEVELOPMENT_SERVER))

export default config
