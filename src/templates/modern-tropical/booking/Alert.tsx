import type { LucideIcon } from 'lucide-react'
import { CloudOff, Info, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { classNames } from '@/components/ui/class-names'

const TONES = {
  info: 'bg-info-bg text-info-fg',
  warning: 'bg-warning-bg text-warning-fg',
  error: 'bg-error-bg text-error-fg',
} as const

const ICONS = { info: Info, warning: TriangleAlert, error: TriangleAlert, offline: CloudOff }

/**
 * Thông báo gọn trong panel và danh sách kết quả (G3–G5). `announce`: xuất hiện sau khi trang đã tải. `size`: `base`
 * cho thông báo trong nội dung trang đặt phòng (chữ 16).
 */
export function Alert({
  tone,
  icon,
  title,
  announce = false,
  size = 'sm',
  className,
  children,
}: {
  tone: keyof typeof TONES
  icon?: LucideIcon
  title: string
  announce?: boolean
  size?: 'sm' | 'base'
  className?: string
  children?: ReactNode
}) {
  const Icon = icon ?? ICONS[tone]
  return (
    <div
      role={announce ? (tone === 'error' ? 'alert' : 'status') : undefined}
      className={classNames(
        'flex gap-2.5 rounded-panel p-3',
        size === 'sm' ? 'text-sm' : 'text-base leading-normal',
        TONES[tone],
        className,
      )}
    >
      <Icon aria-hidden className="mt-0.5 size-5 shrink-0" strokeWidth={1.7} />
      <div className="min-w-0">
        <p className="font-semibold break-words">{title}</p>
        {children ? <div className="mt-0.5">{children}</div> : null}
      </div>
    </div>
  )
}
