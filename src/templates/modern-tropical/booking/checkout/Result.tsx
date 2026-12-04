'use client'

// Kết quả đặt phòng (Cổng 5: S5 đã xác nhận, S6 chờ khách sạn xác nhận; các trạng thái sau đó dùng cùng khối).
// Giao diện theo mockup FE-07-S05 v02. Chỉ dựng từ câu trả lời của server; không có gì từ URL hay bộ nhớ lưu bền của
// trình duyệt quyết định trạng thái. Tải lại hoặc đổi ngôn ngữ thì đọc trạng thái hiện tại; không đọc được thì nói
// chưa xác minh.

import {
  AlarmClock,
  ArrowRight,
  Ban,
  CalendarX,
  Check,
  CircleCheckBig,
  CircleSlash,
  CircleX,
  CloudOff,
  DoorOpen,
  Hourglass,
  LogOut,
  TriangleAlert,
  UserX,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useState, type ReactNode } from 'react'
import { Button, buttonClass } from '@/components/ui/Button'
import { depositWatchKey } from '@/features/booking/client/checkout'
import { bookingCheckout } from '@/features/booking/client/instance'
import { checkDeposit, useDepositWatch } from '@/features/payment/client/use-deposit-watch'
import type {
  BookingResultView,
  DepositView,
  LifecycleStatus,
} from '@/features/booking/checkout-model'
import { Link } from '@/i18n/navigation'
import { DepositPaidAnnouncement } from '../../payment/DepositPaidAnnouncement'
import { DepositWatchNotice } from '../../payment/DepositWatchNotice'
import { DepositPanel, type ShownDeposit } from './DepositPanel'
import type { Tone } from './parts'
import { Processing } from './Processing'
import { ResultHero, ResultNotes, ResultSummary, ResultSupport } from './ResultCards'
import { BackLink, StepPage, type Checkout } from './shared'

type Confirmed = Extract<BookingResultView, { kind: 'confirmed' }>
type Requested = Extract<BookingResultView, { kind: 'request-received' }>
type Lifecycle = Extract<BookingResultView, { kind: 'lifecycle' }>

function Frame({
  checkout,
  action,
  manage = true,
  children,
}: {
  checkout: Checkout
  /** Hành động chính; mặc định mời xem phòng. */
  action?: ReactNode
  /** Lối sang Quản lý đặt phòng (FE-08): khách vẫn xin liên kết qua email ở đó, không điền sẵn gì. */
  manage?: boolean
  children: ReactNode
}) {
  const t = useTranslations('booking.checkout')
  return (
    <StepPage title={t('pageTitle.result')} step="result" rooms={checkout.roomsHref}>
      <div className="mt-5 space-y-5 md:space-y-6">{children}</div>
      <div className="mt-6 flex flex-col-reverse items-stretch gap-3 md:flex-row md:items-center md:justify-between">
        <BackLink href="/" label={t('actions.home')} className="self-center md:self-auto" />
        <div className="flex flex-col-reverse gap-3 md:flex-row md:items-center">
          {manage ? (
            <Link
              href="/manage-booking"
              className={buttonClass({ variant: 'secondary', size: 'lg' })}
            >
              {t('actions.manageBooking')}
            </Link>
          ) : null}
          {action ?? (
            <Link href="/rooms" className={buttonClass({ size: 'lg' }, 'md:min-w-56')}>
              {t('actions.viewRooms')}
              <ArrowRight aria-hidden className="size-5" />
            </Link>
          )}
        </div>
      </div>
    </StepPage>
  )
}

/** Card "Lưu ý" (hoặc "Các bước tiếp theo") và card hỗ trợ, hai cột ở desktop. */
function Footnotes({
  checkout,
  title,
  items,
  ordered,
}: {
  checkout: Checkout
  title: string
  items: readonly string[]
  ordered?: boolean
}) {
  return (
    <div className="grid gap-5 md:gap-6 lg:grid-cols-[minmax(0,47fr)_minmax(0,53fr)]">
      <ResultNotes title={title} items={items} ordered={ordered} />
      <ResultSupport {...checkout.support} />
    </div>
  )
}

