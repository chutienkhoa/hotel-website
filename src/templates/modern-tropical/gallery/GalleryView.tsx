import { Images } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { buttonClass } from '@/components/ui/Button'
import { StateView } from '@/components/ui/StateView'
import type { GalleryPage } from '@/features/website-config/gallery-view'
import type { ContactLink } from '@/features/website-config/view-model'
import { HeroBanner, type HeroProps } from '../HeroBanner'
import { CONTAINER } from '../home/layout'
import { ContactHotelLink } from '../rooms/ContactHotelLink'
import { GalleryMosaic } from './GalleryMosaic'

/** Thư viện ảnh theo M10: banner, tiêu đề giữa trang, chip lọc và lưới ảnh xuất bản ở PMS (ADR 026). */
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
        <section aria-labelledby="gallery-heading" className={`${CONTAINER} pt-8 pb-10 xl:pt-9`}>
          <div className="text-center">
            <p className="text-[13px] font-semibold tracking-[0.3em] text-eyebrow uppercase xl:text-sm">
              {t('eyebrow')}
            </p>
            <h2
              id="gallery-heading"
              className="mt-3 text-[30px] text-balance break-words md:text-[40px] xl:text-[54px]"
            >
              {t('heading', { hotel: hotelName })}
            </h2>
            <span aria-hidden className="mx-auto mt-5 block h-0.5 w-19 bg-primary" />
            <p className="mx-auto mt-6 max-w-3xl text-base leading-relaxed break-words text-muted md:text-lg">
              {t('lead', { hotel: hotelName })}
            </p>
          </div>
          <GalleryMosaic categories={gallery.categories} images={gallery.images} />
        </section>
      )}
    </>
  )
}
