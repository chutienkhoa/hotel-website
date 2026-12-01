import 'server-only'
import { reconcileBooking } from '@/lib/pms'
import { pmsContextFrom } from '@/lib/request/pms-context'
import { attemptCookie, readAttempt } from './attempt-cookie'
import { acceptCheckout, parseStatus, reply } from './checkout-api'
import { bookingLedger, MAX_SENDS } from './ledger'
import { ledgerRulesOutBooking, surelyNotBooked } from './recovery'
import { refusalView, resultView } from './result-view'
import { idempotencyKeyFor } from './seal'

/**
 * `POST /api/booking/status` (FE-07/02 mục 5.3): lần đặt đang giữ trong cookie ra sao. Tối đa MỘT lời gọi đối
 * soát; người gọi quyết định hỏi lại. Không có `attemptId` nghĩa là trang mới mở, không còn nội dung đã gửi.
 */
export async function handleStatus(request: Request): Promise<Response> {
  const accepted = await acceptCheckout(request, 'status', parseStatus)
  if ('refusal' in accepted) return accepted.refusal
  const { attemptId, locale } = accepted.data

  const attempt = readAttempt(request)
  if (!attempt) return reply({ status: 'none' })
  if (attemptId !== undefined && attempt.id !== attemptId) return reply({ status: 'superseded' })
  if (attempt.resolved === 'not-booked') return reply({ status: 'not-booked' })

  const ledger = bookingLedger()
  const id = attempt.id
  const before = ledger.view(attempt.quote)
  if (before.inflight) return reply({ status: 'pending', attemptId: id })
  const notBooked = () => {
    // Request gửi cũ còn trên đường tới sau sẽ bị từ chối: kết luận này không đổi được nữa.
    ledger.abandon(attempt.quote, id)
    return reply(
      { status: 'not-booked' },
      { cookie: attemptCookie({ ...attempt, resolved: 'not-booked' }) },
    )
  }
  // Trang mới mở mà chắc chắn chưa lần nào có thể đã đặt: không bắt khách chờ một lượt không gửi lại được.
  if (attemptId === undefined && !attempt.resolved && ledgerRulesOutBooking(before)) {
    return notBooked()
  }
  const key = idempotencyKeyFor(attempt.quote.quoteId)
  if (key === undefined) return reply({ status: 'unavailable' })
  const outcome = await reconcileBooking(key, pmsContextFrom(request.headers))
  const after = ledger.view(attempt.quote)

  switch (outcome.outcome) {
    case 'confirmed':
    case 'request-received':
      return reply(
        { status: 'booked', result: resultView(outcome, locale) },
        { cookie: attemptCookie({ ...attempt, resolved: 'booked' }) },
      )
    case 'refused':
      return reply(
        { status: 'refused', refusal: refusalView(outcome, attempt.quote.rooms, locale) },
        { cookie: attemptCookie({ ...attempt, resolved: 'refused' }) },
      )
    case 'in-progress':
      return reply({ status: 'pending', attemptId: id })
    case 'not-processed': {
      // Đã biết là có đặt phòng mà PMS không còn thấy: không đổi kết luận.
      if (attempt.resolved === 'booked') return reply({ status: 'unknown', attemptId: id })
      if (after.inflight || after.begins !== before.begins) {
        return reply({ status: 'pending', attemptId: id })
      }
      if (attempt.resolved === 'refused' || surelyNotBooked(attempt, Date.now())) {
        return notBooked()
      }
      return reply(
        after.sends >= MAX_SENDS
          ? { status: 'exhausted', attemptId: id }
          : { status: 'retryable', attemptId: id },
      )
    }
    default:
      return reply({ status: 'unknown', attemptId: id })
  }
}
