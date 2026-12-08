import { useTranslations } from 'next-intl'
import { HeroBanner, type HeroProps } from '../HeroBanner'
import { ResultsBody, type ResultsBodyProps } from './ResultsBody'

/** Trang kết quả (M02): banner của trang phòng, rồi phần tương tác. */
export function ResultsView({
  hotelName,
  image,
  ...body
}: ResultsBodyProps & { hotelName: string; image?: HeroProps['image'] }) {
  const t = useTranslations('rooms.catalog')
  return (
    <>
      <HeroBanner
        title={t('title')}
        eyebrow={t('eyebrow')}
        description={t('description', { hotel: hotelName })}
        image={image}
        size="page"
        overlap
      />
      <ResultsBody {...body} />
    </>
  )
}
