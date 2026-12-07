import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTypescript from 'eslint-config-next/typescript'

const serverOnlyModules = [
  '@/lib/config/server',
  '@/lib/pms',
  '@/lib/pms/*',
  '@/lib/request/*',
  '@/features/booking/limit',
  '@/features/anti-bot/verify',
  // Thân hai cửa đặt phòng và lần mở trang kết quả chỉ chạy ở server (FE-06).
  '@/features/booking/api',
  '@/features/booking/availability',
  '@/features/booking/quote',
  '@/features/booking/load-search',
  '@/features/booking/page-start',
  // Lần đặt phòng (FE-07): mật mã, cookie, sổ theo dõi, quy tắc khôi phục và ba cửa chỉ chạy ở server.
  '@/features/booking/seal',
  '@/features/booking/quote-token',
  '@/features/booking/attempt-cookie',
  '@/features/booking/ledger',
  '@/features/booking/recovery',
  '@/features/booking/result-view',
  '@/features/booking/checkout-api',
  '@/features/booking/attempt',
  '@/features/booking/submit',
  '@/features/booking/status',
  // Quản lý đặt phòng (FE-08): phiên, view model, giới hạn và năm cửa chỉ chạy ở server.
  '@/features/manage-booking/api',
  '@/features/manage-booking/session',
  '@/features/manage-booking/limit',
  '@/features/manage-booking/view',
  '@/features/manage-booking/lookup',
  '@/features/manage-booking/exchange',
  '@/features/manage-booking/detail',
  '@/features/manage-booking/cancel',
  '@/features/manage-booking/close',
]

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
    // FE-02 (AC-F2-08): lớp tích hợp PMS không ép kiểu để bỏ qua kiểm tra; kiểu đi qua schema runtime.
    files: ['src/lib/pms/**/*.ts'],
    rules: {
      '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
      '@typescript-eslint/no-non-null-assertion': 'error',
    },
  },
  {
    // Tệp sinh từ schema canonical: `{}` là cách bộ sinh diễn đạt object chỉ ràng buộc bằng `if/then`.
    files: ['src/lib/pms/contract/generated/**/*.ts'],
    rules: { '@typescript-eslint/no-empty-object-type': 'off' },
  },
  {
    // FE-02 (AC-F2-01): trong lớp tích hợp, chỉ `transport/send.ts` được gọi `fetch`.
    files: ['src/lib/pms/**/*.ts'],
    ignores: ['src/lib/pms/transport/send.ts', '**/*.test.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'fetch', message: 'Chỉ src/lib/pms/transport/send.ts được gọi fetch tới PMS.' },
      ],
    },
  },
  {
    // FE-02 (AC-F2-01): ngoài `lib/pms` không mã ứng dụng nào dùng địa chỉ hay khóa của PMS.
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/lib/pms/**', 'src/lib/config/**', '**/*.test.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'MemberExpression[property.name=/^pms(Origin|ServiceKey)$/]',
          message: 'Mọi lời gọi PMS đi qua @/lib/pms; không dùng cấu hình PMS ở nơi khác.',
        },
        {
          selector: 'Property[key.name=/^pms(Origin|ServiceKey)$/]',
          message: 'Mọi lời gọi PMS đi qua @/lib/pms; không dùng cấu hình PMS ở nơi khác.',
        },
      ],
    },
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
