import { useTranslations } from 'next-intl'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { buttonClass } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import type { LocationContent } from '@/features/content/location-view'
import type { SiteView } from '@/features/website-config/view-model'
import { HeroBanner, type HeroProps } from '../HeroBanner'
import { CONTAINER } from '../home/layout'
import { Attractions } from './Attractions'
import { ClosingBand } from './ClosingBand'
import { Overview } from './Overview'
import { RouteCards } from './RouteCards'

/**
 * Trang Vị trí theo M12: banner, breadcrumb, giới thiệu với bản đồ và thẻ liên hệ, cách di chuyển, địa điểm lân
 * cận, dải kêu gọi. Nội dung do khách sạn quản lý ở PMS (ADR 029); phần thiếu dữ liệu thì ẩn. `content` vắng khi
 * nội dung công bố không đọc được: còn banner, thẻ liên hệ và thông báo gián đoạn.
 */
export function LocationView({
  content,
  hotelName,
  image,
  contact,
}: {
  content?: LocationContent
  hotelName: string
  image?: HeroProps['image']
  contact: SiteView['contact']
}) {
  const t = useTranslations()
  return (
    <>
      <HeroBanner
        title={t('location.title')}
        eyebrow={t('location.eyebrow')}
        description={t('location.description', { hotel: hotelName })}
        image={image}
        size="page"
      />
      <div className={`${CONTAINER} py-2`}>
        <Breadcrumb
          items={[{ label: t('shell.nav.home'), href: '/' }, { label: t('shell.nav.location') }]}
        />
      </div>
      <Overview content={content} contact={contact} hotelName={hotelName} />
      {content ? (
        <>
          <RouteCards routes={content.routes} hotelName={hotelName} />
          <Attractions items={content.attractions} hotelName={hotelName} />
          <ClosingBand closing={content.closing} directionsUrl={content.directionsUrl} />
        </>
      ) : (
        <div className={`${CONTAINER} pb-10`}>
          <Notice title={t('location.unavailable.title')}>
            <p>{t('location.unavailable.description')}</p>
            {/* `href` rỗng trỏ lại chính trang đang mở. */}
            <a href="" className={buttonClass({}, 'mt-3')}>
              {t('states.retry')}
            </a>
          </Notice>
        </div>
      )}
    </>
  )
}
