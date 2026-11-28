import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

/** Khối trạng thái chung (rỗng, lỗi, không tìm thấy, tạm gián đoạn): icon, tiêu đề, một câu, hành động. */
export function StateView({
  icon: Icon,
  title,
  description,
  actions,
  level = 1,
}: {
  icon: LucideIcon
  title: string
  description: string
  actions?: ReactNode
  level?: 1 | 2
}) {
  const Heading = level === 1 ? 'h1' : 'h2'
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-16 text-center">
      <span className="flex size-20 items-center justify-center rounded-full bg-note-bg text-primary">
        <Icon aria-hidden className="size-9" strokeWidth={1.5} />
      </span>
      <Heading className="mt-5 text-3xl md:text-4xl">{title}</Heading>
      <p className="mt-3 text-muted">{description}</p>
      {actions ? <div className="mt-7 flex flex-wrap justify-center gap-3">{actions}</div> : null}
    </div>
  )
}
