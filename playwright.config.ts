import { defineConfig, devices } from '@playwright/test'
import { E2E_ORIGIN, E2E_PORT, VALID_CONFIG_ENV } from './e2e/support/env'

// E2E nền tảng của FE-01: chạy trên BẢN BUILD PRODUCTION (khuyến nghị của tài liệu Next.js).
// Cấu hình dùng giá trị tổng hợp; không đụng PMS thật.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [['list']],
  use: { baseURL: E2E_ORIGIN, trace: 'off' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] }, testMatch: /shell\.spec\.ts/ },
    { name: 'webkit', use: { ...devices['Desktop Safari'] }, testMatch: /shell\.spec\.ts/ },
    // Kiểm tra không cần trình duyệt: quét rò bí mật và hành vi tiến trình khi cấu hình sai.
    { name: 'node-checks', testMatch: /(secret-leak|config-failure)\.spec\.ts/ },
  ],
  webServer: {
    command: `pnpm build && pnpm start --port ${E2E_PORT}`,
    url: E2E_ORIGIN,
    reuseExistingServer: false,
    timeout: 240_000,
    env: { ...VALID_CONFIG_ENV, NEXT_TELEMETRY_DISABLED: '1' },
  },
})
