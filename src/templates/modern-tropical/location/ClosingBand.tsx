import { ArrowRight, MapPin } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { buttonClass } from '@/components/ui/Button'
import { ImageFrame } from '@/components/ui/ImageFrame'
import type { LocationContent } from '@/features/content/location-view'
import { paragraphs } from '@/features/content/view-model'
import { SectionHeading } from '../home/SectionHeading'
import { ExternalLink } from './ExternalLink'

/**
 * Dải kêu gọi cuối trang (M12), tràn ngang: ảnh bên trái chuyển mềm sang nền kem, chữ và nút ở nửa phải; dưới
 * 1280 ảnh là dải phía trên, chữ nằm dưới. Bố cục và lớp chuyển màu ở `theme.css`.
 */
export function ClosingBand({
  closing,
  directionsUrl,
}: {
  closing: LocationContent['closing']
  directionsUrl?: string
}) {
  const t = useTranslations('location')
  if (!closing) return null
  const { title, body, image } = closing
  return (
    <section
      aria-labelledby="location-closing"
      data-has-image={image ? 'true' : 'false'}
      className="mt-cta"
    >
      {image ? (
        <div className="mt-cta-art">
          <ImageFrame
            src={image.src}
            alt={image.alt}
            lang={image.lang}
            sizes="(min-width: 80rem) 55vw, 100vw"
            className="size-full"
          />
        </div>
      ) : null}
      <div className="mt-cta-copy">
        <SectionHeading
          id="location-closing"
          eyebrow={t('closing.eyebrow')}
          title={title?.text}
          titleLang={title?.lang}
          size="about"
          // Chữ nhỏ trên nền dải: màu eyebrow thường không đạt 4,5:1.
          tone="strong"
        />
        {body ? (
          <div
            lang={body.lang}
            className="mt-2 max-w-[420px] space-y-3 text-[15px] leading-[1.6] break-words"
          >
            {paragraphs(body.text).map((paragraph, index) => (
              <p key={index} className="whitespace-pre-line">
                {paragraph}
              </p>
            ))}
          </div>
        ) : null}
        {directionsUrl ? (
          <ExternalLink href={directionsUrl} className={buttonClass({ size: 'lg' }, 'mt-4')}>
            <MapPin aria-hidden className="size-5" strokeWidth={1.7} />
            {t('directions')}
            <ArrowRight aria-hidden className="size-4" />
          </ExternalLink>
        ) : null}
      </div>
    </section>
  )
}
