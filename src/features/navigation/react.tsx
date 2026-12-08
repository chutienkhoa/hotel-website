'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useSyncExternalStore } from 'react'
import { isNavigationPending, reportLocation, subscribeNavigation } from './pending'

const idle = () => false

/** Đang chờ trang mới. Phía server luôn `false`. */
export function useNavigationPending(): boolean {
  return useSyncExternalStore(subscribeNavigation, isNavigationPending, idle)
}

function Location() {
  const pathname = usePathname()
  const search = useSearchParams().toString()
  // Đọc thanh địa chỉ: router đã cập nhật nó khi effect chạy, đúng dạng có tiền tố locale.
  useEffect(() => {
    reportLocation(window.location.pathname + window.location.search)
  }, [pathname, search])
  return null
}

/** Báo đường dẫn router đang hiển thị. Đặt ở layout, một lần cho mọi trang. */
export function NavigationTracker() {
  return (
    <Suspense fallback={null}>
      <Location />
    </Suspense>
  )
}
