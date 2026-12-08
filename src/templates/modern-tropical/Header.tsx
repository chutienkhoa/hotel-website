'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { bookingPending } from '@/features/booking/flow/reducer'
import { useBookingFlow } from '@/features/booking/flow/store'
import type { BookingAction } from '@/features/website-config/view-model'
import { Link, usePathname } from '@/i18n/navigation'
import { BookingLink } from './BookingLink'
import { LanguageSwitcher } from './LanguageSwitcher'
import { Lockup } from './Lockup'
import { MobileMenu } from './MobileMenu'
import { NAV_ITEMS, isActivePath } from './navigation'

/** Cuộn quá mức này thì coi là đã rời đầu trang. */
const SCROLLED_FROM = 8

function subscribeScroll(onChange: () => void) {
  window.addEventListener('scroll', onChange, { passive: true })
  return () => window.removeEventListener('scroll', onChange)
}

const useScrolled = () =>
  useSyncExternalStore(
    subscribeScroll,
    () => window.scrollY > SCROLLED_FROM,
    () => false,
  )

/** `true` sau khi trang đã vẽ xong hai khung: lúc tải và chuyển trang header đổi màu ngay, không chuyển dần. */
function useSettled(pathname: string) {
  const [settled, setSettled] = useState<string>()
  useEffect(() => {
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setSettled(pathname))
    })
    return () => cancelAnimationFrame(frame)
  }, [pathname])
  return settled === pathname
}

/** Header theo mockup: lockup trái, menu giữa, ngôn ngữ và nút đặt phòng phải. Màu và nền do `theme.css` quyết định. */
export function Header({ hotelName, action }: { hotelName: string; action: BookingAction }) {
  const t = useTranslations('shell.nav')
  const pathname = usePathname()
  const bookingBusy = bookingPending(useBookingFlow())
  const scrolled = useScrolled()
  const settled = useSettled(pathname)
  return (
    <header
      className="mt-header"
      data-scrolled={scrolled ? 'true' : undefined}
      data-animate={settled ? 'true' : undefined}
    >
      <div className="mx-auto flex h-(--ds-header-height) max-w-[1440px] items-center justify-between gap-2 px-4 md:gap-4 md:px-8 min-[90rem]:px-18">
        <Lockup hotelName={hotelName} tone="header" />
        <nav aria-label={t('label')} className="hidden xl:block">
          <ul className="flex items-center gap-6 text-[15px] font-medium whitespace-nowrap min-[90rem]:gap-9 min-[90rem]:text-base">
            {NAV_ITEMS.map((item) => (
              <li key={item.key}>
                <Link
                  href={item.href}
                  aria-current={isActivePath(pathname, item.href) ? 'page' : undefined}
                  className="mt-header-ink mt-header-link relative inline-flex min-h-11 min-w-11 items-center justify-center after:absolute after:inset-x-0 after:bottom-1 after:h-0.5 hover:after:bg-(--mt-header-line-hover) aria-[current=page]:after:bg-(--mt-header-line)"
                >
                  {t(item.key)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex shrink-0 items-center gap-1 md:gap-3 min-[90rem]:gap-6">
          {/* Hai vị trí, chỉ một hiển thị: thứ tự bàn phím luôn khớp thứ tự nhìn thấy. */}
          <div className="hidden xl:block">
            <LanguageSwitcher variant="menu" />
          </div>
          <BookingLink
            action={action}
            size="header"
            className="mt-header-action min-[90rem]:min-w-33"
            disabled={bookingBusy}
          />
          <div className="hidden md:block xl:hidden">
            <LanguageSwitcher variant="menu" />
          </div>
          <MobileMenu hotelName={hotelName} action={action} bookingBusy={bookingBusy} />
        </div>
      </div>
    </header>
  )
}
