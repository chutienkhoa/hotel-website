'use client'

// Thanh dính đáy dưới 1280 (S6): lựa chọn, báo giá hoặc báo giá hết hạn, kèm một hành động.

import { useLocale, useTranslations } from 'next-intl'
import { Button } from '@/components/ui/Button'
import { useSecondsLeft } from '@/features/booking/client/countdown'
import type { BookingResults } from '@/features/booking/client/use-booking-results'
import { formatDate } from '@/features/booking/dates'

export function BookingBar({
  booking,
  onQuote,
  onView,
}: {
  booking: BookingResults
  onQuote: () => void
  onView: () => void
}) {
  const t = useTranslations('booking')
  const locale = useLocale()
  const { selection, quote, stale, searching } = booking
  const stay = booking.shown?.stay
  const left = useSecondsLeft(quote.phase === 'ready' ? quote.expires : undefined)
  const wait = useSecondsLeft(quote.phase === 'problem' ? quote.wait : undefined)
  const ready = quote.phase === 'ready'
  if (selection.length === 0 && !ready) return null

  const expired = ready && left === 0
  const rooms = selection.reduce((sum, line) => sum + line.quantity, 0)
  const loading = quote.phase === 'loading'
  return (
    <div
      data-booking-bar
      className="sticky bottom-0 z-30 flex min-h-17 items-center justify-between gap-3 border-t border-border-soft bg-surface-card px-4 py-2.5 shadow-[0_-6px_18px_rgb(3_15_13/0.1)] md:px-8 xl:hidden"
    >
      <p className="min-w-0 text-[15px] font-semibold break-words">
        {expired ? (
          t('quote.expired.title')
        ) : ready ? (
          <>
            <span className="block text-[13px] font-normal text-muted">{t('quote.total')}</span>
            <span className="block text-lg font-bold text-heading">{quote.quote.total}</span>
          </>
        ) : (
          <>
            <span className="block">{t('selection.selected', { count: rooms })}</span>
            {stay ? (
              <span className="hidden text-[13px] font-normal text-muted md:block">
                {formatDate(stay.checkIn, locale, 'dayMonth')} –{' '}
                {formatDate(stay.checkOut, locale, 'dayMonth')}
              </span>
            ) : null}
          </>
        )}
      </p>
      {ready && !expired ? (
        <Button size="lg" className="shrink-0" onClick={onView}>
          {t('quote.view')}
        </Button>
      ) : (
        <Button
          size="lg"
          className="shrink-0"
          disabled={stale || searching || wait > 0}
          busy={loading}
          onClick={onQuote}
        >
          {expired
            ? t('quote.renew')
            : wait > 0
              ? t('limited.retry', { seconds: wait })
              : t('selection.submit')}
        </Button>
      )}
    </div>
  )
}
