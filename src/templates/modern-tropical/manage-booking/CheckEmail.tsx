'use client'

// "Kiểm tra email" (S02). Hiện sau MỌI lần gửi đúng dạng, khớp hay không: không nói đặt phòng có tồn tại, không nói
// thư đã được gửi, không nhắc lại mã hay email khách đã nhập (chống dò, BE-19 MB-02).

import { MailOpen } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { Button } from '@/components/ui/Button'
import { manageBooking } from '@/features/manage-booking/client/use-manage'
import { Notes, useArrival } from '../booking/checkout/parts'
import { CenteredPage, ContactRow, type Contact } from './shared'

export function CheckEmail({ hotelName, contact }: { hotelName: string; contact: Contact }) {
  const t = useTranslations('manageBooking.sent')
  const locale = useLocale()
  const heading = useArrival<HTMLHeadingElement>()
  const notes = [
    t('spam'),
    t('sender', { hotel: hotelName }),
    t('once'),
    t('wait'),
    // Email của PMS dùng ngôn ngữ đã lưu của đặt phòng, không theo trang đang mở (WEB-I18N-01 M5).
    ...(locale !== 'vi' ? [t('emailLanguage')] : []),
  ]
  return (
    <CenteredPage>
      <span className="flex h-24 w-44 items-center justify-center rounded-[50%] bg-note-bg text-primary">
        <MailOpen aria-hidden className="size-16" strokeWidth={1.3} />
      </span>
      <div role="status">
        <h1
          ref={heading}
          tabIndex={-1}
          className="mt-5 text-3xl text-balance outline-none md:text-[2.5rem]"
        >
          {t('title')}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-lg text-balance md:text-xl">{t('description')}</p>
      </div>
      <div className="mt-6 w-full max-w-2xl">
        <Notes title={t('notesTitle')} items={notes} />
      </div>
      <Button
        size="lg"
        className="mt-6 min-h-14 w-full max-w-sm"
        onClick={() => manageBooking.restartLookup()}
      >
        {t('back')}
      </Button>
      <div className="mt-5">
        <ContactRow contact={contact} intro={t('missing')} />
      </div>
    </CenteredPage>
  )
}
