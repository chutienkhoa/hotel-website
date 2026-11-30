'use client'

import { ChevronDown, Globe } from 'lucide-react'
import NextLink from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import { Suspense, useEffect, useId, useRef, useState } from 'react'
import { usePathname } from '@/i18n/navigation'
import { routing } from '@/i18n/routing'
import { localeHref } from './navigation'

type Variant = 'menu' | 'inline'
type Props = {
  variant: Variant
  /** Khách đã chọn ngôn ngữ: nơi chứa bộ đổi ngôn ngữ tự đóng. */
  onSelect?: () => void
}
const LABELS = { vi: ['vi', 'shortVi'], en: ['en', 'shortEn'] } as const
// Chân trang liệt kê theo thứ tự mockup: "EN | VI".
const INLINE_ORDER = ['en', 'vi'] as const

function Switcher({ variant, onSelect, query }: Props & { query: string }) {
  const t = useTranslations('shell.language')
  const locale = useLocale()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const listId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    function onPointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false)
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setOpen(false)
      buttonRef.current?.focus()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  // Đóng ngay khi chọn: trang đang mở còn đó tới khi trang mới sẵn sàng (chọn lại ngôn ngữ đang dùng thì vỏ
  // không dựng lại), nên danh sách hay menu mobile không được che nó và spinner.
  function choose() {
    if (open) {
      setOpen(false)
      buttonRef.current?.focus()
    }
    onSelect?.()
  }

  // `next/link` (chuyển trang client-side) với đường dẫn tự dựng, không dùng `Link locale=…` của next-intl:
  // cách đó ép tiền tố `/vi` rồi chuyển hướng. Đổi segment `[locale]` làm server dựng lại layout, nên
  // `<html lang>` và nội dung server đổi theo mà không tải lại tài liệu.
  const link = (target: (typeof routing.locales)[number], short: boolean, className: string) => (
    <NextLink
      href={localeHref(pathname, target, routing.defaultLocale, query)}
      prefetch={false}
      onClick={choose}
      hrefLang={target}
      lang={target}
      aria-current={target === locale ? 'true' : undefined}
      aria-label={short ? t(LABELS[target][0]) : undefined}
      className={className}
    >
      {t(LABELS[target][short ? 1 : 0])}
    </NextLink>
  )

  if (variant === 'inline') {
    return (
      <ul aria-label={t('label')} className="flex items-center">
        {INLINE_ORDER.map((target, index) => (
          <li key={target} className="flex items-center">
            {index > 0 ? <span aria-hidden className="h-4 w-px bg-current/30" /> : null}
            {link(
              target,
              true,
              // Mockup không đánh dấu ngôn ngữ hiện tại bằng hình thức; `aria-current` vẫn báo cho trình đọc.
              'inline-flex min-h-11 min-w-11 items-center justify-center text-[15px] hover:underline hover:underline-offset-8',
            )}
          </li>
        ))}
      </ul>
    )
  }

  const current = locale === 'en' ? 'en' : 'vi'
  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`${t('label')}: ${t(LABELS[current][0])}`}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-control px-2 text-[15px] text-heading"
      >
        <Globe aria-hidden className="size-5" strokeWidth={1.6} />
        {t(LABELS[current][1])}
        <ChevronDown aria-hidden className="size-4" />
      </button>
      <ul
        id={listId}
        hidden={!open}
        className="absolute right-0 z-30 mt-1 min-w-40 rounded-panel border border-border-soft bg-surface-card p-1 shadow-panel"
      >
        {routing.locales.map((target) => (
          <li key={target}>
            {link(
              target,
              false,
              'flex min-h-11 cursor-pointer items-center rounded-control px-3 hover:bg-note-bg aria-[current=true]:font-semibold',
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

function SwitcherWithQuery(props: Props) {
  return <Switcher {...props} query={useSearchParams().toString()} />
}

/** Đổi ngôn ngữ nhưng giữ nguyên trang và tham số công khai trên URL. */
export function LanguageSwitcher(props: Props) {
  return (
    <Suspense fallback={<Switcher {...props} query="" />}>
      <SwitcherWithQuery {...props} />
    </Suspense>
  )
}
