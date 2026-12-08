'use client'

// Tóm tắt đặt phòng (Cổng 5: S2, S3). Mọi số tiền, chính sách và cọc lấy nguyên từ báo giá của PMS; website không
// tính. Dưới 1280 thu gọn được; hiệu lực của báo giá luôn nhìn thấy. Cỡ chữ (PO 2026-12-01): tiêu đề 22, tên phòng
// 18, nội dung 16, thông tin phụ 15, giãn dòng 1,5. Các mảnh (phòng, kỳ nghỉ, chính sách, cọc, hiệu lực) dùng lại ở
// S5, S6, S8, S9, S10.

import {
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  Coins,
  Moon,
  Scan,
  ShieldCheck,
  User,
  Zap,
} from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useId, useState, type ReactNode } from 'react'
import { ImageFrame } from '@/components/ui/ImageFrame'
import { classNames } from '@/components/ui/class-names'
import { formatDate, nightsBetween } from '@/features/booking/dates'
import type { StayCriteria } from '@/features/booking/criteria'
import type { BookingHandoff } from '@/features/booking/handoff'
import type { QuoteLine, QuoteView, RoomFacts } from '@/features/booking/view-model'
import { LegalFallbackNotice } from '@/features/localization/LegalFallbackNotice'
import { Link } from '@/i18n/navigation'
import { FROM_TABLET, useMediaQuery } from '../hooks'
import { NightlyRates, NightsTable } from '../NightlyRates'
import { MODE_BADGE, ROOM_TITLE, SECTION_TITLE } from '../summary-type'

const BOX = 'mt-3 flex gap-3 rounded-control border border-border-soft px-3 py-3'
const TERMS = 'mt-1 break-words whitespace-pre-line'

export function Deposit({ quote }: { quote: QuoteView }) {
  const t = useTranslations('booking.quote')
  const summary = useTranslations('booking.checkout.summary')
  const { deposit, bookingMode } = quote
  const request = bookingMode === 'REQUEST'
  return (
    <section className={classNames(BOX, deposit.required && 'bg-note-bg')}>
      <Coins aria-hidden className="mt-0.5 size-5 shrink-0" strokeWidth={1.6} />
      <div className="min-w-0">
        <h3 className={SECTION_TITLE}>{summary('deposit')}</h3>
        {request ? (
          <p className={TERMS}>{t('request')}</p>
        ) : (
          <>
            {deposit.required ? (
              <>
                {deposit.amount ? (
                  <p className="mt-1 font-semibold">
                    {summary('depositAmount', { amount: deposit.amount })}
                  </p>
                ) : null}
                <p className={TERMS}>{t('depositDue', { hours: deposit.deadlineHours })}</p>
              </>
            ) : null}
            {/* Không phải cọc thì luôn nói rõ; văn bản của khách sạn (nếu có) đứng sau. */}
            {!deposit.required && deposit.text !== t('noDeposit') ? (
              <p className="mt-1 font-semibold">{t('noDeposit')}</p>
            ) : null}
            {deposit.text ? (
              <>
                <LegalFallbackNotice lang={deposit.lang} />
                <p lang={deposit.lang} className={TERMS}>
                  {deposit.text}
                </p>
              </>
            ) : null}
            {deposit.required ? <p className={TERMS}>{t('transfer')}</p> : null}
          </>
        )}
      </div>
    </section>
  )
}

export function CancellationTerms({ quote }: { quote: QuoteView }) {
  const summary = useTranslations('booking.checkout.summary')
  return (
    <section className={BOX}>
      <ShieldCheck aria-hidden className="mt-0.5 size-5 shrink-0" strokeWidth={1.6} />
      <div className="min-w-0">
        <h3 className={SECTION_TITLE}>{summary('cancellation')}</h3>
        <LegalFallbackNotice lang={quote.cancellation.lang} />
        <p lang={quote.cancellation.lang} className={TERMS}>
          {quote.cancellation.text}
        </p>
        <Link
          href="/cancellation-policy"
          aria-label={`${summary('viewDetails')}: ${summary('cancellation')}`}
          className="inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4"
        >
          {summary('viewDetails')}
        </Link>
      </div>
    </section>
  )
}

