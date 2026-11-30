// Một nơi khai báo route nào được lập chỉ mục và route nào phải `noindex`. Tệp thuần: `next.config.ts`
// cũng đọc.

import { routing } from '../../i18n/routing'

/**
 * Trang công khai ĐANG TỒN TẠI và luôn lập chỉ mục được (đường dẫn không tiền tố locale). Task thêm trang tĩnh
 * thì thêm vào đây; trang phụ thuộc dữ liệu PMS (phòng) được `sitemap.ts` thêm khi đọc được.
 */
export const PUBLIC_PATHS = ['/'] as const

/** Tiền tố giao dịch và dữ liệu khách: không lập chỉ mục, không bao giờ vào sitemap. */
export const PRIVATE_PREFIXES = ['/booking', '/manage-booking'] as const

type Locale = (typeof routing.locales)[number]

/** Đường dẫn theo cấu hình `as-needed`: locale mặc định không có tiền tố. */
export function localizedPath(path: string, locale: Locale): string {
  if (locale === routing.defaultLocale) return path
  return path === '/' ? `/${locale}` : `/${locale}${path}`
}

/** Bản dịch của một trang cho `hreflang`; `x-default` là locale mặc định. */
export function languageAlternates(path: string): Record<string, string> {
  const entries = routing.locales.map((locale) => [locale, localizedPath(path, locale)])
  return {
    ...Object.fromEntries(entries),
    'x-default': localizedPath(path, routing.defaultLocale),
  }
}

/** Nguồn cho header `X-Robots-Tag` (cú pháp đường dẫn của Next.js), gồm mọi tiền tố locale. */
export function privateSources(): string[] {
  return PRIVATE_PREFIXES.flatMap((prefix) =>
    ['', ...routing.locales.map((locale) => `/${locale}`)].map(
      (localePrefix) => `${localePrefix}${prefix}/:path*`,
    ),
  )
}
