import 'server-only'
import { loadSite } from '@/features/website-config/load-site'
import { toGalleryPage } from '@/features/website-config/gallery-view'
import type { SiteView } from '@/features/website-config/view-model'
import type { AppLocale } from '@/i18n/messages'
import { getAboutContent, getFullWebsiteContent } from '@/lib/pms'
import { hasAboutContent, toAboutContent, type AboutContent } from './view-model'

export type AboutState = { kind: 'ready'; content: AboutContent } | { kind: 'unavailable' }

/**
 * Nội dung trang Giới thiệu đã xuất bản (ADR 028). Lỗi hay chưa xuất bản đều là tạm gián đoạn (PO-4). Trong một
 * lần render adapter gộp lời gọi giống nhau của metadata và trang.
 */
export async function loadAbout(site: SiteView, locale: AppLocale): Promise<AboutState> {
  const result = await getAboutContent(locale)
  if (!result.ok) return { kind: 'unavailable' }
  return {
    kind: 'ready',
    content: toAboutContent({
      about: result.data.about,
      localization: result.data.localization,
      tagline: site.tagline,
      taglineLang: site.taglineLang,
    }),
  }
}

/**
 * Trang phụ thuộc nội dung website được vào sitemap khi đủ điều kiện lập chỉ mục: Thư viện ảnh có ít nhất một
 * ảnh; Giới thiệu có ít nhất một phần nội dung hoặc khẩu hiệu. Chung một lời gọi `website-content`; chỉ đọc
 * `site-config` khi cần khẩu hiệu để quyết định.
 */
export async function loadContentPaths(locale: AppLocale): Promise<string[]> {
  const result = await getFullWebsiteContent(locale)
  if (!result.ok) return []
  const { about, localization, gallery } = result.data
  const paths: string[] = []
  if (toGalleryPage(gallery, localization).images.length > 0) paths.push('/gallery')
  let indexable = hasAboutContent(toAboutContent({ about, localization }))
  if (!indexable) {
    const site = await loadSite(locale)
    indexable = site.kind === 'ready' && Boolean(site.site.tagline)
  }
  if (indexable) paths.push('/about')
  return paths
}
