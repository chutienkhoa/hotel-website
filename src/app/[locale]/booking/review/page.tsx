import type { Metadata } from 'next'
import { loadSite } from '@/features/website-config/load-site'
import { isAppLocale } from '@/i18n/messages'
import { resolveTemplate } from '@/templates/registry'
import { checkoutMetadata, loadCheckout, type CheckoutPageProps } from '../checkout-page'

export function generateMetadata({ params }: CheckoutPageProps): Promise<Metadata> {
  return checkoutMetadata(params, 'review')
}

/**
 * Xem lại trước khi đặt (FE-07 M3, S3). Server không biết khách đã nhập gì: điều kiện vào trang do trình duyệt kiểm từ
 * bộ nhớ trang. Mỗi lượt mở đọc cấu hình site và nội dung trang Liên hệ.
 */
export default async function BookingReviewPage({ params, searchParams }: CheckoutPageProps) {
  const { locale } = await params
  if (!isAppLocale(locale)) return null
  const state = await loadSite(locale)
  if (state.kind !== 'ready') {
    const { booking: fallback } = resolveTemplate()
    return <fallback.Unavailable />
  }
  const { booking: template } = resolveTemplate(state.site.templateCode)
  const { props } = await loadCheckout(searchParams, locale, state.site)
  return <template.Review {...props} />
}
