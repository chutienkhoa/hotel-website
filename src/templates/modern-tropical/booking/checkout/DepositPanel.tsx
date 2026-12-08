'use client'

// Đặt cọc của đặt phòng (S5-B): số tiền, hạn, thời gian gia hạn, múi giờ, tài khoản nhận và hoàn tiền đều của PMS.
// Website không tính hạn, phí hay tiền hoàn, không suy trạng thái từ số tiền. Chờ hủy, đã đủ cọc hoặc đã hủy thì
// không mời chuyển khoản.

import { Coins, Landmark, Wallet } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useId, type ReactNode } from 'react'
import type { DepositView } from '@/features/booking/checkout-model'
import { formatHotelTime } from '@/features/booking/dates'
import { CopyButton } from './CopyButton'
import { renderableQr } from '@/features/payment/qr-input'
import { BankName } from '../../payment/BankName'
import { ColumnHeading, DepositColumns } from '../../payment/DepositColumns'
import { VietQrCode, VietQrNotes } from '../../payment/VietQrCode'
import { PANEL_TITLE } from './parts'
import { RESULT_CARD } from './ResultCards'

type Required = Extract<DepositView, { state: 'required' }>
type Settled = Extract<DepositView, { state: 'paid' | 'timed-out' }>
export type ShownDeposit = Exclude<DepositView, { state: 'none' | 'hidden' }>

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    // Cột hẹp (dưới 21 rem, theo bề rộng của chính danh sách): nhãn đứng trên giá trị để số tài khoản, nội dung chuyển
    // khoản và tên ngân hàng kèm logo không bị bẻ giữa chữ. Mỗi `<dl>` dùng Row là một container.
    <div className="grid items-center gap-x-3 py-1 @[21rem]:grid-cols-[minmax(0,9rem)_minmax(0,1fr)]">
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
  recipient: { bankName, bankCode, accountNumber, accountHolder, branch },
  reference,
}: {
  recipient: NonNullable<Required['recipient']>
  reference: string
}) {
  const t = useTranslations('booking.checkout.result.deposit')
  return (
    <>
      <ColumnHeading icon={Landmark}>{t('transferTitle')}</ColumnHeading>
      <dl className="@container mt-2">
        <Row label={t('bank')}>
          <BankName name={bankName} code={bankCode} />
        </Row>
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
  const details = (
    <>
      <ColumnHeading icon={Wallet}>{money('detailsTitle')}</ColumnHeading>
      <dl className="@container mt-2">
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
    </>
  )
  if (cancelling) {
    return (
      <div className="mt-3">
        {details}
        <p className="mt-3 rounded-control bg-error-bg p-3 text-error-fg">{t('cancelPending')}</p>
      </div>
    )
  }
  const hasTransfer = recipient !== undefined && transferReference !== undefined
  // Mã chỉ có khi có hướng dẫn chuyển khoản bằng chữ và có số còn thiếu để hiện cạnh mã (cùng điều kiện với `VietQrCode`).
  const qr =
    hasTransfer && renderableQr({ payload: deposit.qrPayload, amount: deposit.outstanding })
  return (
    <div className="mt-3">
      <DepositColumns
        details={details}
        transfer={
          hasTransfer ? (
            <Transfer recipient={recipient} reference={transferReference} />
          ) : (
            <p className="rounded-control bg-warning-bg p-3 text-warning-fg">
              {money('noTransfer')}
            </p>
          )
        }
        qr={
          qr ? <VietQrCode variant="column" payload={qr.payload} amount={qr.amount} /> : undefined
        }
      />
      {/* Chân thẻ, rộng hết bề ngang: lưu ý về hạn, gia hạn và tự hủy; lưu ý về mã khi có mã. */}
      <div className="mt-4 space-y-2 border-t border-border-soft pt-3 text-[15px]">
        <div className="space-y-1 rounded-control bg-warning-bg px-3 py-2 text-warning-fg">
          {deposit.status === 'GRACE' ? (
            <p className="font-semibold">{t('overdue', { deadline: grace.text })}</p>
          ) : deposit.graceEndsAt !== deposit.deadlineAt ? (
            <p>{t('graceEnds', { deadline: grace.text })}</p>
          ) : null}
          <p>{t('autoCancel')}</p>
        </div>
        {qr ? (
          <div className="space-y-1 text-sm text-muted">
            <VietQrNotes />
          </div>
        ) : null}
      </div>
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
      <dl className="@container mt-3">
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

export function DepositPanel({
  deposit,
  status,
}: {
  deposit: ShownDeposit
  /** Dòng tự kiểm tra cọc (PMS-SEPAY M6), ngay dưới tiêu đề; chỉ khi cọc đang chờ. */
  status?: ReactNode
}) {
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
      {deposit.state === 'required' ? status : null}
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
