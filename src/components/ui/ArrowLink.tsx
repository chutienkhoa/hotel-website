import { ArrowRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from '@/i18n/navigation'

/** Liên kết mũi tên ở góc phải tiêu đề mục (M01, M09). */
export function ArrowLink({
  href,
  prefetch,
  children,
}: {
  href: string
  /** `false` khi trang đích chưa dựng: tải trước chỉ tốn lời gọi PMS. */
  prefetch?: boolean
  children: ReactNode
}) {
  return (
    <Link
      href={href}
      prefetch={prefetch}
      className="group inline-flex min-h-11 items-center gap-2.5 text-[15px] font-semibold text-heading underline-offset-4 hover:underline"
    >
      {children}
      <ArrowRight
        aria-hidden
        className="size-4 shrink-0 transition-transform group-hover:translate-x-1"
      />
    </Link>
  )
}
