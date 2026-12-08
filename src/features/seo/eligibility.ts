import 'server-only'
import type { Metadata } from 'next'
import { INDEXABLE_LOCALES, type AppLocale } from '@/i18n/locales'
import { getServerConfig } from '@/lib/config/server'
import { getLocalizationReadiness, type LocalizationReadinessResponse } from '@/lib/pms'
import { pagePmsContext } from '@/lib/request/pms-context'
import { publicPageMetadata, type PublicPage } from './metadata'

// Phiên bản ngôn ngữ nào của một trang được lập chỉ mục (D11). `vi`, `en` luôn được. Locale khác cần đủ cả hai:
// instance công bố (`PUBLISHED_LOCALES`) và PMS báo trang đó đã dịch đủ. Hợp đồng cũ không có mức sẵn sàng.

type Ready = LocalizationReadinessResponse['locales'][number]

const PAGE_FLAGS: Record<string, keyof Ready['pages']> = {
  '/': 'home',
  '/about': 'about',
  '/gallery': 'gallery',
  '/location': 'location',
  '/contact': 'contact',
  '/terms': 'terms',
  '/privacy': 'privacy',
  '/cancellation-policy': 'cancellationPolicy',
}

function isReady(entry: Ready, path: string): boolean {
  const flag = PAGE_FLAGS[path]
  if (flag) return entry.pages[flag]
  // Danh mục chỉ đủ khi mọi loại phòng trong đó đủ.
  if (path === '/rooms') {
    const rooms = Object.values(entry.rooms)
    return rooms.length > 0 && rooms.every(Boolean)
  }
  const slug = /^\/rooms\/([^/]+)$/.exec(path)?.[1]
  return slug !== undefined && entry.rooms[slug] === true
}

/** Hàm trả các locale được lập chỉ mục của một đường dẫn. Tối đa một lần đọc PMS (có bộ nhớ). */
export async function loadEligibility(): Promise<(path: string) => readonly AppLocale[]> {
  const { pmsLocalizationVersion, publishedLocales } = getServerConfig()
  const always: readonly AppLocale[] = INDEXABLE_LOCALES
  const candidates = publishedLocales.filter((locale) => !always.includes(locale))
  if (pmsLocalizationVersion !== 2 || candidates.length === 0) return () => always
  const result = await getLocalizationReadiness(await pagePmsContext())
  // Không đọc được thì không quảng bá locale mới.
  if (!result.ok) return () => always
  const entries = result.data.locales.filter((entry) => candidates.includes(entry.locale))
  return (path) => [
    ...always,
    ...entries.filter((entry) => isReady(entry, path)).map((entry) => entry.locale),
  ]
}

/** Metadata của một trang công khai theo mức sẵn sàng hiện tại. */
export async function pageMetadata(page: PublicPage): Promise<Metadata> {
  return publicPageMetadata(page, (await loadEligibility())(page.path))
}
