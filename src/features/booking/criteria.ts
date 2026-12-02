// Tiêu chí lưu trú và lựa chọn phòng, đọc và ghi trên URL (FE-06/02 mục 5). Tệp thuần, dùng ở server và client.
// URL chỉ có ngày, số khách, slug và số lượng (BR6-12).

import { earliestCheckIn, isIsoDate, nightsBetween } from './dates'

export const MAX_NIGHTS = 366
export const MAX_QUANTITY = 20
/** Số loại phòng tối đa trong một lựa chọn. */
export const MAX_LINES = 20
export const GUEST_LIMITS = {
  adults: { min: 1, max: 20, initial: 2 },
  children: { min: 0, max: 20, initial: 0 },
} as const

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/
const MAX_SLUG = 100

export type StayCriteria = { checkIn: string; checkOut: string; adults: number; children: number }
export type SelectionLine = { slug: string; quantity: number }

export type CriteriaField = keyof StayCriteria
/**
 * `required` thiếu · `invalid` sai dạng · `past` ngày đã qua · `order` ngày trả không sau ngày nhận ·
 * `tooLong` quá số đêm · `outOfRange` số khách ngoài giới hạn.
 */
export type FieldError = 'required' | 'invalid' | 'past' | 'order' | 'tooLong' | 'outOfRange'
export type CriteriaErrors = Partial<Record<CriteriaField, FieldError>>

/** Thứ tự hiển thị lỗi và đặt focus. */
export const CRITERIA_FIELDS: readonly CriteriaField[] = [
  'checkIn',
  'checkOut',
  'adults',
  'children',
]

export const EMPTY_STAY: StayCriteria = {
  checkIn: '',
  checkOut: '',
  adults: GUEST_LIMITS.adults.initial,
  children: GUEST_LIMITS.children.initial,
}

export const isRoomSlug = (value: string): boolean => value.length <= MAX_SLUG && SLUG.test(value)

function guestError(value: number, field: 'adults' | 'children'): FieldError | undefined {
  const { min, max } = GUEST_LIMITS[field]
  return Number.isInteger(value) && value >= min && value <= max ? undefined : 'outOfRange'
}

/** Kiểm tại website: chỉ những gì chắc chắn sai. PMS vẫn kiểm lại. `earliest`: `earliestCheckIn()`. */
export function validateStay(stay: StayCriteria, earliest: string): CriteriaErrors {
  const errors: CriteriaErrors = {}
  const { checkIn, checkOut } = stay
  if (!checkIn) errors.checkIn = 'required'
  else if (!isIsoDate(checkIn)) errors.checkIn = 'invalid'
  else if (checkIn < earliest) errors.checkIn = 'past'
  if (!checkOut) errors.checkOut = 'required'
  else if (!isIsoDate(checkOut)) errors.checkOut = 'invalid'
  else if (isIsoDate(checkIn)) {
    const nights = nightsBetween(checkIn, checkOut)
    if (nights <= 0) errors.checkOut = 'order'
    else if (nights > MAX_NIGHTS) errors.checkOut = 'tooLong'
  }
  const adults = guestError(stay.adults, 'adults')
  if (adults) errors.adults = adults
  const children = guestError(stay.children, 'children')
  if (children) errors.children = children
  return errors
}

export const hasErrors = (errors: CriteriaErrors): boolean => Object.keys(errors).length > 0

/** Lỗi tiêu chí theo ngày sớm nhất hiện tại; `undefined` khi hợp lệ. */
export function earliestStayErrors(stay: StayCriteria, now?: Date): CriteriaErrors | undefined {
  const errors = validateStay(stay, earliestCheckIn(now))
  return hasErrors(errors) ? errors : undefined
}

export const sameStay = (a: StayCriteria, b: StayCriteria): boolean =>
  CRITERIA_FIELDS.every((field) => a[field] === b[field])

export type SelectionRead = { lines: SelectionLine[]; dropped: boolean }

