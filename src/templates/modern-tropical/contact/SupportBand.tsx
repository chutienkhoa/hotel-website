import { CalendarDays, Headset, Info, Zap, type LucideIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { SupportItem } from '@/features/contact/view-model'
import { amenityIcon } from '../home/AmenityGrid'
import { CONTAINER } from '../home/layout'

// Bốn khóa riêng của trang Liên hệ; khóa còn lại dùng chung bộ icon tiện ích.
const ICONS: Record<string, LucideIcon> = {
  HEADSET: Headset,
  BOLT: Zap,
  CALENDAR: CalendarDays,
  INFO: Info,
}

const icon = (key: string | undefined): LucideIcon =>
  key === undefined ? Info : Object.hasOwn(ICONS, key) ? ICONS[key] : amenityIcon(key)

// Từ 1280 các cột chia đều số mục đang có.
const COLUMNS: Record<number, string> = {
  1: 'xl:grid-cols-1',
  2: 'md:grid-cols-2',
  3: 'md:grid-cols-3',
  4: 'md:grid-cols-2 xl:grid-cols-4',
}

/**
 * Dải hỗ trợ khách (M13): nền sáng tràn ngang, mỗi cột icon, tiêu đề, một dòng mô tả căn giữa, vạch ngăn dọc từ
 * 1280 (mobile: xếp dọc, vạch ngang). Nội dung do khách sạn nhập ở PMS; không mục nào thì ẩn dải.
 */
export function SupportBand({ items }: { items: SupportItem[] }) {
  const t = useTranslations('contact.support')
  if (items.length === 0) return null
  return (
    <section aria-labelledby="contact-support" className="bg-surface">
      <h2 id="contact-support" className="sr-only">
        {t('title')}
      </h2>
      <ul
        className={`${CONTAINER} grid divide-y divide-border-soft py-4 md:gap-y-4 md:divide-y-0 md:py-8 xl:divide-x xl:py-12 ${COLUMNS[items.length] ?? COLUMNS[4]}`}
      >
        {items.map((item, index) => {
          const Icon = icon(item.icon)
          return (
            <li
              key={`${index}-${item.title.text}`}
              className="min-w-0 px-4 py-5 text-center md:py-2"
            >
              <Icon aria-hidden className="mx-auto size-8 text-primary" strokeWidth={1.2} />
              <h3
                lang={item.title.lang}
                className="mt-3 text-xl leading-[1.3] break-words xl:text-[22px]"
              >
                {item.title.text}
              </h3>
              {item.description ? (
                <p
                  lang={item.description.lang}
                  className="mt-1 text-[15px] leading-[1.6] break-words"
                >
                  {item.description.text}
                </p>
              ) : null}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
