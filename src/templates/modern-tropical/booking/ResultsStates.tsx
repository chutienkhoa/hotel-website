import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Skeleton } from '@/components/ui/Skeleton'

/** Khối trạng thái trong danh sách kết quả (G5). */
export function StateCard({
  icon: Icon,
  title,
  description,
  actions,
}: {
  icon: LucideIcon
  title: string
  description: string
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center rounded-panel border border-border-soft bg-surface-card px-4 py-7 text-center">
      <span className="flex size-19 items-center justify-center rounded-full bg-note-bg text-primary">
        <Icon aria-hidden className="size-8" strokeWidth={1.5} />
      </span>
      <h2 className="mt-3 text-xl">{title}</h2>
      <p className="mt-1">{description}</p>
      {actions ? (
        <div className="mt-3.5 flex flex-wrap justify-center gap-2.5">{actions}</div>
      ) : null}
    </div>
  )
}

/** Khung chờ hàng phòng khi tìm tại chỗ. */
export function ResultsSkeleton({ label }: { label: string }) {
  return (
    <>
      <h2 className="font-body text-xl font-semibold">{label}</h2>
      <div aria-hidden className="mt-3 space-y-3">
        {[0, 1].map((row) => (
          <div
            key={row}
            className="grid gap-5 rounded-card border border-border-soft bg-surface-card p-3 md:grid-cols-[220px_minmax(0,1fr)]"
          >
            <Skeleton className="aspect-[1.92] w-full md:aspect-auto md:h-[147px]" />
            <div className="space-y-2">
              <Skeleton className="h-5 w-3/5" />
              <Skeleton className="h-3.5 w-5/6" />
              <Skeleton className="h-3.5 w-2/5" />
            </div>
          </div>
        ))}
      </div>
    </>
  )
}
