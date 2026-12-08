import { BookOpen } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { buttonClass } from '@/components/ui/Button'
import { StateView } from '@/components/ui/StateView'
import { hasAboutContent, type AboutContent } from '@/features/content/view-model'
import type { ContactLink } from '@/features/website-config/view-model'
import { HeroBanner, type HeroProps } from '../HeroBanner'
import { ContactHotelLink } from '../rooms/ContactHotelLink'
import { FeatureColumns } from './FeatureColumns'
import { QuoteBand } from './QuoteBand'
import { StayBand } from './StayBand'
import { StoryBand } from './StoryBand'

/**
 * Trang Giới thiệu (mockup about-v2): banner, câu chuyện, đặc trưng, dịch vụ và trải nghiệm, trích dẫn. Nội dung
 * do khách sạn quản lý ở PMS (ADR 028); phần thiếu dữ liệu thì ẩn.
 */
export function AboutView({
  content,
  hotelName,
  image,
  contact,
}: {
  content: AboutContent
  hotelName: string
  image?: HeroProps['image']
  contact: ContactLink
}) {
  const t = useTranslations('about')
  return (
    <>
      <HeroBanner
        title={t('title', { hotel: hotelName })}
        eyebrow={t('eyebrow')}
        description={t('description', { hotel: hotelName })}
        image={image}
        size="page"
      />
      {hasAboutContent(content) ? (
        <>
          <StoryBand story={content.story} />
          <FeatureColumns items={content.features} hotelName={hotelName} />
          <StayBand hospitality={content.hospitality} />
          <QuoteBand quote={content.quote} />
        </>
      ) : (
        <StateView
          icon={BookOpen}
          level={2}
          title={t('empty.title')}
          description={t('empty.description')}
          actions={<ContactHotelLink contact={contact} className={buttonClass()} />}
        />
      )}
    </>
  )
}
