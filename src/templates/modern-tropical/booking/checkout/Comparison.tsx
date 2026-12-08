'use client'

// So sánh báo giá cũ và báo giá mới (Cổng 5: S8): giá từng đêm, tổng, chế độ, chính sách hủy, đặt cọc. Hai cột chỉ
// hiện giá trị PMS đã trả; KHÔNG tính chênh lệch.

import { useLocale, useTranslations } from 'next-intl'
import { useId } from 'react'
import { classNames } from '@/components/ui/class-names'
import { formatDate } from '@/features/booking/dates'
import type { QuoteChanges } from '@/features/booking/quote-compare'
import type { QuoteView } from '@/features/booking/view-model'
import { CancellationTerms, Deposit } from './BookingSummary'
import { PANEL, PANEL_TITLE } from './parts'

const HEAD = 'px-2 py-2 text-right text-[15px] font-semibold align-bottom'
const CELL = 'px-2 py-1.5 text-right align-top [overflow-wrap:anywhere]'
const LABEL = 'py-1.5 pr-2 text-left align-top font-normal'

function Pair({
  label,
  before,
  after,
  strong = false,
}: {
  label: string
  before: string
  after: string
  strong?: boolean
}) {
  const differs = before !== after
  return (
    <tr className="border-t border-border-soft">
      <th scope="row" className={classNames(LABEL, strong && 'font-semibold')}>
        {label}
      </th>
      <td className={classNames(CELL, 'text-muted')}>{before}</td>
      <td className={classNames(CELL, 'bg-note-bg', differs && 'font-semibold text-primary')}>
        {after}
      </td>
    </tr>
  )
}

function PriceTable({ previous, current }: { previous: QuoteView; current: QuoteView }) {
  const t = useTranslations('booking.checkout.changes')
  const booking = useTranslations('booking')
  const summary = useTranslations('booking.checkout.summary')
  const locale = useLocale()
  const mode = (quote: QuoteView) =>
    booking(quote.bookingMode === 'INSTANT' ? 'results.modeInstant' : 'results.modeRequest')
  return (
    <table className="mt-2 w-full table-fixed border-collapse text-base leading-normal">
      <caption className="sr-only">{t('compareTitle')}</caption>
      <colgroup>
        <col className="w-[30%]" />
        <col />
        <col />
      </colgroup>
      <thead>
        <tr>
          <td />
          <th scope="col" className={classNames(HEAD, 'text-muted')}>
            {t('previous')}
          </th>
          <th scope="col" className={classNames(HEAD, 'rounded-t-control bg-note-bg text-primary')}>
            {t('current')}
          </th>
        </tr>
      </thead>
      {current.lines.map((line) => {
        const before = previous.lines.find((item) => item.slug === line.slug)
        return (
          <tbody key={line.slug}>
            <tr className="border-t border-border-soft">
              <th colSpan={3} scope="colgroup" className="pt-3 pb-1 text-left font-semibold">
                {booking('selection.line', { room: line.name, quantity: line.quantity })} ·{' '}
                <span className="font-normal text-muted">{booking('quote.perRoom')}</span>
              </th>
            </tr>
            {line.nights.map((night) => (
              <Pair
                key={night.date}
                label={formatDate(night.date, locale, 'short')}
                before={before?.nights.find((item) => item.date === night.date)?.price ?? '—'}
                after={night.price}
              />
            ))}
          </tbody>
        )
      })}
      <tbody>
        <Pair label={summary('total')} before={previous.total} after={current.total} strong />
        <Pair label={t('mode')} before={mode(previous)} after={mode(current)} />
      </tbody>
    </table>
  )
}

/** Chính sách: luôn hiện bản đang áp dụng; bản trước đó chỉ hiện khi đã đổi. */
function Policy({
  changed,
  previous,
  current,
}: {
  changed: boolean
  previous: React.ReactNode
  current: React.ReactNode
}) {
  const t = useTranslations('booking.checkout.changes')
  if (!changed) {
    return (
      <div>
        <p className="mt-3 text-[15px] text-muted">{t('same')}</p>
        {current}
      </div>
    )
  }
  return (
    <div className="grid gap-x-3 md:grid-cols-2">
      <div className="min-w-0">
        <p className="mt-3 text-[15px] font-semibold text-muted">{t('previous')}</p>
        {previous}
      </div>
      <div className="min-w-0">
        <p className="mt-3 text-[15px] font-semibold text-primary">{t('current')}</p>
        {current}
      </div>
    </div>
  )
}

export function Comparison({
  previous,
  current,
  changes,
}: {
  previous: QuoteView
  current: QuoteView
  changes: QuoteChanges
}) {
  const t = useTranslations('booking.checkout.changes')
  const heading = useId()
  return (
    <section aria-labelledby={heading} className={`${PANEL} text-base leading-normal`}>
      <h2 id={heading} className={PANEL_TITLE}>
        {t('compareTitle')}
      </h2>
      <PriceTable previous={previous} current={current} />
      <Policy
        changed={changes.cancellation}
        previous={<CancellationTerms quote={previous} />}
        current={<CancellationTerms quote={current} />}
      />
      <Policy
        changed={changes.deposit}
        previous={<Deposit quote={previous} />}
        current={<Deposit quote={current} />}
      />
    </section>
  )
}
