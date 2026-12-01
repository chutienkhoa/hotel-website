'use client'

// Kết quả đã chốt của PMS (Cổng 5: S5 đã xác nhận, S6 đã tiếp nhận yêu cầu). Chỉ dựng từ câu trả lời của server;
// không có gì từ URL hay bộ nhớ lưu bền của trình duyệt quyết định thành công. Tải lại trang thì còn bản rút gọn.

import { ArrowRight, Check, Hourglass, TriangleAlert } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, type ReactNode } from 'react'
import { buttonClass } from '@/components/ui/Button'
import { bookingCheckout } from '@/features/booking/client/instance'
import type { BookingResultView, DepositView } from '@/features/booking/checkout-model'
import { Link } from '@/i18n/navigation'
import { Support } from './BookingState'
import { CopyButton } from './CopyButton'
import { DepositPanel } from './DepositPanel'
import { Badge, Medallion, Notes, useArrival, type Tone } from './parts'
import { BackLink, StepPage, type Checkout } from './shared'
import { StaySummary, TotalRow } from './StaySummary'

type Confirmed = Extract<BookingResultView, { kind: 'confirmed' }>

function Frame({ checkout, children }: { checkout: Checkout; children: ReactNode }) {
  const t = useTranslations('booking.checkout')
  return (
    <StepPage title={t('pageTitle.result')} step="result" rooms={checkout.roomsHref}>
      <div className="mt-5 space-y-5">{children}</div>
      <div className="mt-6 flex flex-col-reverse items-stretch gap-3 md:flex-row md:items-center md:justify-between">
        <BackLink href="/" label={t('actions.home')} className="self-center md:self-auto" />
        <Link href="/rooms" className={buttonClass({ size: 'lg' })}>
          {t('actions.viewRooms')}
          <ArrowRight aria-hidden className="size-5" />
        </Link>
      </div>
    </StepPage>
  )
}

function Hero({
  icon,
  tone,
  title,
  children,
}: {
  icon: Parameters<typeof Medallion>[0]['icon']
  tone: Tone
  title: string
  children: ReactNode
}) {
  const heading = useArrival<HTMLHeadingElement>()
  return (
    <div role="status" className="flex flex-col items-center text-center">
      <Medallion icon={icon} tone={tone} />
      <h2 ref={heading} tabIndex={-1} className="mt-4 text-2xl outline-none md:text-3xl">
        {title}
      </h2>
      {children}
    </div>
  )
}

/** Mã đặt phòng thật của PMS, có nút sao chép, và trạng thái. */
function ReferenceBar({
  reference,
  tone,
  status,
}: {
  reference: string
  tone: Tone
  status: string
}) {
  const t = useTranslations('booking.checkout.result')
  return (
    <dl className="grid gap-3 rounded-panel bg-note-bg p-4 text-left md:grid-cols-2 md:divide-x md:divide-border-soft">
      <div className="min-w-0 md:pr-4">
        <dt className="text-[15px] text-muted">{t('reference')}</dt>
        <dd className="flex flex-wrap items-center gap-x-2">
          <span className="text-xl font-semibold tracking-wide [overflow-wrap:anywhere]">
            {reference}
          </span>
          <CopyButton value={reference} label={t('reference')} />
        </dd>
      </div>
      <div className="min-w-0 md:pl-4">
        <dt className="text-[15px] text-muted">{t('status')}</dt>
        <dd className="mt-1">
          <Badge tone={tone}>{status}</Badge>
        </dd>
      </div>
    </dl>
  )
}

function depositStatus(deposit: DepositView): { key: StatusKey; tone: Tone } {
  if (deposit.state !== 'required') return { key: 'statusConfirmed', tone: 'success' }
  if (deposit.status === 'CANCEL_PENDING') return { key: 'statusCancelPending', tone: 'error' }
  if (deposit.status === 'GRACE') return { key: 'statusDepositOverdue', tone: 'warning' }
  return { key: 'statusAwaitingDeposit', tone: 'warning' }
}

type StatusKey =
  'statusConfirmed' | 'statusAwaitingDeposit' | 'statusDepositOverdue' | 'statusCancelPending'

