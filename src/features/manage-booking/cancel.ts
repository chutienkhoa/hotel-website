import 'server-only'
import { z } from 'zod'
import { manageCancelKeyFor } from '@/features/booking/seal'
import { cancelManageBooking, getManageBooking, type CancellationOutcome } from '@/lib/pms'
import { pmsContextFrom } from '@/lib/request/pms-context'
import { acceptManage, deliveryOf, limitRefusal, reply } from './api'
import type { CancelRefusal } from './model'
import {
  clearedSessionCookie,
  readSession,
  sessionCookie,
  withCancelUnresolved,
  withNewCancelAttempt,
  type ManageSession,
} from './session'

/**
 * `POST /api/manage-booking/cancel` (ADR 035, FE-08/02 mục 8): hủy đặt phòng của phiên. Giao diện đến ở M3.
 *
 * - Cùng origin, JSON, cookie `SameSite=Strict`, `confirm: true` và đúng `viewId` đang xem (tab khác đã mở đặt phòng
 *   khác thì không hủy gì).
 * - Đọc chi tiết MỚI trước khi hủy: chỉ gửi khi PMS trả `cancellation.available = true`. Website không tự xét điều
 *   kiện; PMS vẫn kiểm lại dưới khóa.
 * - Khóa chống lặp suy ở server từ phiên và `nonce`. Chưa rõ kết quả thì giữ khóa: lần khách bấm lại được PMS trả lại
 *   câu trả lời cũ. Bị từ chối xác định thì đổi khóa. Mỗi request nhiều nhất MỘT lời gọi hủy, không tự gửi lại.
 */

const body = z.strictObject({
  viewId: z.string().regex(/^[A-Za-z0-9_-]{22}$/),
  confirm: z.literal(true),
})

const REFUSAL: Partial<
  Record<Extract<CancellationOutcome, { outcome: 'refused' }>['code'], CancelRefusal>
> = {
  RESERVATION_NOT_CANCELLABLE: 'not-cancellable',
  CANCELLATION_NOT_AVAILABLE: 'not-available',
  CANCELLATION_WINDOW_PASSED: 'window-passed',
}

const expired = () => reply({ status: 'expired' }, { cookie: clearedSessionCookie() })

function answer(session: ManageSession, outcome: CancellationOutcome): Response {
  const unresolved = () => sessionCookie(withCancelUnresolved(session, true))
  switch (outcome.outcome) {
    case 'cancelled':
      return reply(
        { status: 'cancelled' },
        { cookie: sessionCookie(withCancelUnresolved(session, false)) },
      )
    case 'refused':
      return reply(
        { status: 'refused', reason: REFUSAL[outcome.code] ?? 'not-available' },
        { cookie: sessionCookie(withNewCancelAttempt(session)) },
      )
    case 'session-invalid':
      return expired()
    case 'in-progress':
      return reply(
        {
          status: 'pending',
          ...(outcome.retryAfterSeconds === undefined
            ? {}
            : { retryAfterSeconds: outcome.retryAfterSeconds }),
        },
        { cookie: unresolved() },
      )
    case 'not-processed':
      // Chắc chắn lần này chưa hủy; lần trước (nếu chưa rõ) vẫn chưa rõ nên không đổi cookie.
      return outcome.reason === 'rate-limited'
        ? reply({ status: 'limited', retryAfterSeconds: outcome.retryAfterSeconds ?? 60 })
        : reply({ status: 'unavailable' })
    case 'invalid-request':
    case 'invalid-input':
      return reply({ status: 'unavailable' })
    case 'key-conflict':
    case 'unknown':
      return reply({ status: 'unknown' }, { status: 502, cookie: unresolved() })
  }
}

export async function handleCancel(request: Request): Promise<Response> {
  const accepted = await acceptManage(request, body)
  if ('refusal' in accepted) return accepted.refusal
  const read = readSession(request)
  if (read.state === 'none') return reply({ status: 'none' })
  if (read.state === 'invalid') {
    return reply({ status: 'none' }, { cookie: clearedSessionCookie() })
  }
  if (read.state === 'expired') return expired()
  const { session } = read
  if (accepted.data.viewId !== session.viewId) return reply({ status: 'superseded' })
  const limited = limitRefusal('cancel', request)
  if (limited) return limited
  const key = manageCancelKeyFor(session.token, session.cancel.nonce)
  if (key === undefined) return reply({ status: 'unavailable' }, { status: 503 })

  const context = pmsContextFrom(request.headers)
  const current = await getManageBooking(session.token, context)
  if (!current.ok) {
    const { failure } = current
    if (failure.kind === 'pms-error' && failure.category === 'session-invalid') return expired()
    const delivery = deliveryOf(failure)
    if (delivery.kind === 'limited') {
      return reply({ status: 'limited', retryAfterSeconds: delivery.retryAfterSeconds })
    }
    return session.cancel.unresolved
      ? reply({ status: 'unknown' }, { status: 502 })
      : reply({ status: 'unavailable' })
  }
  // Lần trước chưa rõ kết quả thì được gửi lại CÙNG khóa dù PMS không còn báo "hủy được" (có thể đã hủy rồi).
  if (!current.data.booking.cancellation.available && !session.cancel.unresolved) {
    return reply({ status: 'refused', reason: 'not-available' })
  }

  return answer(session, await cancelManageBooking(session.token, key, context))
}
