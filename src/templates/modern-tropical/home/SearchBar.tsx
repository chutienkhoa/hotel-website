import { CalendarDays, ChevronDown, Info, Search, User } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { buttonClass } from '@/components/ui/Button'

const CONTROL =
  'w-full min-w-0 cursor-not-allowed appearance-none bg-transparent text-[15px] font-semibold text-muted placeholder:text-muted'

function Field({
  id,
  label,
  icon,
  className = '',
  children,
}: {
  id: string
  label: string
  icon: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <div className={`flex min-w-0 items-center gap-3 px-1 py-1.5 xl:flex-1 xl:px-3 ${className}`}>
      <span aria-hidden className="shrink-0 text-heading">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="block text-[13px] leading-snug text-muted">
          {label}
        </label>
        {children}
      </div>
    </div>
  )
}

/**
 * Thanh tìm phòng theo M01, FE-04 CHỈ phần trình bày: mọi ô và nút bị vô hiệu, không có `<form>`, không
 * điều hướng. Nghiệp vụ tìm phòng thuộc FE-06.
 */
export function SearchBar() {
  const t = useTranslations('home.search')
  const icon = 'size-[22px]'
  return (
    <div className="mx-auto w-full max-w-[1093px] rounded-panel bg-surface-card p-3 text-text shadow-panel xl:px-4 xl:py-2">
      <h2 className="sr-only">{t('title')}</h2>
      <fieldset
        disabled
        aria-describedby="home-search-status"
        className="grid min-w-0 grid-cols-2 gap-x-2 gap-y-1 md:grid-cols-3 xl:flex xl:items-stretch"
      >
        <Field
          id="home-check-in"
          label={t('checkIn')}
          icon={<CalendarDays className={icon} strokeWidth={1.6} />}
        >
          <input id="home-check-in" type="text" placeholder={t('selectDate')} className={CONTROL} />
        </Field>
        <Field
          id="home-check-out"
          label={t('checkOut')}
          icon={<CalendarDays className={icon} strokeWidth={1.6} />}
        >
          <input
            id="home-check-out"
            type="text"
            placeholder={t('selectDate')}
            className={CONTROL}
          />
        </Field>
        <Field
          id="home-guests"
          label={t('guests')}
          icon={<User className={icon} strokeWidth={1.6} />}
          className="col-span-2 md:col-span-1"
        >
          <span className="flex items-center gap-2">
            <select id="home-guests" className={CONTROL}>
              <option>{t('selectGuests')}</option>
            </select>
            <ChevronDown aria-hidden className="size-4 shrink-0 text-muted" />
          </span>
        </Field>
        <button
          type="button"
          className={buttonClass({ size: 'lg' }, 'col-span-2 md:col-span-3 xl:w-[218px]')}
        >
          <Search aria-hidden className="size-5" />
          {t('submit')}
        </button>
      </fieldset>
      <p
        id="home-search-status"
        className="mt-2 flex items-center gap-2 border-t border-border-soft px-1 pt-2 text-sm text-text xl:px-3"
      >
        <Info aria-hidden className="size-4 shrink-0 text-primary" />
        {t('unavailable')}
      </p>
    </div>
  )
}
