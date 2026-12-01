'use client'

// `/manage-booking` (S01–S03). Một trang, ba màn: mở liên kết khi trang đang giữ liên kết, "kiểm tra email" sau lần
// gửi, còn lại là biểu mẫu tra cứu. Mở trang không dùng liên kết và không gửi gì.

import { useLocale, useTranslations } from 'next-intl'
import { useEffect } from 'react'
import { hasLinkToken } from '@/features/manage-booking/client/link-token'
import { manageBooking, useLinkToken, useManage } from '@/features/manage-booking/client/use-manage'
import type { Locale } from '@/features/manage-booking/model'
import { useRouter } from '@/i18n/navigation'
import { BannerDock } from '../BannerDock'
import { HeroBanner, type HeroProps } from '../HeroBanner'
import { CheckEmail } from './CheckEmail'
import { LinkEntry } from './LinkEntry'
import { LookupCard } from './LookupCard'
import { BOOKING_PATH, type Contact } from './shared'
import { StatusGuide } from './StatusGuide'

export type LookupViewProps = {
  hotelName: string
  contact: Contact
  image?: HeroProps['image']
}

export function LookupView({ hotelName, contact, image }: LookupViewProps) {
  const t = useTranslations('manageBooking.hero')
  const locale: Locale = useLocale() === 'en' ? 'en' : 'vi'
  const router = useRouter()
  const state = useManage()
  const holding = useLinkToken()
  const { phase } = state.link
  const linking = holding || phase !== 'idle'

  useEffect(() => manageBooking.mount('lookup'), [])
  // Có liên kết mới thì không hỏi phiên cũ: xác nhận liên kết sẽ thay phiên đó. Hỏi thẳng bộ giữ liên kết vì lượt
  // gắn trang đầu tiên còn dùng giá trị của server.
  useEffect(() => {
    if (!linking && !hasLinkToken()) void manageBooking.probeSession(locale)
  }, [locale, linking])
  // Trang chi tiết nhận bàn giao khi mở xong; tới lúc đó màn mở liên kết vẫn ở trạng thái đang mở.
  useEffect(() => {
    if (phase === 'opened') router.replace(BOOKING_PATH)
  }, [phase, router])

  if (linking) {
    return <LinkEntry hotelName={hotelName} contact={contact} link={state.link} />
  }
  if (state.lookup.phase === 'sent') {
    return <CheckEmail hotelName={hotelName} contact={contact} />
  }
  return (
    <>
      <HeroBanner
        title={t('title')}
        eyebrow={t('eyebrow')}
        description={t('description')}
        image={image}
        size="page"
        overlap
      />
      <BannerDock>
        <div className="mx-auto max-w-[944px]">
          <LookupCard lookup={state.lookup} openSession={state.openSession} contact={contact} />
        </div>
      </BannerDock>
      <StatusGuide hotelName={hotelName} />
    </>
  )
}
