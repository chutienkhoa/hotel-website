'use client'

// Bước Xem lại `/booking/review` (Cổng 5: S3, S7 tại S3, S8, S9, S11) và lượt gửi đặt phòng (S4). Một lần bấm là một
// lượt gửi qua ba cửa của website (ADR 034); trang không tự gửi lại và không gọi PMS từ trình duyệt.

import { CloudOff, Hourglass, Send, Zap } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useId } from 'react'
import { Button, buttonClass } from '@/components/ui/Button'
import { CHALLENGE_ACTION } from '@/features/anti-bot/actions'
import { useTurnstile } from '@/features/anti-bot/client/use-turnstile'
import { secondsUntil } from '@/features/booking/client/countdown'
import { bookingCheckout } from '@/features/booking/client/instance'
import { outcomeScreen } from '@/features/booking/flow/reducer'
import { flowStore } from '@/features/booking/flow/store'
import { checkGuest } from '@/features/booking/guest'
import { quoteChanges, type QuoteChanges } from '@/features/booking/quote-compare'
import { Link, useRouter } from '@/i18n/navigation'
import { directContacts } from '../../contact/DirectContact'
import { TurnstileField } from '../../TurnstileField'
import { Alert } from '../Alert'
import { useAddress } from './address'
import { BookingState, Support } from './BookingState'
import { BookingSummary, Validity } from './BookingSummary'
import { Comparison } from './Comparison'
import { ConsentBlock } from './ConsentBlock'
import { Outcome } from './Outcome'
import { Notes, Warning } from './parts'
import { ConcludedState, RefusedState, RefusedStep } from './Refused'
import { ReviewGuest } from './ReviewGuest'
import {
  BackLink,
  QuoteAlerts,
  refusedQuote,
  RenewButton,
  StatePage,
  StepPage,
  unavailableState,
  useCheckout,
  type Checkout,
  type CheckoutProps,
} from './shared'
import { useNoticeWait } from './use-notice-wait'

export type ReviewViewProps = CheckoutProps

