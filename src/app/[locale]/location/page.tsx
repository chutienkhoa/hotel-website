import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { loadLocation } from '@/features/content/load-content'
import { pageMetadata } from '@/features/seo/eligibility'
import { metaDescription } from '@/features/seo/metadata'
import { heroImage } from '@/features/website-config/hero-images'
import { loadSite } from '@/features/website-config/load-site'
import { isAppLocale } from '@/i18n/messages'
import { resolveTemplate } from '@/templates/registry'

type Props = { params: Promise<{ locale: string }> }

/** Chỉ lập chỉ mục khi đọc được nội dung công bố và có địa chỉ hoặc liên kết bản đồ; còn lại giữ `noindex`. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!isAppLocale(locale)) return {}
  const state = await loadSite(locale)
  if (state.kind !== 'ready') return {}
  const t = await getTranslations({ locale })
  const title = t('shell.nav.location')
  const page = await loadLocation(locale)
  const { hotelName, contact } = state.site
  if (page.kind !== 'ready' || !(contact.address || page.content.directionsUrl)) return { title }
  return {
    title,
    ...(await pageMetadata({
      locale,
      path: '/location',
      title,
      siteName: hotelName,
      description: metaDescription(
        page.content.intro.body?.text,
        t('location.description', { hotel: hotelName }),
      ),
      image: heroImage('location')?.src,
    })),
  }
}

export default async function Location({ params }: Props) {
  const { locale } = await params
  // Locale lạ: layout đã gọi `notFound()`.
  if (!isAppLocale(locale)) return null
  const state = await loadSite(locale)
  // Chuyển trang client-side không render lại layout, nên trang tự hiện gián đoạn trong vỏ đã tải.
  if (state.kind !== 'ready') {
    const { location: fallback } = resolveTemplate()
    return <fallback.Unavailable />
  }
  const { location: template } = resolveTemplate(state.site.templateCode)
  const page = await loadLocation(locale)
  return (
    <template.View
      content={page.kind === 'ready' ? page.content : undefined}
      hotelName={state.site.hotelName}
      image={heroImage('location')}
      contact={state.site.contact}
    />
  )
}