export type SearchRead =
  /** Không có tham số tiêu chí nào: trang danh mục. */
  | { kind: 'none' }
  /** Có tìm nhưng thiếu hoặc sai: hiện biểu mẫu kèm lỗi, không gọi PMS. */
  | { kind: 'invalid'; stay: StayCriteria; errors: CriteriaErrors; selection: SelectionRead }
  | { kind: 'valid'; stay: StayCriteria; selection: SelectionRead }

/** Tham số của Next.js (`searchParams`) hoặc `URLSearchParams`. */
export type RawParams = URLSearchParams | Record<string, string | string[] | undefined>

function all(params: RawParams, name: string): string[] {
  if (params instanceof URLSearchParams) return params.getAll(name)
  const value = Object.hasOwn(params, name) ? params[name] : undefined
  return value === undefined ? [] : Array.isArray(value) ? value : [value]
}

const NUMBER = /^\d{1,3}$/

/** `room=slug:số`, lặp được. Mục sai dạng, trùng slug hay quá giới hạn bị bỏ và báo lại. */
export function readSelection(params: RawParams): SelectionRead {
  const lines: SelectionLine[] = []
  let dropped = false
  for (const entry of all(params, 'room')) {
    const [slug = '', amount = '', ...rest] = entry.split(':')
    const quantity = NUMBER.test(amount) ? Number(amount) : 0
    if (
      rest.length > 0 ||
      !isRoomSlug(slug) ||
      quantity < 1 ||
      quantity > MAX_QUANTITY ||
      lines.length >= MAX_LINES ||
      lines.some((line) => line.slug === slug)
    ) {
      dropped = true
      continue
    }
    lines.push({ slug, quantity })
  }
  return { lines, dropped }
}

/** Số lượng đang chọn của một loại phòng trong URL; `0` khi chưa chọn (hoặc mục sai dạng). */
export const quantityOf = (params: RawParams, slug: string): number =>
  readSelection(params).lines.find((line) => line.slug === slug)?.quantity ?? 0

/** Đường dẫn chi tiết phòng; mang theo số lượng đang chọn để quay về danh sách không mất (STG-WEB-BUG-04). */
export const roomDetailPath = (slug: string, quantity: number): string =>
  quantity > 0 && isRoomSlug(slug) ? `/rooms/${slug}?room=${slug}:${quantity}` : `/rooms/${slug}`

export function readSearch(params: RawParams, earliest: string): SearchRead {
  const values = CRITERIA_FIELDS.map((field) => all(params, field))
  if (values.every((value) => value.length === 0)) return { kind: 'none' }
  // Tham số lặp là mơ hồ: coi như sai.
  const single = (index: number) => (values[index]!.length === 1 ? values[index]![0]! : undefined)
  const number = (index: number, field: 'adults' | 'children') => {
    const value = single(index)
    return value !== undefined && NUMBER.test(value) ? Number(value) : GUEST_LIMITS[field].initial
  }
  const stay: StayCriteria = {
    checkIn: single(0) ?? '',
    checkOut: single(1) ?? '',
    adults: number(2, 'adults'),
    children: number(3, 'children'),
  }
  const errors = validateStay(stay, earliest)
  for (const [index, field] of [
    [2, 'adults'],
    [3, 'children'],
  ] as const) {
    const value = single(index)
    if (value === undefined) errors[field] = 'required'
    else if (!NUMBER.test(value)) errors[field] = 'invalid'
  }
  const selection = readSelection(params)
  return hasErrors(errors)
    ? { kind: 'invalid', stay, errors, selection }
    : { kind: 'valid', stay, selection }
}

/** Chuỗi truy vấn (không có `?`). Ngày rỗng bị bỏ. Slug và số không cần mã hóa. */
export function searchQuery(stay: StayCriteria, lines: readonly SelectionLine[] = []): string {
  const params = new URLSearchParams()
  if (stay.checkIn) params.set('checkIn', stay.checkIn)
  if (stay.checkOut) params.set('checkOut', stay.checkOut)
  params.set('adults', String(stay.adults))
  params.set('children', String(stay.children))
  const rooms = lines
    .filter((line) => line.quantity > 0 && isRoomSlug(line.slug))
    .map((line) => `&room=${line.slug}:${line.quantity}`)
  return params.toString() + rooms.join('')
}
