'use client'

// Một bản bộ điều khiển cho cả trang trong trình duyệt: sống qua chuyển trang client-side (gồm đổi ngôn ngữ), mất khi
// tải lại. Không URL, cookie hay bộ nhớ lưu bền đọc được bằng JavaScript.

import { useSyncExternalStore } from 'react'
import { createManageController, INITIAL_MANAGE, type ManageState } from './controller'
import { hasLinkToken, subscribeLinkToken } from './link-token'

/** Server không bao giờ ghi vào bộ nhớ này: nếu không, dữ liệu của khách này có thể lọt sang khách khác. */
export const manageBooking = createManageController({
  writable: () => typeof window !== 'undefined',
})
manageBooking.watchLinkToken()

export function useManage(): ManageState {
  return useSyncExternalStore(manageBooking.subscribe, manageBooking.get, () => INITIAL_MANAGE)
}

/** Trang đang giữ một liên kết chưa dùng. Server không biết: phần sau `#` không tới server. */
export function useLinkToken(): boolean {
  return useSyncExternalStore(subscribeLinkToken, hasLinkToken, () => false)
}
