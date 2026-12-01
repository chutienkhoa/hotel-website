import 'server-only'
import { loadRoomCard } from '@/features/rooms/load-rooms'
import { toAmenities } from '@/features/rooms/view-model'
import type { AppLocale } from '@/i18n/messages'
import { pagePmsContext } from '@/lib/request/pms-context'
import { searchRooms } from './availability'
import type { StayCriteria } from './criteria'
import type { RoomExtras, SearchResponse } from './view-model'

/**
 * Lần mở trang kết quả: phòng trống, danh sách và chi tiết từng phòng được trả (mô tả, tiện nghi). Lượt xem trang
 * chịu bộ đếm theo khách của PMS, không qua giới hạn của hai cửa `POST` (FE-06/08 mục 5). Người gọi đã kiểm tiêu
 * chí và biết đặt phòng đang mở.
 */
export async function loadSearch(
  stay: StayCriteria,
  locale: AppLocale,
): Promise<{ state: SearchResponse; extras: RoomExtras }> {
  const found = await searchRooms(stay, locale, await pagePmsContext())
  if ('problem' in found) return { state: found.problem, extras: {} }
  const cards = await Promise.all(found.matched.map((room) => loadRoomCard(room, locale)))
  const extras: RoomExtras = {}
  for (const entry of cards) {
    if (!entry) continue
    const { card, amenities } = entry
    extras[card.slug] = {
      nameLang: card.nameLang,
      description: card.description,
      descriptionLang: card.descriptionLang,
      amenities: toAmenities(amenities),
    }
  }
  return { state: { status: 'ok', result: { stay, rooms: found.rooms } }, extras }
}
