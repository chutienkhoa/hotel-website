import 'server-only'
import {
  listRoomTypes,
  searchAvailability,
  type PmsRequestContext,
  type RoomTypeListLocalized,
} from '@/lib/pms'
import { pmsContextFrom } from '@/lib/request/pms-context'
import { acceptRequest, answer, searchBody } from './api'
import { toOfferedRooms } from './availability-view'
import type { StayCriteria } from './criteria'
import { toProblem } from './errors'
import type { BookingProblem, OfferedRoom, SearchResponse } from './view-model'
import { type AppLocale } from '@/i18n/locales'

type Listed = RoomTypeListLocalized['roomTypes'][number]

/**
 * Một lượt tìm: đúng hai lời gọi PMS (phòng trống và danh sách loại phòng để đổi mã sang slug). Không cache
 * phòng trống hay giá (BR6-01).
 */
export async function searchRooms(
  stay: StayCriteria,
  locale: AppLocale,
  context: PmsRequestContext,
): Promise<{ problem: BookingProblem } | { rooms: OfferedRoom[]; matched: Listed[] }> {
  const [availability, list] = await Promise.all([
    searchAvailability(
      {
        checkInDate: stay.checkIn,
        checkOutDate: stay.checkOut,
        adults: stay.adults,
        children: stay.children,
      },
      context,
    ),
    listRoomTypes(locale, context),
  ])
  if (!availability.ok) return { problem: toProblem(availability.failure) }
  if (!list.ok) return { problem: toProblem(list.failure) }
  const offered = toOfferedRooms(availability.data, list.data.roomTypes, locale)
  if (offered.unmatched > 0) {
    // Chỉ số lượng: mã loại phòng không đi vào log.
    console.warn(JSON.stringify({ event: 'booking_rooms_unmatched', count: offered.unmatched }))
  }
  return { rooms: offered.rooms, matched: offered.matched }
}

/** `POST /api/booking/availability`: tìm lại tại chỗ và kiểm ở trang chi tiết. */
export async function handleAvailability(request: Request): Promise<Response> {
  const accepted = await acceptRequest(request, searchBody, 'availability')
  if ('refusal' in accepted) return accepted.refusal
  const { locale, ...stay } = accepted.data
  const found = await searchRooms(stay, locale, pmsContextFrom(request.headers))
  const body: SearchResponse =
    'problem' in found ? found.problem : { status: 'ok', result: { stay, rooms: found.rooms } }
  return answer(body)
}
