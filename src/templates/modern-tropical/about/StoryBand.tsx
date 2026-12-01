import { useTranslations } from 'next-intl'
import { ImageFrame } from '@/components/ui/ImageFrame'
import { paragraphs, type AboutContent } from '@/features/content/view-model'
import { AboutHeading } from './AboutHeading'
import { ABOUT_BODY, ABOUT_CONTAINER } from './typography'

/**
 * Câu chuyện: chữ trái, ảnh phải theo tỉ lệ 40 : 60 từ 1280 (chia đôi ở 1024), hai khối căn giữa theo chiều dọc;
 * dưới 1024 ảnh đứng trước chữ. Không có ảnh thì chữ chiếm cả hàng.
 */
export function StoryBand({ story }: { story: AboutContent['story'] }) {
  const t = useTranslations('about.story')
  if (!story) return null
  const { title, body, image } = story
  return (
    <section aria-labelledby="about-story">
      <div
        className={`${ABOUT_CONTAINER} grid items-center gap-8 py-10 md:py-14 xl:py-16 ${image ? 'lg:grid-cols-2 lg:gap-12 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]' : ''}`}
      >
        {image ? (
          <ImageFrame
            src={image.src}
            alt={image.alt}
            lang={image.lang}
            sizes="(min-width: 80rem) 700px, (min-width: 64rem) 50vw, 100vw"
            // Ngay dưới banner, nằm trong màn hình đầu ở tablet và desktop.
            eager
            className="aspect-[1.85/1] w-full rounded-panel lg:order-last lg:aspect-[4/3] xl:aspect-[2/1]"
          />
        ) : null}
        <div className="min-w-0">
          <AboutHeading
            id="about-story"
            eyebrow={t('eyebrow')}
            title={title?.text}
            titleLang={title?.lang}
          />
          <span aria-hidden className="mt-5 block h-[3px] w-20 bg-eyebrow" />
          {body ? (
            <div lang={body.lang} className={`mt-6 max-w-[480px] space-y-4 ${ABOUT_BODY}`}>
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
