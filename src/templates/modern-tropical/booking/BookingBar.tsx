'use client'

// Thanh dính đáy dưới 1280 (S6): lựa chọn, báo giá hoặc báo giá hết hạn, kèm một hành động. Khi đặt được trên
// website (FE-07, S1): bấm vùng tổng tiền mở báo giá, nút bên phải tiếp tục đặt phòng.

import { ChevronUp } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { Button, buttonClass } from '@/components/ui/Button'
import { useSecondsLeft } from '@/features/booking/client/countdown'
import type { BookingResults } from '@/features/booking/client/use-booking-results'
import { formatDate } from '@/features/booking/dates'
import { Link } from '@/i18n/navigation'

export function BookingBar({
  booking,
  continueHref,
  onContinue,
  onQuote,
  onView,
}: {
  booking: BookingResults
  continueHref?: string
  onContinue?: () => void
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
  const frame =
    'sticky bottom-0 z-30 flex min-h-17 items-center justify-between gap-3 border-t border-border-soft bg-surface-card px-4 py-2.5 shadow-[0_-6px_18px_rgb(3_15_13/0.1)] md:px-8 xl:hidden'
  if (quote.phase === 'ready' && !expired && continueHref) {
    return (
      <div data-booking-bar className={frame}>
        <button
          type="button"
          aria-label={`${t('quote.view')}: ${quote.quote.total}`}
          onClick={onView}
          className="flex min-h-11 min-w-0 cursor-pointer items-center gap-2 rounded-control pr-2 text-left hover:bg-note-bg"
        >
          <span className="min-w-0">
            <span className="block text-[13px] text-muted">{t('quote.total')}</span>
            <span className="block text-lg font-bold break-all text-heading">
              {quote.quote.total}
            </span>
          </span>
          <ChevronUp aria-hidden className="size-5 shrink-0 text-primary" />
        </button>
        <Link
          href={continueHref}
          onClick={onContinue}
          className={buttonClass({ size: 'lg' }, 'max-w-[55%] shrink-0 max-sm:text-sm')}
        >
          {t('checkout.actions.start')}
        </Link>
      </div>
    )
  }
  return (
    <div data-booking-bar className={frame}>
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
