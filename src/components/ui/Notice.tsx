import { CircleCheck, CircleX, Info, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'

export type NoticeTone = 'info' | 'success' | 'warning' | 'error'

const TONES = {
  info: { className: 'bg-note-bg text-text', Icon: Info },
  success: { className: 'bg-success-bg text-success-fg', Icon: CircleCheck },
  warning: { className: 'bg-warning-bg text-warning-fg', Icon: TriangleAlert },
  error: { className: 'bg-error-bg text-error-fg', Icon: CircleX },
} as const

/** `announce`: chỉ bật khi nội dung xuất hiện sau khi trang đã tải. */
export function Notice({
  tone = 'info',
  title,
  announce = false,
  children,
}: {
  tone?: NoticeTone
  title: string
  announce?: boolean
  children?: ReactNode
}) {
  const { className, Icon } = TONES[tone]
  const role = announce ? (tone === 'error' ? 'alert' : 'status') : undefined
  return (
    <div role={role} className={`flex gap-3 rounded-panel p-4 ${className}`}>
      <Icon aria-hidden className="mt-0.5 size-6 shrink-0" />
      <div>
        <p className="font-semibold">{title}</p>
        {children ? <div className="mt-1 text-sm">{children}</div> : null}
      </div>
    </div>
  )
}
