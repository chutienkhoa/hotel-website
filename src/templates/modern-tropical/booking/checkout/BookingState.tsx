import { Clock, Mail, Phone, type LucideIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import type { Text } from '@/features/content/view-model'
import { mailHref, phoneHref, type SiteView } from '@/features/website-config/view-model'

export type SupportInfo = { contact: SiteView['contact']; hours?: Text }

const ROW =
  'flex min-h-11 items-center gap-3 rounded-control border border-border-soft bg-surface-card px-3 py-2'

/**
 * Điện thoại, email, giờ lễ tân: chỉ hiện cái khách sạn công bố. Không có gì thì không dựng khối. `flush`: chiếm cả
 * cột chứa nó (màn kết quả).
 */
export function Support({ contact, hours, flush = false }: SupportInfo & { flush?: boolean }) {
  const t = useTranslations('booking.checkout.states.support')
  const phone = phoneHref(contact.phone)
  const mail = mailHref(contact.email)
  if (!contact.phone && !contact.email && !hours) return null
  return (
    <section
      className={`w-full rounded-panel bg-note-bg p-4 text-left ${flush ? '' : 'mt-6 max-w-md'}`}
    >
      <h3 className="font-body text-[15px] font-semibold text-heading">{t('title')}</h3>
      <p className="mt-1 text-sm">{t('description')}</p>
      <ul className="mt-3 space-y-2 text-[15px]">
        {contact.phone ? (
          <li>
            {phone ? (
              <a href={phone} aria-label={`${t('phone')}: ${contact.phone}`} className={ROW}>
                <Phone aria-hidden className="size-5 shrink-0" strokeWidth={1.6} />
                {contact.phone}
              </a>
            ) : (
              <p className={ROW}>
                <Phone aria-hidden className="size-5 shrink-0" strokeWidth={1.6} />
                <span className="sr-only">{t('phone')}: </span>
                {contact.phone}
              </p>
            )}
          </li>
        ) : null}
        {contact.email ? (
          <li>
            {mail ? (
              <a href={mail} aria-label={`${t('email')}: ${contact.email}`} className={ROW}>
                <Mail aria-hidden className="size-5 shrink-0" strokeWidth={1.6} />
                <span className="min-w-0 break-all">{contact.email}</span>
              </a>
            ) : (
              <p className={ROW}>
                <Mail aria-hidden className="size-5 shrink-0" strokeWidth={1.6} />
                <span className="sr-only">{t('email')}: </span>
                <span className="min-w-0 break-all">{contact.email}</span>
              </p>
            )}
          </li>
        ) : null}
        {hours ? (
          <li className={ROW}>
            <Clock aria-hidden className="size-5 shrink-0" strokeWidth={1.6} />
            <span className="sr-only">{t('hours')}: </span>
            <span lang={hours.lang} className="min-w-0 break-words whitespace-pre-line">
              {hours.text}
            </span>
          </li>
        ) : null}
      </ul>
    </section>
  )
}

/**
 * Một trạng thái lỗi hoặc trống của luồng đặt phòng (S11), dùng chung cho các mốc sau: nhãn, icon, tiêu đề, một câu,
 * hành động và thông tin hỗ trợ. Mỗi lúc chỉ hiện MỘT trạng thái. `level` 2 khi trang đã có tiêu đề chính.
 */
export function BookingState({
  icon: Icon,
  badge,
  title,
  description,
  note,
  actions,
  support,
  level = 1,
  announce = false,
}: {
  icon: LucideIcon
  badge: string
  title: string
  description: string
  note?: string
  actions?: ReactNode
  support?: SupportInfo
  level?: 1 | 2
  /** Xuất hiện sau khi trang đã tải: báo cho trình đọc màn hình. */
  announce?: boolean
}) {
  const Heading = level === 1 ? 'h1' : 'h2'
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center rounded-panel border border-border-soft bg-surface-card px-4 py-8 text-center md:px-8">
      <p className="rounded-full bg-warning-bg px-3 py-1 text-[13px] font-semibold text-warning-fg">
        {badge}
      </p>
      <span className="mt-4 flex size-20 items-center justify-center rounded-full bg-note-bg text-primary">
        <Icon aria-hidden className="size-9" strokeWidth={1.5} />
      </span>
      <div role={announce ? 'status' : undefined}>
        <Heading className={level === 1 ? 'mt-4 text-2xl md:text-3xl' : 'mt-4 text-xl'}>
          {title}
        </Heading>
        <p className="mx-auto mt-2 max-w-md">{description}</p>
        {note ? <p className="mx-auto mt-1 max-w-md text-sm text-muted">{note}</p> : null}
      </div>
      {actions ? <div className="mt-5 flex flex-wrap justify-center gap-3">{actions}</div> : null}
      {support ? <Support {...support} /> : null}
    </div>
  )
}
