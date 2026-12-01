// Ghép phòng trống của PMS với danh sách loại phòng công bố thành view model. Thứ tự theo PMS; website không tính
// lại giá (BR6-01). Loại phòng PMS không trả thì không hiện; mã không có trong danh sách công bố thì bỏ (BR6-04).

import { roomImageUrl } from '@/features/rooms/image-url'
import type { AvailabilitySearchResponse, RoomTypeListLocalized } from '@/lib/pms'
import { MAX_QUANTITY } from './criteria'
import { formatMoney } from './money'
import type { NightRate, OfferedRoom } from './view-model'

type Listed = RoomTypeListLocalized['roomTypes'][number]

export function nightRates(
  breakdown: readonly { date: string; rate: string }[],
  currency: 'VND' | 'USD',
  locale: 'vi' | 'en',
): NightRate[] {
  return breakdown.map(({ date, rate }) => ({
    date,
    rate,
    price: formatMoney(rate, currency, locale),
  }))
}

export function toOfferedRooms(
  availability: AvailabilitySearchResponse,
  listed: readonly Listed[],
  locale: 'vi' | 'en',
): { rooms: OfferedRoom[]; matched: Listed[]; unmatched: number } {
  const byCode = new Map(listed.map((room) => [room.roomTypeCode, room]))
  const rooms: OfferedRoom[] = []
  const matched: Listed[] = []
  for (const offer of availability.roomTypes) {
    const room = byCode.get(offer.roomTypeCode)
    if (!room) continue
    const cover = room.coverImage
    matched.push(room)
    rooms.push({
      slug: room.slug,
      name: room.name,
      capacity: room.capacity,
      area: room.areaSqm ?? undefined,
      image: cover ? { src: roomImageUrl(room.slug, cover), alt: cover.altText } : undefined,
      soldOut: offer.soldOut,
      maxSelectable: offer.soldOut ? 0 : Math.max(0, Math.min(offer.maxSelectable, MAX_QUANTITY)),
      price: formatMoney(offer.subtotal, availability.currency, locale),
      nights: nightRates(offer.nightlyBreakdown, availability.currency, locale),
    })
  }
  return { rooms, matched, unmatched: availability.roomTypes.length - rooms.length }
}
