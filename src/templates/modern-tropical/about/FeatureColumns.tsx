import { Leaf } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { AboutFeature } from '@/features/content/view-model'
import { amenityIcon } from '../home/AmenityGrid'
import { EDITORIAL_EYEBROW, EDITORIAL_TITLE } from '../editorial'
import { ABOUT_BODY } from './typography'

// Từ 1024 các cột chia đều số mục đang có.
const COLUMNS: Record<number, string> = {
  1: 'lg:grid-cols-1',
  2: 'lg:grid-cols-2',
  3: 'lg:grid-cols-3',
}

/**
 * Đặc trưng của khách sạn trên dải olive nhạt: phần mở đầu căn giữa (chữ giao diện của template), rồi các cột
 * rộng bằng nhau có icon trong nền tròn và vạch ngăn, không đổ bóng. Dưới 1024 xếp dọc, icon bên trái; từ 1024
 * ba cột icon trên chữ; từ 1280 icon bên trái. Nội dung từng mục do khách sạn nhập ở PMS (ADR 028).
 */
export function FeatureColumns({ items, hotelName }: { items: AboutFeature[]; hotelName: string }) {
  const t = useTranslations('about.features')
  if (items.length === 0) return null
  const line = <span aria-hidden className="h-px w-6 shrink-0 bg-eyebrow/50 md:w-16" />
  return (
    <section
      aria-labelledby="about-features"
      className="mx-auto w-full max-w-[1376px] px-4 md:px-8"
    >
      <div className="rounded-[20px] bg-about-band px-5 py-10 md:px-6 md:py-12 xl:px-10">
        <div className="mx-auto max-w-[760px] text-center">
          <div className="flex items-center justify-center gap-3 md:gap-4">
            {line}
            <p className={`min-w-0 ${EDITORIAL_EYEBROW} text-eyebrow-strong`}>{t('eyebrow')}</p>
            {line}
          </div>
          <h2 id="about-features" className={`mt-3 ${EDITORIAL_TITLE}`}>
            {t('title')}
          </h2>
          <p className={`mt-3 ${ABOUT_BODY}`}>{t('description', { hotel: hotelName })}</p>
        </div>
        <ul
          className={`mx-auto mt-8 grid w-full max-w-[560px] divide-y divide-about-divider md:mt-10 lg:max-w-none lg:divide-x lg:divide-y-0 ${COLUMNS[items.length] ?? 'lg:grid-cols-3'}`}
        >
          {items.map((item, index) => {
            const Icon = item.icon ? amenityIcon(item.icon) : Leaf
            return (
              <li
                key={`${index}-${item.title}`}
                className="flex min-w-0 items-start gap-4 py-6 max-lg:first:pt-0 max-lg:last:pb-0 lg:flex-col lg:items-center lg:px-5 lg:py-1 lg:text-center xl:flex-row xl:items-start xl:gap-5 xl:px-7 xl:text-left"
              >
                <span className="grid size-14 shrink-0 place-items-center rounded-full bg-about-icon xl:size-16">
                  <Icon aria-hidden className="size-7 text-primary" strokeWidth={1.5} />
                </span>
                <div className="min-w-0">
                  <h3
                    lang={item.titleLang}
                    className="text-[22px] leading-[1.3] break-words text-primary"
                  >
                    {item.title}
                  </h3>
                  {item.description ? (
                    <p lang={item.descriptionLang} className={`mt-1.5 ${ABOUT_BODY}`}>
                      {item.description}
                    </p>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
