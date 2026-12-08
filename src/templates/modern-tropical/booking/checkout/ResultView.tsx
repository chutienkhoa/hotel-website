'use client'

// Trang `/booking/result` (Cổng 5: S5, S6, S10, S11). Kết quả chỉ đến từ câu trả lời của server: trang còn nhớ thì
// hiện tại chỗ, vừa tải thì hỏi lại lượt đặt trong cookie. Không đọc gì từ URL.

import { CloudOff, Hourglass, Inbox } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useRef } from 'react'
import { Button, buttonClass } from '@/components/ui/Button'
import { bookingCheckout } from '@/features/booking/client/instance'
import { outcomeScreen } from '@/features/booking/flow/reducer'
import { Link, useRouter } from '@/i18n/navigation'
import { BookingState } from './BookingState'
import { Outcome } from './Outcome'
import { Processing } from './Processing'
import { ConcludedState, RefusedState } from './Refused'
import { refusedQuote, StatePage, useCheckout, type Checkout, type CheckoutProps } from './shared'
import { useNoticeWait } from './use-notice-wait'

export type ResultViewProps = Omit<CheckoutProps, 'criteria'>

export function ResultView(props: ResultViewProps) {
  const checkout = useCheckout(props)
  const router = useRouter()
  const locale = useLocale()
  const t = useTranslations('booking.checkout')
  const { flow, handoff, reviewHref, guestHref } = checkout
  const { notice } = flow
  const screen = outcomeScreen(flow)
  const refusal = notice?.kind === 'refused' ? notice.refusal : undefined
  // Còn đủ dữ liệu cho S8, S9, hoặc đang làm dở một lượt đặt với báo giá: về đúng bước đó.
  const redirect = screen
    ? undefined
    : refusedQuote(checkout)
      ? reviewHref
      : handoff
        ? flow.phase === 'review'
          ? reviewHref
          : guestHref
        : undefined
  useEffect(() => {
    if (redirect) router.replace(redirect)
  }, [redirect, router])

  // Mở trang mà bộ nhớ không còn gì: hỏi server một lượt (rồi tự hỏi thêm khi chưa rõ, không tự gửi lại).
  const ask =
    !screen && !redirect && flow.phase === 'editing' && (!notice || notice.kind === 'no-booking')
  const asked = useRef(false)
  useEffect(() => {
    if (!ask || asked.current) return
    asked.current = true
    void bookingCheckout.resume(locale)
  }, [ask, locale])

  if (screen) return <Outcome checkout={checkout} screen={screen} />
  if (redirect) {
    return (
      <StatePage rooms={checkout.roomsHref}>
        <h1 className="text-3xl">{t('pageTitle.result')}</h1>
        <Link href={redirect} className={buttonClass({ size: 'lg' }, 'mt-4')}>
          {t('actions.backToEdit')}
        </Link>
      </StatePage>
    )
  }
  if (refusal) return <RefusedState checkout={checkout} refusal={refusal} />
  if (notice?.kind === 'new-quote') {
    return <ConcludedState checkout={checkout} reason={notice.reason} />
  }
  if (notice?.kind === 'stay-past') {
    return <ConcludedState checkout={checkout} reason="stay-past" />
  }
  if (notice?.kind === 'limited' || notice?.kind === 'unavailable') {
    return <CheckFailed checkout={checkout} />
  }
  if (notice) return <NoResult checkout={checkout} />
  return <Processing checkout={checkout} checking />
}

/** Không hỏi được: quá giới hạn (đếm giây rồi mới cho thử lại) hoặc gián đoạn. Không tự hỏi lại. */
function CheckFailed({ checkout }: { checkout: Checkout }) {
  const t = useTranslations('booking.checkout')
  const locale = useLocale()
  const { notice } = checkout.flow
  const wait = useNoticeWait(notice)
  const limited = notice?.kind === 'limited'
  return (
    <StatePage rooms={checkout.roomsHref}>
      <BookingState
        announce
        icon={limited ? Hourglass : CloudOff}
        badge={t(limited ? 'states.limited.badge' : 'states.outage.badge')}
        title={t(limited ? 'states.limited.title' : 'states.outage.title')}
        description={t(limited ? 'states.limited.description' : 'states.outage.description')}
        note={t('states.outage.resultNote')}
        actions={
          <>
            <Button
              size="lg"
              disabled={wait > 0}
              onClick={() => void bookingCheckout.resume(locale)}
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
    </StatePage>
  )
}

function NoResult({ checkout }: { checkout: Checkout }) {
  const t = useTranslations('booking.checkout')
  return (
    <StatePage rooms={checkout.roomsHref}>
      <BookingState
        announce
        icon={Inbox}
        badge={t('states.noResult.badge')}
        title={t('states.noResult.title')}
        description={t('states.noResult.description')}
        actions={
          <Link href="/" className={buttonClass({ size: 'lg' })}>
            {t('actions.home')}
          </Link>
        }
        support={checkout.support}
      />
    </StatePage>
  )
}
