import 'server-only'
import { getBookingStatus, reconcileBooking, type PmsRequestContext } from '@/lib/pms'
import { pmsContextFrom } from '@/lib/request/pms-context'
import { attemptCookie, readAttempt, type Attempt } from './attempt-cookie'
import { acceptCheckout, parseStatus, reply } from './checkout-api'
import type { Locale } from './checkout-model'
import { bookingLedger, MAX_SENDS } from './ledger'
import { ledgerRulesOutBooking, surelyNotBooked } from './recovery'
import { currentView, refusalView } from './result-view'
import { idempotencyKeyFor } from './seal'

/**
 * `POST /api/booking/status` (FE-07/02 mục 5.3): lần đặt đang giữ trong cookie ra sao. Lần đã được PMS ghi nhận thì đọc
 * trạng thái HIỆN TẠI (một lời gọi, PMS-WEB-04). Lần chưa rõ thì đối soát trước, chỉ đọc trạng thái khi đối soát cho
 * biết đã đặt được (tối đa hai lời gọi). Không bao giờ gửi lại; người gọi quyết định hỏi lại. Không có `attemptId`
 * nghĩa là trang mới mở, không còn nội dung đã gửi.
 */
export async function handleStatus(request: Request): Promise<Response> {
  const accepted = await acceptCheckout(request, 'status', parseStatus)
  if ('refusal' in accepted) return accepted.refusal
  const { attemptId, locale, watch } = accepted.data

  const attempt = readAttempt(request)
  if (!attempt) return reply({ status: 'none' })
  if (attemptId !== undefined && attempt.id !== attemptId) return reply({ status: 'superseded' })
  if (watch) return watched(request, attempt, locale)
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
  const context = pmsContextFrom(request.headers)
  if (attempt.resolved === 'booked') return booked(attempt, key, locale, context)

  const outcome = await reconcileBooking(key, context)
  const after = ledger.view(attempt.quote)

  switch (outcome.outcome) {
    case 'confirmed':
    case 'request-received': {
      const known: Attempt = {
        ...attempt,
        resolved: 'booked',
        reference: outcome.reservationReference,
      }
      // Lần đầu biết đã đặt được: ghi nhớ kể cả khi chưa đọc được trạng thái.
      return booked(known, key, locale, context, attemptCookie(known))
    }
    case 'refused':
      return reply(
        { status: 'refused', refusal: refusalView(outcome, attempt.quote.rooms, locale) },
        { cookie: attemptCookie({ ...attempt, resolved: 'refused' }) },
      )
    case 'in-progress':
      return reply({ status: 'pending', attemptId: id })
    case 'not-processed': {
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

/**
 * Lần tự kiểm tra cọc (PMS-SEPAY D8, M6): một lời gọi đọc trạng thái, chỉ cho đặt phòng đã được PMS ghi nhận trong
 * cookie. Không bao giờ đối soát lần đặt chưa rõ (đó không phải luồng đối soát ngân hàng) và không ghi lại cookie, nên
 * thời hạn xem kết quả không được gia hạn. Cookie nay thuộc lần đặt khác: trang không còn hỏi được đặt phòng đang hiện.
 */
async function watched(request: Request, attempt: Attempt, locale: Locale): Promise<Response> {
  if (attempt.resolved !== 'booked') return reply({ status: 'superseded' })
  const key = idempotencyKeyFor(attempt.quote.quoteId)
  if (key === undefined) return reply({ status: 'unavailable' })
  return booked(attempt, key, locale, pmsContextFrom(request.headers), undefined, false)
}

/**
 * Lần đặt đã được PMS ghi nhận. Chỉ trạng thái vừa đọc mới được nói là hiện tại: lỗi, quá hạn truy cập hay
 * `NOT_AVAILABLE` đều thành "chưa xác minh" (không phải "chưa đặt"), kèm mã đặt phòng nếu còn nhớ. `fallbackCookie`:
 * cookie phải ghi dù không đọc được; thiếu nó thì thời hạn xem kết quả không được gia hạn. `renew: false` (tự kiểm
 * tra cọc): không ghi cookie nào.
 */
async function booked(
  attempt: Attempt,
  key: string,
  locale: Locale,
  context: PmsRequestContext,
  fallbackCookie?: string,
  renew = true,
): Promise<Response> {
  const read = await getBookingStatus(key, context)
  if (read.ok && read.data.state === 'AVAILABLE') {
    const { booking } = read.data
    return reply(
      { status: 'booked', result: currentView(booking, locale) },
      renew
        ? {
            cookie: attemptCookie({
              ...attempt,
              resolved: 'booked',
              reference: booking.reservationReference,
            }),
          }
        : {},
    )
  }
  const { reference } = attempt
  return reply(
    {
      status: 'booked',
      result: { kind: 'unverified', ...(reference === undefined ? {} : { reference }) },
    },
    { cookie: fallbackCookie },
  )
}
