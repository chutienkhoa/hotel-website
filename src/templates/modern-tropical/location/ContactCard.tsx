import { Mail, MapPin, Navigation, Phone, type LucideIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { buttonClass } from '@/components/ui/Button'
import { mailHref, phoneHref, type SiteView } from '@/features/website-config/view-model'
import { ExternalLink } from './ExternalLink'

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
    <div className="flex items-start gap-4">
      <Icon aria-hidden className="mt-0.5 size-8 shrink-0 text-primary" strokeWidth={1.4} />
      <div className="min-w-0">
        <h3 className="text-xl leading-[1.3] xl:text-[22px]">{title}</h3>
        <div className="mt-1 text-[15px] leading-[1.6] break-words">{children}</div>
      </div>
    </div>
  )
}

const LINK = 'hover:underline hover:underline-offset-4'

export function hasContactDetails({ address, phone, email }: SiteView['contact']): boolean {
  return Boolean(address || phone || email)
}

/**
 * Thẻ liên hệ cạnh bản đồ (M12): địa chỉ, rồi điện thoại và email, rồi nút chỉ đường, ngăn bằng hai vạch. Dữ
 * liệu liên hệ của Cài đặt khách sạn; nút mở `mapUrl` đã công bố. Dòng thiếu dữ liệu thì bỏ.
 */
export function ContactCard({
  contact,
  directionsUrl,
}: {
  contact: SiteView['contact']
  directionsUrl?: string
}) {
  const t = useTranslations('location')
  const { address, phone, email } = contact
  const call = phoneHref(phone)
  const mail = mailHref(email)
  return (
    <div
      role="group"
      aria-label={t('contact.label')}
      className="flex h-full min-w-0 flex-col justify-center rounded-panel border border-border-soft bg-surface px-5 py-6 xl:px-9 xl:py-7"
    >
      {address ? (
        <Row icon={MapPin} title={t('contact.address')}>
          <p>{address}</p>
        </Row>
      ) : null}
      {phone || email ? (
        <div className={`space-y-4 ${address ? 'mt-5 border-t border-border-soft pt-5' : ''}`}>
          {phone ? (
            <Row icon={Phone} title={t('contact.phone')}>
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
            <Row icon={Mail} title={t('contact.email')}>
              {mail ? (
                <a href={mail} className={`${LINK} break-all`}>
                  {email}
                </a>
              ) : (
                <p className="break-all">{email}</p>
              )}
            </Row>
          ) : null}
        </div>
      ) : null}
      {directionsUrl ? (
        <div className="mt-5 border-t border-border-soft pt-5 xl:pt-6">
          <ExternalLink href={directionsUrl} className={buttonClass({ size: 'lg' }, 'w-full')}>
            <Navigation aria-hidden className="size-5" strokeWidth={1.7} />
            {t('directions')}
          </ExternalLink>
        </div>
      ) : null}
    </div>
  )
}
