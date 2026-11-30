import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { publicPageMetadata } from '@/features/seo/metadata'
import { heroImage } from '@/features/website-config/hero-images'
import { loadGallery } from '@/features/website-config/load-gallery'
import { loadSite } from '@/features/website-config/load-site'
import { contactLink } from '@/features/website-config/view-model'
import { isAppLocale } from '@/i18n/messages'
import { resolveTemplate } from '@/templates/registry'

type Props = { params: Promise<{ locale: string }> }

/** Chỉ thư viện có ảnh mới được lập chỉ mục; còn lại giữ `noindex` của layout. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!isAppLocale(locale)) return {}
  const state = await loadSite(locale)
  if (state.kind !== 'ready') return {}
  const t = await getTranslations({ locale })
  const title = t('shell.nav.gallery')
  const content = await loadGallery(locale)
  if (content.kind !== 'ready' || content.gallery.images.length === 0) return { title }
  const { hotelName } = state.site
  return {
    title,
    ...publicPageMetadata({
      locale,
      path: '/gallery',
      title,
      siteName: hotelName,
      description: t('gallery.description', { hotel: hotelName }),
      image: heroImage('gallery')?.src,
    }),
  }
}

export default async function Gallery({ params }: Props) {
  const { locale } = await params
  // Locale lạ: layout đã gọi `notFound()`.
  if (!isAppLocale(locale)) return null
  const state = await loadSite(locale)
  // Chuyển trang client-side không render lại layout, nên trang tự hiện gián đoạn trong vỏ đã tải.
  if (state.kind !== 'ready') {
    const { gallery: fallback } = resolveTemplate()
    return <fallback.Unavailable />
  }
  const { gallery: template } = resolveTemplate(state.site.templateCode)
  const content = await loadGallery(locale)
  if (content.kind !== 'ready') return <template.Unavailable />
  return (
    <template.View
      gallery={content.gallery}
      hotelName={state.site.hotelName}
      image={heroImage('gallery')}
      contact={contactLink(state.site.contact)}
    />
  )
}
