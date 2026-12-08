'use client'

// Phần dưới banner của trang kết quả (M02, S4–S6): thanh tìm, danh sách phòng, "Lựa chọn của bạn" và báo giá.
// Nghiệp vụ nằm ở `useBookingResults`; tệp này chỉ trình bày.

import { BedDouble, CloudOff, TriangleAlert } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Button, buttonClass } from '@/components/ui/Button'
import { classNames } from '@/components/ui/class-names'
import { useSecondsLeft } from '@/features/booking/client/countdown'
import { useBookingResults, type ResultsStart } from '@/features/booking/client/use-booking-results'
import { searchQuery } from '@/features/booking/criteria'
import { formatDate, nightsBetween } from '@/features/booking/dates'
import type { BookingMode, RoomExtras, SearchResult } from '@/features/booking/view-model'
import { BookingClosedNotice } from '@/features/website-config/BookingClosedNotice'
import { contactLink, type SiteView } from '@/features/website-config/view-model'
import { Link } from '@/i18n/navigation'
import { routing } from '@/i18n/routing'
import { BannerDock } from '../BannerDock'
import { CONTAINER } from '../home/layout'
import { localeHref } from '../navigation'
import { ContactHotelLink } from '../rooms/ContactHotelLink'
import { Alert } from './Alert'
import { BookingBar } from './BookingBar'
import { FROM_DESKTOP, FROM_TABLET, useMediaQuery } from './hooks'
import { QuoteSheet } from './QuoteSheet'
import { QuoteSummary } from './QuoteSummary'
import { ResultRow } from './ResultRow'
import { ResultsSkeleton, StateCard } from './ResultsStates'
import { SearchCard } from './SearchCard'
import { SearchForm } from './SearchForm'
import { SelectionPanel } from './SelectionPanel'

export type ResultsBodyProps = {
  start: ResultsStart
  extras: RoomExtras
  bookingMode: BookingMode
  contact: SiteView['contact']
}

