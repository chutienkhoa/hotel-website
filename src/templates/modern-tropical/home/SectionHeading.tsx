import type { AppLocale } from '@/i18n/locales'
import type { ReactNode } from 'react'

// Cỡ tiêu đề theo từng mục của M01; `about` theo M11.
const SIZES = {
  rooms: 'text-[28px] md:text-[34px] xl:text-[41px]',
  story: 'text-[28px] md:text-[32px] xl:text-[35px]',
  gallery: 'text-2xl md:text-[28px] xl:text-[31px]',
  location: 'text-2xl xl:text-[28px]',
  about: 'text-[26px] leading-[1.2] break-words md:text-[30px] xl:text-[32px]',
}

// Trang Giới thiệu dùng eyebrow nhỏ hơn và cách tiêu đề xa hơn một chút (PO, 2026-11-30).
const EYEBROWS: Partial<Record<keyof typeof SIZES, string>> = {
  about: 'text-xs leading-4 tracking-[0.14em]',
}
const TITLE_GAPS: Partial<Record<keyof typeof SIZES, string>> = { about: 'mt-1.5' }

export function SectionHeading({
  id,
  eyebrow,
  title,
  titleLang,
  size,
  tone = 'eyebrow',
  action,
}: {
  id: string
  eyebrow: string
  /** Vắng thì eyebrow là tiêu đề của mục. */
  title?: string
  titleLang?: AppLocale
  size: keyof typeof SIZES
  /** `strong`: eyebrow đậm hơn cho nền dải đậm và nền ảnh, để đạt 4,5:1. */
  tone?: 'eyebrow' | 'strong'
  action?: ReactNode
}) {
  const Eyebrow = title ? 'p' : 'h2'
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
      <div className="min-w-0">
        <Eyebrow
          id={title ? undefined : id}
          className={`font-semibold uppercase ${EYEBROWS[size] ?? 'text-[13px] tracking-[0.18em]'} ${tone === 'strong' ? 'text-eyebrow-strong' : 'text-eyebrow'}`}
        >
          {eyebrow}
        </Eyebrow>
        {title ? (
          <h2
            id={id}
            lang={titleLang}
            className={`${TITLE_GAPS[size] ?? 'mt-0.5'} ${SIZES[size]} text-balance`}
          >
            {title}
          </h2>
        ) : null}
      </div>
      {action}
    </div>
  )
}
