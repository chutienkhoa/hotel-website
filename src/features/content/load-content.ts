import 'server-only'
import { loadSite } from '@/features/website-config/load-site'
import { toGalleryPage } from '@/features/website-config/gallery-view'
import type { SiteView } from '@/features/website-config/view-model'
import type { AppLocale } from '@/i18n/messages'
import {
  getAboutContent,
  getContactContent,
  getFullWebsiteContent,
  getLocationContent,
} from '@/lib/pms'
import { toContactContent, type ContactContent } from '@/features/contact/view-model'
import { toLocationContent, type LocationContent } from './location-view'
import { hasAboutContent, toAboutContent, type AboutContent } from './view-model'

export type AboutState = { kind: 'ready'; content: AboutContent } | { kind: 'unavailable' }

export type LocationState = { kind: 'ready'; content: LocationContent } | { kind: 'unavailable' }

export type ContactState = { kind: 'ready'; content: ContactContent } | { kind: 'unavailable' }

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
 * Nội dung trang Vị trí đã xuất bản (ADR 029). Không đọc được thì trang vẫn hiện banner và thẻ liên hệ của
 * `site-config`, kèm thông báo gián đoạn.
 */
export async function loadLocation(locale: AppLocale): Promise<LocationState> {
  const result = await getLocationContent(locale)
  if (!result.ok) return { kind: 'unavailable' }
  const { location, localization, content } = result.data
  return {
    kind: 'ready',
    content: toLocationContent({ location, localization, mapUrl: content.mapUrl }),
  }
}

/**
 * Nội dung trang Liên hệ đã xuất bản (ADR 030). Không đọc được thì trang vẫn hiện banner và liên hệ của
 * `site-config`, kèm thông báo gián đoạn, và không dựng biểu mẫu.
 */
export async function loadContact(locale: AppLocale): Promise<ContactState> {
  const result = await getContactContent(locale)
  if (!result.ok) return { kind: 'unavailable' }
  const { contact, localization, content } = result.data
  return {
    kind: 'ready',
    content: toContactContent({
      contact,
      localization,
      receptionHours: content.receptionHours,
      mapUrl: content.mapUrl,
    }),
  }
}

/**
 * Trang phụ thuộc nội dung website được vào sitemap khi đủ điều kiện lập chỉ mục: Thư viện ảnh có ít nhất một
 * ảnh; Giới thiệu có ít nhất một phần nội dung hoặc khẩu hiệu; Vị trí có địa chỉ hoặc liên kết bản đồ; Liên hệ có
 * địa chỉ, điện thoại hoặc email. Chung một lời gọi `website-content`; chỉ đọc `site-config` khi cần khẩu hiệu
 * hoặc liên hệ để quyết định.
 */
export async function loadContentPaths(locale: AppLocale): Promise<string[]> {
  const result = await getFullWebsiteContent(locale)
  if (!result.ok) return []
  const { about, localization, gallery, location, content } = result.data
  const paths: string[] = []
  if (toGalleryPage(gallery, localization).images.length > 0) paths.push('/gallery')
  // Đọc `site-config` tối đa một lần, và chỉ khi một điều kiện cần tới.
  let read: ReturnType<typeof loadSite> | undefined
  const site = async () => {
    const state = await (read ??= loadSite(locale))
    return state.kind === 'ready' ? state.site : undefined
  }
  const hasAbout = hasAboutContent(toAboutContent({ about, localization }))
  if (hasAbout || (await site())?.tagline) paths.push('/about')
  const { directionsUrl } = toLocationContent({ location, localization, mapUrl: content.mapUrl })
  if (directionsUrl || (await site())?.contact.address) paths.push('/location')
  const channels = (await site())?.contact
  if (channels && (channels.address || channels.phone || channels.email)) paths.push('/contact')
  return paths
}
