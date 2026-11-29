import { ArrowRight } from 'lucide-react'
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { buttonClass } from '@/components/ui/Button'
import type { Amenity } from '@/features/home/view-model'
import { Link } from '@/i18n/navigation'
import { AmenityGrid } from './AmenityGrid'
import { CONTAINER } from './layout'
import { SectionHeading } from './SectionHeading'

/** Ảnh trang trí của template, không phải ảnh riêng của khách sạn. */
const DECORATION = '/images/modern-tropical/decoration/palms-home.webp'

/**
 * Giới thiệu và tiện nghi (M01). Có tiện nghi: chữ ở giữa, lưới bên phải như mockup. Không có tiện nghi:
 * đoạn giới thiệu và nút chuyển sang cột phải, để dải không có khoảng trống.
 */
export function StorySection({ about, amenities }: { about?: string; amenities: Amenity[] }) {
  const t = useTranslations('home.story')
  const hasAmenities = amenities.length > 0
  if (!about && !hasAmenities) return null
  const story = about ? (
    <div>
      <p className="max-w-lg text-[15px] leading-[1.7] break-words whitespace-pre-line">{about}</p>
      <Link href="/about" prefetch={false} className={buttonClass({}, 'mt-4')}>
        {t('cta')}
        <ArrowRight aria-hidden className="size-4" />
      </Link>
    </div>
  ) : null
  return (
    <section aria-labelledby="home-story" className="relative overflow-hidden">
      <div className="mt-story-art-box relative h-44 md:h-56 xl:absolute xl:inset-y-0 xl:h-auto">
        <Image
          src={DECORATION}
          alt=""
          fill
          sizes="(min-width: 80rem) 60vw, 100vw"
          className="mt-story-art object-cover object-left-bottom"
        />
      </div>
      <div
        className={`${CONTAINER} relative grid gap-6 pt-2 pb-8 xl:min-h-[349px] xl:grid-cols-[323px_435px_minmax(0,1fr)] xl:items-center xl:gap-0 xl:py-8`}
      >
        <div className="min-w-0 space-y-4 xl:col-start-2 xl:max-w-[360px]">
          <SectionHeading
            id="home-story"
            eyebrow={t('eyebrow')}
            title={t('title')}
            size="story"
            tone="strong"
          />
          {hasAmenities ? story : null}
        </div>
        <div className="min-w-0 xl:col-start-3">
          {hasAmenities ? <AmenityGrid items={amenities} label={t('amenities')} /> : story}
        </div>
      </div>
    </section>
  )
}
