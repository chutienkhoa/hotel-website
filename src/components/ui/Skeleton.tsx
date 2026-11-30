import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { classNames } from './class-names'

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={classNames('animate-pulse rounded-control bg-neutral-bg', className)}
    />
  )
}

/** Vùng đang tải: các khối giữ đúng hình bố cục, chữ trạng thái cho công nghệ hỗ trợ. */
export function LoadingRegion({ children }: { children: ReactNode }) {
  const t = useTranslations('states')
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">{t('loading')}</span>
      {children}
    </div>
  )
}
