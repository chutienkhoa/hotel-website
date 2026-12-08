// Chọn khoảng ngày (S2): chọn ngày nhận rồi tự chuyển sang ngày trả. Hàm thuần; không dùng cách tự nới khoảng
// mặc định của thư viện lịch.

import { MAX_NIGHTS, type StayCriteria } from './criteria'
import { addDays, nightsBetween } from './dates'

export type DateField = 'checkIn' | 'checkOut'
type Dates = Pick<StayCriteria, 'checkIn' | 'checkOut'>

export function pickDate(
  stay: Dates,
  active: DateField,
  iso: string,
): { dates: Dates; active: DateField } {
  if (active === 'checkIn' || !stay.checkIn) {
    const nights = stay.checkOut ? nightsBetween(iso, stay.checkOut) : 0
    const keep = nights > 0 && nights <= MAX_NIGHTS
    return { dates: { checkIn: iso, checkOut: keep ? stay.checkOut : '' }, active: 'checkOut' }
  }
  return { dates: { checkIn: stay.checkIn, checkOut: iso }, active: 'checkOut' }
}

/** Ngày không chọn được: trước `earliest`; khi chọn ngày trả: không sau ngày nhận hoặc quá số đêm. */
export function isDayDisabled(
  iso: string,
  stay: Dates,
  active: DateField,
  earliest: string,
): boolean {
  if (iso < earliest) return true
  if (active !== 'checkOut' || !stay.checkIn) return false
  return iso <= stay.checkIn || iso > addDays(stay.checkIn, MAX_NIGHTS)
}

/**
 * Bấm ngày này có đổi gì không (ngày đã chọn hoặc ô đang chọn). `false`: ngày không chọn được, hoặc đúng ngày
 * trả đang chọn; khi đó Enter trên ô ngày được hiểu là "Xong".
 */
export function picksSomething(
  stay: Dates,
  active: DateField,
  iso: string,
  earliest: string,
): boolean {
  if (isDayDisabled(iso, stay, active, earliest)) return false
  const next = pickDate(stay, active, iso)
  return (
    next.active !== active ||
    next.dates.checkIn !== stay.checkIn ||
    next.dates.checkOut !== stay.checkOut
  )
}
