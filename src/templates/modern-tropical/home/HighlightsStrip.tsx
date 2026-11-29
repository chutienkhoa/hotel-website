import { Leaf } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { Highlight } from '@/features/home/view-model'
import { amenityIcon } from './AmenityGrid'

// Dưới 1280: bốn mục xếp 2 × 2, ít hơn thì chia đều.
const COLUMNS: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-2 md:grid-cols-3',
}

/**
 * Dải điểm nổi bật (M01): mỗi mục icon theo khóa của PMS, tiêu đề và mô tả ngắn. Mục chưa chọn icon dùng
 * chiếc lá chung (DV-22); chưa có mô tả thì chỉ có tiêu đề. Mọi mục căn theo mép trên nên icon và dòng chữ
 * đầu thẳng hàng; mục dài hơn chỉ nối thêm xuống dưới.
 */
export function HighlightsStrip({ items }: { items: Highlight[] }) {
  const t = useTranslations('home.highlights')
  if (items.length === 0) return null
  return (
    <section aria-labelledby="home-highlights" className="bg-band">
      <h2 id="home-highlights" className="sr-only">
        {t('title')}
      </h2>
      <ul
        className={`mx-auto grid max-w-[1440px] gap-x-4 gap-y-6 px-4 py-8 md:px-8 xl:flex xl:min-h-[155px] xl:items-start xl:justify-center xl:gap-0 xl:pt-[43px] xl:pb-5 xl:pl-14 ${COLUMNS[items.length] ?? 'grid-cols-2'}`}
      >
        {items.map((item, index) => {
          const Icon = item.icon ? amenityIcon(item.icon) : Leaf
          return (
            <li key={`${index}-${item.text}`} className="min-w-0 xl:w-[322px]">
              <div className="mx-auto w-full max-w-44">
                <Icon aria-hidden className="size-8 text-heading" strokeWidth={1.4} />
                <p
                  lang={item.lang}
                  className="mt-3 text-[15px] font-semibold break-words text-heading"
                >
                  {item.text}
                </p>
                {item.description ? (
                  <p lang={item.descriptionLang} className="mt-1 text-sm break-words text-muted">
                    {item.description}
                  </p>
                ) : null}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
