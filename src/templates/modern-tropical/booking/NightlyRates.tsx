'use client'

import { ChevronDown, ChevronUp } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useId, useState } from 'react'
import { classNames } from '@/components/ui/class-names'
import { formatDate } from '@/features/booking/dates'
import type { NightRate } from '@/features/booking/view-model'

/** Giá từng đêm của MỘT phòng, đúng chuỗi PMS trả; không cộng, không trung bình (BR6-01, 07). */
export function NightsTable({
  nights,
  caption,
  large = false,
}: {
  nights: NightRate[]
  caption: string
  /** Cỡ chữ 16 của các khối giá (`summary-type.ts`); hàng phòng trong danh sách giữ cỡ gọn. */
  large?: boolean
}) {
  const locale = useLocale()
  return (
    <table
      className={classNames(
        'w-full border-collapse',
        large ? 'text-base leading-normal' : 'text-[13px]',
      )}
    >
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

/** Số đêm hiện sẵn khi kỳ lưu trú dài. */
const PREVIEW_NIGHTS = 5

/**
 * Bảng giá đêm của khối kiểm tra kỳ lưu trú: kỳ dài chỉ hiện 5 đêm đầu, mở rộng và thu gọn được. Chỉ là hiển thị:
 * tổng tiền là số PMS trả cho cả kỳ, không tính từ các dòng đang thấy.
 */
export function StayNights({ nights, caption }: { nights: NightRate[]; caption: string }) {
  const t = useTranslations('booking.stayCheck')
  const [all, setAll] = useState(false)
  const id = useId()
  const long = nights.length > PREVIEW_NIGHTS
  const Icon = all ? ChevronUp : ChevronDown
  return (
    <>
      <div id={id}>
        <NightsTable
          nights={long && !all ? nights.slice(0, PREVIEW_NIGHTS) : nights}
          caption={caption}
          large
        />
      </div>
      {long ? (
        <button
          type="button"
          aria-expanded={all}
          aria-controls={id}
          onClick={() => setAll(!all)}
          className="inline-flex min-h-11 w-full cursor-pointer items-center gap-1 text-left text-base font-semibold text-primary"
        >
          <span className="underline underline-offset-4">{t(all ? 'showFewer' : 'showAll')}</span>
          <Icon aria-hidden className="size-4 shrink-0" />
        </button>
      ) : null}
    </>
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
  large = false,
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
  large?: boolean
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
          className={classNames(
            'inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1 font-semibold text-primary',
            large ? 'text-base' : 'text-sm',
          )}
        >
          <span className="underline underline-offset-4">{t('nightly')}</span>
          <Icon aria-hidden className="size-4" />
        </button>
      </div>
      <div id={id} hidden={!open} className={tableClassName}>
        {note ? (
          <p className={classNames('mb-1 text-muted', large ? 'text-[15px]' : 'text-[13px]')}>
            {note}
          </p>
        ) : null}
        <NightsTable nights={nights} caption={`${t('nightly')}: ${name}`} large={large} />
      </div>
    </div>
  )
}
