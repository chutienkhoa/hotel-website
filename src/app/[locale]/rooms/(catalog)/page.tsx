import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { readSearch, type RawParams } from '@/features/booking/criteria'
import { earliestCheckIn } from '@/features/booking/dates'
import { loadResultsPage } from '@/features/booking/page-start'
import { loadCatalog } from '@/features/rooms/load-rooms'
import { localizedPath } from '@/features/seo/public-routes'
import { publicPageMetadata } from '@/features/seo/metadata'
import { heroImage } from '@/features/website-config/hero-images'
import { loadSite } from '@/features/website-config/load-site'
import { bookingAction, contactLink } from '@/features/website-config/view-model'
import { isAppLocale } from '@/i18n/messages'
import { resolveTemplate } from '@/templates/registry'

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<RawParams> }

/**
 * Chỉ danh mục đọc được và có phòng mới được lập chỉ mục. Trang kết quả (URL có tiêu chí) giữ `noindex`, canonical
 * là `/rooms` và không đọc danh mục.
 */
export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!isAppLocale(locale)) return {}
  const state = await loadSite(locale)
  if (state.kind !== 'ready') return {}
  const t = await getTranslations({ locale })
  const title = t('shell.nav.rooms')
  if (readSearch(await searchParams, earliestCheckIn()).kind !== 'none') {
    return {
      title,
      alternates: { canonical: localizedPath('/rooms', locale) },
      robots: { index: false, follow: false },
    }
  }
  const catalog = await loadCatalog(locale)
  if (catalog.kind !== 'ready' || catalog.rooms.length === 0) return { title }
  const { hotelName } = state.site
  return {
    title,
    ...publicPageMetadata({
      locale,
      path: '/rooms',
      title,
      siteName: hotelName,
      description: t('rooms.catalog.description', { hotel: hotelName }),
      image: heroImage('rooms')?.src,
    }),
  }
}

export default async function RoomsPage({ params, searchParams }: Props) {
  const { locale } = await params
  // Locale lạ: layout đã gọi `notFound()`.
  if (!isAppLocale(locale)) return null
  const state = await loadSite(locale)
  // Chuyển trang client-side không render lại layout, nên trang tự hiện gián đoạn trong vỏ đã tải.
  if (state.kind !== 'ready') {
    const { rooms: fallback } = resolveTemplate()
    return <fallback.Unavailable />
  }
  const { rooms: template } = resolveTemplate(state.site.templateCode)
  const search = readSearch(await searchParams, earliestCheckIn())
  if (search.kind !== 'none') {
    const { start, extras } = await loadResultsPage(search, locale, state.site.bookingEnabled)
    return (
      <template.Results
        // Mỗi lần server dựng lại là một trang kết quả mới.
        key={start.renderId}
        start={start}
        extras={extras}
        bookingMode={state.site.bookingMode}
        contact={state.site.contact}
        hotelName={state.site.hotelName}
        image={heroImage('rooms')}
      />
    )
  }
  const catalog = await loadCatalog(locale)
  if (catalog.kind !== 'ready') return <template.Unavailable />
  return (
    <template.Catalog
      rooms={catalog.rooms}
      hotelName={state.site.hotelName}
      image={heroImage('rooms')}
      contact={contactLink(state.site.contact)}
      booking={bookingAction(state.site)}
    />
  )
}
