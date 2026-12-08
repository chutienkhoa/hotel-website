'use client'

// Lấy báo giá mới từ trang đặt phòng (FE-07 S7, S11): CHỈ theo thao tác của khách, một lời gọi mỗi lần bấm, không tự
// làm mới và không tự gọi lại. Thông tin khách trong bộ nhớ trang không bị đụng tới.

import { useCallback, useEffect, useRef, useState } from 'react'
import type { Locale } from '../checkout-model'
import type { SelectionLine, StayCriteria } from '../criteria'
import { flowStore } from '../flow/store'
import { toHandoff } from '../handoff'
import type { BookingProblem } from '../view-model'
import { requestQuote } from './api'
import { deadlineIn, secondsUntil, type Deadline } from './countdown'

export type Requote =
  | { phase: 'idle' }
  | { phase: 'loading' }
  /** `wait`: chỉ khi bị giới hạn tần suất. */
  | { phase: 'problem'; problem: BookingProblem; wait?: Deadline }

export function useRequote(locale: Locale) {
  const [state, setState] = useState<Requote>({ phase: 'idle' })
  const run = useRef<AbortController>(undefined)
  const current = useRef(state)

  const apply = useCallback((next: Requote) => {
    current.current = next
    setState(next)
  }, [])

  useEffect(() => () => run.current?.abort(), [])

  const request = useCallback(
    async (stay: StayCriteria, rooms: SelectionLine[]) => {
      const now = current.current
      if (now.phase === 'loading') return
      if (now.phase === 'problem' && now.wait && secondsUntil(now.wait) > 0) return
      const abort = (run.current = new AbortController())
      apply({ phase: 'loading' })
      const response = await requestQuote({ ...stay, locale, rooms }, abort.signal)
      if (abort.signal.aborted) return
      if (response.status === 'ok') {
        flowStore.dispatch({
          type: 'quote/received',
          locale,
          quote: toHandoff(stay, response.quote, deadlineIn(response.quote.secondsLeft)),
        })
        apply({ phase: 'idle' })
        return
      }
      apply({
        phase: 'problem',
        problem: response,
        wait: response.status === 'limited' ? deadlineIn(response.retryAfterSeconds) : undefined,
      })
    },
    [apply, locale],
  )

  return { state, request }
}
