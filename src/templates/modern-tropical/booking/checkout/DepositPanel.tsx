'use client'

// Đặt cọc của đặt phòng (S5-B): số tiền, hạn, thời gian gia hạn, múi giờ, tài khoản nhận và hoàn tiền đều của PMS.
// Website không tính hạn, phí hay tiền hoàn, không suy trạng thái từ số tiền. Chờ hủy, đã đủ cọc hoặc đã hủy thì
// không mời chuyển khoản.

import { Coins, Landmark } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useId, type ReactNode } from 'react'
import type { DepositView } from '@/features/booking/checkout-model'
import { formatHotelTime } from '@/features/booking/dates'
import { CopyButton } from './CopyButton'
import { PANEL_TITLE } from './parts'
import { RESULT_CARD } from './ResultCards'

type Required = Extract<DepositView, { state: 'required' }>
type Settled = Extract<DepositView, { state: 'paid' | 'timed-out' }>
export type ShownDeposit = Exclude<DepositView, { state: 'none' | 'hidden' }>

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    // Màn rất hẹp: nhãn đứng trên giá trị để số tài khoản và nội dung chuyển khoản không bị bẻ dòng.
    <div className="grid items-center gap-x-3 py-1 min-[26rem]:grid-cols-[minmax(0,9rem)_minmax(0,1fr)]">
      <dt className="text-[15px] text-muted">{label}</dt>
      <dd className="min-w-0 font-semibold [overflow-wrap:anywhere]">{children}</dd>
    </div>
  )
}

function Copyable({ label, value }: { label: string; value: string }) {
  return (
    <span className="flex flex-wrap items-center gap-x-1">
      <span className="min-w-0 [overflow-wrap:anywhere]">{value}</span>
      <CopyButton value={value} label={label} />
    </span>
  )
}

function Transfer({
  recipient: { bankName, accountNumber, accountHolder, branch },
  reference,
}: {
  recipient: NonNullable<Required['recipient']>
  reference: string
}) {
  const t = useTranslations('booking.checkout.result.deposit')
  return (
    <>
      <h3 className="mt-4 flex items-center gap-2 border-t border-border-soft pt-4 font-body text-base font-semibold xl:mt-0 xl:border-t-0 xl:pt-1">
        <Landmark aria-hidden className="mt-result-icon size-5 shrink-0" strokeWidth={1.6} />
        {t('transferTitle')}
      </h3>
      <dl className="mt-2">
        <Row label={t('bank')}>{bankName}</Row>
        <Row label={t('accountNumber')}>
          <Copyable label={t('accountNumber')} value={accountNumber} />
        </Row>
        <Row label={t('accountHolder')}>{accountHolder}</Row>
        {branch ? <Row label={t('branch')}>{branch}</Row> : null}
        <Row label={t('transferReference')}>
          <Copyable label={t('transferReference')} value={reference} />
        </Row>
      </dl>
    </>
  )
}

function Terms({ deposit }: { deposit: Required }) {
  const t = useTranslations('booking.checkout.result.deposit')
  const money = useTranslations('manageBooking.deposit')
  const locale = useLocale()
  const deadline = formatHotelTime(deposit.deadlineAt, deposit.timeZone, locale)
  const grace = formatHotelTime(deposit.graceEndsAt, deposit.timeZone, locale)
  const cancelling = deposit.status === 'CANCEL_PENDING'
  const { recipient, transferReference } = deposit
  return (
    // Hai cột ở desktop: số tiền, hạn và cảnh báo bên trái; chuyển khoản bên phải.
    <div className={cancelling ? 'mt-3' : 'mt-3 xl:grid xl:grid-cols-2 xl:gap-10'}>
      <div className="min-w-0">
        <dl>
          <Row label={t('amount')}>
            <span className="text-xl text-primary">{deposit.amount}</span>
          </Row>
          {deposit.received === undefined ? null : (
            <Row label={money('received')}>{deposit.received}</Row>
          )}
          {deposit.outstanding === undefined ? null : (
            <Row label={money('outstanding')}>{deposit.outstanding}</Row>
          )}
          <Row label={t('deadlineLabel')}>{t('deadline', { deadline: deadline.text })}</Row>
          <Row label={t('timeZoneLabel')}>{deadline.zone}</Row>
        </dl>
        {cancelling ? (
          <p className="mt-3 rounded-control bg-error-bg p-3 text-error-fg">{t('cancelPending')}</p>
        ) : (
          <>
            {deposit.status === 'GRACE' ? (
              <p className="mt-3 rounded-control bg-warning-bg p-3 text-warning-fg">
                {t('overdue', { deadline: grace.text })}
              </p>
            ) : deposit.graceEndsAt !== deposit.deadlineAt ? (
              <p className="mt-3">{t('graceEnds', { deadline: grace.text })}</p>
            ) : null}
            <p className="mt-2">{t('autoCancel')}</p>
          </>
        )}
      </div>
      {cancelling ? null : (
        <div className="min-w-0 xl:border-l xl:border-border-soft xl:pl-10">
          {recipient && transferReference ? (
            <Transfer recipient={recipient} reference={transferReference} />
          ) : (
            <p className="mt-3 rounded-control bg-warning-bg p-3 text-warning-fg xl:mt-0">
              {money('noTransfer')}
            </p>
          )}
        </div>
      )}
    </div>
  )
}

/** Đã đủ cọc, hoặc đã hủy vì quá hạn cọc: đúng số tiền và tình trạng hoàn tiền PMS nêu. */
function Outcome({ deposit }: { deposit: Settled }) {
  const t = useTranslations('manageBooking.deposit')
  const paid = deposit.state === 'paid'
  const refund = deposit.state === 'timed-out' ? deposit.refund : undefined
  return (
    <>
      <p
        className={`mt-3 rounded-control p-3 ${paid ? 'bg-success-bg text-success-fg' : 'bg-neutral-bg text-neutral-fg'}`}
      >
        <strong className="block">{t(paid ? 'paid.title' : 'cancelled.title')}</strong>
        {t(paid ? 'paid.text' : 'cancelled.text')}
      </p>
      <dl className="mt-3">
        <Row label={t('required')}>{deposit.amount}</Row>
        <Row label={t('received')}>{deposit.received}</Row>
      </dl>
      {refund ? (
        <p className="mt-2">
          {t(refund.status === 'COMPLETED' ? 'refundCompleted' : 'refundPending', {
            amount: refund.amount,
          })}
        </p>
      ) : null}
    </>
  )
}

export function DepositPanel({ deposit }: { deposit: ShownDeposit }) {
  const t = useTranslations('booking.checkout.result.deposit')
  const heading = useId()
  return (
    <section
      aria-labelledby={heading}
      className={`p-4 text-left text-base leading-normal md:p-6 ${RESULT_CARD}`}
    >
      <h2 id={heading} className={`flex items-center gap-3 ${PANEL_TITLE}`}>
        <Coins aria-hidden className="mt-result-icon size-7 shrink-0" strokeWidth={1.6} />
        {t('title')}
      </h2>
      {deposit.state === 'unknown' ? (
        <p className="mt-3 rounded-control bg-warning-bg p-3 text-warning-fg">{t('unknown')}</p>
      ) : deposit.state === 'required' ? (
        <Terms deposit={deposit} />
      ) : (
        <Outcome deposit={deposit} />
      )}
    </section>
  )
}
