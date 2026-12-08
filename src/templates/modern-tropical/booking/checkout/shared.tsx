'use client'

// Phần chung của các trang luồng đặt phòng: báo giá đang dùng, lấy báo giá mới theo thao tác (S7), đầu trang, các
// trạng thái không dùng được (S11) và thông báo về báo giá. Không gửi đặt phòng.

import { ArrowLeft, BedDouble, CloudOff, Hourglass, PauseCircle, RefreshCw } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { Button, buttonClass } from '@/components/ui/Button'
import { useSecondsLeft } from '@/features/booking/client/countdown'
import { useRequote } from '@/features/booking/client/use-requote'
import { searchQuery, type SelectionLine, type StayCriteria } from '@/features/booking/criteria'
import { useBookingFlow } from '@/features/booking/flow/store'
import { checkGuest } from '@/features/booking/guest'
import { isQuoteFor, type BookingHandoff } from '@/features/booking/handoff'
import { quoteDiffers } from '@/features/booking/quote-compare'
import type { Text } from '@/features/content/view-model'
import { contactLink, type SiteView } from '@/features/website-config/view-model'
import { Link } from '@/i18n/navigation'
import { CONTAINER } from '../../home/layout'
import { Alert } from '../Alert'
import { HotelLink } from '../HotelLink'
import { BookingState, type SupportInfo } from './BookingState'
import { BookingSteps, type BookingStep } from './BookingSteps'

export type CheckoutProps = {
  bookingEnabled: boolean
  /** Vắng ở trang kết quả khi cấu hình site không đọc được. */
  hotelName?: string
  contact: SiteView['contact']
  receptionHours?: Text
  /** Tiêu chí và phòng trên URL; vắng khi URL thiếu hoặc sai. */
  criteria?: { stay: StayCriteria; rooms: SelectionLine[] }
  /** Khóa công khai Turnstile (FE-09 M4); vắng khi website chưa cấu hình. */
  turnstileSiteKey?: string
}

const SECONDARY = buttonClass({ variant: 'secondary', size: 'lg' })

export function useCheckout({
  bookingEnabled,
  hotelName,
  contact,
  receptionHours,
  criteria,
  turnstileSiteKey,
}: CheckoutProps) {
  const locale = useLocale()
  const flow = useBookingFlow()
  const requote = useRequote(locale)

  // Báo giá của đúng ngôn ngữ này, và đúng tiêu chí trên URL nếu URL có.
  const quoted = flow.locale === locale ? flow.quote : undefined
  const handoff =
    quoted && (!criteria || isQuoteFor(quoted, criteria.stay, criteria.rooms)) ? quoted : undefined
  const seconds = useSecondsLeft(handoff?.expires)
  // Chưa có báo giá nhưng trang còn nhớ lượt đang làm (đổi ngôn ngữ): mời lấy báo giá mới.
  const target = handoff ?? criteria ?? flow.last
  const remembered =
    !handoff &&
    flow.last !== undefined &&
    (!criteria || isQuoteFor(flow.last, criteria.stay, criteria.rooms))
  // Báo giá vừa bị thay, cho cùng kỳ nghỉ và phòng.
  const replaced =
    handoff && flow.replaced && isQuoteFor(flow.replaced, handoff.stay, handoff.rooms)
      ? flow.replaced.quote
      : undefined
  const wait = useSecondsLeft(requote.state.phase === 'problem' ? requote.state.wait : undefined)
  const query = target ? `?${searchQuery(target.stay, target.rooms)}` : ''

  return {
    flow,
    handoff,
    seconds,
    expired: handoff !== undefined && seconds === 0,
    target,
    remembered,
    replaced,
    changed: handoff && replaced ? quoteDiffers(replaced, handoff.quote) : false,
    bookingEnabled,
    hotelName,
    turnstileSiteKey,
    problem: requote.state.phase === 'problem' ? requote.state.problem : undefined,
    loading: requote.state.phase === 'loading',
    wait,
    /** Lấy báo giá mới: chỉ theo thao tác của khách. */
    requestQuote: () => {
      if (target) void requote.request(target.stay, target.rooms)
    },
    link: contactLink(contact),
    support: { contact, hours: receptionHours } satisfies SupportInfo,
    roomsHref: `/rooms${query}`,
    guestHref: `/booking${query}`,
    reviewHref: `/booking/review${query}`,
  }
}

