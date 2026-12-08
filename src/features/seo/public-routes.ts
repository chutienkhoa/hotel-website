// Một nơi khai báo route nào được lập chỉ mục và route nào phải `noindex`. Tệp thuần: `next.config.ts`
// cũng đọc.

import { INDEXABLE_LOCALES, type AppLocale } from '../../i18n/locales'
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

/** Bản dịch đủ điều kiện lập chỉ mục của một trang cho `hreflang` (D11); `x-default` là locale mặc định. */
export function languageAlternates(
  path: string,
  locales: readonly AppLocale[] = INDEXABLE_LOCALES,
): Record<string, string> {
  const entries = locales.map((locale) => [locale, localizedPath(path, locale)])
  return {
    ...Object.fromEntries(entries),
    'x-default': localizedPath(path, routing.defaultLocale),
  }
}

/** Trang không gửi `Referer` đi đâu: quản lý đặt phòng nhận liên kết một lần và hiện dữ liệu khách (FE-08). */
export const NO_REFERRER_PREFIXES = ['/manage-booking'] as const

/** Cú pháp đường dẫn của Next.js, gồm mọi tiền tố locale. */
function localizedSources(prefixes: readonly string[]): string[] {
  return prefixes.flatMap((prefix) =>
    ['', ...routing.locales.map((locale) => `/${locale}`)].map(
      (localePrefix) => `${localePrefix}${prefix}/:path*`,
    ),
  )
}

/** Nguồn cho header `X-Robots-Tag`. */
export const privateSources = (): string[] => localizedSources(PRIVATE_PREFIXES)

/** Nguồn cho header `Referrer-Policy: no-referrer`. */
export const noReferrerSources = (): string[] => localizedSources(NO_REFERRER_PREFIXES)
