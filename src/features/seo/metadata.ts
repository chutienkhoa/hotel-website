// Metadata của trang công khai. Tệp thuần; đường dẫn tương đối được `metadataBase` (canonical origin) hóa
// tuyệt đối, không bao giờ lấy từ header `Host`.

import type { Metadata } from 'next'
import { INDEXABLE_LOCALES, LOCALES, type AppLocale } from '../../i18n/locales'
import { languageAlternates, localizedPath } from './public-routes'

const DESCRIPTION_LIMIT = 160

/** Gộp khoảng trắng và cắt ở ranh giới từ; chuỗi không khoảng trắng thì cắt ở giới hạn. */
export function metaDescription(...candidates: (string | undefined)[]): string | undefined {
  const source = candidates.map((value) => value?.replace(/\s+/g, ' ').trim()).find(Boolean)
  if (!source) return undefined
  const characters = [...source]
  if (characters.length <= DESCRIPTION_LIMIT) return source
  const head = characters.slice(0, DESCRIPTION_LIMIT).join('')
  const space = head.lastIndexOf(' ')
  const cut = space > DESCRIPTION_LIMIT / 2 ? head.slice(0, space) : head
  return `${cut.replace(/[\s,;:.–-]+$/, '')}…`
}

export type PublicPage = {
  locale: AppLocale
  path: string
  title: string
  siteName: string
  description?: string
  /** Ảnh cùng origin của instance; không có thì không phát thẻ ảnh. */
  image?: string
}

export function publicPageMetadata(
  page: PublicPage,
  /** Locale được lập chỉ mục của trang này (`eligibility.ts`). */
  eligible: readonly AppLocale[] = INDEXABLE_LOCALES,
): Metadata {
  const url = localizedPath(page.path, page.locale)
  const indexable = eligible.includes(page.locale)
  return {
    description: page.description,
    // Phiên bản chưa đủ điều kiện vẫn tự là canonical, không khai và không được khai trong `hreflang`.
    alternates: {
      canonical: url,
      ...(indexable ? { languages: languageAlternates(page.path, eligible) } : {}),
    },
    openGraph: {
      type: 'website',
      siteName: page.siteName,
      title: page.title,
      description: page.description,
      url,
      locale: LOCALES[page.locale].openGraph,
      ...(page.image ? { images: [{ url: page.image }] } : {}),
    },
    robots: { index: indexable, follow: true },
  }
}