function ConfirmedResult({ checkout, result }: { checkout: Checkout; result: Confirmed }) {
  const t = useTranslations('booking.checkout')
  const locale = useLocale()
  const { booked, facts } = checkout.flow
  // Tóm tắt chỉ dùng khi còn trong bộ nhớ và đúng ngôn ngữ (chữ trong báo giá theo ngôn ngữ).
  const stay = booked?.locale === locale ? booked.quote : undefined
  const { deposit } = result
  const cancelling = deposit.state === 'required' && deposit.status === 'CANCEL_PENDING'
  const transfer = deposit.state === 'required' && !cancelling
  const status = depositStatus(deposit)
  const noDeposit = deposit.state === 'none' ? t('result.deposit.none') : undefined
  const points = [
    ...(transfer
      ? [
          t('result.deposit.exactReference', { reference: deposit.transferReference }),
          t('result.deposit.autoCancel'),
        ]
      : []),
    t('result.keepReference'),
    t('result.help'),
  ]
  const summary = stay ? (
    <StaySummary
      quote={stay}
      facts={facts}
      totalLabel={t('summary.total')}
      total={result.total}
      note={noDeposit}
    />
  ) : (
    <section className="rounded-panel border border-border-soft bg-surface-card p-4 md:p-6">
      <TotalRow label={t('summary.total')} total={result.total} />
      {noDeposit ? <p className="mt-3">{noDeposit}</p> : null}
    </section>
  )

  return (
    <Frame checkout={checkout}>
      <div className="space-y-5 rounded-panel border border-border-soft bg-surface-card px-4 py-8 md:px-8">
        <Hero
          icon={cancelling ? TriangleAlert : Check}
          tone={cancelling ? 'warning' : 'success'}
          title={t(cancelling ? 'result.cancelPendingTitle' : 'result.confirmedTitle')}
        >
          {checkout.hotelName ? (
            <p className="mt-2">{t('result.confirmedThanks', { hotel: checkout.hotelName })}</p>
          ) : null}
          <p className="mt-1">
            {cancelling
              ? t('result.deposit.cancelPending')
              : t(transfer ? 'result.confirmedDepositText' : 'result.confirmedText')}
          </p>
        </Hero>
        <ReferenceBar
          reference={result.reference}
          tone={status.tone}
          status={t(`result.${status.key}`)}
        />
      </div>
      {deposit.state === 'none' ? (
        summary
      ) : (
        <div className="grid gap-5 xl:grid-cols-2 xl:items-start">
          <div className="min-w-0 max-xl:order-2">{summary}</div>
          <div className="min-w-0">
            <DepositPanel deposit={deposit} />
          </div>
        </div>
      )}
      <div className="grid gap-5 xl:grid-cols-2 xl:items-start">
        <Notes title={t('review.importantTitle')} items={points} />
        <Support {...checkout.support} flush />
      </div>
    </Frame>
  )
}

/** Đã tiếp nhận yêu cầu: CHƯA xác nhận, chưa giữ phòng; không hạn phản hồi (chưa có múi giờ khách sạn, P1). */
function RequestResult({ checkout, reference }: { checkout: Checkout; reference: string }) {
  const t = useTranslations('booking.checkout')
  const locale = useLocale()
  const { booked, facts } = checkout.flow
  const stay = booked?.locale === locale ? booked.quote : undefined
  const next = [t('result.nextReview'), t('result.nextConfirm'), t('result.nextKeep')]
  return (
    <Frame checkout={checkout}>
      <div className="space-y-5 rounded-panel border border-border-soft bg-surface-card px-4 py-8 md:px-8">
        <Hero icon={Hourglass} tone="warning" title={t('result.requestTitle')}>
          <p className="mt-3">
            <Badge tone="warning">{t('result.requestBadge')}</Badge>
          </p>
          {checkout.hotelName ? (
            <p className="mt-3">{t('result.requestThanks', { hotel: checkout.hotelName })}</p>
          ) : null}
          <p className="mt-1 font-semibold">{t('result.requestNotice')}</p>
        </Hero>
        <ReferenceBar
          reference={reference}
          tone="warning"
          status={t('result.statusPendingApproval')}
        />
      </div>
      <div className="grid gap-5 xl:grid-cols-2 xl:items-start">
        {stay ? (
          <StaySummary
            quote={stay}
            facts={facts}
            totalLabel={t('summary.total')}
            total={stay.quote.total}
          />
        ) : null}
        <div className={stay ? 'min-w-0 space-y-5' : 'contents'}>
          <Notes title={t('result.nextTitle')} items={next} ordered />
          <Support {...checkout.support} flush />
        </div>
      </div>
    </Frame>
  )
}

export function Result({ checkout }: { checkout: Checkout }) {
  const locale = useLocale()
  const { result, resultLocale } = checkout.flow
  // Đổi ngôn ngữ: hỏi lại một lần để số tiền được định dạng theo ngôn ngữ trang (L8). Không được thì giữ bản đang có.
  useEffect(() => {
    if (result && resultLocale !== locale) void bookingCheckout.refresh(locale)
  }, [locale, result, resultLocale])
  if (!result) return null
  return result.kind === 'confirmed' ? (
    <ConfirmedResult checkout={checkout} result={result} />
  ) : (
    <RequestResult checkout={checkout} reference={result.reference} />
  )
}
