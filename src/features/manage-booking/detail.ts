import 'server-only'
import { z } from 'zod'
import {
  getManageBooking,
  listRoomTypes,
  type ManageDetailResponse,
  type PmsRequestContext,
} from '@/lib/pms'
import { pmsContextFrom } from '@/lib/request/pms-context'
import { acceptManage, deliveryOf, limitRefusal, reply } from './api'
import type { Locale } from './model'
import { clearedSessionCookie, readSession } from './session'
import { manageBookingView, type PublishedRoomTypes } from './view'
import { LOCALE_CODES } from '@/i18n/locales'

/**
 * `POST /api/manage-booking/detail`: đặt phòng của phiên trong cookie. Không có phiên thì không gọi PMS. Luôn đọc mới
 * (không cache), không ghi lại cookie nên phiên không được gia hạn. Dữ liệu chỉ đi trong thân phản hồi này, không
 * bao giờ vào HTML dựng sẵn.
 */

/**
 * Ảnh và thông tin loại phòng: nhiều nhất MỘT lời gọi danh sách cho mỗi lần đọc chi tiết, và chỉ khi PMS gửi mã loại
 * phòng. Đọc không được thì trang vẫn hiện đặt phòng, không có phần này.
 */
async function publishedRoomTypes(
  { booking }: ManageDetailResponse,
  locale: Locale,
  context: PmsRequestContext,
): Promise<PublishedRoomTypes> {
  if (booking.rooms.every((room) => room.roomTypeCode === undefined)) return []
  const list = await listRoomTypes(locale, context)
  return list.ok ? list.data.roomTypes : []
}

const body = z.strictObject({ locale: z.enum(LOCALE_CODES), watch: z.boolean().optional() })

const expired = () => reply({ status: 'expired' }, { cookie: clearedSessionCookie() })
const none = () => reply({ status: 'none' }, { cookie: clearedSessionCookie() })

export async function handleDetail(request: Request): Promise<Response> {
  const accepted = await acceptManage(request, body)
  if ('refusal' in accepted) return accepted.refusal
  const read = readSession(request)
  if (read.state === 'none') return reply({ status: 'none' })
  if (read.state === 'invalid') return none()
  if (read.state === 'expired') return expired()
  const limited = limitRefusal('detail', request)
  if (limited) return limited

  const { session } = read
  const context = pmsContextFrom(request.headers)
  const result = await getManageBooking(session.token, context, accepted.data.locale)
  if (result.ok) {
    const { locale } = accepted.data
    // Lần tự kiểm tra cọc chỉ cần trạng thái: không gọi danh mục loại phòng (PERF-1C); màn giữ phần đó từ lần đọc đầy đủ.
    const published =
      accepted.data.watch === true ? [] : await publishedRoomTypes(result.data, locale, context)
    const now = Date.now()
    return reply({
      status: 'ok',
      viewId: session.viewId,
      expiresInSeconds: Math.max(0, Math.floor((session.expiresAt - now) / 1000)),
      booking: manageBookingView(result.data, locale, now, published),
      cancelUnresolved: session.cancel.unresolved,
    })
  }
  const { failure } = result
  if (failure.kind === 'pms-error' && failure.category === 'session-invalid') return expired()
  // Phiên không gửi được dưới dạng header: cookie không dùng được nữa.
  if (failure.kind === 'invalid-request' && failure.fields.includes('manageSession')) return none()
  const delivery = deliveryOf(failure)
  return delivery.kind === 'limited'
    ? reply({ status: 'limited', retryAfterSeconds: delivery.retryAfterSeconds })
    : reply({ status: 'unavailable' })
}
