'use client'

// "Lựa chọn của bạn" (S5, G3): các dòng đã chọn, thông báo của PMS khi báo giá và nút "Xem tổng giá".

import { CloudOff, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Button, buttonClass } from '@/components/ui/Button'
import { useSecondsLeft } from '@/features/booking/client/countdown'
import type { QuoteState } from '@/features/booking/client/results'
import type { BookingResults } from '@/features/booking/client/use-booking-results'
import type { OfferedRoom } from '@/features/booking/view-model'
import { Alert } from './Alert'

type Props = {
  booking: BookingResults
  rooms: OfferedRoom[]
  onQuote: () => void
  /** Quy tắc lưu trú: đưa khách tới ô ngày. */
  onChangeDates: () => void
}

function Problem({
  quote,
  rooms,
  guests,
  seconds,
}: {
  quote: QuoteState
  rooms: OfferedRoom[]
  guests: number
  seconds: number
}) {
  const t = useTranslations('booking.problems')
  const limited = useTranslations('booking.limited')
  if (quote.phase !== 'problem') return null
  const { problem } = quote
  const alert = { announce: true, className: 'mt-3' } as const
  switch (problem.status) {
    case 'capacity':
      return (
        <Alert tone="error" title={t('capacity.title', { count: guests })} {...alert}>
          {t('capacity.description')}
        </Alert>
      )
    case 'stay-rule': {
      const key = (
        {
          MIN_STAY: 'minStay',
          MAX_STAY: 'maxStay',
          MIN_LEAD_TIME: 'minLeadTime',
          MAX_ROOMS: 'maxRooms',
        } as const
      )[problem.rule]
      return (
        <Alert tone="error" title={t(key, { limit: problem.limit })} {...alert}>
          {t(problem.rule === 'MAX_ROOMS' ? 'fewerRooms' : 'changeStay')}
        </Alert>
      )
    }
    case 'sold-out': {
      const name = rooms.find((room) => room.slug === problem.slug)?.name
      return (
        <Alert
          tone="error"
          title={name ? t('soldOut.title', { room: name }) : t('soldOut.unnamed')}
          {...alert}
        >
          {t('soldOut.description')}
        </Alert>
      )
    }
    case 'not-published':
      return (
        <Alert tone="error" title={t('notPublished.title')} {...alert}>
          {t('notPublished.description')}
        </Alert>
      )
    case 'limited':
      return (
        <Alert tone="warning" title={limited('title')} {...alert}>
          {seconds > 0 ? limited('description', { seconds }) : limited('ready')}
        </Alert>
      )
    default:
      return (
        <Alert tone="error" icon={CloudOff} title={t('quoteFailed.title')} {...alert}>
          {t('quoteFailed.description')}
        </Alert>
      )
  }
}

export function SelectionPanel({ booking, rooms, onQuote, onChangeDates }: Props) {
  const t = useTranslations('booking.selection')
  const states = useTranslations('states')
  const results = useTranslations('booking.results')
  const limited = useTranslations('booking.limited')
  const { selection, quote, stale, searching, selectionDropped, draft } = booking
  const seconds = useSecondsLeft(quote.phase === 'problem' ? quote.wait : undefined)
  const empty = selection.length === 0
  const problem = quote.phase === 'problem' ? quote.problem : undefined
  const dates = problem?.status === 'stay-rule' && problem.rule !== 'MAX_ROOMS'
  const loading = quote.phase === 'loading'

  return (
    <>
      <h2 className="font-body text-xl font-semibold">{t('title')}</h2>
      {selectionDropped ? (
        <Alert tone="warning" title={t('dropped')} announce className="mt-3" />
      ) : null}
      {empty ? (
        <p className="mt-2.5 text-[13px] text-muted">{t('empty')}</p>
      ) : (
        <ul className="mt-2.5">
          {selection.map((line) => {
            const room = rooms.find((item) => item.slug === line.slug)
            if (!room) return null
            return (
              <li
                key={line.slug}
                className="flex items-start justify-between gap-2 border-t border-border-soft py-2.5"
              >
                <p className="min-w-0 break-words">
                  <span className="block text-[15px] font-semibold">
                    {t('line', { room: room.name, quantity: line.quantity })}
                  </span>
                  <span className="block text-[13px] text-muted">
                    {t('capacity', { count: room.capacity })}
                  </span>
                </p>
                <button
                  type="button"
                  aria-label={t('remove', { room: room.name })}
                  onClick={() => booking.setQuantity(line.slug, 0)}
                  className="-mt-2 -mr-2.5 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-control hover:bg-note-bg"
                >
                  <X aria-hidden className="size-4" />
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {stale ? (
        <Alert tone="warning" title={t('stale.title')} announce className="mt-3">
          {t('stale.description')}
        </Alert>
      ) : (
        <Problem
          quote={quote}
          rooms={rooms}
          guests={draft.adults + draft.children}
          seconds={seconds}
        />
      )}
      {!empty && !stale && quote.phase !== 'problem' ? (
        <p className="mt-1 text-[13px] text-muted">{t('note')}</p>
      ) : null}
      {dates && !stale ? (
        <Button variant="secondary" size="lg" className="mt-2.5 w-full" onClick={onChangeDates}>
          {results('changeDates')}
        </Button>
      ) : (
        // Đang lấy: nút giữ diện mạo và focus, không nhận lần bấm thứ hai (booking engine cũng chặn).
        <button
          type="button"
          className={buttonClass({ size: 'lg' }, 'mt-2.5 w-full')}
          disabled={empty || stale || searching || seconds > 0}
          aria-busy={loading || undefined}
          aria-disabled={loading || undefined}
          onClick={onQuote}
        >
          {loading ? (
            <>
              <span
                aria-hidden
                className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
              />
              {t('loading')}
            </>
          ) : seconds > 0 ? (
            limited('retry', { seconds })
          ) : problem?.status === 'unavailable' ? (
            states('retry')
          ) : (
            t('submit')
          )}
        </button>
      )}
    </>
  )
}
