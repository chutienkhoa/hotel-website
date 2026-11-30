import { ChevronRight } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'

export type Crumb = { label: string; href?: string }

/** Trên mobile chỉ hiện mục cha. Mục cuối là trang hiện tại. */
export function Breadcrumb({ items }: { items: readonly Crumb[] }) {
  const t = useTranslations('ui')
  return (
    <nav aria-label={t('breadcrumb')} className="text-sm">
      <ol className="flex flex-wrap items-center gap-2">
        {items.map((item, index) => {
          const last = index === items.length - 1
          const parent = index === items.length - 2
          return (
            <li
              key={`${index}-${item.label}`}
              className={`${parent ? 'flex' : 'hidden sm:flex'} min-w-0 items-center gap-2`}
            >
              {item.href && !last ? (
                <Link
                  href={item.href}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center hover:underline"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={last ? 'page' : undefined}
                  className="min-w-0 font-semibold break-words"
                >
                  {item.label}
                </span>
              )}
              {/* Mobile chỉ còn mục cha nên không có dấu phân cách treo phía sau. */}
              {last ? null : <ChevronRight aria-hidden className="hidden size-4 sm:block" />}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
