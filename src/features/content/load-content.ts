import 'server-only'
import { loadSite } from '@/features/website-config/load-site'
import { toGalleryPage } from '@/features/website-config/gallery-view'
import type { SiteView } from '@/features/website-config/view-model'
import { fallbackLang } from '@/features/localization/content'
import type { AppLocale } from '@/i18n/messages'
import {
  getAboutContent,
  getContactContent,
  getFullWebsiteContent,
  getLegalContent,
  getLocationContent,
} from '@/lib/pms'
import { pagePmsContext } from '@/lib/request/pms-context'
import { toContactContent, type ContactContent } from '@/features/contact/view-model'
import { toLocationContent, type LocationContent } from './location-view'
import { POLICY_PATHS, policyText, type PolicyKind } from './policy'
import { hasAboutContent, toAboutContent, type AboutContent, type Text } from './view-model'

export type AboutState = { kind: 'ready'; content: AboutContent } | { kind: 'unavailable' }

export type LocationState = { kind: 'ready'; content: LocationContent } | { kind: 'unavailable' }

export type ContactState = { kind: 'ready'; content: ContactContent } | { kind: 'unavailable' }

/** `text` vắng: khách sạn chưa công bố. */
export type PolicyState = { kind: 'ready'; text?: Text } | { kind: 'unavailable' }

/**
 * Nội dung trang Giới thiệu đã xuất bản (ADR 028). Lỗi hay chưa xuất bản đều là tạm gián đoạn (PO-4). Trong một
 * lần render adapter gộp lời gọi giống nhau của metadata và trang.
 */
export async function loadAbout(site: SiteView, locale: AppLocale): Promise<AboutState> {
  const result = await getAboutContent(locale, await pagePmsContext())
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
  const result = await getLocationContent(locale, await pagePmsContext())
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
  const result = await getContactContent(locale, await pagePmsContext())
  if (!result.ok) return { kind: 'unavailable' }
  const { contact, localization, content } = result.data
  return {
    kind: 'ready',
    content: toContactContent({
      contact,
      localization,
      receptionHours: content.receptionHours,
      mapUrl: content.mapUrl,
      privacyText: content.privacyText,
    }),
  }
}

/**
 * Một trang chính sách (ADR 031). Chính sách hủy là phiên bản đang hiệu lực mà `site-config` trả (đã đọc cùng
 * cấu hình, không gọi thêm). Quyền riêng tư và Điều khoản là bản đã xuất bản của nội dung website; đọc lỗi là
 * tạm gián đoạn, không phải "chưa công bố".
 */
export async function loadPolicy(
  kind: PolicyKind,
  site: SiteView,
  locale: AppLocale,
): Promise<PolicyState> {
  if (kind === 'cancellation') {
    return { kind: 'ready', text: policyText(site.cancellationText, site.cancellationTextLang) }
  }
  const result = await getLegalContent(locale, await pagePmsContext())
  if (!result.ok) return { kind: 'unavailable' }
  const { content, localization } = result.data
  const field = kind === 'privacy' ? 'privacyText' : 'termsText'
  // Bản đã duyệt của ngôn ngữ trang, không thì nguyên bản tiếng Việt kèm `lang` để trang cảnh báo (PO-4, PO-5).
  return { kind: 'ready', text: policyText(content[field], fallbackLang(localization, field)) }
}

/**
 * Trang phụ thuộc dữ liệu PMS được vào sitemap khi đủ điều kiện lập chỉ mục: Thư viện ảnh có ít nhất một ảnh;
 * Giới thiệu có ít nhất một phần nội dung hoặc khẩu hiệu; Vị trí có địa chỉ hoặc liên kết bản đồ; Liên hệ có địa
 * chỉ, điện thoại hoặc email; Quyền riêng tư và Điều khoản có văn bản; Chính sách hủy có chính sách trong
 * `site-config`. Chung một lời gọi `website-content`; `site-config` đọc tối đa một lần. Nguồn lỗi chỉ bỏ đường
 * dẫn phụ thuộc nguồn đó.
 */
export async function loadContentPaths(locale: AppLocale): Promise<string[]> {
  const result = await getFullWebsiteContent(locale, await pagePmsContext())
  let read: ReturnType<typeof loadSite> | undefined
  const site = async () => {
    const state = await (read ??= loadSite(locale))
    return state.kind === 'ready' ? state.site : undefined
  }
  const paths: string[] = []
  if (result.ok) {
    const { about, localization, gallery, location, content } = result.data
    if (toGalleryPage(gallery, localization).images.length > 0) paths.push('/gallery')
    const hasAbout = hasAboutContent(toAboutContent({ about, localization }))
    if (hasAbout || (await site())?.tagline) paths.push('/about')
    const { directionsUrl } = toLocationContent({ location, localization, mapUrl: content.mapUrl })
    if (directionsUrl || (await site())?.contact.address) paths.push('/location')
    const channels = (await site())?.contact
    if (channels && (channels.address || channels.phone || channels.email)) paths.push('/contact')
    if (policyText(content.privacyText)) paths.push(POLICY_PATHS.privacy)
    if (policyText(content.termsText)) paths.push(POLICY_PATHS.terms)
  }
  if ((await site())?.cancellationText) paths.push(POLICY_PATHS.cancellation)
  return paths
}
