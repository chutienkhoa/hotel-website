import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTypescript from 'eslint-config-next/typescript'

const serverOnlyModules = ['@/lib/config/server', '@/lib/pms', '@/lib/pms/*']

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    'coverage/**',
    '.vitest/**',
    '.boundary-tmp-*/**',
    'playwright-report/**',
    'test-results/**',
    // Tài liệu và cấu hình agent không thuộc phạm vi lint mã ứng dụng.
    'docs/**',
    '.claude/**',
    '.agents/**',
  ]),
  {
    files: ['**/*.{ts,tsx,mjs}'],
    rules: {
      // S07, Issue #2: cấm `any` tường minh (đặt tường minh, không dựa vào preset).
      '@typescript-eslint/no-explicit-any': 'error',
      // Cấu hình ứng dụng chỉ đọc trong src/lib/config/server.ts (02 mục 8).
      'no-restricted-properties': [
        'error',
        {
          object: 'process',
          property: 'env',
          message:
            'Không đọc process.env trực tiếp. Dùng getServerConfig() trong src/lib/config/server.ts (chỉ phía server).',
        },
      ],
    },
  },
  {
    // Tệp được phép đọc môi trường: module cấu hình và cấu hình công cụ/test.
    files: [
      'src/lib/config/server.ts',
      'src/instrumentation.ts',
      'src/instrumentation-node.ts',
      'next.config.ts',
      'vitest.config.mts',
      'playwright.config.ts',
      'e2e/**',
      '**/*.test.{ts,tsx}',
    ],
    rules: { 'no-restricted-properties': 'off' },
  },
  {
    // Ranh giới server/client (S06): UI dùng chung và template nhận view model, không import mã chỉ chạy trên server.
    // Cơ chế thực thi chính là `import 'server-only'` làm build thất bại; quy tắc này báo sớm ở lint.
    files: ['src/components/**/*.{ts,tsx}', 'src/templates/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: serverOnlyModules
            .filter((name) => !name.endsWith('*'))
            .map((name) => ({
              name,
              message: 'UI dùng chung và template không được import mã chỉ chạy trên server.',
            })),
          patterns: [
            {
              group: serverOnlyModules.filter((name) => name.endsWith('*')),
              message: 'UI dùng chung và template không được import mã chỉ chạy trên server.',
            },
          ],
        },
      ],
    },
  },
])