export type Checkout = ReturnType<typeof useCheckout>

function Crumbs({ rooms }: { rooms: string }) {
  const t = useTranslations('booking.checkout')
  const nav = useTranslations('shell.nav')
  return (
    <Breadcrumb
      items={[
        { label: nav('home'), href: '/' },
        { label: nav('rooms'), href: rooms },
        { label: t('breadcrumb') },
      ]}
    />
  )
}

/** Khung của các trạng thái đứng riêng (S11). */
export function StatePage({ rooms, children }: { rooms: string; children: ReactNode }) {
  return (
    <div className={`${CONTAINER} pt-4 pb-12`}>
      <Crumbs rooms={rooms} />
      <div className="mt-6">{children}</div>
    </div>
  )
}

/** Đường dẫn, tiêu đề và thanh bước; nội dung của bước đặt bên dưới. */
export function StepPage({
  title,
  step,
  rooms,
  children,
}: {
  title: string
  step: BookingStep
  rooms: string
  children: ReactNode
}) {
  return (
    <div className={`${CONTAINER} pt-4 pb-12`}>
      <Crumbs rooms={rooms} />
      <div className="mt-3 flex flex-col gap-4 xl:flex-row xl:items-center xl:gap-10">
        <h1 className="text-3xl md:text-4xl">{title}</h1>
        <div className="min-w-0 xl:max-w-[780px] xl:flex-1">
          <BookingSteps current={step} />
        </div>
      </div>
      {children}
    </div>
  )
}

export function BackLink({
  href,
  label,
  className,
}: {
  href: string
  label: string
  className?: string
}) {
  return (
    <Link
      href={href}
      className={`inline-flex min-h-11 items-center gap-2 font-semibold text-primary underline underline-offset-4 ${className ?? ''}`}
    >
      <ArrowLeft aria-hidden className="size-4" />
      {label}
    </Link>
  )
}

/**
 * Báo giá vừa bị PMS từ chối mà trang còn nhớ, cùng thông tin khách hợp lệ: đủ cho bố cục S8, S9. Vắng sau khi tải
 * lại hoặc đổi ngôn ngữ.
 */
export function refusedQuote({ flow, handoff, target }: Checkout): BookingHandoff | undefined {
  const quote = flow.replaced
  if (flow.notice?.kind !== 'refused' || handoff || !quote || !target) return undefined
  return isQuoteFor(quote, target.stay, target.rooms) && checkGuest(flow.guest).ok
    ? quote
    : undefined
}

/** Đóng đặt phòng, hoặc chưa có gì để đặt. `null`: trang dùng được. */
export function unavailableState(checkout: Checkout) {
  const { bookingEnabled, problem, flow, handoff, remembered, target } = checkout
  const closed = !bookingEnabled || problem?.status === 'closed' || flow.notice?.kind === 'closed'
  if (closed) return <Closed checkout={checkout} />
  if (!target || (!handoff && !remembered)) return <NoSelection checkout={checkout} />
  return null
}

function Closed({ checkout }: { checkout: Checkout }) {
  const t = useTranslations('booking.checkout')
  return (
    <StatePage rooms={checkout.roomsHref}>
      <BookingState
        icon={PauseCircle}
        badge={t('states.closed.badge')}
        title={t('states.closed.title')}
        description={t('states.closed.description')}
        announce={checkout.problem !== undefined || checkout.flow.notice?.kind === 'closed'}
        actions={
          <>
            <HotelLink contact={checkout.link} className={buttonClass({ size: 'lg' })}>
              {t('actions.contact')}
            </HotelLink>
            <Link href="/" className={SECONDARY}>
              {t('actions.home')}
            </Link>
          </>
        }
        support={checkout.support}
      />
    </StatePage>
  )
}

function NoSelection({ checkout }: { checkout: Checkout }) {
  const t = useTranslations('booking.checkout')
  return (
    <StatePage rooms={checkout.roomsHref}>
      <BookingState
        icon={BedDouble}
        badge={t('states.noSelection.badge')}
        title={t('states.noSelection.title')}
        description={t('states.noSelection.description')}
        actions={
          <Link href={checkout.roomsHref} className={buttonClass({ size: 'lg' })}>
            {t('actions.selectRooms')}
          </Link>
        }
        support={checkout.support}
      />
    </StatePage>
  )
}

