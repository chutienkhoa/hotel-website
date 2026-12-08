// Mảnh trình bày chung của các màn kết quả đặt phòng (Cổng 5: S4, S5, S6, S9, S10).

import { Info, TriangleAlert, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { classNames } from '@/components/ui/class-names'

export const PANEL = 'rounded-panel border border-border-soft bg-surface-card p-4 md:p-6'
export const PANEL_TITLE = 'font-body text-xl leading-normal font-semibold'

const TONES = {
  success: 'bg-success-bg text-success-fg',
  warning: 'bg-warning-bg text-warning-fg',
  error: 'bg-error-bg text-error-fg',
  info: 'bg-info-bg text-info-fg',
  neutral: 'bg-neutral-bg text-neutral-fg',
} as const

export type Tone = keyof typeof TONES

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={classNames(
        'inline-flex rounded-full px-3 py-1 text-[15px] leading-normal font-semibold',
        TONES[tone],
      )}
    >
      {children}
    </span>
  )
}

export function Medallion({ icon: Icon, tone }: { icon: LucideIcon; tone: Tone }) {
  return (
    <span
      className={classNames('flex size-20 items-center justify-center rounded-full', TONES[tone])}
    >
      <Icon aria-hidden className="size-10" strokeWidth={1.6} />
    </span>
  )
}

/**
 * Tiêu đề của một màn vừa xuất hiện thay màn trước trong cùng trang: đưa trang về đầu và đặt focus lên tiêu đề,
 * để người dùng bàn phím và trình đọc màn hình biết nội dung đã đổi.
 */
export function useArrival<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    window.scrollTo(0, 0)
    ref.current?.focus({ preventScroll: true })
  }, [])
  return ref
}

/** Khối "Lưu ý" hoặc "Các bước tiếp theo". `ordered`: đánh số. */
export function Notes({
  title,
  items,
  ordered = false,
}: {
  title: string
  items: readonly ReactNode[]
  ordered?: boolean
}) {
  const List = ordered ? 'ol' : 'ul'
  return (
    <section className="flex gap-3 rounded-panel border border-border-soft bg-note-bg p-4 text-left">
      <Info aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
      <div className="min-w-0">
        <h2 className="font-body text-base leading-normal font-semibold text-primary">{title}</h2>
        <List
          className={classNames(
            'mt-2 space-y-1 pl-5 text-base leading-normal break-words',
            ordered ? 'list-decimal' : 'list-disc',
          )}
        >
          {items.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </List>
      </div>
    </section>
  )
}

/** Cảnh báo vàng nhạt đứng đầu một màn (S8, S9). Xuất hiện thì được đọc lên và nhận focus. */
export function Warning({ title, children }: { title: string; children: ReactNode }) {
  const heading = useArrival<HTMLHeadingElement>()
  return (
    <div role="status" className="flex gap-3 rounded-panel bg-warning-bg p-4 text-warning-fg">
      <TriangleAlert aria-hidden className="mt-1 size-6 shrink-0" strokeWidth={1.6} />
      <div className="min-w-0 text-base leading-normal">
        <h2 ref={heading} tabIndex={-1} className="text-xl break-words outline-none">
          {title}
        </h2>
        {children}
      </div>
    </div>
  )
}
