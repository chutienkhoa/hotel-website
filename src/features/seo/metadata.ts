// Metadata của trang công khai. Tệp thuần; đường dẫn tương đối được `metadataBase` (canonical origin) hóa
// tuyệt đối, không bao giờ lấy từ header `Host`.

import type { Metadata } from 'next'
import { routing } from '../../i18n/routing'
import { languageAlternates, localizedPath } from './public-routes'

const DESCRIPTION_LIMIT = 160
const OPEN_GRAPH_LOCALE = { vi: 'vi_VN', en: 'en_US' } as const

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
  locale: (typeof routing.locales)[number]
  path: string
  title: string
  siteName: string
  description?: string
  /** Ảnh cùng origin của instance; không có thì không phát thẻ ảnh. */
  image?: string
}

export function publicPageMetadata(page: PublicPage): Metadata {
  const url = localizedPath(page.path, page.locale)
  return {
    description: page.description,
    alternates: { canonical: url, languages: languageAlternates(page.path) },
    openGraph: {
      type: 'website',
      siteName: page.siteName,
      title: page.title,
      description: page.description,
      url,
      locale: OPEN_GRAPH_LOCALE[page.locale],
      ...(page.image ? { images: [{ url: page.image }] } : {}),
    },
    robots: { index: true, follow: true },
  }
}
