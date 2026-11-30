import { ArrowRight, MapPin } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { buttonClass } from '@/components/ui/Button'
import { ImageFrame } from '@/components/ui/ImageFrame'
import type { HomeContent } from '@/features/home/view-model'
import { SectionHeading } from './SectionHeading'

/** Khối vị trí (M01): ảnh của instance bên trái, địa chỉ và nút chỉ đường bên phải (DV-25: không câu mô tả). */
export function LocationSection({ location }: { location: NonNullable<HomeContent['location']> }) {
  const t = useTranslations('home.location')
  const { address, mapUrl, imageSrc } = location
  return (
    <section aria-labelledby="home-location" className="bg-band-strong">
      <div className={imageSrc ? 'xl:grid xl:grid-cols-[47%_minmax(0,1fr)]' : undefined}>
        {imageSrc ? (
          <ImageFrame
            src={imageSrc}
            alt=""
            sizes="(min-width: 80rem) 47vw, 100vw"
            className="h-56 md:h-65 xl:h-full xl:min-h-[209px]"
          />
        ) : null}
        <div
          className={
            imageSrc
              ? 'min-w-0 px-4 py-6 md:px-8 xl:self-center xl:py-5 xl:pr-18 xl:pl-31'
              : 'mx-auto w-full max-w-[1440px] px-4 py-8 md:px-8 min-[90rem]:px-18'
          }
        >
          <SectionHeading
            id="home-location"
            eyebrow={t('eyebrow')}
            title={t('title')}
            size="location"
            tone="strong"
          />
          {address ? (
            <p className="mt-3 flex items-start gap-2 text-[15px]">
              <MapPin aria-hidden className="mt-0.5 size-5 shrink-0" strokeWidth={1.6} />
              <span className="min-w-0 break-words">{address}</span>
            </p>
          ) : null}
          {mapUrl ? (
            <a
              href={mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClass({}, 'mt-4')}
            >
              {t('directions')}
              <ArrowRight aria-hidden className="size-4" />
              <span className="sr-only">{t('newTab')}</span>
            </a>
          ) : null}
        </div>
      </div>
    </section>
  )
}
