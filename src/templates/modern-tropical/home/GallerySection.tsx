import { useTranslations } from 'next-intl'
import { ArrowLink } from '@/components/ui/ArrowLink'
import { ImageFrame } from '@/components/ui/ImageFrame'
import type { HomeImage } from '@/features/home/view-model'
import { CONTAINER } from './layout'
import { SectionHeading } from './SectionHeading'

/** Dải ảnh "A Look Around" (M01) từ Hotel Gallery của instance (ADR 020). Không ảnh thì ẩn cả mục. */
export function GallerySection({ images }: { images: HomeImage[] }) {
  const t = useTranslations('home.gallery')
  if (images.length === 0) return null
  return (
    <section aria-labelledby="home-gallery" className={`${CONTAINER} pt-6 pb-6`}>
      <SectionHeading
        id="home-gallery"
        eyebrow={t('eyebrow')}
        title={t('title')}
        size="gallery"
        action={
          <ArrowLink href="/gallery" prefetch={false}>
            {t('viewMore')}
          </ArrowLink>
        }
      />
      <ul className="mt-3 grid grid-cols-2 gap-2.5 xl:grid-cols-4">
        {images.map((image, index) => (
          // Tệp mô tả có thể khai một ảnh hai lần.
          <li key={`${index}-${image.src}`} className="min-w-0">
            <ImageFrame
              src={image.src}
              alt={image.alt}
              sizes="(min-width: 80rem) 320px, 50vw"
              className="aspect-[1.94/1] rounded-image"
            />
          </li>
        ))}
      </ul>
    </section>
  )
}
