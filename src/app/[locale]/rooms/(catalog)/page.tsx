import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { loadCatalog } from '@/features/rooms/load-rooms'
import { publicPageMetadata } from '@/features/seo/metadata'
import { heroImage } from '@/features/website-config/hero-images'
import { loadSite } from '@/features/website-config/load-site'
import { contactLink } from '@/features/website-config/view-model'
import { isAppLocale } from '@/i18n/messages'
import { resolveTemplate } from '@/templates/registry'

type Props = { params: Promise<{ locale: string }> }

/** Chỉ danh mục đọc được và có phòng mới được lập chỉ mục; còn lại giữ `noindex` của layout. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!isAppLocale(locale)) return {}
  const state = await loadSite(locale)
  if (state.kind !== 'ready') return {}
  const t = await getTranslations({ locale })
  const title = t('shell.nav.rooms')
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

export default async function RoomsPage({ params }: Props) {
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
  const catalog = await loadCatalog(locale)
  if (catalog.kind !== 'ready') return <template.Unavailable />
  return (
    <template.Catalog
      rooms={catalog.rooms}
      hotelName={state.site.hotelName}
      image={heroImage('rooms')}
      contact={contactLink(state.site.contact)}
    />
  )
}
