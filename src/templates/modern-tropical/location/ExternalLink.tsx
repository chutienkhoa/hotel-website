import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

/** Liên kết ngoài mở thẻ mới, báo cho trình đọc màn hình. `href` đã được lọc ở view model. */
export function ExternalLink({
  href,
  className,
  children,
}: {
  href: string
  className?: string
  children: ReactNode
}) {
  const t = useTranslations('location')
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
      <span className="sr-only">{t('newTab')}</span>
    </a>
  )
}