/** Không có khối cọc khi PMS nói không yêu cầu, không giữ điều khoản hoặc không còn áp dụng. */
const shownDeposit = (deposit: DepositView): ShownDeposit | undefined =>
  deposit.state === 'none' || deposit.state === 'hidden' ? undefined : deposit

type StatusKey =
  'statusConfirmed' | 'statusAwaitingDeposit' | 'statusDepositOverdue' | 'statusCancelPending'

type ConfirmedLook = {
  status: StatusKey
  badge: Tone
  tone: Tone
  icon: LucideIcon
  mark: LucideIcon
}

/** Đặt phòng đã xác nhận, theo trạng thái cọc của PMS: nhãn, sắc độ và biểu tượng. */
function confirmedLook(deposit: DepositView): ConfirmedLook {
  const calm = { tone: 'success', icon: Check } as const
  if (deposit.state !== 'required') {
    return { ...calm, status: 'statusConfirmed', badge: 'success', mark: CircleCheckBig }
  }
  if (deposit.status === 'CANCEL_PENDING') {
    const warning = { tone: 'warning', icon: TriangleAlert, mark: TriangleAlert } as const
    return { ...warning, status: 'statusCancelPending', badge: 'error' }
  }
  if (deposit.status === 'GRACE') {
    const warning = { tone: 'warning', icon: AlarmClock, mark: AlarmClock } as const
    return { ...warning, status: 'statusDepositOverdue', badge: 'warning' }
  }
  return { ...calm, status: 'statusAwaitingDeposit', badge: 'warning', mark: Hourglass }
}

/**
 * Tự kiểm tra cọc đang chờ (PMS-SEPAY D8, M6) và nút kiểm tra của khách; cả hai chỉ ĐỌC trạng thái hiện tại. Nút
 * dùng chung lần tự đọc đang chạy và đọc lại như khi đổi ngôn ngữ.
 */
function useResultDepositWatch(checkout: Checkout) {
  const locale = useLocale()
  const key = depositWatchKey(checkout.flow)
  const view = useDepositWatch(key, () => bookingCheckout.poll(locale))
  const [busy, setBusy] = useState(false)
  const check = async () => {
    setBusy(true)
    try {
      await checkDeposit(key, () => bookingCheckout.refresh(locale))
    } finally {
      setBusy(false)
    }
  }
  return <DepositWatchNotice view={view} busy={busy} onCheck={() => void check()} />
}

function ConfirmedResult({ checkout, result }: { checkout: Checkout; result: Confirmed }) {
  const t = useTranslations('booking.checkout')
  const wording = useTranslations('manageBooking.status')
  const watch = useResultDepositWatch(checkout)
  const { deposit } = result
  const panel = shownDeposit(deposit)
  const cancelling = deposit.state === 'required' && deposit.status === 'CANCEL_PENDING'
  const overdue = deposit.state === 'required' && deposit.status === 'GRACE'
  const transfer =
    deposit.state === 'required' && !cancelling && deposit.recipient
      ? deposit.transferReference
      : undefined
  const look = confirmedLook(deposit)
  // Chỉ chúc mừng đặt phòng đã xác nhận mà không có việc gì đang quá hạn hay chờ hủy.
  const celebrate = look.tone === 'success'
  const points = [
    ...(transfer
      ? [
          t('result.deposit.exactReference', { reference: transfer }),
          t('result.deposit.autoCancel'),
        ]
      : []),
    t('result.keepReference'),
    t('result.help'),
  ]

  return (
    <Frame checkout={checkout}>
      <ResultHero
        icon={look.icon}
        tone={look.tone}
        celebrate={celebrate}
        title={
          cancelling
            ? t('result.cancelPendingTitle')
            : overdue
              ? wording('deposit-grace.title')
              : t('result.confirmedTitle')
        }
        summary={
          <ResultSummary
            reference={result.reference}
            status={{ icon: look.mark, tone: look.badge, label: t(`result.${look.status}`) }}
            total={result.total}
            totalNote={deposit.state === 'none' ? t('result.deposit.none') : undefined}
            hotelName={checkout.hotelName}
          />
        }
      >
        {celebrate && checkout.hotelName ? (
          <p>{t('result.confirmedThanks', { hotel: checkout.hotelName })}</p>
        ) : null}
        <p>
          {cancelling
            ? t('result.deposit.cancelPending')
            : t(transfer ? 'result.confirmedDepositText' : 'result.confirmedText')}
        </p>
      </ResultHero>
      {panel ? <DepositPanel deposit={panel} status={watch} /> : null}
      <DepositPaidAnnouncement
        awaiting={deposit.state === 'required' && !cancelling}
        paid={deposit.state === 'paid'}
      />
      <Footnotes checkout={checkout} title={t('review.importantTitle')} items={points} />
    </Frame>
  )
}

