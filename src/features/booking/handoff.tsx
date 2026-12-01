'use client'

// Dữ liệu bàn giao cho bước đặt phòng (FE-07; FE-06/02 mục 9). Chỉ giữ trong bộ nhớ trang: không URL, cookie hay
// bộ nhớ lưu bền. Tải lại hoặc đổi ngôn ngữ thì mất, khách lấy báo giá mới.

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import type { SelectionLine, StayCriteria } from './criteria'
import type { Deadline } from './client/countdown'
import type { QuoteView } from './view-model'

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

type Value = {
  handoff: BookingHandoff | undefined
  setHandoff: (next: BookingHandoff | undefined) => void
}

const Context = createContext<Value>({ handoff: undefined, setHandoff: () => {} })

export function BookingHandoffProvider({ children }: { children: ReactNode }) {
  const [handoff, setHandoff] = useState<BookingHandoff>()
  const value = useMemo(() => ({ handoff, setHandoff }), [handoff])
  return <Context.Provider value={value}>{children}</Context.Provider>
}

export const useBookingHandoff = (): Value => useContext(Context)
