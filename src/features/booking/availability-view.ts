// Ghép phòng trống của PMS với danh sách loại phòng công bố thành view model. Thứ tự theo PMS; website không tính
// lại giá (BR6-01), trừ giá trung bình đêm chỉ để hiển thị ở thẻ phòng. Loại phòng PMS không trả thì không hiện; mã
// không có trong danh sách công bố thì bỏ (BR6-04).

import { roomImageUrl } from '@/features/rooms/image-url'
import type { AvailabilitySearchResponse, RoomTypeListLocalized } from '@/lib/pms'
import { MAX_QUANTITY } from './criteria'
import { averagePerNight, formatMoney } from './money'
import type { NightRate, OfferedRoom } from './view-model'
import type { AppLocale } from '@/i18n/locales'

type Listed = RoomTypeListLocalized['roomTypes'][number]

export function nightRates(
  breakdown: readonly { date: string; rate: string }[],
  currency: 'VND' | 'USD',
  locale: AppLocale,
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
  locale: AppLocale,
): { rooms: OfferedRoom[]; matched: Listed[]; unmatched: number } {
  const byCode = new Map(listed.map((room) => [room.roomTypeCode, room]))
  const rooms: OfferedRoom[] = []
  const matched: Listed[] = []
  for (const offer of availability.roomTypes) {
    const room = byCode.get(offer.roomTypeCode)
    if (!room) continue
    const cover = room.coverImage
    matched.push(room)
    const nights = offer.nightlyBreakdown.length
    rooms.push({
      slug: room.slug,
      name: room.name,
      capacity: room.capacity,
      area: room.areaSqm ?? undefined,
      image: cover ? { src: roomImageUrl(room.slug, cover), alt: cover.altText } : undefined,
      soldOut: offer.soldOut,
      maxSelectable: offer.soldOut ? 0 : Math.max(0, Math.min(offer.maxSelectable, MAX_QUANTITY)),
      price: formatMoney(offer.subtotal, availability.currency, locale),
      averagePrice:
        nights > 0
          ? formatMoney(
              averagePerNight(offer.subtotal, nights, availability.currency),
              availability.currency,
              locale,
            )
          : undefined,
      nights: nightRates(offer.nightlyBreakdown, availability.currency, locale),
    })
  }
  return { rooms, matched, unmatched: availability.roomTypes.length - rooms.length }
}