export function RoomLines({
  handoff,
  facts,
  compact,
}: {
  handoff: BookingHandoff
  facts: Record<string, RoomFacts>
  /** Không mô tả, không giá từng đêm (bước Xem lại có khối "Chi tiết giá" riêng; các màn kết quả không cần). */
  compact: boolean
}) {
  const t = useTranslations('booking')
  const rooms = useTranslations('rooms')
  return (
    <ul>
      {handoff.quote.lines.map((line, index) => {
        const room = facts[line.slug]
        return (
          <li key={line.slug} className="border-t border-border-soft py-3 first:border-t-0">
            <div className="flex gap-3">
              {room?.image ? (
                <ImageFrame
                  src={room.image.src}
                  alt={line.name}
                  sizes="(min-width: 80rem) 160px, 112px"
                  className="h-20 w-28 shrink-0 rounded-image xl:h-26 xl:w-40"
                />
              ) : null}
              <div className="min-w-0">
                <h3 className={ROOM_TITLE}>
                  {t('selection.line', { room: line.name, quantity: line.quantity })}
                </h3>
                {room ? (
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px]">
                    <span className="flex items-center gap-1.5">
                      <User aria-hidden className="size-4" strokeWidth={1.6} />
                      {t('results.capacity', { count: room.capacity })}
                    </span>
                    {room.area ? (
                      <span className="flex items-center gap-1.5">
                        <Scan aria-hidden className="size-4" strokeWidth={1.6} />
                        {rooms('area', { area: room.area })}
                      </span>
                    ) : null}
                  </p>
                ) : null}
                {!compact && room?.description ? (
                  <p
                    lang={room.descriptionLang}
                    className="mt-1 line-clamp-2 text-[15px] break-words max-xl:hidden"
                  >
                    {room.description}
                  </p>
                ) : null}
              </div>
            </div>
            {compact ? null : (
              <NightlyRates
                nights={line.nights}
                name={line.name}
                note={t('quote.perRoom')}
                initiallyOpen={index === 0}
                large
              />
            )}
          </li>
        )
      })}
    </ul>
  )
}

/** "Chi tiết giá" của bước Xem lại (S3): mở sẵn, đủ từng đêm của từng loại phòng. */
function PriceDetails({ lines }: { lines: QuoteLine[] }) {
  const t = useTranslations('booking')
  const summary = useTranslations('booking.checkout.summary')
  const [open, setOpen] = useState(true)
  const id = useId()
  const Chevron = open ? ChevronUp : ChevronDown
  return (
    <section className="border-t border-border-soft py-1">
      <h3 className={SECTION_TITLE}>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
          className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 text-left"
        >
          {summary('priceDetails')}
          <Chevron aria-hidden className="size-5 shrink-0" />
        </button>
      </h3>
      <div id={id} hidden={!open} className="space-y-2 pb-2">
        {lines.map((line) => {
          const name = t('selection.line', { room: line.name, quantity: line.quantity })
          return (
            <div key={line.slug}>
              <p className="mb-1 text-[15px] break-words text-muted">
                {name} · {t('quote.perRoom')}
              </p>
              <NightsTable
                nights={line.nights}
                caption={`${t('results.nightly')}: ${line.name}`}
                large
              />
            </div>
          )
        })}
      </div>
    </section>
  )
}

