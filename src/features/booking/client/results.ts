// Trạng thái của trang kết quả, tách khỏi trình bày: tiêu chí, kết quả đang hiện, lựa chọn và báo giá. Hàm thuần.

import { isRoomSlug, sameStay, type SelectionLine, type StayCriteria } from '../criteria'
import type { BookingProblem, OfferedRoom, QuoteView, SearchResponse } from '../view-model'
import type { Deadline } from './countdown'

export type QuoteState =
  | { phase: 'idle' }
  | { phase: 'loading' }
  | { phase: 'ready'; quote: QuoteView; expires: Deadline }
  /** `wait`: chỉ khi bị giới hạn tần suất. */
  | { phase: 'problem'; problem: BookingProblem; wait?: Deadline }

/** Câu trả lời tìm phòng đang hiện, kèm đúng tiêu chí đã hỏi. */
export type Shown = { stay: StayCriteria; response: SearchResponse; wait?: Deadline }

/**
 * Giữ lựa chọn còn hợp lệ với kết quả: theo thứ tự kết quả, cắt về `maxSelectable`, bỏ phòng lạ hoặc hết.
 * `changed`: có dòng bị bỏ hoặc giảm.
 */
export function pruneSelection(
  lines: readonly SelectionLine[],
  rooms: readonly OfferedRoom[],
): { lines: SelectionLine[]; changed: boolean } {
  const kept: SelectionLine[] = []
  let changed = false
  for (const room of rooms) {
    const wanted = lines.find((line) => line.slug === room.slug)
    if (!wanted || !isRoomSlug(room.slug)) continue
    const quantity = Math.min(wanted.quantity, room.maxSelectable)
    if (quantity !== wanted.quantity) changed = true
    if (quantity > 0) kept.push({ slug: room.slug, quantity })
  }
  if (lines.some((line) => !rooms.some((room) => room.slug === line.slug))) changed = true
  return { lines: kept, changed }
}

export const sameSelection = (a: readonly SelectionLine[], b: readonly SelectionLine[]): boolean =>
  a.length === b.length &&
  a.every((line) => b.some((x) => x.slug === line.slug && x.quantity === line.quantity))

/** `900000` và `900000.00` là cùng một giá. */
const decimal = (value: string) =>
  value.includes('.') ? value.replace(/0+$/, '').replace(/\.$/, '') : value

/** Giá từng đêm của báo giá khác giá lúc tìm. Chỉ SO SÁNH, không tính lại (FE-06/02 mục 7). */
export function pricesDiffer(quote: QuoteView, rooms: readonly OfferedRoom[]): boolean {
  return quote.lines.some((line) => {
    const room = rooms.find((item) => item.slug === line.slug)
    if (!room || room.nights.length !== line.nights.length) return true
    return line.nights.some((night) => {
      const found = room.nights.find((item) => item.date === night.date)
      return !found || decimal(found.rate) !== decimal(night.rate)
    })
  })
}

/** Tiêu chí trên biểu mẫu khác tiêu chí của kết quả đang hiện: không được lấy báo giá (BR6-03). */
export const isStale = (draft: StayCriteria, shown: Shown | undefined): boolean =>
  shown !== undefined && !sameStay(draft, shown.stay)

/**
 * Lựa chọn đủ chỗ cho số khách theo quy tắc sức chứa công khai của PMS (ADR 006, `GuestCapacityRules`): người lớn
 * cộng trẻ em không quá tổng `capacity × số lượng` của cả lựa chọn; không có giới hạn riêng cho người lớn hay trẻ em.
 * Lựa chọn rỗng thì không có phòng nào phải chứa. Phòng không có trong kết quả thì không xác định được: coi là không đủ.
 */
export function selectionFits(
  stay: Pick<StayCriteria, 'adults' | 'children'>,
  selection: readonly SelectionLine[],
  rooms: readonly OfferedRoom[],
): boolean {
  let total = 0
  for (const line of selection) {
    const room = rooms.find((item) => item.slug === line.slug)
    if (!room || !Number.isInteger(room.capacity) || room.capacity < 1) return false
    total += room.capacity * line.quantity
  }
  return selection.length === 0 || stay.adults + stay.children <= total
}

/**
 * Chỉ số khách đổi: áp dụng ngay vào kết quả đang hiện, không tìm lại, khi kết quả đó còn dùng được. Tìm phòng của PMS
 * chỉ kiểm khoảng số khách, không lọc hay tính giá theo số khách (PMS-0034 BE-13), nên với cùng ngày danh sách, tồn
 * phòng và giá không đổi. Cần: kết quả `ok`, cùng ngày, tiêu chí hợp lệ (`valid`, từ `earliestStayErrors`) và lựa
 * chọn đủ chỗ. Trả kết quả mang tiêu chí mới; `undefined` khi phải giữ trạng thái "tiêu chí đã đổi". PMS vẫn kiểm lại
 * sức chứa khi báo giá (BR6-06).
 */
export function applyGuestChange(
  draft: StayCriteria,
  shown: Shown | undefined,
  selection: readonly SelectionLine[],
  valid: boolean,
): Shown | undefined {
  if (!shown || shown.response.status !== 'ok' || !valid || sameStay(draft, shown.stay)) {
    return undefined
  }
  if (draft.checkIn !== shown.stay.checkIn || draft.checkOut !== shown.stay.checkOut) {
    return undefined
  }
  const { result } = shown.response
  if (!selectionFits(draft, selection, result.rooms)) return undefined
  const stay: StayCriteria = { ...draft }
  return { ...shown, stay, response: { status: 'ok', result: { ...result, stay } } }
}
