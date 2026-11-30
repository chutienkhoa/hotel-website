import { BedDouble } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { buttonClass } from '@/components/ui/Button'
import { StateView } from '@/components/ui/StateView'
import type { CatalogRoom } from '@/features/rooms/view-model'
import type { ContactLink as Contact } from '@/features/website-config/view-model'
import { BannerDock } from '../BannerDock'
import { HeroBanner, type HeroProps } from '../HeroBanner'
import { CONTAINER } from '../home/layout'
import { SearchBar } from '../home/SearchBar'
import { RoomCard } from '../RoomCard'
import { AmenityList, amenityFeatures } from './AmenityList'
import { ContactHotelLink } from './ContactHotelLink'

/**
 * Danh mục phòng: banner và thanh tìm phòng theo M02, thẻ phòng của trang chủ. Hợp đồng danh mục không có giá
 * nên thẻ không có giá, bộ lọc hay tình trạng phòng; thanh tìm phòng vô hiệu tới FE-06.
 */
export function RoomsCatalog({
  rooms,
  hotelName,
  image,
  contact,
}: {
  rooms: CatalogRoom[]
  hotelName: string
  image?: HeroProps['image']
  contact: Contact
}) {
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
      <BannerDock>
        <SearchBar />
      </BannerDock>
      {rooms.length === 0 ? (
        <StateView
          icon={BedDouble}
          level={2}
          title={t('empty.title')}
          description={t('empty.description')}
          actions={<ContactHotelLink contact={contact} className={buttonClass()} />}
        />
      ) : (
        <section aria-labelledby="rooms-count" className={`${CONTAINER} pt-8 pb-10 xl:pt-10`}>
          <h2 id="rooms-count" className="font-body text-xl font-semibold">
            {t('count', { count: rooms.length })}
          </h2>
          <ul className="mt-4 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {rooms.map((room, index) => (
              <li key={room.slug} className="min-w-0">
                <RoomCard
                  name={room.name}
                  nameLang={room.nameLang}
                  href={`/rooms/${room.slug}`}
                  capacity={room.capacity}
                  image={room.image}
                  description={room.description}
                  descriptionLang={room.descriptionLang}
                  eagerImage={index === 0}
                  footer={
                    <>
                      {room.amenities.length > 0 ? (
                        <div className="mb-2">
                          <AmenityList
                            features={amenityFeatures(room.amenities)}
                            variant="compact"
                          />
                        </div>
                      ) : null}
                      <span className="font-semibold text-heading">{t('viewDetails')}</span>
                    </>
                  }
                />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
