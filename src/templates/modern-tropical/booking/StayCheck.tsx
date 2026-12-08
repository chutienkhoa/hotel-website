'use client'

// Khối "Kiểm tra kỳ lưu trú" ở chi tiết phòng (M03, S7, G7): tìm ngay trong khối đúng loại phòng đang xem.

import { ArrowRight, CircleCheck, CloudOff, TriangleAlert } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useRef } from 'react'
import { Button, buttonClass } from '@/components/ui/Button'
import { classNames } from '@/components/ui/class-names'
import { useSecondsLeft } from '@/features/booking/client/countdown'
import { useStayCheck } from '@/features/booking/client/use-stay-check'
import type { ContactLink } from '@/features/website-config/view-model'
import { routing } from '@/i18n/routing'
import { localeHref } from '../navigation'
import { ContactHotelLink } from '../rooms/ContactHotelLink'
import { Alert } from './Alert'
import { StayNights } from './NightlyRates'
import { SearchForm } from './SearchForm'
import { SECTION_TITLE } from './summary-type'

export function StayCheck({
  slug,
  contact,
  open,
}: {
  slug: string
  contact: ContactLink
  /** Đặt phòng trực tuyến đang mở. */
  open: boolean
}) {
  const t = useTranslations('booking')
  const states = useTranslations('states')
  const search = useTranslations('search')
  const stay = useTranslations('rooms.stay')
  const locale = useLocale()
  const check = useStayCheck(slug, locale)
  const form = useRef<HTMLDivElement>(null)
  const { check: result } = check
  const seconds = useSecondsLeft(result.phase === 'problem' ? result.wait : undefined)
  const closed = !open || (result.phase === 'problem' && result.problem.status === 'closed')
  const answered = result.phase !== 'idle' && result.phase !== 'loading'

  const changeDates = () => {
    const button = form.current?.querySelector<HTMLButtonElement>('button[aria-haspopup="dialog"]')
    button?.focus()
    button?.click()
  }

  return (
    <section
      aria-labelledby="room-stay"
      className="min-w-0 rounded-panel border border-border-soft bg-surface p-4"
    >
      <h2 id="room-stay" className="text-[21px]">
        {stay('title')}
      </h2>
      <div ref={form} className="mt-3">
        <SearchForm
          variant="panel"
          value={check.draft}
          errors={check.errors}
          onChange={check.setDraft}
          onSubmit={check.submit}
          action={localeHref('/rooms', locale, routing.defaultLocale)}
          disabled={closed}
          busy={result.phase === 'loading'}
          hideSubmit={answered || closed}
          submitLabel={search('check')}
        />
      </div>
      <div aria-live="polite">
        {closed ? (
          <Alert tone="warning" title={states('bookingClosed.title')} className="mt-3">
            {states('bookingClosed.description')}
          </Alert>
        ) : result.phase === 'available' ? (
          <>
            <p className="mt-3 flex items-center justify-center gap-2 rounded-control bg-success-bg p-3 font-bold text-success-fg">
              <CircleCheck aria-hidden className="size-5" />
              {t('results.available')}
            </p>
            <p className={classNames('mt-3 mb-1', SECTION_TITLE)}>{t('stayCheck.nightly')}</p>
            <StayNights nights={result.room.nights} caption={t('stayCheck.nightly')} />
            <p className="mt-2 flex flex-wrap items-baseline justify-between gap-2 rounded-control bg-note-bg px-3.5 py-2.5 font-semibold text-primary">
              <span>{t('results.stayPrice')}</span>
              <b className="text-[22px] break-all">{result.room.price}</b>
            </p>
            <Button size="lg" className="mt-3 w-full whitespace-nowrap" onClick={check.choose}>
              {t('stayCheck.choose')}
              <ArrowRight aria-hidden className="size-5" />
            </Button>
          </>
        ) : result.phase === 'sold-out' ? (
          <>
            <p className="mt-3 flex items-center justify-center gap-2 rounded-control bg-neutral-bg p-3 text-center font-bold">
              <TriangleAlert aria-hidden className="size-5 shrink-0" />
              {t('results.soldOut')}
            </p>
            <Button size="lg" className="mt-3 w-full whitespace-nowrap" onClick={changeDates}>
              {t('results.changeDates')}
            </Button>
          </>
        ) : result.phase === 'not-listed' ? (
          <Alert tone="warning" title={t('stayCheck.notListed')} className="mt-3" />
        ) : result.phase === 'problem' ? (
          <>
            {result.problem.status === 'limited' ? (
              <Alert tone="warning" title={t('limited.title')} className="mt-3">
                {seconds > 0 ? t('limited.description', { seconds }) : t('limited.ready')}
              </Alert>
            ) : (
              <Alert
                tone="error"
                icon={CloudOff}
                title={t('stayCheck.failed.title')}
                className="mt-3"
              >
                {t('stayCheck.failed.description')}
              </Alert>
            )}
            <button
              type="button"
              className={buttonClass(
                { size: 'lg' },
                classNames('mt-3 w-full cursor-pointer whitespace-nowrap'),
              )}
              disabled={seconds > 0}
              onClick={() => check.submit()}
            >
              {seconds > 0 ? t('limited.retry', { seconds }) : states('retry')}
            </button>
          </>
        ) : null}
      </div>
      <ContactHotelLink
        contact={contact}
        className={buttonClass(
          { variant: 'secondary', size: 'lg' },
          'mt-3 w-full whitespace-nowrap',
        )}
      />
    </section>
  )
}
