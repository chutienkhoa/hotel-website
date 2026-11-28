import { Ban, CalendarX, CircleCheck, CircleX, Hourglass } from 'lucide-react'
import type { ReactNode } from 'react'

export type BadgeTone = 'success' | 'warning' | 'error' | 'neutral' | 'info'

const TONES = {
  success: { className: 'bg-success-bg text-success-fg', Icon: CircleCheck },
  warning: { className: 'bg-warning-bg text-warning-fg', Icon: Hourglass },
  error: { className: 'bg-error-bg text-error-fg', Icon: CircleX },
  neutral: { className: 'bg-neutral-bg text-neutral-fg', Icon: Ban },
  info: { className: 'bg-info-bg text-info-fg', Icon: CalendarX },
} as const

/** Trạng thái luôn có chữ và icon, không chỉ màu. Ánh xạ trạng thái nghiệp vụ thuộc feature dùng nó. */
export function StatusBadge({ tone, children }: { tone: BadgeTone; children: ReactNode }) {
  const { className, Icon } = TONES[tone]
  return (
    <span
      data-tone={tone}
      className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-semibold ${className}`}
    >
      <Icon aria-hidden className="size-4" />
      {children}
    </span>
  )
}
