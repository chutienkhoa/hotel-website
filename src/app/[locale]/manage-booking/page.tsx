import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { heroImage } from '@/features/website-config/hero-images'
import { loadSite } from '@/features/website-config/load-site'
import { isAppLocale } from '@/i18n/messages'
import { resolveTemplate } from '@/templates/registry'

type Props = { params: Promise<{ locale: string }> }

/** Trang dữ liệu khách: không lập chỉ mục, không vào sitemap (`/manage-booking` là đường dẫn riêng). */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!isAppLocale(locale)) return {}
  const t = await getTranslations({ locale, namespace: 'manageBooking.pageTitle' })
  return { title: t('lookup'), robots: { index: false, follow: false } }
}

/**
 * Tra cứu, đã gửi và mở liên kết (FE-08 S01–S03). Server không đọc cookie phiên hay token: trang chỉ đọc cấu hình
 * công bố. Dùng được cả khi khách sạn đóng đặt trực tuyến (BR8-09).
 */
export default async function ManageBookingPage({ params }: Props) {
  const { locale } = await params
  // Locale lạ: layout đã gọi `notFound()`.
  if (!isAppLocale(locale)) return null
  const state = await loadSite(locale)
  // Chuyển trang client-side không render lại layout, nên trang tự hiện gián đoạn trong vỏ đã tải.
  if (state.kind !== 'ready') {
    const { manage: fallback } = resolveTemplate()
    return <fallback.Unavailable />
  }
  const { manage: template } = resolveTemplate(state.site.templateCode)
  return (
    <template.Lookup
      hotelName={state.site.hotelName}
      contact={state.site.contact}
      image={heroImage('manage-booking')}
    />
  )
}
