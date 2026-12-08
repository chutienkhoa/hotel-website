import { ArrowRight, CircleCheck } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { buttonClass } from '@/components/ui/Button'
import { ImageFrame } from '@/components/ui/ImageFrame'
import { paragraphs, type AboutContent } from '@/features/content/view-model'
import { Link } from '@/i18n/navigation'
import { AboutHeading } from './AboutHeading'
import { ABOUT_BODY, ABOUT_CONTAINER } from './typography'

/**
 * Dịch vụ và trải nghiệm: ảnh trái, chữ phải chia đôi từ 1024, hai khối căn giữa theo chiều dọc; đoạn giới thiệu,
 * danh sách cam kết có dấu tích (hai cột khi đủ rộng, đọc theo từng cột) và nút sang danh mục phòng. Dưới 1024
 * ảnh đứng trước. Không có nội dung thì ẩn cả dải.
 */
export function StayBand({ hospitality }: { hospitality: AboutContent['hospitality'] }) {
  const t = useTranslations('about.stay')
  if (!hospitality) return null
  const { title, body, image, commitments } = hospitality
  return (
    <section aria-labelledby="about-stay">
      <div
        className={`${ABOUT_CONTAINER} grid items-center gap-8 py-10 md:py-14 xl:py-16 ${image ? 'lg:grid-cols-2 lg:gap-12 xl:gap-[72px]' : ''}`}
      >
        {image ? (
          <ImageFrame
            src={image.src}
            alt={image.alt}
            lang={image.lang}
            sizes="(min-width: 80rem) 580px, (min-width: 64rem) 50vw, 100vw"
            className="aspect-[1.67/1] w-full rounded-panel lg:aspect-[6/5] xl:aspect-[1.5/1]"
          />
        ) : null}
        <div className={`min-w-0 ${image ? '' : 'max-w-[720px]'}`}>
          <AboutHeading
            id="about-stay"
            eyebrow={t('eyebrow')}
            title={title?.text}
            titleLang={title?.lang}
          />
          {body ? (
            <div lang={body.lang} className={`mt-5 space-y-4 ${ABOUT_BODY}`}>
              {paragraphs(body.text).map((paragraph, index) => (
                <p key={index} className="whitespace-pre-line">
                  {paragraph}
                </p>
              ))}
            </div>
          ) : null}
          {commitments.length > 0 ? (
            <ul className="mt-6 -mb-3 gap-x-8 sm:columns-2 lg:columns-1 xl:columns-2">
              {commitments.map((item, index) => (
                <li
                  key={`${index}-${item.text}`}
                  className="flex break-inside-avoid items-start gap-3 pb-3"
                >
                  <CircleCheck
                    aria-hidden
                    className="mt-[3px] size-5 shrink-0 text-primary"
                    strokeWidth={1.6}
                  />
                  <span
                    lang={item.lang}
                    className="min-w-0 text-base leading-[1.6] font-semibold break-words text-primary"
                  >
                    {item.text}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
          <Link href="/rooms" className={buttonClass({ size: 'lg' }, 'mt-8')}>
            {t('cta')}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </div>
      </div>
    </section>
  )
}
