import { ArrowRight, CalendarDays, ChevronDown, Info, User } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { buttonClass } from '@/components/ui/Button'
import type { ContactLink } from '@/features/website-config/view-model'
import { ContactHotelLink } from './ContactHotelLink'

const CONTROL =
  'w-full min-w-0 cursor-not-allowed appearance-none bg-transparent text-[15px] font-semibold text-muted placeholder:text-muted'

function Box({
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
    <div
      className={`flex min-w-0 items-center gap-2 rounded-control border border-border-soft px-2 py-2 ${className}`}
    >
      <span aria-hidden className="shrink-0 text-heading">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="block text-xs leading-snug text-muted">
          {label}
        </label>
        {children}
      </div>
    </div>
  )
}

/**
 * Khối "Check Your Stay" của M03, CHỈ trình bày tới FE-06: ô và nút vô hiệu, không `<form>`, không giá, không
 * tình trạng phòng. Chỗ của nhãn "Available" và bảng giá là dòng báo chưa khả dụng và liên kết liên hệ.
 */
export function StayPanel({ contact }: { contact: ContactLink }) {
  const t = useTranslations('rooms.stay')
  const search = useTranslations('home.search')
  const icon = 'size-[18px]'
  return (
    <section
      aria-labelledby="room-stay"
      className="min-w-0 rounded-panel border border-border-soft bg-surface p-4"
    >
      <h2 id="room-stay" className="text-[21px]">
        {t('title')}
      </h2>
      <fieldset disabled aria-describedby="room-stay-status" className="mt-3 min-w-0">
        <div className="grid grid-cols-2 gap-3">
          <Box
            id="room-check-in"
            label={search('checkIn')}
            icon={<CalendarDays className={icon} strokeWidth={1.6} />}
          >
            <input
              id="room-check-in"
              type="text"
              placeholder={search('selectDate')}
              className={CONTROL}
            />
          </Box>
          <Box
            id="room-check-out"
            label={search('checkOut')}
            icon={<CalendarDays className={icon} strokeWidth={1.6} />}
          >
            <input
              id="room-check-out"
              type="text"
              placeholder={search('selectDate')}
              className={CONTROL}
            />
          </Box>
          <Box
            id="room-guests"
            label={search('guests')}
            icon={<User className={icon} strokeWidth={1.6} />}
            className="col-span-2"
          >
            <span className="flex items-center gap-2">
              <select id="room-guests" className={CONTROL}>
                <option>{search('selectGuests')}</option>
              </select>
              <ChevronDown aria-hidden className="size-4 shrink-0 text-muted" />
            </span>
          </Box>
        </div>
        <p
          id="room-stay-status"
          className="mt-3 flex items-center gap-2 rounded-control bg-note-bg px-3 py-3 text-sm text-text"
        >
          <Info aria-hidden className="size-4 shrink-0 text-primary" />
          {search('unavailable')}
        </p>
        <button type="button" className={buttonClass({ size: 'lg' }, 'mt-3 w-full')}>
          {t('submit')}
          <ArrowRight aria-hidden className="size-5" />
        </button>
      </fieldset>
      <ContactHotelLink
        contact={contact}
        className={buttonClass({ variant: 'secondary', size: 'lg' }, 'mt-3 w-full')}
      />
    </section>
  )
}
