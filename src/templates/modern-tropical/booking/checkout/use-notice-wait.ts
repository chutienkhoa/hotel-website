'use client'

import { deadlineIn, useSecondsLeft, type Deadline } from '@/features/booking/client/countdown'
import type { Notice } from '@/features/booking/flow/reducer'

// Hạn đếm gắn với đúng thông báo trong bộ nhớ trang: rời trang rồi quay lại không đếm lại từ đầu.
const deadlines = new WeakMap<Notice, Deadline>()

function deadlineOf(notice: Notice | undefined): Deadline | undefined {
  if (notice?.kind !== 'limited') return undefined
  let deadline = deadlines.get(notice)
  if (!deadline) {
    deadline = deadlineIn(notice.retryAfterSeconds)
    deadlines.set(notice, deadline)
  }
  return deadline
}

/** Số giây khách còn phải chờ khi bị giới hạn tần suất; 0 khi không bị. */
export function useNoticeWait(notice: Notice | undefined): number {
  return useSecondsLeft(deadlineOf(notice))
}
