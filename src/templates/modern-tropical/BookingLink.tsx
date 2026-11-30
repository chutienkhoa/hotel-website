import { useTranslations } from 'next-intl'
import { buttonClass, type ButtonSize } from '@/components/ui/Button'
import type { BookingAction } from '@/features/website-config/view-model'
import { Link } from '@/i18n/navigation'

/** Nút đặt phòng; khi đặt trực tuyến đóng, giữ vị trí và kiểu nhưng thành hành động liên hệ (U-6). */
export function BookingLink({
  action,
  size = 'md',
  className,
  onClick,
}: {
  action: BookingAction
  size?: ButtonSize
  className?: string
  onClick?: () => void
}) {
  const t = useTranslations('shell.cta')
  const label = t(action.kind === 'book' ? 'book' : 'contactToBook')
  const classes = buttonClass({ size }, className)
  if (action.kind === 'contact' && action.external) {
    return (
      <a href={action.href} className={classes} onClick={onClick}>
        {label}
      </a>
    )
  }
  return (
    <Link href={action.href} className={classes} onClick={onClick}>
      {label}
    </Link>
  )
}
