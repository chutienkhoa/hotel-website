// Ngày lưu trú là ngày lịch `YYYY-MM-DD` (ADR 009): mọi phép tính và định dạng đi qua UTC, không phụ thuộc múi
// giờ của trình duyệt hay máy chủ. Tệp thuần, dùng được ở client.

import type { AppLocale } from '@/i18n/locales'

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/
const DAY = 86_400_000

function utc(iso: string): number {
  return Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)))
}

const toIso = (time: number) => new Date(time).toISOString().slice(0, 10)

/** Đúng dạng và là ngày có thật (không có 30/02). Năm 1000…9999. */
export function isIsoDate(value: string): boolean {
  const match = ISO_DATE.exec(value)
  return match !== null && match[1]! >= '1000' && toIso(utc(value)) === value
}

export function addDays(iso: string, days: number): string {
  return toIso(utc(iso) + days * DAY)
}

/** Số đêm giữa hai ngày; âm hoặc 0 khi ngày trả không sau ngày nhận. */
export function nightsBetween(checkIn: string, checkOut: string): number {
  return Math.round((utc(checkOut) - utc(checkIn)) / DAY)
}

/**
 * Ngày nhận sớm nhất website cho chọn: ngày UTC hôm nay trừ một. Website không biết múi giờ khách sạn, nên chỉ
 * chặn ngày chắc chắn đã qua; ngày sát ranh giới do PMS quyết (`PAST_DATE`).
 */
export function earliestCheckIn(now: Date = new Date()): string {
  return addDays(now.toISOString().slice(0, 10), -1)
}

// Tên thứ, tháng viết tay để server và mọi trình duyệt ra cùng một chuỗi (không phụ thuộc bản ICU).
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

type DateWords = {
  weekdays: readonly string[]
  dayMonth: (day: number, month: number) => string
  plain: (day: number, month: number, year: number) => string
  withWeekday: (weekday: string, date: string) => string
}

const pad = (value: number) => String(value).padStart(2, '0')
const before = (weekday: string, date: string) => `${weekday}, ${date}`
const kanjiDayMonth = (day: number, month: number) => `${month}月${day}日`
const kanjiDate = (day: number, month: number, year: number) =>
  `${year}年${kanjiDayMonth(day, month)}`

/** Tiếng Việt dạng `dd/mm`; tiếng Anh viết tên tháng để không lẫn ngày với tháng; CJK theo thứ tự năm, tháng, ngày. */
const WORDS: Record<AppLocale, DateWords> = {
  vi: {
    weekdays: ['CN', 'Th 2', 'Th 3', 'Th 4', 'Th 5', 'Th 6', 'Th 7'],
    dayMonth: (day, month) => `${pad(day)}/${pad(month)}`,
    plain: (day, month, year) => `${pad(day)}/${pad(month)}/${year}`,
    withWeekday: before,
  },
  en: {
    weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    dayMonth: (day, month) => `${day} ${MONTHS[month - 1]}`,
    plain: (day, month, year) => `${day} ${MONTHS[month - 1]} ${year}`,
    withWeekday: before,
  },
  ja: {
    weekdays: ['日', '月', '火', '水', '木', '金', '土'],
    dayMonth: kanjiDayMonth,
    plain: kanjiDate,
    withWeekday: (weekday, date) => `${date}（${weekday}）`,
  },
  'zh-CN': {
    weekdays: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'],
    dayMonth: kanjiDayMonth,
    plain: kanjiDate,
    withWeekday: (weekday, date) => `${date} ${weekday}`,
  },
  ko: {
    weekdays: ['일', '월', '화', '수', '목', '금', '토'],
    dayMonth: (day, month) => `${month}월 ${day}일`,
    plain: (day, month, year) => `${year}년 ${month}월 ${day}일`,
    withWeekday: (weekday, date) => `${date} (${weekday})`,
  },
}

/** `full`: thứ, ngày tháng năm · `short`: thứ, ngày tháng · `plain`: ngày tháng năm · `dayMonth`: ngày tháng. */
export type DateStyle = 'full' | 'short' | 'plain' | 'dayMonth'

export function formatDate(iso: string, locale: AppLocale, style: DateStyle): string {
  const date = new Date(utc(iso))
  const words = WORDS[locale]
  const [day, month] = [date.getUTCDate(), date.getUTCMonth() + 1]
  const dayMonth = words.dayMonth(day, month)
  const plain = words.plain(day, month, date.getUTCFullYear())
  if (style === 'dayMonth') return dayMonth
  if (style === 'plain') return plain
  return words.withWeekday(words.weekdays[date.getUTCDay()]!, style === 'full' ? plain : dayMonth)
}

/**
 * Mốc thời gian của PMS (UTC) viết theo giờ khách sạn, kèm tên múi giờ PMS nêu. Chỉ để HIỂN THỊ. Múi giờ mà trình
 * duyệt không biết thì giữ nguyên chuỗi của PMS.
 */
export function formatHotelTime(
  instant: string,
  timeZone: string,
  locale: AppLocale,
): { text: string; zone: string } {
  try {
    const date = new Date(instant)
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
      timeZoneName: 'shortOffset',
    }).formatToParts(date)
    const part = (type: Intl.DateTimeFormatPartTypes) =>
      parts.find((item) => item.type === type)?.value ?? ''
    const day = `${part('year')}-${part('month')}-${part('day')}`
    return {
      text: timeAndDate(
        `${part('hour')}:${part('minute')}`,
        formatDate(day, locale, 'full'),
        locale,
      ),
      zone: `${timeZone} (${part('timeZoneName')})`,
    }
  } catch {
    return { text: instant, zone: timeZone }
  }
}

/** Giờ đứng trước ngày ở tiếng Việt và tiếng Anh, đứng sau ngày ở CJK. */
function timeAndDate(time: string, date: string, locale: AppLocale): string {
  return locale === 'vi' || locale === 'en' ? `${time}, ${date}` : `${date} ${time}`
}