/** Yêu cầu đang chờ: CHƯA xác nhận, chưa giữ phòng; không hạn phản hồi (chưa có múi giờ khách sạn, P1). */
function RequestResult({ checkout, result }: { checkout: Checkout; result: Requested }) {
  const t = useTranslations('booking.checkout')
  const locale = useLocale()
  const { booked } = checkout.flow
  // Tổng của PMS: trạng thái hiện tại, hoặc báo giá vừa gửi (phản hồi lúc gửi không kèm tổng).
  const total = result.total ?? (booked?.locale === locale ? booked.quote.quote.total : undefined)
  return (
    <Frame checkout={checkout}>
      <ResultHero
        icon={Hourglass}
        tone="warning"
        title={t('result.requestTitle')}
        summary={
          <ResultSummary
            reference={result.reference}
            status={{ icon: Hourglass, tone: 'warning', label: t('result.statusPendingApproval') }}
            total={total}
            hotelName={checkout.hotelName}
          />
        }
      >
        <p className="font-semibold text-warning-fg">{t('result.requestBadge')}</p>
        {checkout.hotelName ? (
          <p>{t('result.requestThanks', { hotel: checkout.hotelName })}</p>
        ) : null}
        <p className="font-semibold">{t('result.requestNotice')}</p>
      </ResultHero>
      <Footnotes
        checkout={checkout}
        title={t('result.nextTitle')}
        items={[t('result.nextReview'), t('result.nextConfirm'), t('result.nextKeep')]}
        ordered
      />
    </Frame>
  )
}

/** Sắc độ theo dải trạng thái của FE-08, biểu tượng riêng từng trạng thái; chữ của FE-08 (`manageBooking.status`). */
const LIFECYCLE = {
  REJECTED: { view: 'rejected', tone: 'error', icon: X, mark: CircleX },
  EXPIRED: { view: 'expired', tone: 'info', icon: CalendarX, mark: CalendarX },
  CANCELLED: { view: 'cancelled', tone: 'neutral', icon: Ban, mark: CircleSlash },
  CHECKED_IN: { view: 'checked-in', tone: 'success', icon: DoorOpen, mark: DoorOpen },
  CHECKED_OUT: { view: 'checked-out', tone: 'neutral', icon: LogOut, mark: LogOut },
  NO_SHOW: { view: 'no-show', tone: 'neutral', icon: UserX, mark: UserX },
} as const satisfies Record<
  LifecycleStatus,
  { view: string; tone: Tone; icon: LucideIcon; mark: LucideIcon }
>

