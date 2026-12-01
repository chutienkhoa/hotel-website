import type { ReactNode } from 'react'
import type { ContactLink } from '@/features/website-config/view-model'
import { Link } from '@/i18n/navigation'

/** Liên kết liên hệ khách sạn với chữ tùy chỗ: `tel:`/`mailto:` là `<a>`, trang Liên hệ đi qua bộ định tuyến. */
export function HotelLink({
  contact,
  className,
  children,
}: {
  contact: ContactLink
  className: string
  children: ReactNode
}) {
  return contact.external ? (
    <a href={contact.href} className={className}>
      {children}
    </a>
  ) : (
    <Link href={contact.href} className={className}>
      {children}
    </Link>
  )
}
