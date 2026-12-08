import type { MetadataRoute } from 'next'
import { connection } from 'next/server'
import { loadContentPaths } from '@/features/content/load-content'
import { loadEligibility } from '@/features/seo/eligibility'
import { languageAlternates, localizedPath, PUBLIC_PATHS } from '@/features/seo/public-routes'
import { routing } from '@/i18n/routing'
import { getServerConfig } from '@/lib/config/server'
import { listRoomTypes } from '@/lib/pms'
import { pagePmsContext } from '@/lib/request/pms-context'

// Render theo request: bản build không có cấu hình instance và không gọi PMS.
export const dynamic = 'force-dynamic'

/** Danh mục và từng loại phòng đang công bố; đọc lỗi hoặc không có phòng thì bỏ, sitemap vẫn trả được. */
async function roomPaths(): Promise<string[]> {
  const list = await listRoomTypes(routing.defaultLocale, await pagePmsContext())
  if (!list.ok || list.data.roomTypes.length === 0) return []
  return ['/rooms', ...list.data.roomTypes.map((room) => `/rooms/${room.slug}`)]
}

/** Chỉ URL công khai đang tồn tại, theo canonical origin. Không bịa `lastModified`. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection()
  const { canonicalOrigin } = getServerConfig()
  const absolute = (path: string) => new URL(path, canonicalOrigin).href
  const paths = [
    ...PUBLIC_PATHS,
    ...(await roomPaths()),
    ...(await loadContentPaths(routing.defaultLocale)),
  ]
  const eligible = await loadEligibility()
  return paths.flatMap((path) => {
    const locales = eligible(path)
    const languages = Object.fromEntries(
      Object.entries(languageAlternates(path, locales)).map(([lang, url]) => [lang, absolute(url)]),
    )
    return locales.map((locale) => ({
      url: absolute(localizedPath(path, locale)),
      alternates: { languages },
    }))
  })
}
