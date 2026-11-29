import { Leaf } from 'lucide-react'
import { useTranslations } from 'next-intl'

// Dưới 1280: bốn mục xếp 2 × 2, ít hơn thì chia đều.
const COLUMNS: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-2 md:grid-cols-3',
}

/**
 * Dải điểm nổi bật (M01, DV-22): chuỗi từ PMS làm tiêu đề, một icon trang trí chung. Mọi mục căn theo mép
 * trên nên icon và dòng chữ đầu thẳng hàng; mục dài hơn chỉ nối thêm xuống dưới.
 */
export function HighlightsStrip({ items }: { items: string[] }) {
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
        {items.map((item, index) => (
          <li key={`${index}-${item}`} className="min-w-0 xl:w-[322px]">
            <div className="mx-auto w-full max-w-44">
              <Leaf aria-hidden className="size-8 text-heading" strokeWidth={1.4} />
              <p className="mt-3 text-[15px] font-semibold break-words text-heading">{item}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
