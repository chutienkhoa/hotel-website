'use client'

import { Menu, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useId, useRef, useState } from 'react'
import type { BookingAction } from '@/features/website-config/view-model'
import { Link, usePathname } from '@/i18n/navigation'
import { BookingLink } from './BookingLink'
import { LanguageSwitcher } from './LanguageSwitcher'
import { Lockup } from './Lockup'
import { NAV_ITEMS, isActivePath } from './navigation'

/** Menu cho tablet và mobile: hộp thoại phủ toàn màn (bổ sung đã duyệt, mockup chỉ có desktop). */
export function MobileMenu({
  hotelName,
  action,
  bookingBusy = false,
}: {
  hotelName: string
  action: BookingAction
  bookingBusy?: boolean
}) {
  const t = useTranslations('shell')
  const pathname = usePathname()
  const ref = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const dialogId = useId()

  function show() {
    ref.current?.showModal()
    setOpen(true)
  }
  // `<dialog>` tự trả focus về nút đã mở và đóng bằng Escape.
  const close = () => ref.current?.close()

  // Điều hướng không qua menu (nút quay lại của trình duyệt) cũng đóng hộp thoại.
  useEffect(() => {
    ref.current?.close()
  }, [pathname])

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={dialogId}
        aria-label={t('menu.open')}
        onClick={show}
        className="mt-header-ink inline-flex size-11 shrink-0 items-center justify-center rounded-control xl:hidden"
      >
        <Menu aria-hidden className="size-6" />
      </button>
      <dialog
        ref={ref}
        id={dialogId}
        aria-label={t('menu.title')}
        onClose={() => setOpen(false)}
        className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto bg-bg p-0 text-text backdrop:bg-bg"
      >
        <div className="flex min-h-full flex-col px-4 pb-6 md:px-8">
          <div className="flex h-16 shrink-0 items-center justify-between gap-3">
            <div onClick={close}>
              <Lockup hotelName={hotelName} tone="dark" />
            </div>
            <button
              type="button"
              aria-label={t('menu.close')}
              onClick={close}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-control"
            >
              <X aria-hidden className="size-6" />
            </button>
          </div>
          <nav aria-label={t('nav.label')} className="mt-2">
            <ul>
              {NAV_ITEMS.map((item) => {
                const active = isActivePath(pathname, item.href)
                return (
                  <li key={item.key} className="border-b border-border-soft">
                    <Link
                      href={item.href}
                      onClick={close}
                      aria-current={active ? 'page' : undefined}
                      className="flex min-h-12 items-center text-lg text-heading aria-[current=page]:font-semibold"
                    >
                      <span
                        className={
                          active
                            ? 'border-b-2 border-primary pb-0.5'
                            : 'border-b-2 border-transparent pb-0.5'
                        }
                      >
                        {t(`nav.${item.key}`)}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>
          <div className="mt-auto pt-8">
            <div className="flex justify-center md:hidden">
              <LanguageSwitcher variant="inline" flags onSelect={close} />
            </div>
            <BookingLink
              action={action}
              size="lg"
              onClick={close}
              disabled={bookingBusy}
              className="mt-3 w-full"
            />
          </div>
        </div>
      </dialog>
    </>
  )
}
