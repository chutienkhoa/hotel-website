import type { ReactNode } from 'react'

// Cỡ tiêu đề theo từng mục của M01.
const SIZES = {
  rooms: 'text-[28px] md:text-[34px] xl:text-[41px]',
  story: 'text-[28px] md:text-[32px] xl:text-[35px]',
  gallery: 'text-2xl md:text-[28px] xl:text-[31px]',
  location: 'text-2xl xl:text-[28px]',
}

export function SectionHeading({
  id,
  eyebrow,
  title,
  size,
  tone = 'eyebrow',
  action,
}: {
  id: string
  eyebrow: string
  title: string
  size: keyof typeof SIZES
  /** `strong`: eyebrow đậm hơn cho nền dải đậm và nền ảnh, để đạt 4,5:1. */
  tone?: 'eyebrow' | 'strong'
  action?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
      <div className="min-w-0">
        <p
          className={`text-[13px] font-semibold tracking-[0.18em] uppercase ${tone === 'strong' ? 'text-eyebrow-strong' : 'text-eyebrow'}`}
        >
          {eyebrow}
        </p>
        <h2 id={id} className={`mt-0.5 ${SIZES[size]} text-balance`}>
          {title}
        </h2>
      </div>
      {action}
    </div>
  )
}
