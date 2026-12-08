// Ô đồng ý của bước Xem lại (G5-Q1, G5-Q2): chưa chọn sẵn; lời đồng ý gồm điều kiện đặt cọc khi phải cọc, và nói rõ
// "giá và điều kiện mới" khi báo giá vừa đổi. Liên kết mở ba trang chính sách, giữ nguyên bộ nhớ trang.

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { CheckboxField } from '@/components/ui/CheckboxField'
import { Link } from '@/i18n/navigation'

/**
 * Liên kết trong câu, giãn dòng 24: đệm dọc 2 cho vùng bấm cao đúng một dòng (24) — không đẩy dòng và không lấn sang
 * liên kết của dòng kề.
 */
const LINK = 'py-0.5 font-semibold text-primary underline underline-offset-4'

const policy = (href: string) =>
  function PolicyLink(chunks: ReactNode) {
    return (
      <Link href={href} className={LINK}>
        {chunks}
      </Link>
    )
  }

export function ConsentBlock({
  accepted,
  deposit,
  changed,
  onChange,
}: {
  accepted: boolean
  /** Phải đặt cọc. */
  deposit: boolean
  /** Giá hoặc điều kiện khác báo giá khách đã xem trước đó. */
  changed: boolean
  onChange: (accepted: boolean) => void
}) {
  const t = useTranslations('booking.checkout.review')
  const key = changed
    ? deposit
      ? 'consentChangedWithDeposit'
      : 'consentChanged'
    : deposit
      ? 'consentWithDeposit'
      : 'consent'
  return (
    <div className="mt-3 text-base leading-6">
      <CheckboxField
        align="start"
        checked={accepted}
        onChange={(event) => onChange(event.target.checked)}
        label={
          <span className="min-w-0">
            {t.rich(key, {
              cancellation: policy('/cancellation-policy'),
              terms: policy('/terms'),
              privacy: policy('/privacy'),
            })}
          </span>
        }
      />
    </div>
  )
}
