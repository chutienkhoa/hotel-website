'use client'

// Dữ liệu bàn giao cho bước đặt phòng (FE-06/02 mục 9, FE-07/02 mục 8). Chỉ giữ trong bộ nhớ trang: không URL,
// cookie hay bộ nhớ lưu bền. Tải lại hoặc đổi ngôn ngữ thì mất báo giá, khách lấy báo giá mới.

import { useCallback, useEffect, type ReactNode } from 'react'
import type { Locale } from './checkout-model'
import { sameStay, type SelectionLine, type StayCriteria } from './criteria'
import type { Deadline } from './client/countdown'
import { sameSelection } from './client/results'
import { flowStore, useBookingFlow } from './flow/store'
import type { QuoteView, RoomFacts } from './view-model'

export type BookingHandoff = {
  stay: StayCriteria
  rooms: SelectionLine[]
  quoteId: string
  bookingMode: QuoteView['bookingMode']
  expires: Deadline
  acceptedCancellationPolicyRevision: number
  acceptedDepositPolicyRevision: number
  /** Chữ tóm tắt đã định dạng theo ngôn ngữ lúc báo giá. */
  quote: QuoteView
}

export function toHandoff(stay: StayCriteria, quote: QuoteView, expires: Deadline): BookingHandoff {
  return {
    stay: { ...stay },
    rooms: quote.lines.map(({ slug, quantity }) => ({ slug, quantity })),
    quoteId: quote.quoteId,
    bookingMode: quote.bookingMode,
    expires,
    acceptedCancellationPolicyRevision: quote.cancellation.revision,
    acceptedDepositPolicyRevision: quote.deposit.policyRevision,
    quote,
  }
}

/** Đặt ở layout theo ngôn ngữ: đổi ngôn ngữ thì bỏ báo giá, giữ thông tin khách (D5). */
export function BookingHandoffProvider({
  locale,
  children,
}: {
  locale: Locale
  children: ReactNode
}) {
  useEffect(() => flowStore.dispatch({ type: 'locale/entered', locale }), [locale])
  return children
}

/** Báo giá đang dùng của ngôn ngữ trang, và cách thay hoặc bỏ nó. */
export function useBookingHandoff(locale: Locale): {
  handoff: BookingHandoff | undefined
  setHandoff: (next: BookingHandoff | undefined, facts?: Record<string, RoomFacts>) => void
} {
  const state = useBookingFlow()
  const setHandoff = useCallback(
    (next: BookingHandoff | undefined, facts?: Record<string, RoomFacts>) =>
      flowStore.dispatch(
        next ? { type: 'quote/received', quote: next, locale, facts } : { type: 'quote/dropped' },
      ),
    [locale],
  )
  return { handoff: state.locale === locale ? state.quote : undefined, setHandoff }
}

/** Báo giá có đúng tiêu chí và phòng này không (ngôn ngữ và còn hạn hay không do người gọi xét). */
export function isQuoteFor(
  quote: Pick<BookingHandoff, 'stay' | 'rooms'>,
  stay: StayCriteria,
  rooms: readonly SelectionLine[],
): boolean {
  return sameStay(quote.stay, stay) && sameSelection(quote.rooms, rooms)
}
