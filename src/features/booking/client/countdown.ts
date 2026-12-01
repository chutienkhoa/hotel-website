'use client'

import { useCallback, useSyncExternalStore } from 'react'

/** Hạn đếm bằng cả đồng hồ đơn điệu và đồng hồ máy: chỉ cần một trong hai tới hạn là hết (máy ngủ, đổi giờ). */
export type Deadline = { monotonic: number; wall: number }

export function deadlineIn(seconds: number): Deadline {
  return { monotonic: performance.now() + seconds * 1000, wall: Date.now() + seconds * 1000 }
}

export function secondsUntil({ monotonic, wall }: Deadline): number {
  const left = Math.min(monotonic - performance.now(), wall - Date.now())
  return Math.max(0, Math.ceil(left / 1000))
}

/** Số giây còn lại, cập nhật mỗi giây; 0 khi không có hạn. */
export function useSecondsLeft(deadline: Deadline | undefined): number {
  const subscribe = useCallback(
    (changed: () => void) => {
      if (!deadline) return () => {}
      const timer = setInterval(changed, 1000)
      document.addEventListener('visibilitychange', changed)
      return () => {
        clearInterval(timer)
        document.removeEventListener('visibilitychange', changed)
      }
    },
    [deadline],
  )
  return useSyncExternalStore(
    subscribe,
    () => (deadline ? secondsUntil(deadline) : 0),
    () => 0,
  )
}
