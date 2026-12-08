'use client'

// PMS từ chối xác định: KHÔNG có đặt phòng (Cổng 5: S8 giá và điều kiện đã đổi, S9 không đặt được, S7 báo giá
// không còn dùng được). Chỉ nêu đúng lý do và giá trị PMS trả; website không tính chênh lệch, không chọn phòng thay,
// không tự lấy báo giá mới (G5-Q8) và không tự gửi lại.

import { ArrowLeft, BedDouble, CircleAlert, FileClock, RefreshCw } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { buttonClass, Button } from '@/components/ui/Button'
import type { RefusalView } from '@/features/booking/checkout-model'
import type { BookingHandoff } from '@/features/booking/handoff'
import { Link } from '@/i18n/navigation'
import { HotelLink } from '../HotelLink'
import { BookingState, Support } from './BookingState'
import { RoomLines, StayFacts } from './BookingSummary'
import { Notes, PANEL, PANEL_TITLE, Warning } from './parts'
import { ReviewGuest } from './ReviewGuest'
import { BackLink, QuoteAlerts, StatePage, StepPage, type Checkout } from './shared'

type Reason = RefusalView['reason']

/** S8: giá hoặc điều kiện đã đổi, cần xem lại và đồng ý lại. */
const CHANGED = {
  'price-changed': 'changes.titlePrice',
  'mode-changed': 'changes.titleMode',
  // Mã này của PMS còn dùng cho điều khoản và quyền riêng tư, không riêng chính sách hủy.
  'policy-changed': 'changes.titlePolicy',
  'deposit-changed': 'changes.titleDeposit',
} as const
/** S7: báo giá không còn dùng được. */
const STALE = {
  'quote-expired': 'expired.title',
  'quote-invalid': 'refused.quoteInvalid',
} as const
/** S9: không đặt được theo lựa chọn này. */
const UNBOOKABLE = {
  'sold-out': 'unavailable.titleSoldOut',
  'not-published': 'unavailable.titleNotPublished',
  capacity: 'unavailable.titleCapacity',
  'stay-rule': 'unavailable.titleStayRule',
  other: 'unavailable.titleOther',
} as const

const isChanged = (reason: Reason): reason is keyof typeof CHANGED => Object.hasOwn(CHANGED, reason)
const isStale = (reason: Reason): reason is keyof typeof STALE => Object.hasOwn(STALE, reason)

/** Đúng một câu về lý do PMS trả. `quote`: để nêu tên loại phòng, khi trang còn nhớ. */
function useReasonText(refusal: RefusalView, quote: BookingHandoff | undefined): string {
  const t = useTranslations('booking.checkout.refused')
  const booking = useTranslations('booking')
  switch (refusal.reason) {
    case 'quote-expired':
      return t('quoteExpired')
    case 'quote-invalid':
      return t('quoteInvalid')
    case 'price-changed':
      return refusal.newTotal
        ? t('priceChangedTotal', { total: refusal.newTotal })
        : t('priceChanged')
    case 'mode-changed':
      return t('modeChanged')
    case 'policy-changed':
      return t('policyChanged')
    case 'deposit-changed':
      return t('depositChanged')
    case 'sold-out': {
      const room = quote?.quote.lines.find((line) => line.slug === refusal.slug)?.name
      return room ? t('soldOutRoom', { room }) : t('soldOut')
    }
    case 'not-published':
      return t('notPublished')
    case 'capacity':
      return t('capacity')
    case 'stay-rule': {
      const rule = (
        {
          MIN_STAY: 'minStay',
          MAX_STAY: 'maxStay',
          MIN_LEAD_TIME: 'minLeadTime',
          MAX_ROOMS: 'maxRooms',
        } as const
      )[refusal.rule]
      return booking(`problems.${rule}`, { limit: refusal.limit })
    }
    case 'other':
      return t('other')
  }
}

function useTitle(reason: Reason): string {
  const t = useTranslations('booking.checkout')
  if (isChanged(reason)) return t(CHANGED[reason])
  if (isStale(reason)) return t(STALE[reason])
  return t(UNBOOKABLE[reason])
}

