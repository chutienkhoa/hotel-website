// Mảnh dùng chung của các màn quản lý đặt phòng (Cổng 6): liên hệ khách sạn, lá trang trí, khối giữa trang.

import { Mail, Phone } from 'lucide-react'
import { useTranslations } from 'next-intl'
import Image from 'next/image'
import type { ReactNode } from 'react'
import { mailHref, phoneHref, type SiteView } from '@/features/website-config/view-model'
import { Link } from '@/i18n/navigation'

export type Contact = SiteView['contact']

export const BOOKING_PATH = '/manage-booking/booking'
export const LOOKUP_PATH = '/manage-booking'

/** Liên kết chữ trong khối giữa trang: vùng chạm 44 px. */
export const TEXT_LINK =
  'inline-flex min-h-11 cursor-pointer items-center font-semibold text-primary underline underline-offset-4'

const CHANNEL = 'inline-flex min-h-11 min-w-0 items-center gap-2 font-semibold text-primary'

/** Điện thoại và email khách sạn công bố, một hàng. Không có kênh nào thì dẫn tới trang Liên hệ. */
export function ContactRow({ contact, intro }: { contact: Contact; intro: string }) {
  const t = useTranslations('manageBooking.contact')
  const phone = phoneHref(contact.phone)
  const mail = mailHref(contact.email)
  return (
    <div className="text-center">
      <p className="text-balance">{intro}</p>
      <ul className="mt-1 flex flex-wrap items-center justify-center gap-x-6">
        {contact.phone ? (
          <li className="min-w-0">
            {phone ? (
              <a href={phone} aria-label={`${t('phone')}: ${contact.phone}`} className={CHANNEL}>
                <Phone aria-hidden className="size-5 shrink-0" strokeWidth={1.7} />
                <span className="underline underline-offset-4">{contact.phone}</span>
              </a>
            ) : (
              <span className={CHANNEL}>
                <Phone aria-hidden className="size-5 shrink-0" strokeWidth={1.7} />
                {contact.phone}
              </span>
            )}
          </li>
        ) : null}
        {contact.email ? (
          <li className="min-w-0">
            {mail ? (
              <a href={mail} aria-label={`${t('email')}: ${contact.email}`} className={CHANNEL}>
                <Mail aria-hidden className="size-5 shrink-0" strokeWidth={1.7} />
                <span className="min-w-0 break-all">{contact.email}</span>
              </a>
            ) : (
              <span className={CHANNEL}>
                <Mail aria-hidden className="size-5 shrink-0" strokeWidth={1.7} />
                <span className="min-w-0 break-all">{contact.email}</span>
              </span>
            )}
          </li>
        ) : null}
        {!contact.phone && !contact.email ? (
          <li>
            <Link href="/contact" className={TEXT_LINK}>
              {t('page')}
            </Link>
          </li>
        ) : null}
      </ul>
    </div>
  )
}

const DECORATION = '/images/modern-tropical/decoration'

/**
 * Lá ở hai góc như mockup Cổng 6, từ ảnh trang trí sẵn có của template. Chỉ trang trí: không đọc được, không nhận
 * thao tác. `corner="top"`: chỉ lá trên trái (trang chi tiết, từ 1280 để không đè nội dung).
 */
export function Leaves({ corner = 'both' }: { corner?: 'both' | 'top' }) {
  return (
    <div aria-hidden className="mt-leaves" data-corner={corner}>
      <Image
        src={`${DECORATION}/palm-frond.webp`}
        alt=""
        width={1172}
        height={1342}
        sizes="(min-width: 80rem) 280px, 140px"
        className="mt-leaf mt-leaf-top"
      />
      {corner === 'both' ? (
        <Image
          src={`${DECORATION}/green-leaves.webp`}
          alt=""
          width={1155}
          height={1362}
          sizes="(min-width: 80rem) 300px, 160px"
          className="mt-leaf mt-leaf-bottom"
        />
      ) : null}
    </div>
  )
}

/** Trang một cột canh giữa (S02, S03). Cao hết phần nội dung để lá góc dưới nằm sát chân trang. */
export function CenteredPage({ children }: { children: ReactNode }) {
  return (
    <div className="mt-centered relative isolate overflow-hidden">
      <Leaves />
      {/* Đệm đáy dưới 1024 px chừa chỗ để lá không nằm sau chữ liên hệ. */}
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center px-4 pt-10 pb-32 text-center md:px-8 md:pb-48 lg:pb-14">
        {children}
      </div>
    </div>
  )
}
