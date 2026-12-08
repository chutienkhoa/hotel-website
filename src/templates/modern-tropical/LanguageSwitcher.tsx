'use client'

import { Check, ChevronDown, Globe } from 'lucide-react'
import Image from 'next/image'
import NextLink from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import { Suspense, useEffect, useId, useRef, useState } from 'react'
import { LOCALE_CODES, LOCALES, type AppLocale } from '@/i18n/locales'
import { usePathname } from '@/i18n/navigation'
import { usePublishedLocales } from '@/i18n/published'
import { routing } from '@/i18n/routing'
import { localeHref } from './navigation'

type Variant = 'menu' | 'inline'
type Props = {
  variant: Variant
  /** Danh sách `inline` kèm quốc kỳ (menu mobile). Chân trang không kèm để giữ một hàng theo M03. */
  flags?: boolean
  /** Khách đã chọn ngôn ngữ: nơi chứa bộ đổi ngôn ngữ tự đóng. */
  onSelect?: () => void
}
// Khi chỉ có hai ngôn ngữ, chân trang giữ đúng mockup: "EN | VI".
const PAIR_ORDER: readonly AppLocale[] = ['en', 'vi']
// Quốc kỳ đứng trước tên ngôn ngữ (yêu cầu PO 2026-12-08), tệp trong `public/images/modern-tropical/flags`.
const FLAGS: Record<AppLocale, string> = { vi: 'vn', en: 'gb', ja: 'jp', 'zh-CN': 'cn', ko: 'kr' }

/** Chỉ để trang trí: tên ngôn ngữ ngay sau là nhãn. Viền mảnh giữ rõ mép cờ nền trắng trên nền sáng. */
function Flag({ locale }: { locale: AppLocale }) {
  return (
    <Image
      src={`/images/modern-tropical/flags/${FLAGS[locale]}.svg`}
      alt=""
      width={24}
      height={16}
      // Tải sẵn để danh sách mở ra đã có cờ.
      loading="eager"
      className="h-4 w-6 shrink-0 rounded-[2px] ring-1 ring-black/15"
    />
  )
}

function Switcher({ variant, flags, onSelect, query }: Props & { query: string }) {
  const t = useTranslations('shell.language')
  const locale = useLocale()
  const pathname = usePathname()
  const published = usePublishedLocales()
  // Mở trực tiếp một ngôn ngữ chưa công bố thì ngôn ngữ đó vẫn có trong danh sách để được đánh dấu.
  const locales = LOCALE_CODES.filter((code) => code === locale || published.includes(code))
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
  const link = (target: AppLocale, short: boolean, className: string, mark = false) => (
    <NextLink
      href={localeHref(pathname, target, routing.defaultLocale, query)}
      prefetch={false}
      onClick={choose}
      hrefLang={target}
      lang={target}
      aria-current={target === locale ? 'true' : undefined}
      aria-label={short ? LOCALES[target].name : undefined}
      className={className}
    >
      {short ? (
        LOCALES[target].short
      ) : variant === 'menu' || flags ? (
        <span className="inline-flex items-center gap-2.5">
          <Flag locale={target} />
          {LOCALES[target].name}
        </span>
      ) : (
        LOCALES[target].name
      )}
      {mark && target === locale ? <Check aria-hidden className="size-4 shrink-0" /> : null}
    </NextLink>
  )

  if (variant === 'inline' && locales.length <= PAIR_ORDER.length) {
    return (
      <ul aria-label={t('label')} className="flex items-center">
        {PAIR_ORDER.filter((code) => locales.includes(code)).map((target, index) => (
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

  // Nhiều ngôn ngữ: tên bản địa đầy đủ, tự xuống dòng; ngôn ngữ đang dùng được gạch chân.
  if (variant === 'inline') {
    return (
      // `md:pr-3` bù lề âm của chân trang (dành cho cặp chữ tắt có vùng bấm rộng hơn chữ).
      <ul
        aria-label={t('label')}
        className="flex flex-wrap items-center justify-center gap-x-3 md:pr-3"
      >
        {locales.map((target) => (
          <li key={target}>
            {link(
              target,
              false,
              'inline-flex min-h-11 min-w-11 items-center justify-center text-[15px] hover:underline hover:underline-offset-8 aria-[current=true]:font-semibold aria-[current=true]:underline aria-[current=true]:underline-offset-8',
            )}
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`${t('label')}: ${LOCALES[locale].name}`}
        onClick={() => setOpen((value) => !value)}
        className="mt-header-ink inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-control px-2 text-[15px]"
      >
        <Globe aria-hidden className="size-5" strokeWidth={1.6} />
        {LOCALES[locale].short}
        <ChevronDown aria-hidden className="size-4" />
      </button>
      <ul
        id={listId}
        hidden={!open}
        className="absolute right-0 z-30 mt-1 min-w-40 rounded-panel border border-border-soft bg-surface-card p-1 text-text shadow-panel"
      >
        {locales.map((target) => (
          <li key={target}>
            {link(
              target,
              false,
              'flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-control px-3 whitespace-nowrap hover:bg-note-bg aria-[current=true]:font-semibold',
              true,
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
