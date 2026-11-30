import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // Alias `@/*` của tsconfig. Một dòng alias, nên không cần `vite-tsconfig-paths`.
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // `server-only` ném lỗi khi import ngoài điều kiện `react-server` của Next.js.
      // Trong Vitest dùng tệp rỗng chính thức của gói để test được module server.
      // Ranh giới thật được kiểm chứng bằng build (e2e/boundary-check.mjs).
      'server-only': fileURLToPath(new URL('./node_modules/server-only/empty.js', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    // Cấu hình ứng dụng không được lấy từ .env của máy; test tự đặt giá trị giả.
    env: {},
    server: {
      // next-intl (ESM) import `next/navigation` không kèm phần mở rộng; để Vite xử lý thay vì Node ESM thuần.
      deps: { inline: ['next-intl'] },
    },
  },
})
