import type { Metadata } from 'next'
import { loadSite } from '@/features/website-config/load-site'
import { isAppLocale } from '@/i18n/messages'
import { resolveTemplate } from '@/templates/registry'
import { checkoutMetadata, loadResult, type CheckoutPageProps } from '../checkout-page'

export function generateMetadata({ params }: CheckoutPageProps): Promise<Metadata> {
  return checkoutMetadata(params, 'result')
}

/**
 * Kết quả đặt phòng (FE-07 M5: S5, S6, S10). Server không đọc URL hay cookie để quyết kết quả: trình duyệt hỏi qua
 * cửa trạng thái. Cấu hình site không đọc được thì VẪN dựng trang (không phải khối gián đoạn): lượt đặt chưa rõ
 * kết quả được ưu tiên, chỉ thiếu thông tin liên hệ.
 */
export default async function BookingResultPage({ params }: CheckoutPageProps) {
  const { locale } = await params
  if (!isAppLocale(locale)) return null
  const state = await loadSite(locale)
  const site = state.kind === 'ready' ? state.site : undefined
  const { booking: template } = resolveTemplate(site?.templateCode)
  return <template.Result {...await loadResult(locale, site)} />
}
