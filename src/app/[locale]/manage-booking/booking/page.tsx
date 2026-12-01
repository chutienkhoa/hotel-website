import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { loadSite } from '@/features/website-config/load-site'
import { isAppLocale } from '@/i18n/messages'
import { resolveTemplate } from '@/templates/registry'

type Props = { params: Promise<{ locale: string }> }

/** Trang chứa dữ liệu khách: không lập chỉ mục, không vào sitemap. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!isAppLocale(locale)) return {}
  const t = await getTranslations({ locale, namespace: 'manageBooking.pageTitle' })
  return { title: t('booking'), robots: { index: false, follow: false } }
}

/**
 * Chi tiết và hủy đặt phòng (FE-08 S04–S10), không banner (Q8-6). Server không đọc cookie phiên và không dựng dữ liệu
 * đặt phòng vào HTML: trình duyệt hỏi cửa `detail`.
 */
export default async function ManagedBookingPage({ params }: Props) {
  const { locale } = await params
  if (!isAppLocale(locale)) return null
  const state = await loadSite(locale)
  if (state.kind !== 'ready') {
    const { manage: fallback } = resolveTemplate()
    return <fallback.Unavailable />
  }
  const { manage: template } = resolveTemplate(state.site.templateCode)
  return <template.Booking hotelName={state.site.hotelName} contact={state.site.contact} />
}
