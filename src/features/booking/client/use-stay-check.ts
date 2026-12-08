'use client'

// Kiểm tra kỳ lưu trú ở trang chi tiết (S7): tìm ngay trong khối, đúng một lời gọi mỗi lần khách bấm; phản hồi
// của tiêu chí cũ bị bỏ.

import { useSearchParams } from 'next/navigation'
import { useRef, useState } from 'react'
import { useRouter } from '@/i18n/navigation'
import {
  CRITERIA_FIELDS,
  EMPTY_STAY,
  earliestStayErrors,
  hasErrors,
  quantityOf,
  searchQuery,
  type CriteriaErrors,
  type CriteriaField,
  type StayCriteria,
} from '../criteria'
import type { BookingProblem, OfferedRoom } from '../view-model'
import { requestSearch } from './api'
import { deadlineIn, secondsUntil, type Deadline } from './countdown'
import type { AppLocale } from '@/i18n/locales'

export type StayCheckState =
  | { phase: 'idle' }
  | { phase: 'loading' }
  | { phase: 'available'; room: OfferedRoom }
  | { phase: 'sold-out' }
  /** Loại phòng không có trong kết quả của PMS: không gọi là hết phòng (BR6-04). */
  | { phase: 'not-listed' }
  | { phase: 'problem'; problem: BookingProblem; wait?: Deadline }

type State = { draft: StayCriteria; errors: CriteriaErrors; check: StayCheckState }

export function useStayCheck(slug: string, locale: AppLocale) {
  const router = useRouter()
  const params = useSearchParams()
  const [state, setState] = useState<State>({
    draft: EMPTY_STAY,
    errors: {},
    check: { phase: 'idle' },
  })
  const run = useRef({ id: 0, abort: undefined as AbortController | undefined })

  const cancel = () => {
    run.current.id += 1
    run.current.abort?.abort()
  }

  return {
    ...state,
    setDraft(patch: Partial<StayCriteria>) {
      cancel()
      setState(({ draft, errors }) => {
        const next = { ...errors }
        for (const field of Object.keys(patch) as CriteriaField[]) delete next[field]
        return { draft: { ...draft, ...patch }, errors: next, check: { phase: 'idle' } }
      })
    },
    submit(): CriteriaField | undefined {
      const errors = earliestStayErrors(state.draft)
      if (errors) {
        cancel()
        setState((s) => ({ ...s, errors, check: { phase: 'idle' } }))
        return CRITERIA_FIELDS.find((field) => errors[field])
      }
      const { check } = state
      if (check.phase === 'problem' && check.wait && secondsUntil(check.wait) > 0) return undefined
      cancel()
      const id = run.current.id
      const abort = (run.current.abort = new AbortController())
      const stay = state.draft
      setState((s) => ({ ...s, errors: {}, check: { phase: 'loading' } }))
      void requestSearch({ ...stay, locale }, abort.signal).then((response) => {
        if (id !== run.current.id) return
        let next: StayCheckState
        if (response.status === 'ok') {
          const room = response.result.rooms.find((item) => item.slug === slug)
          next = !room
            ? { phase: 'not-listed' }
            : room.soldOut || room.maxSelectable === 0
              ? { phase: 'sold-out' }
              : { phase: 'available', room }
        } else if (response.status === 'invalid' && hasErrors(response.fields)) {
          setState((s) => ({ ...s, errors: response.fields, check: { phase: 'idle' } }))
          return
        } else {
          next = {
            phase: 'problem',
            problem: response,
            wait:
              response.status === 'limited' ? deadlineIn(response.retryAfterSeconds) : undefined,
          }
        }
        setState((s) => ({ ...s, check: next }))
      })
      return undefined
    },
    /**
     * Sang trang kết quả với đúng loại phòng này. Số lượng là số khách đã chọn trước khi mở trang chi tiết
     * (trên URL), mặc định 1. Không cắt theo kết quả vừa xem: trang kết quả tìm lại và tự cắt, kèm thông báo.
     */
    choose() {
      const quantity = quantityOf(params, slug) || 1
      router.push(`/rooms?${searchQuery(state.draft, [{ slug, quantity }])}`)
    },
  }
}
