// Giải thích năm trạng thái khách hay gặp (M07, DV-13, DV-34): không nêu lý do từ chối hay ai đã hủy. Nhãn là nhãn
// chung của hợp đồng (`booking.status`).

import { Ban, CalendarClock, CalendarX, Check, X, type LucideIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { BookingStatus } from '@/features/booking/BookingStatusBadge'
import { CONTAINER } from '../home/layout'

type Common = Extract<
  BookingStatus,
  'PENDING_APPROVAL' | 'CONFIRMED' | 'REJECTED' | 'CANCELLED' | 'EXPIRED'
>

const CARDS: readonly { status: Common; icon: LucideIcon; tone: string }[] = [
  { status: 'PENDING_APPROVAL', icon: CalendarClock, tone: 'bg-warning-bg text-warning-fg' },
  { status: 'CONFIRMED', icon: Check, tone: 'bg-success-bg text-success-fg' },
  { status: 'REJECTED', icon: X, tone: 'bg-error-bg text-error-fg' },
  { status: 'CANCELLED', icon: Ban, tone: 'bg-neutral-bg text-neutral-fg' },
  { status: 'EXPIRED', icon: CalendarX, tone: 'bg-info-bg text-info-fg' },
]

export function StatusGuide({ hotelName }: { hotelName: string }) {
  const t = useTranslations('manageBooking.guide')
  const status = useTranslations('booking.status')
  return (
    <section aria-labelledby="manage-guide-title" className={`${CONTAINER} pt-8 pb-12 text-center`}>
      <p className="text-sm font-semibold tracking-widest text-eyebrow uppercase">{t('eyebrow')}</p>
      <h2 id="manage-guide-title" className="mt-1 text-2xl md:text-3xl">
        {t('title')}
      </h2>
      <p className="mt-1 text-balance">{t('description')}</p>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {CARDS.map(({ status: code, icon: Icon, tone }) => (
          <li
            key={code}
            className="flex flex-col items-center rounded-panel border border-border-soft bg-surface-card px-4 py-5"
          >
            <span className={`flex size-14 items-center justify-center rounded-full ${tone}`}>
              <Icon aria-hidden className="size-7" strokeWidth={1.7} />
            </span>
            <h3 className="mt-3 text-lg break-words">{status(code)}</h3>
            <p className="mt-1 text-[15px] text-balance break-words">
              {t(`cards.${code}`, { hotel: hotelName })}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}
