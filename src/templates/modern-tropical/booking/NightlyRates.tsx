'use client'

import { ChevronDown, ChevronUp } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useId, useState } from 'react'
import { classNames } from '@/components/ui/class-names'
import { formatDate } from '@/features/booking/dates'
import type { NightRate } from '@/features/booking/view-model'

/** Giá từng đêm của MỘT phòng, đúng chuỗi PMS trả; không cộng, không trung bình (BR6-01, 07). */
export function NightsTable({ nights, caption }: { nights: NightRate[]; caption: string }) {
  const locale = useLocale()
  return (
    <table className="w-full border-collapse text-[13px]">
      <caption className="sr-only">{caption}</caption>
      <tbody>
        {nights.map((night) => (
          <tr key={night.date} className="border-t border-border-soft">
            <th scope="row" className="py-0.5 text-left font-normal">
              {formatDate(night.date, locale, 'short')}
            </th>
            <td className="py-0.5 text-right font-semibold whitespace-nowrap">{night.price}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/**
 * Nút "Giá từng đêm" mở bảng tại chỗ. `layout`: `row` đặt nút cùng hàng tên phòng (báo giá); `stack` đặt dưới
 * giá (hàng phòng).
 */
export function NightlyRates({
  nights,
  name,
  note,
  heading,
  initiallyOpen = false,
  className,
  tableClassName,
}: {
  nights: NightRate[]
  /** Tên phòng, để nút và bảng có tên riêng. */
  name: string
  /** Dòng nhỏ trên bảng ("Giá cho một phòng"). */
  note?: string
  /** Nội dung cùng hàng với nút. */
  heading?: React.ReactNode
  initiallyOpen?: boolean
  className?: string
  tableClassName?: string
}) {
  const t = useTranslations('booking.results')
  const [open, setOpen] = useState(initiallyOpen)
  const id = useId()
  const Icon = open ? ChevronUp : ChevronDown
  return (
    <div className={classNames('w-full', className)}>
      <div
        className={classNames('flex items-center gap-2.5', Boolean(heading) && 'justify-between')}
      >
        {heading}
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          aria-label={`${t('nightly')}: ${name}`}
          onClick={() => setOpen((value) => !value)}
          className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1 text-sm font-semibold text-primary"
        >
          <span className="underline underline-offset-4">{t('nightly')}</span>
          <Icon aria-hidden className="size-4" />
        </button>
      </div>
      <div id={id} hidden={!open} className={tableClassName}>
        {note ? <p className="mb-1 text-[13px] text-muted">{note}</p> : null}
        <NightsTable nights={nights} caption={`${t('nightly')}: ${name}`} />
      </div>
    </div>
  )
}
