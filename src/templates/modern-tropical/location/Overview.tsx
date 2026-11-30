import { useTranslations } from 'next-intl'
import type { LocationContent } from '@/features/content/location-view'
import { paragraphs } from '@/features/content/view-model'
import type { SiteView } from '@/features/website-config/view-model'
import { CONTAINER } from '../home/layout'
import { SectionHeading } from '../home/SectionHeading'
import { ContactCard, hasContactDetails } from './ContactCard'
import { MapEmbed } from './MapEmbed'
import { MapFallback } from './MapFallback'

// Cao theo mockup (424 ở khung 1440); thẻ liên hệ dài hơn thì hàng cao theo thẻ và bản đồ lấp đầy.
const MAP_BOX =
  'relative h-70 min-w-0 overflow-hidden rounded-panel bg-neutral-bg md:h-90 xl:h-auto xl:min-h-[min(29.45vw,424px)]'

/**
 * Giới thiệu vị trí, bản đồ và thẻ liên hệ (M12): hai cột theo tỉ lệ 840 : 425 từ 1280, dưới đó bản đồ nằm trên
 * thẻ. Chưa có địa chỉ nhúng thì ô bản đồ là khối mở bản đồ; không có cả hai thì thẻ chiếm cả hàng. `content`
 * vắng khi nội dung công bố không đọc được: chỉ còn tiêu đề mục và thẻ liên hệ.
 */
export function Overview({
  content,
  contact,
  hotelName,
}: {
  content?: LocationContent
  contact: SiteView['contact']
  hotelName: string
}) {
  const t = useTranslations('location')
  const title = content?.intro.title
  const body = content?.intro.body
  const embed = content?.mapEmbedUrl
  const directions = content?.directionsUrl
  const hasMap = Boolean(embed || directions)
  const hasCard = hasContactDetails(contact)
  return (
    <section aria-labelledby="location-intro">
      <div className={`${CONTAINER} pt-3 pb-8 xl:pt-5`}>
        <SectionHeading
          id="location-intro"
          eyebrow={t('intro.eyebrow')}
          title={title?.text}
          titleLang={title?.lang}
          size="about"
        />
        {body ? (
          <div
            lang={body.lang}
            className="mt-2 max-w-[724px] space-y-3 text-[15px] leading-[1.6] break-words"
          >
            {paragraphs(body.text).map((paragraph, index) => (
              <p key={index} className="whitespace-pre-line">
                {paragraph}
              </p>
            ))}
          </div>
        ) : null}
        {hasMap || hasCard ? (
          <div
            className={`mt-6 grid gap-5 xl:mt-9 ${hasMap && hasCard ? 'xl:grid-cols-[minmax(0,840fr)_minmax(0,425fr)]' : ''}`}
          >
            {hasMap ? (
              <div className={MAP_BOX}>
                {embed ? (
                  <MapEmbed
                    src={embed}
                    title={t('map.title', { hotel: hotelName })}
                    directionsUrl={directions}
                  />
                ) : (
                  <MapFallback message={t('map.external')} directionsUrl={directions} />
                )}
              </div>
            ) : null}
            {hasCard ? <ContactCard contact={contact} directionsUrl={directions} /> : null}
          </div>
        ) : null}
      </div>
    </section>
  )
}