/** Ngày nhận, ngày trả, số đêm, số khách. `review`: có icon và một hàng bốn cột ở desktop. */
export function StayFacts({ stay, review }: { stay: StayCriteria; review: boolean }) {
  const summary = useTranslations('booking.checkout.summary')
  const search = useTranslations('search')
  const locale = useLocale()
  const rows = [
    [Calendar, summary('checkIn'), formatDate(stay.checkIn, locale, 'full')],
    [Calendar, summary('checkOut'), formatDate(stay.checkOut, locale, 'full')],
    [
      Moon,
      summary('nights'),
      search('nights', { count: nightsBetween(stay.checkIn, stay.checkOut) }),
    ],
    [
      User,
      summary('guests'),
      search('guestsValue', { adults: stay.adults, children: stay.children }),
    ],
  ] as const
  return (
    <dl
      className={classNames(
        'grid grid-cols-2 gap-x-3 gap-y-2 border-t border-border-soft py-3',
        review && 'xl:grid-cols-4',
      )}
    >
      {rows.map(([Icon, label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="flex items-center gap-1.5 text-[15px] text-muted">
            {review ? <Icon aria-hidden className="size-4 shrink-0" strokeWidth={1.6} /> : null}
            {label}
          </dt>
          <dd className="font-semibold break-words">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Hiệu lực của báo giá; luôn nhìn thấy. `seconds` 0 là đã hết hạn. */
export function Validity({ seconds, titled }: { seconds: number; titled: boolean }) {
  const t = useTranslations('booking')
  const summary = useTranslations('booking.checkout.summary')
  return (
    <div
      aria-live="polite"
      className="mt-3 flex gap-2 rounded-control border border-border-soft px-3 py-2.5 text-base leading-normal"
    >
      <Clock aria-hidden className="mt-1 size-4 shrink-0" />
      <div className="min-w-0">
        {titled ? <h3 className={SECTION_TITLE}>{summary('validityTitle')}</h3> : null}
        <p>
          {seconds === 0
            ? t('quote.expired.title')
            : t.rich('quote.valid', {
                minutes: Math.max(1, Math.floor(seconds / 60)),
                b: (chunks) => <b>{chunks}</b>,
              })}
        </p>
      </div>
    </div>
  )
}

export function BookingSummary({
  handoff,
  facts,
  /** Số giây còn hiệu lực; 0 là đã hết hạn. */
  seconds,
  variant = 'guest',
  children,
}: {
  handoff: BookingHandoff
  facts: Record<string, RoomFacts>
  seconds: number
  /** `review`: bố cục S3, mở sẵn ở mọi khung. */
  variant?: 'guest' | 'review'
  /** Phần cuối khối, luôn nhìn thấy kể cả khi thu gọn (ô đồng ý). */
  children?: ReactNode
}) {
  const t = useTranslations('booking')
  const summary = useTranslations('booking.checkout.summary')
  const tablet = useMediaQuery(FROM_TABLET)
  const review = variant === 'review'
  // Chưa bấm: bước Xem lại mở sẵn; bước nhập mở ở tablet, thu gọn ở mobile. Từ 1280 luôn mở (CSS).
  const [chosen, setChosen] = useState<boolean>()
  const open = chosen ?? (review || tablet)
  const details = useId()
  const heading = useId()
  const { quote, stay } = handoff
  const expired = seconds === 0
  const instant = quote.bookingMode === 'INSTANT'
  const Chevron = open ? ChevronUp : ChevronDown
  const totalLabel = summary(expired ? 'previousTotal' : 'total')
  const badge = (
    <p
      className={classNames(
        'inline-flex items-center gap-1.5',
        MODE_BADGE,
        !review && 'mt-2',
        instant ? 'bg-success-bg text-success-fg' : 'bg-warning-bg text-warning-fg',
      )}
    >
      {instant ? (
        <Zap aria-hidden className="size-3.5" />
      ) : (
        <Clock aria-hidden className="size-3.5" />
      )}
      {t(instant ? 'results.modeInstant' : 'results.modeRequest')}
    </p>
  )
  return (
    <section
      aria-labelledby={heading}
      className="rounded-panel border border-border-soft bg-surface-card p-4 text-base leading-normal md:p-5"
    >
      <div className="flex items-start justify-between gap-2">
        <div
          className={classNames(
            'min-w-0',
            review && 'flex flex-1 flex-wrap items-center justify-between gap-2',
          )}
        >
          <h2 id={heading} className="font-body text-[22px] font-semibold">
            {summary('title')}
          </h2>
          {badge}
        </div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={details}
          aria-label={summary(open ? 'collapse' : 'expand')}
          onClick={() => setChosen(!open)}
          className="-mt-1 -mr-2 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-control hover:bg-note-bg xl:hidden"
        >
          <Chevron aria-hidden className="size-5" />
        </button>
      </div>
      {open ? null : (
        <p className="mt-2 flex flex-wrap items-baseline justify-between gap-2 xl:hidden">
          <span>{totalLabel}</span>
          <b className="text-lg break-all text-primary">{quote.total}</b>
        </p>
      )}
      <div id={details} className={classNames('mt-3', !open && 'max-xl:hidden')}>
        <RoomLines handoff={handoff} facts={facts} compact={review} />
        <StayFacts stay={stay} review={review} />
        {review ? <PriceDetails lines={quote.lines} /> : null}
        <p
          className={classNames(
            'flex flex-wrap items-baseline justify-between gap-2 rounded-control px-3.5 py-2.5 font-semibold',
            expired ? 'bg-neutral-bg text-neutral-fg' : 'bg-note-bg text-primary',
          )}
        >
          <span>{totalLabel}</span>
          <b className="text-[22px] break-all">{quote.total}</b>
        </p>
        <CancellationTerms quote={quote} />
        <Deposit quote={quote} />
      </div>
      <Validity seconds={seconds} titled={review} />
      {children}
    </section>
  )
}
