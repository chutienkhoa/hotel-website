import { useTranslations } from 'next-intl'
import { buttonClass } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import { Link } from '@/i18n/navigation'
import type { BookingAction } from './view-model'

/** Đặt trực tuyến tạm đóng (K-18, U-6): dải cảnh báo kèm cách liên hệ mà dữ liệu hiện có hỗ trợ. */
export function BookingClosedNotice({
  action,
}: {
  action: Extract<BookingAction, { kind: 'contact' }>
}) {
  const t = useTranslations()
  const classes = buttonClass({ variant: 'secondary' }, 'mt-1')
  return (
    <Notice tone="warning" title={t('states.bookingClosed.title')}>
      <p>{t('states.bookingClosed.description')}</p>
      {action.external ? (
        <a href={action.href} className={classes}>
          {t('shell.cta.contactToBook')}
        </a>
      ) : (
        <Link href={action.href} className={classes}>
          {t('shell.cta.contactToBook')}
        </Link>
      )}
    </Notice>
  )
}