/** Lượt lấy báo giá mới không thành. */
function Failure({ checkout, onRenew }: { checkout: Checkout; onRenew: () => void }) {
  const t = useTranslations('booking.checkout')
  const booking = useTranslations('booking')
  const { problem, wait, handoff } = checkout
  if (!problem || problem.status === 'closed') return null
  if (problem.status === 'limited') {
    return (
      <BookingState
        level={2}
        announce
        icon={Hourglass}
        badge={t('states.limited.badge')}
        title={t('states.limited.title')}
        description={t('states.limited.description')}
        actions={
          <Button size="lg" disabled={wait > 0} onClick={onRenew}>
            {wait > 0 ? t('actions.retryAfter', { seconds: wait }) : t('actions.retry')}
          </Button>
        }
      />
    )
  }
  if (problem.status === 'unavailable') {
    return (
      <BookingState
        level={2}
        announce
        icon={CloudOff}
        badge={t('states.outage.badge')}
        title={t('states.outage.title')}
        description={t('states.outage.description')}
        note={t('states.outage.dataKept')}
        actions={
          <>
            <Button size="lg" onClick={onRenew}>
              {t('actions.retry')}
            </Button>
            <Link href="/" className={SECONDARY}>
              {t('actions.home')}
            </Link>
          </>
        }
        support={checkout.support}
      />
    )
  }
  // Phòng, sức chứa, quy tắc lưu trú hoặc ngày không còn dùng được: chỉ nêu đúng lý do PMS trả.
  const reason = (() => {
    switch (problem.status) {
      case 'sold-out': {
        // Tên phòng lấy từ báo giá cũ đang hiện.
        const name = handoff?.quote.lines.find((line) => line.slug === problem.slug)?.name
        return name ? t('refused.soldOutRoom', { room: name }) : t('refused.soldOut')
      }
      case 'capacity':
        return t('refused.capacity')
      case 'stay-rule': {
        const rule = (
          {
            MIN_STAY: 'minStay',
            MAX_STAY: 'maxStay',
            MIN_LEAD_TIME: 'minLeadTime',
            MAX_ROOMS: 'maxRooms',
          } as const
        )[problem.rule]
        return booking(`problems.${rule}`, { limit: problem.limit })
      }
      case 'not-published':
        return t('refused.notPublished')
      case 'invalid':
        return problem.fields.checkIn === 'past' ? t('notices.stayPast') : t('refused.other')
    }
  })()
  return (
    <Alert tone="warning" title={reason} announce>
      <p>{t('unavailable.suggestion')}</p>
      <Link href={checkout.roomsHref} className={buttonClass({ size: 'lg' }, 'mt-2')}>
        {t('actions.backToRooms')}
      </Link>
    </Alert>
  )
}

/** Hết hạn (S7), báo giá mới thay báo giá cũ, và lượt lấy báo giá không thành. */
export function QuoteAlerts({ checkout, onRenew }: { checkout: Checkout; onRenew: () => void }) {
  const t = useTranslations('booking.checkout.expired')
  const { handoff, expired, problem, replaced, changed } = checkout
  return (
    <>
      {expired && !problem ? (
        <Alert tone="warning" title={t('title')} announce>
          <p>{t('description')}</p>
          <p>{t('note')}</p>
        </Alert>
      ) : null}
      {handoff && !expired && !problem && replaced ? (
        <Alert tone={changed ? 'warning' : 'info'} title={t('newTitle')} announce>
          <p>{t('oldTotal', { total: replaced.total })}</p>
          <p>{t('newTotal', { total: handoff.quote.total })}</p>
          {changed ? <p>{t('changed')}</p> : null}
        </Alert>
      ) : null}
      <Failure checkout={checkout} onRenew={onRenew} />
    </>
  )
}

/** Hiện khi cần báo giá mới và không có lỗi nào đang đưa ra lối khác. */
export function RenewButton({ checkout, onRenew }: { checkout: Checkout; onRenew: () => void }) {
  const t = useTranslations('booking.checkout.actions')
  const { handoff, expired, problem, loading, wait } = checkout
  if (problem || (handoff && !expired)) return null
  return (
    <Button size="lg" className="w-full" busy={loading} disabled={wait > 0} onClick={onRenew}>
      <RefreshCw aria-hidden className="size-5" />
      {wait > 0 ? t('retryAfter', { seconds: wait }) : t('newQuote')}
    </Button>
  )
}
