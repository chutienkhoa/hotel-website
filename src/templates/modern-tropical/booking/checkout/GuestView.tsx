'use client'

// Trang thông tin khách `/booking` (Cổng 5: S2, S7 tại S2, các trạng thái S11). Không gửi đặt phòng; lượt đặt đang
// gửi, chưa rõ hoặc đã xong thì hiện đúng màn đó thay biểu mẫu.
// Báo giá, thông tin khách và máy trạng thái ở bộ nhớ trang (FE-07/02); tải lại thì bắt đầu từ chọn phòng.

import { ArrowRight } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, type MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import { buttonClass } from '@/components/ui/Button'
import { outcomeScreen } from '@/features/booking/flow/reducer'
import { flowStore } from '@/features/booking/flow/store'
import { GUEST_FIELDS } from '@/features/booking/guest'
import type { RoomDescriptions, RoomFacts } from '@/features/booking/view-model'
import { usePathname, useRouter } from '@/i18n/navigation'
import { Alert } from '../Alert'
import { RESULT_PATH, useAddress } from './address'
import { BookingSummary } from './BookingSummary'
import { GUEST_FORM_ID, guestFieldId, GuestForm } from './GuestForm'
import { Outcome } from './Outcome'
import {
  BackLink,
  QuoteAlerts,
  RenewButton,
  StepPage,
  unavailableState,
  useCheckout,
  type CheckoutProps,
} from './shared'

export type GuestViewProps = CheckoutProps & {
  /** Mô tả phòng theo ngôn ngữ trang, cho phòng trên URL: dùng khi bộ nhớ trang không còn mô tả (đổi ngôn ngữ). */
  descriptions?: RoomDescriptions
}

/**
 * Lỗi hiện lúc rời ô đẩy các nút bên dưới xuống giữa lúc đang bấm, làm trượt lượt bấm. Bấm vào vùng nút thì giữ
 * nguyên focus; "Tiếp tục" tự kiểm cả biểu mẫu.
 */
const keepFocus = (event: MouseEvent) => event.preventDefault()

function withDescriptions(
  facts: Record<string, RoomFacts>,
  descriptions: RoomDescriptions = {},
): Record<string, RoomFacts> {
  return Object.fromEntries(
    Object.entries(facts).map(([slug, room]) => [
      slug,
      room.description ? room : { ...room, ...descriptions[slug] },
    ]),
  )
}

export function GuestView({ descriptions, ...props }: GuestViewProps) {
  const t = useTranslations('booking.checkout')
  const router = useRouter()
  const pathname = usePathname()
  const checkout = useCheckout(props)
  const { flow, handoff, expired, loading, reviewHref } = checkout
  const screen = outcomeScreen(flow)
  const notice = flow.notice?.kind
  // Lượt gửi bị từ chối trong lúc khách đứng ở trang này: S8, S9 thuộc bước xem lại.
  const refused = notice === 'refused' && pathname === RESULT_PATH
  useEffect(() => {
    if (refused) router.replace(reviewHref)
  }, [refused, router, reviewHref])
  useAddress(screen || refused ? undefined : checkout.guestHref)

  // Vừa về từ lượt gửi báo lỗi ở ô nào đó: đưa khách tới ô sai đầu tiên.
  useEffect(() => {
    const { errors } = flowStore.get()
    const first = GUEST_FIELDS.find((field) => errors[field])
    if (first) document.getElementById(guestFieldId(first))?.focus()
  }, [])

  if (screen) return <Outcome checkout={checkout} screen={screen} />
  const state = unavailableState(checkout)
  if (state) return state

  const renew = () => {
    // Đang ở bước nhập: báo giá mới đòi khách bấm "Tiếp tục xem lại" lần nữa.
    flowStore.dispatch({ type: 'review/left' })
    checkout.requestQuote()
  }

  const submit = () => {
    if (!handoff || expired || loading) return
    flushSync(() => flowStore.dispatch({ type: 'guest/continued' }))
    const { errors, phase } = flowStore.get()
    const first = GUEST_FIELDS.find((field) => errors[field])
    if (first) document.getElementById(guestFieldId(first))?.focus()
    else if (phase === 'review') router.push(checkout.reviewHref)
  }

  const back = (className: string) => (
    <BackLink href={checkout.roomsHref} label={t('actions.backToRooms')} className={className} />
  )

  return (
    <StepPage title={t('pageTitle.booking')} step="guest" rooms={checkout.roomsHref}>
      <div className="mt-5 grid gap-5 xl:grid-cols-2 xl:items-start xl:gap-6">
        <div className="min-w-0">
          <GuestForm guest={flow.guest} errors={flow.errors} onSubmit={submit} />
          <div className="mt-4 max-xl:hidden" onMouseDown={keepFocus}>
            {back('')}
          </div>
        </div>
        {/* Dính khi biểu mẫu cao hơn; tóm tắt cao hơn thì cuộn cùng trang, nút tiếp tục không bị giấu trong khung. */}
        <div className="min-w-0 space-y-3 xl:sticky xl:top-4">
          {notice === 'stay-past' ? (
            <Alert tone="warning" title={t('notices.stayPast')} announce size="base" />
          ) : null}
          <QuoteAlerts checkout={checkout} onRenew={renew} />
          {handoff ? (
            <BookingSummary
              handoff={handoff}
              facts={withDescriptions(flow.facts, descriptions)}
              seconds={checkout.seconds}
            />
          ) : !checkout.problem ? (
            <section className="rounded-panel border border-border-soft bg-surface-card p-4 md:p-5">
              <h2 className="font-body text-xl font-semibold">{t('expired.needTitle')}</h2>
              <p className="mt-1">{t('expired.needDescription')}</p>
            </section>
          ) : null}
          <div
            className="flex flex-col gap-3 md:flex-row-reverse md:items-center md:justify-between xl:flex-col xl:items-stretch"
            onMouseDown={keepFocus}
          >
            <div className="flex w-full flex-col gap-3 md:max-w-md xl:max-w-none">
              <RenewButton checkout={checkout} onRenew={renew} />
              <button
                type="submit"
                form={GUEST_FORM_ID}
                disabled={!handoff || expired || loading}
                className={buttonClass({ size: 'lg' }, 'w-full')}
              >
                {t('actions.continue')}
                <ArrowRight aria-hidden className="size-5" />
              </button>
            </div>
            {back('xl:hidden')}
          </div>
        </div>
      </div>
    </StepPage>
  )
}
