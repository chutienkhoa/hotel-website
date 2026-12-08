'use client'

import { Minus, Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'

const BUTTON =
  'flex size-11 items-center justify-center text-primary cursor-pointer hover:bg-note-bg ' +
  'aria-disabled:cursor-not-allowed aria-disabled:text-control-border aria-disabled:hover:bg-transparent'

/**
 * Bộ tăng giảm (G1, G6). Nút ở giới hạn dùng `aria-disabled` để giữ focus của người dùng bàn phím; giá trị được
 * đọc lại khi đổi.
 */
export function Stepper({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}) {
  const t = useTranslations('search')
  const button = (step: -1 | 1) => {
    const blocked = step < 0 ? value <= min : value >= max
    const Icon = step < 0 ? Minus : Plus
    return (
      <button
        type="button"
        className={BUTTON}
        aria-label={t(step < 0 ? 'decrease' : 'increase', { label })}
        aria-disabled={blocked || undefined}
        onClick={() => {
          if (!blocked) onChange(value + step)
        }}
      >
        <Icon aria-hidden className="size-5" />
      </button>
    )
  }
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex items-center overflow-hidden rounded-control border border-control-border bg-surface-card"
    >
      {button(-1)}
      <output aria-live="polite" className="min-w-9 text-center font-semibold text-heading">
        {value}
      </output>
      {button(1)}
    </div>
  )
}