export function ReviewView(props: ReviewViewProps) {
  const t = useTranslations('booking.checkout')
  const locale = useLocale()
  const router = useRouter()
  const checkout = useCheckout(props)
  const { flow, handoff, expired, loading, guestHref } = checkout
  const { notice } = flow
  const hint = useId()
  const verifyHint = useId()
  const challenge = useTurnstile({
    siteKey: checkout.turnstileSiteKey,
    action: CHALLENGE_ACTION.bookingSubmit,
    language: locale,
  })
  const wait = useNoticeWait(notice)

  const screen = outcomeScreen(flow)
  const refusal = notice?.kind === 'refused' ? notice.refusal : undefined
  const concluded =
    notice?.kind === 'new-quote'
      ? notice.reason
      : notice?.kind === 'stay-past'
        ? ('stay-past' as const)
        : undefined
  const closed = checkout.problem?.status === 'closed' || notice?.kind === 'closed'
  // Không bỏ qua bước thông tin khách: phải có báo giá và đã "Tiếp tục xem lại" với thông tin hợp lệ. Trang còn nhớ
  // lượt đang làm mà chưa đủ (đổi ngôn ngữ, sửa thông tin rồi đi tới) thì về bước đó. Lượt đặt đã có điều để nói
  // (đang gửi, kết quả, từ chối, đóng) thì ở lại.
  const reviewable = handoff !== undefined && flow.phase === 'review' && checkGuest(flow.guest).ok
  const back =
    !screen &&
    !refusal &&
    !(concluded && !handoff) &&
    !closed &&
    checkout.bookingEnabled &&
    (handoff ? !reviewable : checkout.remembered)
  useEffect(() => {
    if (back) router.replace(guestHref)
  }, [back, guestHref, router])
  useAddress(screen || back ? undefined : checkout.reviewHref)

  if (screen) return <Outcome checkout={checkout} screen={screen} />
  if (back) {
    return (
      <StatePage rooms={checkout.roomsHref}>
        <h1 className="text-3xl">{t('pageTitle.booking')}</h1>
        <Link href={guestHref} className={buttonClass({ size: 'lg' }, 'mt-4')}>
          {t('actions.backToEdit')}
        </Link>
      </StatePage>
    )
  }
  if (!closed && refusal) {
    const quote = refusedQuote(checkout)
    return quote ? (
      <RefusedStep checkout={checkout} refusal={refusal} quote={quote} />
    ) : (
      <RefusedState checkout={checkout} refusal={refusal} />
    )
  }
  if (!closed && concluded && !handoff) {
    return <ConcludedState checkout={checkout} reason={concluded} />
  }
  const state = unavailableState(checkout)
  if (state || !handoff) return state

  const { quote } = handoff
  const instant = quote.bookingMode === 'INSTANT'
  const changes =
    checkout.replaced && checkout.changed && !expired
      ? quoteChanges(checkout.replaced, quote)
      : undefined
  const accepted = flow.consent && !expired
  const { token } = challenge
  const ready =
    accepted && token !== undefined && !loading && wait === 0 && notice?.kind !== 'previous-booked'
  const Icon = instant ? Zap : Send

  const send = () => {
    // Đồng hồ hiển thị cập nhật mỗi giây; bấm đúng lúc hết hạn vẫn không được tính. Bấm lặp không làm gì.
    if (ready && secondsUntil(handoff.expires) > 0) void bookingCheckout.submit(locale, token)
  }

  const edit = (className: string) => (
    <BackLink href={guestHref} label={t('actions.backToEdit')} className={className} />
  )
  const consent = expired ? null : (
    <ConsentBlock
      accepted={flow.consent}
      deposit={quote.deposit.required}
      changed={checkout.changed}
      originals={quote.originals}
      onChange={(next) => flowStore.dispatch({ type: 'consent/changed', accepted: next })}
    />
  )

  return (
    <StepPage
      title={t(expired || changes ? 'pageTitle.booking' : 'pageTitle.review')}
      step="review"
      rooms={checkout.roomsHref}
    >
      <div className="mt-5 grid gap-5 xl:grid-cols-2 xl:items-start xl:gap-6">
        {/* Một cột mà báo giá đã đổi: phần đã đổi đứng trước thông tin khách. */}
        <div className={changes ? 'min-w-0 max-xl:order-2' : 'min-w-0'}>
          <ReviewGuest
            guest={flow.guest}
            mode={quote.bookingMode}
            editHref={guestHref}
            notice={!expired}
          />
          <div className="mt-4 max-xl:hidden">{edit('')}</div>
        </div>
        <div className="min-w-0 space-y-3">
          {changes && checkout.replaced ? (
            <>
              <ChangedAlert changes={changes} />
              <Comparison previous={checkout.replaced} current={quote} changes={changes} />
              <Notes title={t('review.importantTitle')} items={[t('changes.unchanged')]} />
              <Validity seconds={checkout.seconds} titled />
              {consent}
            </>
          ) : (
            <>
              <QuoteAlerts checkout={checkout} onRenew={checkout.requestQuote} />
              <BookingSummary
                variant="review"
                handoff={handoff}
                facts={flow.facts}
                seconds={checkout.seconds}
              >
                {consent}
              </BookingSummary>
            </>
          )}
          <SubmitNotice
            checkout={checkout}
            wait={wait}
            onRetry={send}
            expired={expired}
            verified={token !== undefined}
          />
          {expired ? null : (
            <TurnstileField
              challenge={challenge}
              statusId={verifyHint}
              contacts={directContacts(checkout.support.contact)}
            />
          )}
          <div className="flex flex-col gap-3 md:flex-row">
            {expired && !checkout.problem ? (
              <div className="min-w-0 md:flex-1">
                <RenewButton checkout={checkout} onRenew={checkout.requestQuote} />
              </div>
            ) : null}
            <button
              type="button"
              disabled={!ready}
              aria-describedby={
                expired
                  ? undefined
                  : !flow.consent
                    ? hint
                    : token === undefined
                      ? verifyHint
                      : undefined
              }
              onClick={send}
              className={buttonClass({ size: 'lg' }, 'w-full md:flex-1')}
            >
              <Icon aria-hidden className="size-5" />
              {t(instant ? 'actions.submitInstant' : 'actions.submitRequest')}
            </button>
          </div>
          {!expired && !flow.consent ? (
            <p id={hint} className="text-center text-sm text-muted">
              {t('review.consentRequired')}
            </p>
          ) : null}
          {edit('xl:hidden')}
        </div>
      </div>
    </StepPage>
  )
}