/** Thông tin của báo giá vừa bị từ chối, cạnh giá trị mới PMS nêu (nếu có). */
function PreviousTerms({ refusal, quote }: { refusal: RefusalView; quote: BookingHandoff }) {
  const t = useTranslations('booking.checkout')
  const modes = useTranslations('booking.results')
  const mode = (value: BookingHandoff['bookingMode']) =>
    modes(value === 'INSTANT' ? 'modeInstant' : 'modeRequest')
  const rows: [string, string][] = [[t('summary.previousTotal'), quote.quote.total]]
  if (refusal.reason === 'price-changed' && refusal.newTotal) {
    rows.push([t('changes.newTotal'), refusal.newTotal])
  }
  if (refusal.reason === 'mode-changed') {
    rows.push([t('changes.previousMode'), mode(quote.bookingMode)])
    if (refusal.mode) rows.push([t('changes.currentMode'), mode(refusal.mode)])
  }
  return (
    <dl className={`${PANEL} space-y-2`}>
      {rows.map(([label, value]) => (
        <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-4">
          <dt className="text-muted">{label}</dt>
          <dd className="text-lg font-semibold break-all">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** S9: kỳ nghỉ đã chọn, không tổng tiền. */
function SelectedRooms({ checkout, quote }: { checkout: Checkout; quote: BookingHandoff }) {
  const t = useTranslations('booking.checkout.summary')
  return (
    <section className={`${PANEL} text-base leading-normal`}>
      <h2 className={PANEL_TITLE}>{t('selectedTitle')}</h2>
      <RoomLines handoff={quote} facts={checkout.flow.facts} compact />
      <StayFacts stay={quote.stay} review />
    </section>
  )
}

/**
 * Trang còn nhớ báo giá đã gửi và thông tin khách: bố cục hai cột của S8, S9. `onRenew` lấy báo giá mới theo thao
 * tác của khách.
 */
export function RefusedStep({
  checkout,
  refusal,
  quote,
}: {
  checkout: Checkout
  refusal: RefusalView
  quote: BookingHandoff
}) {
  const t = useTranslations('booking.checkout')
  const title = useTitle(refusal.reason)
  const reason = useReasonText(refusal, quote)
  const { flow, loading, wait, problem } = checkout
  const unbookable = !isChanged(refusal.reason) && !isStale(refusal.reason)
  const back = (className: string) => (
    <BackLink href={checkout.guestHref} label={t('actions.backToEdit')} className={className} />
  )

  return (
    <StepPage title={t('pageTitle.booking')} step="review" rooms={checkout.roomsHref}>
      <div className="mt-5 grid gap-5 xl:grid-cols-2 xl:items-start xl:gap-6">
        <div className="min-w-0 max-xl:order-2">
          {/* S9: không còn báo giá nên không có lối chỉnh sửa (G5-Q11). */}
          <ReviewGuest
            guest={flow.guest}
            mode={quote.bookingMode}
            editHref={unbookable ? undefined : checkout.guestHref}
            notice={false}
          />
          {unbookable ? null : <div className="mt-4 max-xl:hidden">{back('')}</div>}
        </div>
        <div className="min-w-0 space-y-3">
          <Warning title={title}>
            <p className="mt-1">{reason}</p>
            {isChanged(refusal.reason) ? <p className="mt-1">{t('changes.description')}</p> : null}
            <p className="mt-1 font-semibold">{t('refused.nothingBooked')}</p>
          </Warning>
          {unbookable ? (
            <>
              <SelectedRooms checkout={checkout} quote={quote} />
              <Notes
                title={t('unavailable.suggestionTitle')}
                items={[t('unavailable.suggestion')]}
              />
              <Support {...checkout.support} flush />
              <Link href={checkout.roomsHref} className={buttonClass({ size: 'lg' }, 'w-full')}>
                <ArrowLeft aria-hidden className="size-5" />
                {t('actions.backToRooms')}
              </Link>
            </>
          ) : (
            <>
              <PreviousTerms refusal={refusal} quote={quote} />
              <QuoteAlerts checkout={checkout} onRenew={checkout.requestQuote} />
              {problem ? null : (
                <Button
                  size="lg"
                  className="w-full"
                  busy={loading}
                  disabled={wait > 0}
                  onClick={checkout.requestQuote}
                >
                  <RefreshCw aria-hidden className="size-5" />
                  {wait > 0
                    ? t('actions.retryAfter', { seconds: wait })
                    : t(isChanged(refusal.reason) ? 'actions.newTerms' : 'actions.newQuote')}
                </Button>
              )}
              {back('xl:hidden')}
            </>
          )}
        </div>
      </div>
    </StepPage>
  )
}

/** Sau khi tải lại: không còn báo giá hay thông tin khách, chỉ còn lý do của PMS. */
export function RefusedState({ checkout, refusal }: { checkout: Checkout; refusal: RefusalView }) {
  const t = useTranslations('booking.checkout')
  const title = useTitle(refusal.reason)
  const reason = useReasonText(refusal, undefined)
  return (
    <StatePage rooms={checkout.roomsHref}>
      <BookingState
        announce
        icon={
          isStale(refusal.reason) ? FileClock : isChanged(refusal.reason) ? CircleAlert : BedDouble
        }
        badge={t('refused.badge')}
        title={title}
        description={reason}
        note={t('refused.nothingBooked')}
        actions={
          <>
            <Link href={checkout.roomsHref} className={buttonClass({ size: 'lg' })}>
              {t('actions.selectRooms')}
            </Link>
            <HotelLink
              contact={checkout.link}
              className={buttonClass({ variant: 'secondary', size: 'lg' })}
            >
              {t('actions.contact')}
            </HotelLink>
          </>
        }
        support={checkout.support}
      />
    </StatePage>
  )
}

type Concluded = 'expired' | 'used' | 'not-booked' | 'stay-past'

/** Lượt đặt khép lại mà không có đặt phòng: cần báo giá mới (S10 "kết luận không đặt được"). */
export function ConcludedState({ checkout, reason }: { checkout: Checkout; reason: Concluded }) {
  const t = useTranslations('booking.checkout')
  const past = reason === 'stay-past'
  const { target, bookingEnabled, loading, wait, problem } = checkout
  const text = (
    {
      expired: ['expired.title', 'notices.newQuoteExpired'],
      used: ['concluded.usedTitle', 'notices.newQuoteUsed'],
      'not-booked': ['concluded.notBookedTitle', 'notices.notBooked'],
      'stay-past': ['concluded.stayPastTitle', 'notices.stayPast'],
    } as const
  )[reason]
  const renew = !past && target !== undefined && bookingEnabled
  return (
    <StatePage rooms={checkout.roomsHref}>
      <div className="space-y-3">
        <BookingState
          announce
          icon={FileClock}
          badge={t('refused.badge')}
          title={t(text[0])}
          description={t(text[1])}
          actions={
            <>
              {renew && !problem ? (
                <Button
                  size="lg"
                  busy={loading}
                  disabled={wait > 0}
                  onClick={checkout.requestQuote}
                >
                  <RefreshCw aria-hidden className="size-5" />
                  {wait > 0 ? t('actions.retryAfter', { seconds: wait }) : t('actions.newQuote')}
                </Button>
              ) : (
                <Link href={checkout.roomsHref} className={buttonClass({ size: 'lg' })}>
                  {t(past ? 'actions.backToRooms' : 'actions.selectRooms')}
                </Link>
              )}
              <HotelLink
                contact={checkout.link}
                className={buttonClass({ variant: 'secondary', size: 'lg' })}
              >
                {t('actions.contact')}
              </HotelLink>
            </>
          }
          support={checkout.support}
        />
        {/* Lượt lấy báo giá mới không thành. */}
        <div className="mx-auto w-full max-w-2xl">
          <QuoteAlerts checkout={checkout} onRenew={checkout.requestQuote} />
        </div>
      </div>
    </StatePage>
  )
}
