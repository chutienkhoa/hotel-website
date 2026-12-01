'use client'

import { useTranslations } from 'next-intl'
import { bookingPending } from '@/features/booking/flow/reducer'
import { useBookingFlow } from '@/features/booking/flow/store'
import type { BookingAction } from '@/features/website-config/view-model'
import { Link, usePathname } from '@/i18n/navigation'
import { BookingLink } from './BookingLink'
import { LanguageSwitcher } from './LanguageSwitcher'
import { Lockup } from './Lockup'
import { MobileMenu } from './MobileMenu'
import { NAV_ITEMS, isActivePath } from './navigation'

/** Header theo mockup: lockup trái, menu giữa, ngôn ngữ và nút đặt phòng phải. Nền do `theme.css` quyết định. */
export function Header({ hotelName, action }: { hotelName: string; action: BookingAction }) {
  const t = useTranslations('shell.nav')
  const pathname = usePathname()
  const bookingBusy = bookingPending(useBookingFlow())
  return (
    <header className="mt-header">
      <div className="mx-auto flex h-(--ds-header-height) max-w-[1440px] items-center justify-between gap-2 px-4 md:gap-4 md:px-8 min-[90rem]:px-18">
        <Lockup hotelName={hotelName} tone="dark" />
        <nav aria-label={t('label')} className="hidden xl:block">
          <ul className="flex items-center gap-6 text-[15px] font-medium whitespace-nowrap min-[90rem]:gap-9 min-[90rem]:text-base">
            {NAV_ITEMS.map((item) => (
              <li key={item.key}>
                <Link
                  href={item.href}
                  aria-current={isActivePath(pathname, item.href) ? 'page' : undefined}
                  className="relative inline-flex min-h-11 min-w-11 items-center justify-center text-heading after:absolute after:inset-x-0 after:bottom-1 after:h-0.5 hover:after:bg-border-soft aria-[current=page]:after:bg-primary"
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
            className="min-[90rem]:min-w-33"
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
