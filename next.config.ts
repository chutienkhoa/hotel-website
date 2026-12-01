import type { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'
import { noReferrerSources, privateSources } from './src/features/seo/public-routes'

// - Không bật `cacheComponents` (quyết định Q-04; dữ liệu giao dịch phải `no-store`).
// - Không khai báo `images.remotePatterns` (quyết định Q-06; mặc định từ chối nguồn ảnh ngoài).
// - Không đọc biến môi trường ở đây: cấu hình ứng dụng chỉ đọc trong src/lib/config/server.ts.
const nextConfig: NextConfig = {
  // `next dev` mặc định tự ghi khối chỉ dẫn vào AGENTS.md khi phát hiện agent. AGENTS.md là tài liệu do
  // chủ repo duyệt, nên tắt hành vi này.
  agentRules: false,
  // Ẩn nút chỉ báo của `next dev` (chữ N ở góc dưới bên trái). Lỗi biên dịch và lỗi chạy vẫn hiển thị.
  devIndicators: false,
  // Bản build kèm máy chủ tự chạy `.next/standalone/server.js`, dùng cho image Docker (STG-WEB-02). `public/` và
  // `.next/static` không nằm trong đó: Dockerfile chép kèm. `next start` vẫn chạy ở máy phát triển và in cảnh báo.
  output: 'standalone',
  images: {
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
  async headers() {
    return [
      ...privateSources().map((source) => ({
        source,
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' }],
      })),
      ...noReferrerSources().map((source) => ({
        source,
        headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }],
      })),
    ]
  },
}

const withNextIntl = createNextIntlPlugin()

export default withNextIntl(nextConfig)
