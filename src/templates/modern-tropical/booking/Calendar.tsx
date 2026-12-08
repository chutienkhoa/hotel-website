'use client'

// Lưới ngày dùng `react-day-picker` (ADR 033). Chỉ tải khi khách mở bộ chọn; không dùng CSS mặc định của thư viện.
// Ngày vào và ra là chuỗi `YYYY-MM-DD` (`date-value.ts`).

import { useTranslations } from 'next-intl'
import { DayPicker, type ClassNames } from 'react-day-picker'
import { enGB } from 'react-day-picker/locale/en-GB'
import { ja } from 'react-day-picker/locale/ja'
import { ko } from 'react-day-picker/locale/ko'
import { vi } from 'react-day-picker/locale/vi'
import { zhCN } from 'react-day-picker/locale/zh-CN'
import { isDayDisabled, type DateField } from '@/features/booking/pick'
import type { AppLocale } from '@/i18n/locales'
import { toDate, toIsoDay } from './date-value'

const VI_WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
const CALENDAR_LOCALES = { vi, en: enGB, ja, 'zh-CN': zhCN, ko }

const DAY =
  'flex h-11 w-full items-center justify-center rounded-control text-sm cursor-pointer hover:bg-note-bg ' +
  'disabled:cursor-not-allowed disabled:text-muted/60 disabled:line-through disabled:hover:bg-transparent'

// Ngày đã chọn (PO 2026-12-01): hai đầu nền xanh nhạt, các ngày giữa nhạt hơn. `!`: thắng cả khi rê chuột và
// khi ngày nhận đang không chọn được làm ngày trả.
const END =
  '[&>button]:bg-note-bg! [&>button]:text-primary! [&>button]:font-bold [&>button]:no-underline!'
const BETWEEN = '[&>button]:rounded-none [&>button]:bg-note-bg/50!'

function classNames(stacked: boolean): Partial<ClassNames> {
  return {
    months: stacked ? 'flex flex-col gap-3' : 'flex gap-6',
    month: 'min-w-0 flex-1',
    month_caption: 'flex h-9 items-center justify-center',
    caption_label: 'text-base font-semibold text-heading',
    // Bảng cột đều nhau; hàng cách nhau 2px, các ô trong hàng liền nhau để dải ngày không đứt.
    month_grid: 'w-full table-fixed border-separate border-spacing-x-0 border-spacing-y-0.5',
    weekday: 'py-1 text-center text-[13px] font-normal text-muted',
    day: 'p-0 text-center',
    day_button: DAY,
  }
}

export default function Calendar({
  locale,
  checkIn,
  checkOut,
  active,
  earliest,
  month,
  onMonthChange,
  months,
  stacked,
  onPick,
}: {
  locale: AppLocale
  checkIn: string
  checkOut: string
  active: DateField
  earliest: string
  month: Date
  onMonthChange: (month: Date) => void
  months: number
  stacked: boolean
  onPick: (iso: string) => void
}) {
  const t = useTranslations('search')
  const stay = { checkIn, checkOut }
  const ranged = Boolean(checkIn && checkOut)
  return (
    <DayPicker
      mode="range"
      autoFocus
      locale={CALENDAR_LOCALES[locale]}
      lang={locale}
      weekStartsOn={1}
      hideNavigation
      numberOfMonths={months}
      month={month}
      onMonthChange={onMonthChange}
      startMonth={toDate(earliest)}
      selected={
        checkIn ? { from: toDate(checkIn), to: checkOut ? toDate(checkOut) : undefined } : undefined
      }
      // Chỉ dùng ngày vừa bấm; khoảng do website quyết (`pickDate`).
      onSelect={(_range, day) => onPick(toIsoDay(day))}
      disabled={(date) => isDayDisabled(toIsoDay(date), stay, active, earliest)}
      classNames={classNames(stacked)}
      // Tự đánh dấu ngày đã chọn: thư viện chỉ đánh dấu đầu khoảng khi đã có cả hai ngày.
      modifiers={{
        stayStart: (date) => toIsoDay(date) === checkIn,
        stayEnd: (date) => toIsoDay(date) === checkOut,
        stayBetween: (date) => {
          const day = toIsoDay(date)
          return ranged && day > checkIn && day < checkOut
        },
      }}
      modifiersClassNames={{
        // Có đủ hai ngày thì hai đầu nối liền với dải ở giữa.
        stayStart: ranged ? `${END} [&>button]:rounded-r-none` : END,
        stayEnd: `${END} [&>button]:rounded-l-none`,
        stayBetween: BETWEEN,
      }}
      // Tên tháng của thư viện chỉ dùng cho tiếng Anh; locale khác theo bản dịch để đúng thứ tự năm, tháng.
      formatters={
        locale === 'en'
          ? undefined
          : {
              formatCaption: (date) =>
                t('monthCaption', {
                  month: String(date.getMonth() + 1),
                  year: String(date.getFullYear()),
                }),
              ...(locale === 'vi'
                ? { formatWeekdayName: (date: Date) => VI_WEEKDAYS[date.getDay()]! }
                : {}),
            }
      }
    />
  )
}
