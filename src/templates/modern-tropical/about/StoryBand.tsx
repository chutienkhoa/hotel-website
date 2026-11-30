import { useTranslations } from 'next-intl'
import { ImageFrame } from '@/components/ui/ImageFrame'
import { paragraphs, type AboutContent } from '@/features/content/view-model'
import { CONTAINER } from '../home/layout'
import { SectionHeading } from '../home/SectionHeading'

/**
 * Câu chuyện (M11): chữ trái, ảnh phải theo tỉ lệ cột 508 : 742, khối chữ canh theo mép trên ảnh; dưới 1280 ảnh
 * đứng trước chữ. Không có ảnh thì chữ chiếm cả hàng với bề rộng đọc vừa phải.
 */
export function StoryBand({ story }: { story: AboutContent['story'] }) {
  const t = useTranslations('about.story')
  if (!story) return null
  const { title, body, image } = story
  return (
    <section aria-labelledby="about-story">
      <div
        className={`${CONTAINER} grid items-start gap-6 py-8 xl:gap-[46px] xl:pt-11 xl:pb-[37px] ${image ? 'xl:grid-cols-[minmax(0,508fr)_minmax(0,742fr)]' : ''}`}
      >
        {image ? (
          <ImageFrame
            src={image.src}
            alt={image.alt}
            lang={image.lang}
            sizes="(min-width: 90rem) 742px, (min-width: 80rem) 57vw, 100vw"
            // Ngay dưới banner, nằm trong màn hình đầu ở tablet và desktop.
            eager
            className="aspect-[1.853/1] w-full rounded-control xl:order-last"
          />
        ) : null}
        <div className={`min-w-0 xl:pt-[10px] ${image ? '' : 'max-w-[720px]'}`}>
          <SectionHeading
            id="about-story"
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
        </div>
      </div>
    </section>
  )
}
