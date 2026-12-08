'use client'

// Báo giá của PMS (S5, G2, G4): từng loại phòng, tổng, chế độ, chính sách hủy, đặt cọc, hiệu lực. Mọi số lấy từ
// báo giá; website không tính lại. Còn hạn và đặt được trên website (FE-07, S1): "Tiếp tục đặt phòng" là nút chính,
// liên hệ khách sạn là nút phụ. `pinned` (cột trái từ 1280): chi tiết cuộn, tổng tiền và nút chính luôn nhìn thấy.

import { Info } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useRef, type FocusEvent } from 'react'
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
import { MODE_BADGE, ROOM_TITLE, SECTION_TITLE } from './summary-type'

const BOX = 'mt-2.5 rounded-control border border-border-soft px-3 py-2.5 text-base leading-normal'
const TERMS = 'mt-1 break-words whitespace-pre-line'

function Deposit({ quote }: { quote: QuoteView }) {
  const t = useTranslations('booking.quote')
  const { deposit, bookingMode } = quote
  const request = bookingMode === 'REQUEST'
  return (
    <section className={classNames(BOX, deposit.required && 'bg-surface')}>
      <h3 className={SECTION_TITLE}>{t('deposit')}</h3>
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
  continueHref,
  onContinue,
  onRenew,
  onChangeSelection,
  pinned = false,
}: {
  quote: QuoteView
  expires: Deadline
  priceUpdated: boolean
  contact: ContactLink
  /** Trang thông tin khách cho báo giá này; vắng khi chưa đặt được trên website. */
  continueHref?: string
  onContinue?: () => void
  onRenew: () => void
  onChangeSelection: () => void
  pinned?: boolean
}) {
  const t = useTranslations('booking.quote')
  const checkout = useTranslations('booking.checkout.actions')
  const selection = useTranslations('booking.selection')
  const results = useTranslations('booking.results')
  const seconds = useSecondsLeft(expires)
  const expired = seconds === 0
  const instant = quote.bookingMode === 'INSTANT'
  const footer = useRef<HTMLDivElement>(null)

  const heading = (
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
              large
              heading={
                <span className={classNames('min-w-0', ROOM_TITLE)}>
                  {selection('line', { room: line.name, quantity: line.quantity })}
                </span>
              }
            />
          </li>
        ))}
      </ul>
    </>
  )
  const total = (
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
  )
  const terms = (
    <>
      <p
        className={classNames(
          'inline-block',
          MODE_BADGE,
          instant ? 'bg-success-bg text-success-fg' : 'bg-warning-bg text-warning-fg',
        )}
      >
        {results(instant ? 'modeInstant' : 'modeRequest')}
      </p>
      <section className={BOX}>
        <h3 className={SECTION_TITLE}>{t('cancellation')}</h3>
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
        className={classNames('mt-3 flex gap-2 text-base leading-normal', expired && 'hidden')}
      >
        <Info aria-hidden className="mt-1 size-4 shrink-0" />
        <span>
          {t.rich('valid', {
            minutes: Math.max(1, Math.floor(seconds / 60)),
            b: (chunks) => <b>{chunks}</b>,
          })}
        </span>
      </p>
    </>
  )
  const full = buttonClass({ size: 'lg' }, 'mt-2.5 w-full')
  const primary = expired ? (
    <Button size="lg" className="mt-2.5 w-full" onClick={onRenew}>
      {t('renew')}
    </Button>
  ) : continueHref ? (
    <Link href={continueHref} onClick={onContinue} className={full}>
      {checkout('start')}
    </Link>
  ) : (
    <HotelLink contact={contact} className={full}>
      {t('contact')}
    </HotelLink>
  )
  const secondary = (
    <>
      {expired ? (
        <button type="button" disabled className={full}>
          {t('contact')}
        </button>
      ) : continueHref ? (
        <HotelLink
          contact={contact}
          className={buttonClass({ size: 'lg', variant: 'secondary' }, 'mt-2.5 w-full')}
        >
          {t('contact')}
        </HotelLink>
      ) : null}
      <Button variant="secondary" size="lg" className="mt-2.5 w-full" onClick={onChangeSelection}>
        {t('change')}
      </Button>
    </>
  )

  if (!pinned) {
    return (
      <>
        {heading}
        {total}
        {terms}
        {primary}
        {secondary}
      </>
    )
  }

  /**
   * Mục được focus bằng bàn phím mà nằm khuất sau phần ghim thì đưa lên chỗ nhìn thấy. Không làm với chuột: cuộn giữa
   * lúc nhấn và nhả sẽ mất cú bấm.
   */
  const reveal = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.target.matches(':focus-visible')) return
    const edge = footer.current?.getBoundingClientRect().top
    if (edge !== undefined && event.target.getBoundingClientRect().bottom > edge) {
      event.target.scrollIntoView({ block: 'center' })
    }
  }
  // Khối không cao quá màn hình, phần chi tiết cuộn riêng. Phần ghim còn dính đáy màn hình khi khối chưa cuộn hết vào
  // khung nhìn (đầu trang, màn thấp).
  return (
    <div className="flex max-h-[calc(100dvh-2rem-var(--mt-header-offset))] flex-col">
      {/* Cuộn được nhưng không hiện thanh cuộn và không chừa chỗ cho nó, chỉ ở vùng này. */}
      <div
        data-quote-details
        onFocus={reveal}
        className="min-h-0 flex-1 overflow-y-auto p-5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {heading}
        <div className="mt-2">{terms}</div>
        {secondary}
      </div>
      <div
        ref={footer}
        data-quote-pinned
        className="sticky bottom-0 shrink-0 rounded-b-panel border-t border-border-soft bg-surface-card px-5 pt-1 pb-4 shadow-[0_-6px_18px_rgb(3_15_13/0.08)]"
      >
        {total}
        <div className="-mt-0.5">{primary}</div>
      </div>
    </div>
  )
}
