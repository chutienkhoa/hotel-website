import { Images } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { buttonClass } from '@/components/ui/Button'
import { StateView } from '@/components/ui/StateView'
import type { GalleryPage } from '@/features/website-config/gallery-view'
import type { ContactLink } from '@/features/website-config/view-model'
import { EDITORIAL_EYEBROW, EDITORIAL_TITLE } from '../editorial'
import { HeroBanner, type HeroProps } from '../HeroBanner'
import { CONTAINER } from '../home/layout'
import { ContactHotelLink } from '../rooms/ContactHotelLink'
import { GalleryMosaic } from './GalleryMosaic'

/** Thư viện ảnh theo M10: banner, phần mở đầu căn giữa (PO 2026-12-01), chip lọc và lưới ảnh xuất bản ở PMS (ADR 026). */
export function GalleryView({
  gallery,
  hotelName,
  image,
  contact,
}: {
  gallery: GalleryPage
  hotelName: string
  image?: HeroProps['image']
  contact: ContactLink
}) {
  const t = useTranslations('gallery')
  return (
    <>
      <HeroBanner
        title={t('title')}
        eyebrow={hotelName}
        description={t('description', { hotel: hotelName })}
        image={image}
        size="page"
      />
      {gallery.images.length === 0 ? (
        <StateView
          icon={Images}
          level={2}
          title={t('empty.title')}
          description={t('empty.description')}
          actions={<ContactHotelLink contact={contact} className={buttonClass()} />}
        />
      ) : (
        <section aria-labelledby="gallery-heading" className={`${CONTAINER} pt-8 pb-10 xl:pt-10`}>
          <div className="text-center">
            <p className={`${EDITORIAL_EYEBROW} text-eyebrow`}>{t('eyebrow')}</p>
            <h2 id="gallery-heading" className={`mt-2 ${EDITORIAL_TITLE}`}>
              {t('heading')}
            </h2>
            <span aria-hidden className="mx-auto mt-3 block h-0.5 w-12 bg-accent-bronze" />
            <p className="mx-auto mt-4 max-w-[600px] text-base leading-[1.7] break-words text-gallery-text">
              {t('lead')}
            </p>
          </div>
          <GalleryMosaic categories={gallery.categories} images={gallery.images} />
        </section>
      )}
    </>
  )
}