const CHANGE_TITLES = {
  price: 'changes.titlePrice',
  mode: 'changes.titleMode',
  cancellation: 'changes.titleCancellation',
  deposit: 'changes.titleDeposit',
} as const

/** S8: nêu đúng phần đã đổi, cùng kiểu cảnh báo với lúc vừa bị từ chối. */
function ChangedAlert({ changes }: { changes: QuoteChanges }) {
  const t = useTranslations('booking.checkout')
  const kinds = (Object.keys(CHANGE_TITLES) as (keyof QuoteChanges)[]).filter((key) => changes[key])
  const only = kinds.length === 1 ? kinds[0] : undefined
  return (
    <Warning title={t(only ? CHANGE_TITLES[only] : 'changes.titleMany')}>
      <p className="mt-1">{t('changes.description')}</p>
    </Warning>
  )
}

/** Lượt gửi dừng trước khi để lại gì (S11) hoặc cần khách quyết (đã vừa đặt, lượt bị thay). Không tự gửi lại. */
function SubmitNotice({
  checkout,
  wait,
  expired,
  verified,
  onRetry,
}: {
  checkout: Checkout
  wait: number
  expired: boolean
  /** Đã có token xác minh cho lần gửi tiếp theo. */
  verified: boolean
  onRetry: () => void
}) {
  const t = useTranslations('booking.checkout')
  const locale = useLocale()
  const { notice, consent } = checkout.flow
  switch (notice?.kind) {
    case 'limited':
    case 'unavailable': {
      const limited = notice.kind === 'limited'
      return (
        <BookingState
          level={2}
          announce
          icon={limited ? Hourglass : CloudOff}
          badge={t(limited ? 'states.limited.badge' : 'states.outage.badge')}
          title={t(limited ? 'states.limited.title' : 'states.outage.title')}
          description={t(limited ? 'states.limited.description' : 'states.outage.description')}
          note={t('states.outage.dataKept')}
          actions={
            <>
              <Button
                size="lg"
                disabled={wait > 0 || expired || !consent || !verified}
                onClick={onRetry}
              >
                {wait > 0 ? t('actions.retryAfter', { seconds: wait }) : t('actions.retry')}
              </Button>
              <Link href="/" className={buttonClass({ variant: 'secondary', size: 'lg' })}>
                {t('actions.home')}
              </Link>
            </>
          }
          support={checkout.support}
        />
      )
    }
    case 'previous-booked':
      return (
        <Alert tone="info" title={t('notices.previousBooked')} announce size="base">
          <div className="mt-2 flex flex-wrap gap-3">
            <Button onClick={() => void bookingCheckout.showBooked(locale)}>
              {t('actions.viewResult')}
            </Button>
            <Button
              variant="secondary"
              onClick={() => flowStore.dispatch({ type: 'previous/acknowledged' })}
            >
              {t('actions.bookAnother')}
            </Button>
          </div>
        </Alert>
      )
    case 'superseded':
      return <Alert tone="info" title={t('notices.superseded')} announce size="base" />
    case 'challenge':
      return (
        <>
          <Alert
            tone="error"
            title={t(`notices.challenge.${notice.reason}.title`)}
            announce
            size="base"
          >
            <p>{t(`notices.challenge.${notice.reason}.description`)}</p>
          </Alert>
          {notice.reason === 'unavailable' ? <Support {...checkout.support} flush /> : null}
        </>
      )
    default:
      return null
  }
}
