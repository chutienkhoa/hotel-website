'use client'

// Một bộ tự kiểm tra cọc cho cả trang trong trình duyệt (PMS-SEPAY D8, M6): sống qua chuyển trang client-side và đổi
// ngôn ngữ, mất khi tải lại. Server không bao giờ chạy nó.

import { useEffect, useRef, useSyncExternalStore } from 'react'
import { createDepositWatch, WATCH_OFF, type WatchTick, type WatchView } from './deposit-watch'

export const depositWatch = createDepositWatch()

/**
 * Màn đang hiện cọc chờ thanh toán vừa đọc từ PMS thì truyền `key` (phiên xem); vắng `key` thì không tự kiểm tra.
 * `read`: một lần đọc trạng thái hiện tại của màn đó.
 */
export function useDepositWatch(
  key: string | undefined,
  read: () => Promise<WatchTick>,
): WatchView {
  const latest = useRef(read)
  useEffect(() => {
    latest.current = read
  })
  useEffect(
    () => (key === undefined ? undefined : depositWatch.start(key, () => latest.current())),
    [key],
  )
  return useSyncExternalStore(
    depositWatch.subscribe,
    () => depositWatch.view(key),
    () => WATCH_OFF,
  )
}

/** Khách bấm kiểm tra: dùng chung lần tự đọc đang chạy nếu có. */
export function checkDeposit(key: string | undefined, run: () => Promise<void | WatchTick>): Promise<void> {
  return key === undefined ? run().then(() => undefined) : depositWatch.check(key, run)
}
