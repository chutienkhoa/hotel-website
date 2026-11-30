'use client'

import { ArrowRight, ArrowUp, MapPin } from 'lucide-react'
import { useFormatter, useTranslations } from 'next-intl'
import { useState } from 'react'
import { buttonClass } from '@/components/ui/Button'
import type { LocationAttraction } from '@/features/content/location-view'
import { CONTAINER } from '../home/layout'
import { SectionHeading } from '../home/SectionHeading'
import { PhotoFrame } from './PhotoFrame'

const LIST_ID = 'location-attractions-list'
/** Số địa điểm hiện sẵn; nhiều hơn thì nút mở phần còn lại tại chỗ (ADR 029). */
const SHOWN = 4

/**
 * Địa điểm lân cận (M12): bốn thẻ ảnh một hàng từ 1280, hai cột ở tablet, một cột ở mobile; nhãn khoảng cách ở
 * góc dưới trái ảnh. Hơn bốn địa điểm thì "Xem tất cả" mở phần còn lại tại chỗ (ADR 029); mọi địa điểm đều có
 * sẵn trong HTML. Không địa điểm nào thì ẩn cả mục.
 */
export function Attractions({
  items,
  hotelName,
}: {
  items: LocationAttraction[]
  hotelName: string
}) {
  const t = useTranslations('location')
  const format = useFormatter()
  const [expanded, setExpanded] = useState(false)
  if (items.length === 0) return null
  const more = items.length > SHOWN
  const Arrow = expanded ? ArrowUp : ArrowRight
  return (
    <section aria-labelledby="location-attractions">
      <div className={`${CONTAINER} pb-8`}>
        <SectionHeading
          id="location-attractions"
          eyebrow={t('attractions.eyebrow')}
          title={t('attractions.title', { hotel: hotelName })}
          size="about"
          action={
            more ? (
              <button
                type="button"
                aria-expanded={expanded}
                aria-controls={LIST_ID}
                onClick={() => setExpanded((open) => !open)}
                className={buttonClass({ variant: 'text' }, '-mr-5')}
              >
                {expanded ? t('attractions.less') : t('attractions.all')}
                <Arrow aria-hidden className="size-4" />
              </button>
            ) : undefined
          }
        />
        <ul id={LIST_ID} className="mt-4 grid gap-x-3.5 gap-y-6 md:grid-cols-2 xl:grid-cols-4">
          {items.map((place, index) => (
            <li
              key={`${index}-${place.name.text}`}
              hidden={!expanded && index >= SHOWN}
              className="min-w-0"
            >
              <div className="relative">
                <PhotoFrame
                  image={place.image}
                  icon={MapPin}
                  sizes="(min-width: 90rem) 314px, (min-width: 80rem) 22vw, (min-width: 48rem) 50vw, 100vw"
                  className="aspect-[1.94/1] w-full rounded-control"
                />
                {place.distanceKm === undefined ? null : (
                  <p className="absolute bottom-2 left-2 inline-flex items-center gap-1.5 rounded-image bg-image-badge px-2.5 py-1 text-[13px] leading-5 font-semibold text-on-image">
                    <MapPin aria-hidden className="size-3.5" />
                    {t('distance', {
                      distance: format.number(place.distanceKm, { maximumFractionDigits: 1 }),
                    })}
                  </p>
                )}
              </div>
              <h3
                lang={place.name.lang}
                className="mt-3 text-xl leading-[1.3] break-words xl:text-[22px]"
              >
                {place.name.text}
              </h3>
              {place.description ? (
                <p
                  lang={place.description.lang}
                  className="mt-1 text-[15px] leading-[1.6] break-words"
                >
                  {place.description.text}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
