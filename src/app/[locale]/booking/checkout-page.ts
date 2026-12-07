import 'server-only'
import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { readSearch, type RawParams } from '@/features/booking/criteria'
import { earliestCheckIn } from '@/features/booking/dates'
import { loadContact } from '@/features/content/load-content'
import { loadRoomDescriptions } from '@/features/rooms/load-rooms'
import type { SiteView } from '@/features/website-config/view-model'
import { isAppLocale, type AppLocale } from '@/i18n/messages'
import { getServerConfig } from '@/lib/config/server'

export type CheckoutPageProps = {
  params: Promise<{ locale: string }>
  searchParams: Promise<RawParams>
}

/** Trang giao dịch: không lập chỉ mục, không vào sitemap (`/booking` là đường dẫn riêng). */
export async function checkoutMetadata(
  params: CheckoutPageProps['params'],
  title: 'booking' | 'review' | 'result',
): Promise<Metadata> {
  const { locale } = await params
  if (!isAppLocale(locale)) return {}
  const t = await getTranslations({ locale, namespace: 'booking.checkout.pageTitle' })
  return { title: t(title), robots: { index: false, follow: false } }
}

/**
 * Dữ liệu chung của các bước đặt phòng. URL chỉ có tiêu chí và phòng; thông tin khách và báo giá ở bộ nhớ trang. Đọc
 * thêm nội dung trang Liên hệ (giờ lễ tân cho khối hỗ trợ); không tìm phòng, không tạo báo giá. `describe`: đọc thêm
 * chi tiết từng loại phòng đang đặt, cho bước có hiện mô tả.
 */
export async function loadCheckout(
  searchParams: CheckoutPageProps['searchParams'],
  locale: AppLocale,
  site: SiteView,
  { describe = false } = {},
) {
  const read = readSearch(await searchParams, earliestCheckIn())
  const criteria =
    read.kind === 'valid' && read.selection.lines.length > 0
      ? { stay: read.stay, rooms: read.selection.lines }
      : undefined
  const [page, descriptions] = await Promise.all([
    loadContact(locale),
    describe && site.bookingEnabled && criteria
      ? loadRoomDescriptions(
          criteria.rooms.map((room) => room.slug),
          locale,
        )
      : undefined,
  ])
  return {
    props: {
      bookingEnabled: site.bookingEnabled,
      hotelName: site.hotelName,
      contact: site.contact,
      receptionHours: page.kind === 'ready' ? page.content.receptionHours : undefined,
      criteria,
      turnstileSiteKey: getServerConfig().turnstile?.siteKey,
    },
    descriptions,
  }
}

/** Trang kết quả: chỉ cần tên khách sạn và thông tin hỗ trợ; thiếu thì trang vẫn chạy. */
export async function loadResult(locale: AppLocale, site: SiteView | undefined) {
  const page = site ? await loadContact(locale) : undefined
  return {
    bookingEnabled: site?.bookingEnabled ?? true,
    hotelName: site?.hotelName,
    contact: site?.contact ?? {},
    receptionHours: page?.kind === 'ready' ? page.content.receptionHours : undefined,
    turnstileSiteKey: getServerConfig().turnstile?.siteKey,
  }
}
