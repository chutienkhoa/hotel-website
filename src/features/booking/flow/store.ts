'use client'

// Trạng thái luồng đặt phòng trong BỘ NHỚ của trang (FE-07/02 mục 8): sống qua điều hướng trong website, gồm đổi
// ngôn ngữ; mất khi tải lại. Không URL, cookie hay bộ nhớ lưu bền của trình duyệt, vì có dữ liệu của khách. Khôi
// phục một lần đặt sau khi tải lại dựa vào cookie của server.

import { useSyncExternalStore } from 'react'
import { flowReducer, INITIAL_FLOW, type FlowEvent, type FlowState } from './reducer'

export function createFlowStore(writable: () => boolean = () => true) {
  let state = INITIAL_FLOW
  const listeners = new Set<() => void>()
  return {
    get: (): FlowState => state,
    dispatch(event: FlowEvent): void {
      if (!writable()) return
      const next = flowReducer(state, event)
      if (next === state) return
      state = next
      for (const listener of listeners) listener()
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    /** Chỉ dùng trong test: luồng thật không có lối bỏ một lượt chưa rõ kết quả. */
    reset(): void {
      state = INITIAL_FLOW
      for (const listener of listeners) listener()
    },
  }
}

export type FlowStore = ReturnType<typeof createFlowStore>

/** Server không bao giờ ghi vào bộ nhớ này: nếu không, dữ liệu của khách này có thể lọt sang khách khác. */
export const flowStore = createFlowStore(() => typeof window !== 'undefined')

export function useBookingFlow(): FlowState {
  return useSyncExternalStore(flowStore.subscribe, flowStore.get, () => INITIAL_FLOW)
}
