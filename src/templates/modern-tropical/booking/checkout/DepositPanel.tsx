'use client'

// Đặt cọc của đặt phòng đã xác nhận (S5-B): số tiền, hạn, thời gian gia hạn, múi giờ và tài khoản nhận đều của PMS.
// Website không tính hạn hay số tiền, không suy ra đã thanh toán. Chờ hủy thì không mời chuyển khoản nữa.

import { Coins, Landmark } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useId, type ReactNode } from 'react'
import type { DepositView } from '@/features/booking/checkout-model'
import { formatHotelTime } from '@/features/booking/dates'
import { CopyButton } from './CopyButton'
import { PANEL_TITLE } from './parts'

type Required = Extract<DepositView, { state: 'required' }>

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)] items-center gap-x-3 py-1">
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

function Terms({ deposit }: { deposit: Required }) {
  const t = useTranslations('booking.checkout.result.deposit')
  const locale = useLocale()
  const deadline = formatHotelTime(deposit.deadlineAt, deposit.timeZone, locale)
  const grace = formatHotelTime(deposit.graceEndsAt, deposit.timeZone, locale)
  const cancelling = deposit.status === 'CANCEL_PENDING'
  const { bankName, accountNumber, accountHolder, branch } = deposit.recipient
  return (
    <>
      <dl className="mt-3">
        <Row label={t('amount')}>
          <span className="text-xl text-primary">{deposit.amount}</span>
        </Row>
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
          <h3 className="mt-4 flex items-center gap-2 border-t border-border-soft pt-4 font-body text-base font-semibold">
            <Landmark aria-hidden className="size-5 shrink-0" strokeWidth={1.6} />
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
              <Copyable label={t('transferReference')} value={deposit.transferReference} />
            </Row>
          </dl>
        </>
      )}
    </>
  )
}

export function DepositPanel({ deposit }: { deposit: Exclude<DepositView, { state: 'none' }> }) {
  const t = useTranslations('booking.checkout.result.deposit')
  const heading = useId()
  return (
    <section
      aria-labelledby={heading}
      className="rounded-panel border border-border-soft bg-surface-card p-4 text-left text-base leading-normal md:p-6"
    >
      <h2 id={heading} className={`flex items-center gap-2 ${PANEL_TITLE}`}>
        <Coins aria-hidden className="size-6 shrink-0" strokeWidth={1.6} />
        {t('title')}
      </h2>
      {deposit.state === 'unknown' ? (
        <p className="mt-3 rounded-control bg-warning-bg p-3 text-warning-fg">{t('unknown')}</p>
      ) : (
        <Terms deposit={deposit} />
      )}
    </section>
  )
}
