import { Mail, Phone } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { buttonClass } from '@/components/ui/Button'
import { mailHref, phoneHref, type SiteView } from '@/features/website-config/view-model'
import { CARD, CARD_TITLE } from './card'

/** Một cách liên hệ trực tiếp đã lọc: `href` là `tel:` hoặc `mailto:`, `value` là chữ khách sạn nhập. */
export type ContactLink = { kind: 'call' | 'email'; href: string; value: string }

export function directContacts({ phone, email }: SiteView['contact']): ContactLink[] {
  const call = phoneHref(phone)
  const mail = mailHref(email)
  return [
    ...(phone && call ? [{ kind: 'call' as const, href: call, value: phone }] : []),
    ...(email && mail ? [{ kind: 'email' as const, href: mail, value: email }] : []),
  ]
}

/**
 * Thẻ thay biểu mẫu khi lời nhắn chưa nhận được (khách sạn tắt biểu mẫu, máy chủ không gửi được email hoặc nội
 * dung công bố không đọc được): gọi điện, gửi email. Không giả lập việc gửi.
 */
export function DirectContact({ contacts }: { contacts: ContactLink[] }) {
  const t = useTranslations('contact.direct')
  return (
    <div className={CARD}>
      <h2 className={CARD_TITLE}>{t('title')}</h2>
      <p className="mt-2 text-[15px] leading-[1.6]">{t('description')}</p>
      <div className="mt-6 grid gap-3">
        {contacts.map(({ kind, href }, index) => {
          const Icon = kind === 'call' ? Phone : Mail
          return (
            <a
              key={href}
              href={href}
              className={buttonClass(
                { size: 'lg', variant: index === 0 ? 'primary' : 'secondary' },
                'w-full',
              )}
            >
              <Icon aria-hidden className="size-5" strokeWidth={1.7} />
              {t(kind)}
            </a>
          )
        })}
      </div>
    </div>
  )
}