export function ResultsBody({ start, extras, bookingMode, contact }: ResultsBodyProps) {
  const t = useTranslations('booking')
  const search = useTranslations('search')
  const states = useTranslations('states')
  const rooms = useTranslations('rooms')
  const locale = useLocale()
  const booking = useBookingResults(start, extras)
  const [sheet, setSheet] = useState(false)
  const wide = useMediaQuery(FROM_TABLET)
  const desktop = useMediaQuery(FROM_DESKTOP)
  const form = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLElement>(null)
  const sheetBody = useRef<HTMLDivElement>(null)

  const response = booking.shown?.response
  const result = response?.status === 'ok' ? response.result : undefined
  const { closed, quote, searching, selection } = booking
  const showPanel = !closed && result !== undefined && result.rooms.length > 0
  const wait = useSecondsLeft(booking.shown?.wait)
  const link = contactLink(contact)
  // Đặt tiếp được khi báo giá đang hiện có bản niêm phong; tiêu chí là tiêu chí của chính báo giá đó.
  const continueHref =
    !closed && quote.phase === 'ready' && quote.quote.token && booking.shown
      ? `/booking?${searchQuery(
          booking.shown.stay,
          quote.quote.lines.map(({ slug, quantity }) => ({ slug, quantity })),
        )}`
      : undefined
  const leaving = () => setSheet(false)

  // Nút vừa bấm biến mất khi panel đổi nội dung: giữ focus trong panel (hoặc tấm trượt).
  const phase = quote.phase
  const previous = useRef(phase)
  useEffect(() => {
    const changed = previous.current !== phase
    previous.current = phase
    if (!changed || document.activeElement !== document.body) return
    ;(sheetBody.current ?? panel.current)?.focus({ preventScroll: true })
  }, [phase])

  /** Đóng tấm trượt và trả focus về nút trên thanh dính đáy. */
  const closeSheet = () => {
    if (!sheet) return
    flushSync(() => setSheet(false))
    document
      .querySelector<HTMLButtonElement>('[data-booking-bar] button')
      ?.focus({ preventScroll: true })
  }

  const changeDates = () => {
    closeSheet()
    requestAnimationFrame(() => {
      const button = form.current?.querySelector<HTMLButtonElement>(
        'button[aria-haspopup="dialog"]',
      )
      button?.scrollIntoView({ block: 'center' })
      button?.focus({ preventScroll: true })
      button?.click()
    })
  }

  const showQuote = () => {
    if (window.matchMedia(FROM_TABLET).matches) {
      panel.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
      panel.current?.focus({ preventScroll: true })
    } else setSheet(true)
  }
  const askQuote = () => {
    void booking.getQuote()
    showQuote()
  }

  // Cột trái từ 1280: khối báo giá ghim tổng tiền và nút chính, chỉ phần chi tiết cuộn.
  const pinned = desktop && quote.phase === 'ready'

  const content = (rows: SearchResult, pin = false) =>
    quote.phase === 'ready' ? (
      <QuoteSummary
        key={quote.quote.quoteId}
        pinned={pin}
        quote={quote.quote}
        expires={quote.expires}
        priceUpdated={booking.priceUpdated}
        contact={link}
        continueHref={continueHref}
        onContinue={leaving}
        onRenew={() => void booking.getQuote()}
        onChangeSelection={() => {
          booking.clearQuote()
          closeSheet()
        }}
      />
    ) : (
      <SelectionPanel
        booking={booking}
        rooms={rows.rooms}
        onQuote={() => void booking.getQuote()}
        onChangeDates={changeDates}
      />
    )

  const list = () => {
    if (searching) return <ResultsSkeleton label={search('searching')} />
    if (response && response.status !== 'ok') {
      return response.status === 'limited' ? (
        <StateCard
          icon={TriangleAlert}
          title={t('limited.title')}
          description={wait > 0 ? t('limited.description', { seconds: wait }) : t('limited.ready')}
          actions={
            <Button size="lg" disabled={wait > 0} onClick={booking.retrySearch}>
              {wait > 0 ? t('limited.retry', { seconds: wait }) : states('retry')}
            </Button>
          }
        />
      ) : (
        <StateCard
          icon={CloudOff}
          title={states('unavailable.title')}
          description={t('results.unavailable.description')}
          actions={
            <Button size="lg" onClick={booking.retrySearch}>
              {states('retry')}
            </Button>
          }
        />
      )
    }
    if (!result) return null
    if (result.rooms.length === 0) {
      return (
        <StateCard
          icon={BedDouble}
          title={t('results.empty.title')}
          description={t('results.empty.description')}
          actions={
            <>
              <Button onClick={changeDates}>{t('results.changeDates')}</Button>
              <ContactHotelLink contact={link} className={buttonClass({ variant: 'secondary' })} />
            </>
          }
        />
      )
    }
    const { stay } = result
    const summary = t('results.summary', {
      nights: search('nights', { count: nightsBetween(stay.checkIn, stay.checkOut) }),
      from: formatDate(stay.checkIn, locale, 'dayMonth'),
      to: formatDate(stay.checkOut, locale, 'dayMonth'),
      guests: search('guestsValue', { adults: stay.adults, children: stay.children }),
    })
    return (
      <>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 className="font-body text-xl font-semibold">
            {t('results.count', { count: result.rooms.length })}
          </h2>
          <p className="text-[15px]">{summary}</p>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-3">
          <p
            className={classNames(
              'rounded-full px-3 py-0.5 text-[13px] font-semibold',
              bookingMode === 'INSTANT'
                ? 'bg-success-bg text-success-fg'
                : 'bg-warning-bg text-warning-fg',
            )}
          >
            {t(bookingMode === 'INSTANT' ? 'results.modeInstant' : 'results.modeRequest')}
          </p>
          <Link
            href="/cancellation-policy"
            className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline underline-offset-4"
          >
            {t('results.policy')}
          </Link>
        </div>
        {result.rooms.every((room) => room.soldOut) ? (
          <Alert tone="warning" title={t('results.allSoldOut.title')} announce className="mb-2.5">
            {t('results.allSoldOut.description')}
          </Alert>
        ) : null}
        {/* Dưới 768 panel nằm trong tấm trượt: thông báo về lựa chọn hiện ở đầu danh sách. */}
        <div className="md:hidden">
          {booking.selectionDropped ? (
            <Alert tone="warning" title={t('selection.dropped')} announce className="mb-2.5" />
          ) : null}
          {booking.stale ? (
            <Alert tone="warning" title={t('selection.stale.title')} announce className="mb-2.5">
              {t('selection.stale.description')}
            </Alert>
          ) : null}
        </div>
        <ul className="space-y-[11px]">
          {result.rooms.map((room) => (
            <li key={room.slug}>
              <ResultRow
                room={room}
                extra={extras[room.slug]}
                quantity={selection.find((line) => line.slug === room.slug)?.quantity ?? 0}
                onQuantity={(quantity) => booking.setQuantity(room.slug, quantity)}
              />
            </li>
          ))}
        </ul>
      </>
    )
  }

  const announcement = searching
    ? search('searching')
    : quote.phase === 'ready'
      ? t('quote.ready', { total: quote.quote.total })
      : result
        ? t('results.count', { count: result.rooms.length })
        : ''

  return (
    <>
      <BannerDock>
        <div ref={form}>
          <SearchCard>
            <SearchForm
              variant="bar"
              value={booking.draft}
              errors={booking.errors}
              onChange={booking.setDraft}
              onSubmit={booking.submit}
              action={localeHref('/rooms', locale, routing.defaultLocale)}
              disabled={closed}
              busy={searching}
              submitLabel={search('submit')}
            />
          </SearchCard>
        </div>
        {closed ? (
          <div className="mx-auto mt-3 w-full max-w-[1093px]">
            <BookingClosedNotice action={{ kind: 'contact', ...link }} />
          </div>
        ) : null}
      </BannerDock>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {closed ? (
        <div className="pb-10" />
      ) : (
        <div>
          <div
            className={classNames(
              CONTAINER,
              'grid gap-6 pt-8 pb-10',
              showPanel && 'xl:grid-cols-[336px_minmax(0,1fr)] xl:items-start',
            )}
          >
            <section
              aria-label={rooms('catalog.title')}
              className={classNames('min-w-0', showPanel && 'xl:col-start-2 xl:row-start-1')}
            >
              {list()}
            </section>
            {showPanel ? (
              <aside
                ref={panel}
                tabIndex={-1}
                aria-label={t('selection.title')}
                className={classNames(
                  'hidden scroll-mt-4 rounded-panel border border-border-soft bg-surface-card shadow-panel md:block xl:sticky xl:top-[calc(var(--mt-header-offset)+1rem)] xl:col-start-1 xl:row-start-1',
                  !pinned &&
                    'p-5 xl:max-h-[calc(100dvh-2rem-var(--mt-header-offset))] xl:overflow-y-auto',
                )}
              >
                {content(result, pinned)}
              </aside>
            ) : null}
          </div>
          {showPanel ? (
            <BookingBar
              booking={booking}
              continueHref={continueHref}
              onContinue={leaving}
              onQuote={askQuote}
              onView={showQuote}
            />
          ) : null}
        </div>
      )}
      {sheet && !wide && showPanel ? (
        <QuoteSheet
          label={t(quote.phase === 'ready' ? 'quote.title' : 'selection.title')}
          onClose={closeSheet}
        >
          <div ref={sheetBody} tabIndex={-1} className="outline-none">
            {content(result)}
          </div>
        </QuoteSheet>
      ) : null}
    </>
  )
}
