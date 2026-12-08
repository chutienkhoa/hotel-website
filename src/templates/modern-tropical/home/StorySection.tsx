import type { AppLocale } from '@/i18n/locales'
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
 * Giới thiệu và tiện ích khách sạn (M01, UI-03). Eyebrow, tiêu đề, đoạn giới thiệu và nút luôn là MỘT khối ở
 * cột giữa; lưới tiện ích ở cột phải từ 1280, nằm dưới khối chữ ở bề rộng nhỏ hơn. Không có tiện ích thì
 * không dựng lưới và khối chữ giữ nguyên vị trí.
 */
export function StorySection({
  about,
  aboutLang,
  amenities,
}: {
  about?: string
  aboutLang?: AppLocale
  amenities: Amenity[]
}) {
  const t = useTranslations('home.story')
  if (!about && amenities.length === 0) return null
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
        className={`${CONTAINER} relative grid gap-8 pt-2 pb-8 xl:min-h-[349px] xl:grid-cols-[323px_435px_minmax(0,1fr)] xl:items-center xl:gap-0 xl:py-8`}
      >
        <div className="min-w-0 space-y-4 xl:col-start-2 xl:max-w-[360px]">
          <SectionHeading
            id="home-story"
            eyebrow={t('eyebrow')}
            title={t('title')}
            size="story"
            tone="strong"
          />
          {about ? (
            <div>
              <p
                lang={aboutLang}
                className="max-w-lg text-[15px] leading-[1.7] break-words whitespace-pre-line"
              >
                {about}
              </p>
              <Link href="/about" className={buttonClass({}, 'mt-4')}>
                {t('cta')}
                <ArrowRight aria-hidden className="size-4" />
              </Link>
            </div>
          ) : null}
        </div>
        {amenities.length > 0 ? (
          <div className="min-w-0 xl:col-start-3">
            <AmenityGrid items={amenities} label={t('amenities')} />
          </div>
        ) : null}
      </div>
    </section>
  )
}
