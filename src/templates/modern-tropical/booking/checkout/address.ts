'use client'

import { useLocale } from 'next-intl'
import { useEffect } from 'react'
import { usePathname } from '@/i18n/navigation'
import { routing } from '@/i18n/routing'
import { localeHref } from '../../navigation'

export const RESULT_PATH = '/booking/result'

/**
 * Đổi địa chỉ trên thanh trình duyệt mà KHÔNG chuyển trang (History API gốc, Next đồng bộ `usePathname`): không
 * request nào, bộ nhớ trang còn nguyên kể cả khi mạng đang hỏng. `undefined`: để yên.
 */
export function useAddress(href: string | undefined): void {
  const pathname = usePathname()
  const locale = useLocale()
  useEffect(() => {
    if (!href) return
    const [path = '', query = ''] = href.split('?')
    if (pathname === path) return
    window.history.replaceState(null, '', localeHref(path, locale, routing.defaultLocale, query))
  }, [href, locale, pathname])
}
