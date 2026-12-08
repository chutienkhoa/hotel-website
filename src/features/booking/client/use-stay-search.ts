'use client'

// Biểu mẫu tìm ở trang chủ, danh mục: kiểm tiêu chí rồi chuyển sang trang kết quả (client-side, không tải trước).

import { useState } from 'react'
import { useRouter } from '@/i18n/navigation'
import {
  CRITERIA_FIELDS,
  EMPTY_STAY,
  earliestStayErrors,
  searchQuery,
  type CriteriaErrors,
  type CriteriaField,
  type StayCriteria,
} from '../criteria'

export function useStaySearch() {
  const router = useRouter()
  const [state, setState] = useState<{ draft: StayCriteria; errors: CriteriaErrors }>({
    draft: EMPTY_STAY,
    errors: {},
  })
  return {
    ...state,
    setDraft(patch: Partial<StayCriteria>) {
      setState(({ draft, errors }) => {
        const next = { ...errors }
        for (const field of Object.keys(patch) as CriteriaField[]) delete next[field]
        return { draft: { ...draft, ...patch }, errors: next }
      })
    },
    /** Trả ô sai đầu tiên để đặt focus. */
    submit(): CriteriaField | undefined {
      const errors = earliestStayErrors(state.draft)
      if (errors) {
        setState((current) => ({ ...current, errors }))
        return CRITERIA_FIELDS.find((field) => errors[field])
      }
      router.push(`/rooms?${searchQuery(state.draft)}`)
      return undefined
    },
  }
}
