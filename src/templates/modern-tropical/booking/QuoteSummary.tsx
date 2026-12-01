'use client'

// Báo giá của PMS (S5, G2, G4): từng loại phòng, tổng, chế độ, chính sách hủy, đặt cọc, hiệu lực. Mọi số lấy từ
// báo giá; website không tính lại. Chưa có bước đặt (FE-07): khách liên hệ khách sạn.

import { Info } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Button, buttonClass } from '@/components/ui/Button'
import { classNames } from '@/components/ui/class-names'
import { useSecondsLeft, type Deadline } from '@/features/booking/client/countdown'
import type { QuoteView } from '@/features/booking/view-model'
import { LegalFallbackNotice } from '@/features/localization/LegalFallbackNotice'
import type { ContactLink } from '@/features/website-config/view-model'
import { Link } from '@/i18n/navigation'
import { Alert } from './Alert'
import { HotelLink } from './HotelLink'
import { NightlyRates } from './NightlyRates'

const BOX = 'mt-2.5 rounded-control border border-border-soft px-3 py-2.5 text-sm'
const TERMS = 'mt-1 text-[13.5px] leading-[1.6] break-words whitespace-pre-line'

function Deposit({ quote }: { quote: QuoteView }) {
  const t = useTranslations('booking.quote')
  const { deposit, bookingMode } = quote
  const request = bookingMode === 'REQUEST'
  return (
    <section className={classNames(BOX, deposit.required && 'bg-surface')}>
      <h3 className="font-body text-sm font-semibold">{t('deposit')}</h3>
      {request ? (
        <p className={TERMS}>{t('request')}</p>
      ) : (
        <>
          {deposit.required ? (
            <p className="mt-1 flex flex-wrap items-center justify-between gap-2">
              <span>{t('depositDue', { hours: deposit.deadlineHours })}</span>
              <b className="whitespace-nowrap">{deposit.amount}</b>
            </p>
          ) : null}
          {deposit.text ? (
            <>
              <LegalFallbackNotice lang={deposit.lang} />
              <p lang={deposit.lang} className={TERMS}>
                {deposit.text}
              </p>
            </>
          ) : deposit.none ? (
            <p className={TERMS}>{t('noDeposit')}</p>
          ) : null}
          {deposit.required ? <p className={TERMS}>{t('transfer')}</p> : null}
        </>
      )}
    </section>
  )
}

export function QuoteSummary({
  quote,
  expires,
  priceUpdated,
  contact,
  onRenew,
  onChangeSelection,
}: {
  quote: QuoteView
  expires: Deadline
  priceUpdated: boolean
  contact: ContactLink
  onRenew: () => void
  onChangeSelection: () => void
}) {
  const t = useTranslations('booking.quote')
  const selection = useTranslations('booking.selection')
  const results = useTranslations('booking.results')
  const seconds = useSecondsLeft(expires)
  const expired = seconds === 0
  const instant = quote.bookingMode === 'INSTANT'
  return (
    <>
      <h2 className="font-body text-xl font-semibold">{t('title')}</h2>
      {priceUpdated && !expired ? (
        <Alert tone="info" title={t('priceUpdated.title')} announce className="mt-2.5">
          {t('priceUpdated.description')}
        </Alert>
      ) : null}
      {expired ? (
        <Alert tone="warning" title={t('expired.title')} announce className="mt-2.5">
          {t('expired.description')}
        </Alert>
      ) : null}
      <ul className="mt-2.5">
        {quote.lines.map((line, index) => (
          <li key={line.slug} className="border-t border-border-soft py-1">
            <NightlyRates
              nights={line.nights}
              name={line.name}
              note={t('perRoom')}
              initiallyOpen={index === 0}
              heading={
                <span className="min-w-0 text-[15px] font-semibold break-words">
                  {selection('line', { room: line.name, quantity: line.quantity })}
                </span>
              }
            />
          </li>
        ))}
      </ul>
      <p
        className={classNames(
          'my-2 flex flex-wrap items-baseline justify-between gap-2 rounded-control px-3.5 py-2.5 font-semibold',
          expired ? 'bg-neutral-bg text-neutral-fg' : 'bg-note-bg text-primary',
        )}
      >
        <span>{t('total')}</span>
        <b className={classNames('text-[22px] break-all', expired && 'line-through')}>
          {quote.total}
        </b>
      </p>
      <p
        className={classNames(
          'inline-block rounded-full px-3 py-0.5 text-[13px] font-semibold',
          instant ? 'bg-success-bg text-success-fg' : 'bg-warning-bg text-warning-fg',
        )}
      >
        {results(instant ? 'modeInstant' : 'modeRequest')}
      </p>
      <section className={BOX}>
        <h3 className="font-body text-sm font-semibold">{t('cancellation')}</h3>
        <LegalFallbackNotice lang={quote.cancellation.lang} />
        <p lang={quote.cancellation.lang} className={TERMS}>
          {quote.cancellation.text}
        </p>
        <Link
          href="/cancellation-policy"
          className="inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4"
        >
          {t('cancellationLink')}
        </Link>
      </section>
      <Deposit quote={quote} />
      <p
        aria-live="polite"
        className={classNames('mt-3 flex gap-2 text-[13.5px]', expired && 'hidden')}
      >
        <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
        <span>
          {t.rich('valid', {
            minutes: Math.max(1, Math.floor(seconds / 60)),
            b: (chunks) => <b>{chunks}</b>,
          })}
        </span>
      </p>
      {expired ? (
        <>
          <Button size="lg" className="mt-2.5 w-full" onClick={onRenew}>
            {t('renew')}
          </Button>
          <button type="button" disabled className={buttonClass({ size: 'lg' }, 'mt-2.5 w-full')}>
            {t('contact')}
          </button>
        </>
      ) : (
        <HotelLink contact={contact} className={buttonClass({ size: 'lg' }, 'mt-2.5 w-full')}>
          {t('contact')}
        </HotelLink>
      )}
      <Button variant="secondary" size="lg" className="mt-2.5 w-full" onClick={onChangeSelection}>
        {t('change')}
      </Button>
    </>
  )
}
