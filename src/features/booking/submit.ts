import 'server-only'
import { CHALLENGE_ACTION } from '@/features/anti-bot/actions'
import { verifyChallenge } from '@/features/anti-bot/verify'
import { submitBooking, type BookingOutcome, type BookingSubmitRequest } from '@/lib/pms'
import { pmsContextFrom } from '@/lib/request/pms-context'
import { attemptCookie, readAttempt, type Attempt } from './attempt-cookie'
import { acceptCheckout, parseSubmit, reply } from './checkout-api'
import type { Locale } from './checkout-model'
import type { GuestDetails } from './guest'
import { bookingLedger, type SendEffect } from './ledger'
import type { QuotePayload } from './quote-token'
import { earlierSendMayHaveBooked, sendEffect, UNCLEAR_EFFECT } from './recovery'
import { invalidInput, refusalView, resultView } from './result-view'
import { idempotencyKeyFor } from './seal'

/** Dùng khi PMS giới hạn mà không nêu số giây. */
const DEFAULT_WAIT_SECONDS = 60

/**
 * `POST /api/booking/submit` (FE-07/02 mục 5.2): gửi lần đặt đang giữ trong cookie. Xác minh chống bot (FE-09 M4)
 * rồi đúng MỘT lời gọi PMS, khóa suy từ báo giá; không tự gửi lại. Mọi dữ liệu đặt phòng lấy từ cookie (đã niêm phong), trình duyệt chỉ gửi
 * thông tin khách.
 */
export async function handleSubmit(request: Request): Promise<Response> {
  const accepted = await acceptCheckout(request, 'submit', parseSubmit)
  if ('refusal' in accepted) return accepted.refusal
  const { attemptId, locale, guest, turnstileToken } = accepted.data

  const attempt = readAttempt(request)
  if (!attempt) return reply({ status: 'none' })
  if (attempt.id !== attemptId) return reply({ status: 'superseded' })
  if (attempt.resolved) {
    return reply(
      attempt.resolved === 'booked'
        ? { status: 'previous-booked' }
        : { status: 'new-quote', reason: 'used' },
    )
  }
  const key = idempotencyKeyFor(attempt.quote.quoteId)
  if (key === undefined) return reply({ status: 'unavailable' })

  const ledger = bookingLedger()
  // Xác minh TRƯỚC khi ghi sổ: bị từ chối thì sổ, cookie và khóa chống trùng giữ nguyên, lần đặt vẫn gửi lại được.
  const challenge = await verifyChallenge(turnstileToken, CHALLENGE_ACTION.bookingSubmit)
  if (challenge !== 'passed') {
    const earlier = earlierSendMayHaveBooked(ledger.view(attempt.quote))
    return reply(
      { status: 'challenge', reason: challenge, ...(earlier ? { mayHaveBooked: true } : {}) },
      { status: challenge === 'unavailable' ? 503 : 403 },
    )
  }
  // Từ đây tới `begin` không có `await`: hai lượt gửi chồng nhau vẫn chỉ một lượt tới PMS.
  const before = ledger.view(attempt.quote)
  const started = ledger.begin(attempt.quote, attempt.id)
  if (started === 'inflight') return reply({ status: 'pending' })
  if (started === 'abandoned') return reply({ status: 'superseded' })
  if (started === 'exhausted') return reply({ status: 'exhausted' })

  let effect: SendEffect = UNCLEAR_EFFECT
  let outcome: BookingOutcome
  try {
    outcome = await submitBooking(
      toRequest(attempt.quote, guest),
      key,
      pmsContextFrom(request.headers),
    )
    effect = sendEffect(outcome)
  } finally {
    ledger.end(attempt.quote, effect)
  }
  return toResponse(outcome, attempt, earlierSendMayHaveBooked(before), locale)
}

function toRequest(quote: QuotePayload, guest: GuestDetails): BookingSubmitRequest {
  const [first, ...rest] = quote.rooms.map(({ code, quantity }) => ({
    roomTypeCode: code,
    quantity,
  }))
  return {
    quoteId: quote.quoteId,
    checkInDate: quote.stay.checkIn,
    checkOutDate: quote.stay.checkOut,
    adults: quote.stay.adults,
    children: quote.stay.children,
    bookingMode: quote.mode,
    // Schema của báo giá niêm phong đòi ít nhất một phòng.
    rooms: [first!, ...rest],
    acceptedCancellationPolicyRevision: quote.cancellationRevision,
    acceptedDepositPolicyRevision: quote.depositRevision,
    guest,
  }
}

function toResponse(
  outcome: BookingOutcome,
  attempt: Attempt,
  earlierMayHaveBooked: boolean,
  locale: Locale,
): Response {
  // Câu trả lời cuối của PMS cho khóa: giải quyết cả lần đặt, kể cả các lần gửi trước.
  if (outcome.outcome === 'confirmed' || outcome.outcome === 'request-received') {
    return reply(
      { status: 'booked', result: resultView(outcome, locale) },
      {
        cookie: attemptCookie({
          ...attempt,
          resolved: 'booked',
          reference: outcome.reservationReference,
        }),
      },
    )
  }
  if (outcome.outcome === 'refused') {
    return reply(
      { status: 'refused', refusal: refusalView(outcome, attempt.quote.rooms, locale) },
      { cookie: attemptCookie({ ...attempt, resolved: 'refused' }) },
    )
  }
  if (outcome.outcome === 'in-progress') return reply({ status: 'pending' })
  if (outcome.outcome === 'unknown' || outcome.outcome === 'key-conflict') {
    return reply({ status: 'unknown' })
  }
  // Lần này không để lại gì. Nhưng nếu một lần trước có thể đã đặt được thì không nói như chưa có gì xảy ra.
  if (earlierMayHaveBooked) return reply({ status: 'unknown' })
  switch (outcome.outcome) {
    case 'invalid-input': {
      const problem = invalidInput(outcome.fields)
      return Object.keys(problem.fields).length > 0 || problem.stay
        ? reply({ status: 'invalid', ...problem })
        : reply({ status: 'unavailable' })
    }
    case 'unavailable':
      return reply({ status: 'closed' })
    case 'not-processed':
      return outcome.reason === 'rate-limited'
        ? reply({
            status: 'limited',
            retryAfterSeconds: outcome.retryAfterSeconds ?? DEFAULT_WAIT_SECONDS,
          })
        : reply({ status: 'unavailable' })
    case 'invalid-request':
      return reply({ status: 'unavailable' })
  }
}
