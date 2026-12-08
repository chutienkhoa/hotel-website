import { defineConfig, devices } from '@playwright/test'
import {
  E2E_ORIGIN,
  E2E_PORT,
  MOCK_PMS_ORIGIN,
  MOCK_PMS_PORT,
  SECRET_SENTINEL,
  VALID_CONFIG_ENV,
} from './e2e/support/env'

// E2E chạy trên BẢN BUILD PRODUCTION (khuyến nghị của tài liệu Next.js). Cấu hình dùng giá trị tổng hợp;
// PMS là mock dựng từ fixture canonical (FE-03: vỏ website đọc `site-config` ở mỗi trang).
// WEB-I18N-01: server đọc chế độ hợp đồng một lần lúc khởi động, nên hợp đồng v2 là một lượt chạy riêng:
// E2E_LOCALIZATION_VERSION=2 pnpm exec playwright test
const VERSION_TWO = process.env.E2E_LOCALIZATION_VERSION === '2'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [['list']],
  use: { baseURL: E2E_ORIGIN, trace: 'off' },
  projects: VERSION_TWO
    ? [
        {
          name: 'chromium',
          use: { ...devices['Desktop Chrome'] },
          testMatch: /i18n-v2\.spec\.ts/,
        },
        {
          name: 'webkit',
          use: { ...devices['Desktop Safari'] },
          testMatch: /i18n-v2\.spec\.ts/,
        },
      ]
    : [
        {
          name: 'chromium',
          use: { ...devices['Desktop Chrome'] },
          testMatch:
            /(shell|i18n|home|navigation|loading|content|rooms|gallery|about|location|contact|policy|booking|checkout|result|manage-booking|csp|vietqr-manage|anti-bot)\.spec\.ts/,
        },
        {
          name: 'webkit',
          use: { ...devices['Desktop Safari'] },
          testMatch:
            /(shell|i18n|home|navigation|loading|content|rooms|gallery|about|location|contact|policy|booking|checkout|result|manage-booking|anti-bot)\.spec\.ts/,
        },
        // Kiểm tra không phụ thuộc trình duyệt: quét rò bí mật, hành vi khi cấu hình sai, địa chỉ khách gửi tới PMS.
        {
          name: 'node-checks',
          testMatch: /(secret-leak|config-failure|client-ip|security)\.spec\.ts/,
        },
      ],
  webServer: [
    {
      command: 'node e2e/support/mock-pms/server.mjs',
      url: `${MOCK_PMS_ORIGIN}/__mock/requests`,
      reuseExistingServer: false,
      env: { MOCK_PMS_SERVICE_KEY: SECRET_SENTINEL, MOCK_PMS_PORT: String(MOCK_PMS_PORT) },
    },
    {
      command: `pnpm build && pnpm start --port ${E2E_PORT}`,
      url: E2E_ORIGIN,
      reuseExistingServer: false,
      timeout: 240_000,
      env: {
        ...VALID_CONFIG_ENV,
        NEXT_TELEMETRY_DISABLED: '1',
        // Siteverify giả trong tiến trình server: E2E không gọi Cloudflare.
        NODE_OPTIONS: '--import ./e2e/support/turnstile-preload.mjs',
        ...(VERSION_TWO
          ? { PMS_LOCALIZATION_VERSION: '2', PUBLISHED_LOCALES: 'vi,en,ja,zh-CN,ko' }
          : {}),
      },
    },
  ],
})