/** Trạng thái sau xác nhận hoặc đã khép lại. Tổng tiền chỉ hiện khi kỳ lưu trú đã diễn ra. */
function LifecycleResult({ checkout, result }: { checkout: Checkout; result: Lifecycle }) {
  const t = useTranslations('booking.checkout')
  const label = useTranslations('booking.status')
  const wording = useTranslations('manageBooking.status')
  const { status, deposit } = result
  const look = LIFECYCLE[status]
  const view = deposit.state === 'timed-out' ? 'cancelled-deposit-timeout' : look.view
  // Chỉ phần cọc đã có kết luận; không bao giờ mời chuyển khoản ngoài đặt phòng đã xác nhận.
  const panel = deposit.state === 'paid' || deposit.state === 'timed-out' ? deposit : undefined
  const stayed = status === 'CHECKED_IN' || status === 'CHECKED_OUT'
  return (
    <Frame checkout={checkout}>
      <ResultHero
        icon={look.icon}
        tone={look.tone}
        title={wording(`${view}.title`)}
        summary={
          <ResultSummary
            reference={result.reference}
            status={{ icon: look.mark, tone: look.tone, label: label(status) }}
            total={stayed ? result.total : undefined}
            totalNote={deposit.state === 'none' ? t('result.deposit.none') : undefined}
            hotelName={checkout.hotelName}
          />
        }
      >
        <p>{wording(`${view}.text`)}</p>
      </ResultHero>
      {panel ? <DepositPanel deposit={panel} /> : null}
      <Footnotes
        checkout={checkout}
        title={t('review.importantTitle')}
        items={[t('result.keepReference'), t('result.help')]}
      />
    </Frame>
  )
}

/** Không đọc được trạng thái hiện tại: không nói đã xác nhận hay đang chờ, không mời đặt mới. */
function UnverifiedResult({ checkout, reference }: { checkout: Checkout; reference?: string }) {
  const t = useTranslations('booking.checkout')
  const locale = useLocale()
  const [asking, setAsking] = useState(false)
  const retry = async () => {
    setAsking(true)
    try {
      await bookingCheckout.refresh(locale)
    } finally {
      setAsking(false)
    }
  }
  return (
    <Frame
      checkout={checkout}
      manage={false}
      action={
        <Button size="lg" disabled={asking} onClick={() => void retry()}>
          {t('actions.check')}
        </Button>
      }
    >
      <ResultHero
        icon={CloudOff}
        tone="warning"
        title={t('result.unverified.title')}
        summary={
          reference ? (
            <ResultSummary
              reference={reference}
              status={{ icon: CloudOff, tone: 'warning', label: t('result.unverified.badge') }}
              hotelName={checkout.hotelName}
            />
          ) : undefined
        }
      >
        <p>{t('result.unverified.text')}</p>
        <p className="font-semibold">{t('result.unverified.doNotRebook')}</p>
      </ResultHero>
      <Footnotes
        checkout={checkout}
        title={t('review.importantTitle')}
        items={[...(reference ? [t('result.keepReference')] : []), t('result.help')]}
      />
    </Frame>
  )
}

export function Result({ checkout }: { checkout: Checkout }) {
  const locale = useLocale()
  const { result, resultLocale } = checkout.flow
  const stale = resultLocale !== locale
  // Đổi ngôn ngữ: đọc lại trạng thái hiện tại bằng ngôn ngữ mới.
  useEffect(() => {
    if (result && stale) void bookingCheckout.refresh(locale)
  }, [locale, result, stale])
  if (!result) return null
  // Đang đọc lại: không trình bày bản cũ như trạng thái hiện tại.
  if (stale) return <Processing checkout={checkout} checking />
  switch (result.kind) {
    case 'confirmed':
      return <ConfirmedResult checkout={checkout} result={result} />
    case 'request-received':
      return <RequestResult checkout={checkout} result={result} />
    case 'lifecycle':
      return <LifecycleResult checkout={checkout} result={result} />
    case 'unverified':
      return <UnverifiedResult checkout={checkout} reference={result.reference} />
  }
}
