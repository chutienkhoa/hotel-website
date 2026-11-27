import type { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'

// Cấu hình tối thiểu của FE-01.
// - Không bật `cacheComponents` (quyết định Q-04; dữ liệu giao dịch phải `no-store`).
// - Không khai báo `images.remotePatterns` (quyết định Q-06; mặc định từ chối nguồn ảnh ngoài).
// - Không đọc biến môi trường ở đây: cấu hình ứng dụng chỉ đọc trong src/lib/config/server.ts.
const nextConfig: NextConfig = {
  // `next dev` mặc định tự ghi khối chỉ dẫn vào AGENTS.md khi phát hiện agent. AGENTS.md là tài liệu do
  // chủ repo duyệt, nên tắt hành vi này.
  agentRules: false,
}

const withNextIntl = createNextIntlPlugin()

export default withNextIntl(nextConfig)
