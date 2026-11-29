import type { MetadataRoute } from 'next'
import { languageAlternates, localizedPath, PUBLIC_PATHS } from '@/features/seo/public-routes'
import { routing } from '@/i18n/routing'
import { getServerConfig } from '@/lib/config/server'

// Render theo request: bản build không có cấu hình instance.
export const dynamic = 'force-dynamic'

/** Chỉ URL công khai đang tồn tại, theo canonical origin. Không gọi PMS, không bịa `lastModified`. */
export default function sitemap(): MetadataRoute.Sitemap {
  const { canonicalOrigin } = getServerConfig()
  const absolute = (path: string) => new URL(path, canonicalOrigin).href
  return PUBLIC_PATHS.flatMap((path) => {
    const languages = Object.fromEntries(
      Object.entries(languageAlternates(path)).map(([lang, url]) => [lang, absolute(url)]),
    )
    return routing.locales.map((locale) => ({
      url: absolute(localizedPath(path, locale)),
      alternates: { languages },
    }))
  })
}
