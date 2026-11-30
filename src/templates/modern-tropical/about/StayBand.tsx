import { CircleCheck } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { ImageFrame } from '@/components/ui/ImageFrame'
import { paragraphs, type AboutContent } from '@/features/content/view-model'
import { CONTAINER } from '../home/layout'
import { SectionHeading } from '../home/SectionHeading'

/**
 * Dịch vụ và trải nghiệm (M11): ảnh trái, chữ phải theo tỉ lệ cột 700 : 525, khối chữ canh theo mép trên ảnh;
 * đoạn giới thiệu rồi danh sách cam kết có dấu tích. Dưới 1280 ảnh đứng trước. Không có nội dung thì ẩn cả dải.
 */
export function StayBand({ hospitality }: { hospitality: AboutContent['hospitality'] }) {
  const t = useTranslations('about.stay')
  if (!hospitality) return null
  const { title, body, image, commitments } = hospitality
  return (
    <section aria-labelledby="about-stay">
      <div
        className={`${CONTAINER} grid items-start gap-6 py-8 xl:gap-[71px] xl:pt-9 xl:pb-10 ${image ? 'xl:grid-cols-[minmax(0,700fr)_minmax(0,525fr)]' : ''}`}
      >
        {image ? (
          <ImageFrame
            src={image.src}
            alt={image.alt}
            lang={image.lang}
            sizes="(min-width: 90rem) 700px, (min-width: 80rem) 54vw, 100vw"
            className="aspect-[1.67/1] w-full rounded-control"
          />
        ) : null}
        <div className={`min-w-0 xl:pt-[9px] ${image ? '' : 'max-w-[720px]'}`}>
          <SectionHeading
            id="about-stay"
            eyebrow={t('eyebrow')}
            title={title?.text}
            titleLang={title?.lang}
            size="about"
          />
          {body ? (
            <div lang={body.lang} className="mt-4 space-y-4 text-[15px] leading-[1.6] break-words">
              {paragraphs(body.text).map((paragraph, index) => (
                <p key={index} className="whitespace-pre-line">
                  {paragraph}
                </p>
              ))}
            </div>
          ) : null}
          {commitments.length > 0 ? (
            <ul className="mt-4 space-y-2.5">
              {commitments.map((item, index) => (
                <li key={`${index}-${item.text}`} className="flex items-start gap-2.5">
                  <CircleCheck
                    aria-hidden
                    className="mt-[3px] size-[18px] shrink-0 text-primary"
                    strokeWidth={1.7}
                  />
                  <span
                    lang={item.lang}
                    className="min-w-0 text-[15px] leading-6 font-semibold break-words text-heading"
                  >
                    {item.text}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </section>
  )
}
