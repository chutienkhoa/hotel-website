import { useTranslations } from 'next-intl'
import { buttonClass, type ButtonSize } from '@/components/ui/Button'
import type { BookingAction } from '@/features/website-config/view-model'
import { Link } from '@/i18n/navigation'

/**
 * Nút đặt phòng; khi đặt trực tuyến đóng, giữ vị trí và kiểu nhưng thành hành động liên hệ (U-6). `disabled`: đang
 * gửi hoặc chưa rõ kết quả một lượt đặt (G5-Q12). Hành động liên hệ không bao giờ bị khóa.
 */
export function BookingLink({
  action,
  size = 'md',
  className,
  onClick,
  disabled = false,
}: {
  action: BookingAction
  size?: ButtonSize
  className?: string
  onClick?: () => void
  disabled?: boolean
}) {
  const t = useTranslations('shell.cta')
  const label = t(action.kind === 'book' ? 'book' : 'contactToBook')
  const classes = buttonClass({ size }, className)
  if (disabled && action.kind === 'book') {
    return (
      <button type="button" disabled className={classes}>
        {label}
      </button>
    )
  }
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
