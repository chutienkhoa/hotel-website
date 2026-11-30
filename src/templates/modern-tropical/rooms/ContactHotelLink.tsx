import { useTranslations } from 'next-intl'
import type { ContactLink } from '@/features/website-config/view-model'
import { Link } from '@/i18n/navigation'

/** "Liên hệ khách sạn": `tel:`/`mailto:` là liên kết thường, trang Liên hệ đi qua bộ định tuyến. */
export function ContactHotelLink({
  contact,
  className,
}: {
  contact: ContactLink
  className: string
}) {
  const t = useTranslations('rooms')
  return contact.external ? (
    <a href={contact.href} className={className}>
      {t('contactHotel')}
    </a>
  ) : (
    <Link href={contact.href} className={className}>
      {t('contactHotel')}
    </Link>
  )
}
