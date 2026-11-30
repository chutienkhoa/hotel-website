import { Clock, Mail, MapPin, Phone, type LucideIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import type { Text } from '@/features/content/view-model'
import { mailHref, phoneHref, type SiteView } from '@/features/website-config/view-model'
import { ExternalLink } from '../location/ExternalLink'

const LINK = 'hover:underline hover:underline-offset-4'

function Row({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon
  title: string
  children: ReactNode
}) {
  return (
    <li className="flex items-start gap-4 xl:pl-1.5">
      <Icon aria-hidden className="mt-0.5 size-8 shrink-0 text-primary" strokeWidth={1.4} />
      <div className="min-w-0">
        <h3 className="text-xl leading-[1.3] xl:text-[22px]">{title}</h3>
        <div className="mt-0.5 text-[15px] leading-[1.6] break-words">{children}</div>
      </div>
    </li>
  )
}

export function hasDetails(contact: SiteView['contact'], hours?: Text): boolean {
  return Boolean(contact.address || contact.phone || contact.email || hours)
}

/**
 * Bốn dòng liên hệ (M13): địa chỉ, điện thoại, email từ Cài đặt khách sạn, giờ lễ tân từ nội dung công bố. Có
 * `mapUrl` thì địa chỉ là liên kết mở bản đồ ở thẻ mới, hình thức không đổi. Dòng thiếu dữ liệu thì bỏ; không
 * mặc định giờ nào.
 */
export function ContactDetails({
  contact,
  receptionHours,
  mapUrl,
}: {
  contact: SiteView['contact']
  receptionHours?: Text
  mapUrl?: string
}) {
  const t = useTranslations('contact.details')
  const { address, phone, email } = contact
  if (!hasDetails(contact, receptionHours)) return null
  const call = phoneHref(phone)
  const mail = mailHref(email)
  return (
    <ul className="space-y-4">
      {address ? (
        <Row icon={MapPin} title={t('address')}>
          {mapUrl ? (
            <ExternalLink href={mapUrl} className={LINK}>
              {address}
            </ExternalLink>
          ) : (
            <p>{address}</p>
          )}
        </Row>
      ) : null}
      {phone ? (
        <Row icon={Phone} title={t('phone')}>
          {call ? (
            <a href={call} className={LINK}>
              {phone}
            </a>
          ) : (
            <p>{phone}</p>
          )}
        </Row>
      ) : null}
      {email ? (
        <Row icon={Mail} title={t('email')}>
          {mail ? (
            <a href={mail} className={`${LINK} break-all`}>
              {email}
            </a>
          ) : (
            <p className="break-all">{email}</p>
          )}
        </Row>
      ) : null}
      {receptionHours ? (
        <Row icon={Clock} title={t('hours')}>
          <p lang={receptionHours.lang}>{receptionHours.text}</p>
        </Row>
      ) : null}
    </ul>
  )
}
