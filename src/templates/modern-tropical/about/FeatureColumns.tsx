import { Leaf } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { AboutFeature } from '@/features/content/view-model'
import { amenityIcon } from '../home/AmenityGrid'

// Từ 768 các cột chia đều số mục đang có.
const COLUMNS: Record<number, string> = {
  1: 'md:grid-cols-1',
  2: 'md:grid-cols-2',
  3: 'md:grid-cols-3',
}

/**
 * Ba đặc trưng của khách sạn (M11): các cột rộng bằng nhau, icon nét xanh đậm, tiêu đề và mô tả căn trái, hai
 * vạch ngăn dọc; xếp dọc ở mobile. Nội dung do khách sạn nhập riêng cho trang này (ADR 028). Khoảng cách theo
 * từng cột của mockup nằm ở `theme.css`.
 */
export function FeatureColumns({ items }: { items: AboutFeature[] }) {
  const t = useTranslations('about.features')
  if (items.length === 0) return null
  return (
    <section aria-labelledby="about-features" className="border-y border-border-soft">
      <h2 id="about-features" className="sr-only">
        {t('title')}
      </h2>
      <ul
        className={`mt-about-features mx-auto grid w-full max-w-[1410px] divide-y divide-border-soft px-4 py-2 md:divide-x md:divide-y-0 md:px-4 md:py-6 xl:px-0 xl:py-7 ${COLUMNS[items.length] ?? 'md:grid-cols-3'}`}
      >
        {items.map((item, index) => {
          const Icon = item.icon ? amenityIcon(item.icon) : Leaf
          return (
            <li key={`${index}-${item.title}`} className="min-w-0 py-5 md:py-1">
              <Icon aria-hidden className="size-8 text-primary" strokeWidth={1.2} />
              <h3
                lang={item.titleLang}
                className="mt-3 text-xl leading-[1.3] break-words xl:text-[22px]"
              >
                {item.title}
              </h3>
              {item.description ? (
                <p
                  lang={item.descriptionLang}
                  className="mt-2 max-w-[372px] text-[15px] leading-[1.6] break-words"
                >
                  {item.description}
                </p>
              ) : null}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
