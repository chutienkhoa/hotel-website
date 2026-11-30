import { LoaderCircle } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ButtonHTMLAttributes } from 'react'
import { classNames } from './class-names'

export type ButtonVariant = 'primary' | 'secondary' | 'text' | 'danger'
/** `header`: nút đặt phòng trên header, gọn hơn ở màn hẹp. */
export type ButtonSize = 'md' | 'lg' | 'header'

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-control border text-center font-semibold leading-tight transition-colors ' +
  // Vô hiệu thật mới đổi sang xám; đang xử lý giữ nguyên diện mạo.
  '[&:disabled:not([aria-busy])]:cursor-not-allowed [&:disabled:not([aria-busy])]:bg-neutral-bg [&:disabled:not([aria-busy])]:text-muted [&:disabled:not([aria-busy])]:border-neutral-bg'

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'border-transparent bg-primary text-on-primary hover:bg-primary-hover',
  secondary: 'border-primary text-primary hover:bg-note-bg',
  text: 'border-transparent text-primary underline-offset-4 hover:underline',
  danger: 'border-transparent bg-danger text-on-primary hover:bg-danger-strong',
}

const SIZES: Record<ButtonSize, string> = {
  md: 'min-h-[45px] px-5 py-2 text-[15px]',
  lg: 'min-h-12 px-6 py-2.5 text-base',
  header: 'min-h-[45px] max-w-30 px-3 py-2 text-sm md:max-w-none md:px-5 md:text-[15px]',
}

/**
 * Dùng chung cho `<button>` và liên kết trông như nút. `className` chỉ thêm thuộc tính mà biến thể và cỡ
 * chưa đặt: hai lớp Tailwind cùng thuộc tính không ghi đè nhau theo thứ tự viết.
 */
export function buttonClass(
  options: { variant?: ButtonVariant; size?: ButtonSize } = {},
  className?: string,
): string {
  const { variant = 'primary', size = 'md' } = options
  return classNames(BASE, VARIANTS[variant], SIZES[size], className)
}

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
  busy?: boolean
}

export function Button({
  variant,
  size,
  busy,
  disabled,
  className,
  children,
  type = 'button',
  ...rest
}: Props) {
  const t = useTranslations('ui')
  return (
    <button
      {...rest}
      type={type}
      aria-busy={busy || undefined}
      disabled={disabled || busy}
      className={buttonClass({ variant, size }, classNames(busy && 'relative', className))}
    >
      {busy ? (
        <>
          <LoaderCircle aria-hidden className="absolute size-5 animate-spin" />
          <span className="sr-only">{t('processing')}</span>
          {/* Nội dung vẫn chiếm chỗ để nút giữ bề rộng. */}
          <span className="inline-flex items-center gap-2 opacity-0">{children}</span>
        </>
      ) : (
        children
      )}
    </button>
  )
}
