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
