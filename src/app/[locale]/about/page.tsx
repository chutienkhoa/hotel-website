import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { loadAbout } from '@/features/content/load-content'
import { hasAboutContent } from '@/features/content/view-model'
import { pageMetadata } from '@/features/seo/eligibility'
import { metaDescription } from '@/features/seo/metadata'
import { heroImage } from '@/features/website-config/hero-images'
import { loadSite } from '@/features/website-config/load-site'
import { contactLink } from '@/features/website-config/view-model'
import { isAppLocale } from '@/i18n/messages'
import { resolveTemplate } from '@/templates/registry'

type Props = { params: Promise<{ locale: string }> }

/** Chỉ trang có nội dung công bố mới được lập chỉ mục; còn lại giữ `noindex` của layout. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!isAppLocale(locale)) return {}
  const state = await loadSite(locale)
  if (state.kind !== 'ready') return {}
  const t = await getTranslations({ locale })
  const title = t('shell.nav.about')
  const about = await loadAbout(state.site, locale)
  if (about.kind !== 'ready' || !hasAboutContent(about.content)) return { title }
  const { hotelName } = state.site
  return {
    title,
    ...(await pageMetadata({
      locale,
      path: '/about',
      title,
      siteName: hotelName,
      description: metaDescription(
        about.content.story?.body?.text,
        about.content.quote?.text,
        t('about.description', { hotel: hotelName }),
      ),
      image: heroImage('about')?.src,
    })),
  }
}

export default async function About({ params }: Props) {
  const { locale } = await params
  // Locale lạ: layout đã gọi `notFound()`.
  if (!isAppLocale(locale)) return null
  const state = await loadSite(locale)
  // Chuyển trang client-side không render lại layout, nên trang tự hiện gián đoạn trong vỏ đã tải.
  if (state.kind !== 'ready') {
    const { about: fallback } = resolveTemplate()
    return <fallback.Unavailable />
  }
  const { about: template } = resolveTemplate(state.site.templateCode)
  const about = await loadAbout(state.site, locale)
  if (about.kind !== 'ready') return <template.Unavailable />
  return (
    <template.View
      content={about.content}
      hotelName={state.site.hotelName}
      image={heroImage('about')}
      contact={contactLink(state.site.contact)}
    />
  )
}
