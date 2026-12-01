import type { Metadata } from 'next'
import { loadSite } from '@/features/website-config/load-site'
import { isAppLocale } from '@/i18n/messages'
import { resolveTemplate } from '@/templates/registry'
import { checkoutMetadata, loadCheckout, type CheckoutPageProps } from './checkout-page'

export function generateMetadata({ params }: CheckoutPageProps): Promise<Metadata> {
  return checkoutMetadata(params, 'booking')
}

/**
 * Thông tin khách (FE-07, S2). Mỗi lượt mở đọc cấu hình site, nội dung trang Liên hệ và chi tiết từng loại phòng đang
 * đặt (mô tả theo ngôn ngữ, để còn mô tả sau khi đổi ngôn ngữ).
 */
export default async function BookingPage({ params, searchParams }: CheckoutPageProps) {
  const { locale } = await params
  // Locale lạ: layout đã gọi `notFound()`.
  if (!isAppLocale(locale)) return null
  const state = await loadSite(locale)
  // Chuyển trang client-side không render lại layout, nên trang tự hiện gián đoạn trong vỏ đã tải.
  if (state.kind !== 'ready') {
    const { booking: fallback } = resolveTemplate()
    return <fallback.Unavailable />
  }
  const { booking: template } = resolveTemplate(state.site.templateCode)
  const { props, descriptions } = await loadCheckout(searchParams, locale, state.site, {
    describe: true,
  })
  return <template.Guest {...props} descriptions={descriptions} />
}
