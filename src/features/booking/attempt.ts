import 'server-only'
import { reconcileBooking, type PmsRequestContext } from '@/lib/pms'
import { pmsContextFrom } from '@/lib/request/pms-context'
import { attemptCookie, newAttempt, readAttempt, type Attempt } from './attempt-cookie'
import { acceptCheckout, parseAttempt, reply } from './checkout-api'
import { bookingLedger } from './ledger'
import { openQuote, type QuotePayload } from './quote-token'
import { ledgerRulesOutBooking, surelyNotBooked } from './recovery'
import { idempotencyKeyFor } from './seal'

/**
 * `POST /api/booking/attempt` (FE-07/02 mục 5.1): mở một lần đặt cho một báo giá và ghi cookie, TRƯỚC lần gửi
 * đầu tiên. Không gọi PMS, trừ khi một lần đặt trước chưa rõ kết quả: khi đó đối soát một lần, và chỉ tạo lần
 * mới khi chắc chắn lần cũ không có đặt phòng.
 */
export async function handleAttempt(request: Request): Promise<Response> {
  const accepted = await acceptCheckout(request, 'attempt', parseAttempt)
  if ('refusal' in accepted) return accepted.refusal
  const { token, acknowledge } = accepted.data
  const quote = openQuote(token)
  if (!quote) return reply({ status: 'invalid' })

  const current = readAttempt(request)
  if (!current) return start(quote)
  if (current.quote.quoteId === quote.quoteId) return sameQuote(current, acknowledge)
  if (current.resolved) {
    if (current.resolved === 'booked' && !acknowledge) return reply({ status: 'previous-booked' })
    return start(quote)
  }
  const blocked = await settle(current, pmsContextFrom(request.headers))
  return blocked ?? start(quote, current)
}

/** Cùng báo giá: cùng lần đặt, cùng khóa, nên gửi lại không thể tạo đặt phòng thứ hai. */
function sameQuote(current: Attempt, acknowledge: boolean | undefined): Response {
  if (current.resolved === 'booked' && !acknowledge) return reply({ status: 'previous-booked' })
  if (current.resolved) return reply({ status: 'new-quote', reason: 'used' })
  const expired = Date.now() >= current.quote.expiresAt
  if (expired && ledgerRulesOutBooking(bookingLedger().view(current.quote))) {
    return reply({ status: 'new-quote', reason: 'expired' })
  }
  return reply({ status: 'ready', attemptId: current.id })
}

/**
 * Lần đặt cũ chưa rõ kết quả, khách đang muốn đặt theo báo giá khác. `undefined`: chắc chắn không có đặt phòng,
 * được tạo lần mới. Ngược lại trả phản hồi chặn.
 */
async function settle(old: Attempt, context: PmsRequestContext): Promise<Response | undefined> {
  const ledger = bookingLedger()
  const before = ledger.view(old.quote)
  const pending = () => reply({ status: 'pending' })
  if (before.inflight) return pending()
  if (ledgerRulesOutBooking(before)) return undefined
  const key = idempotencyKeyFor(old.quote.quoteId)
  if (key === undefined) return pending()
  const outcome = await reconcileBooking(key, context)
  // Trong lúc chờ PMS, một tab khác đã gửi lại lần cũ: câu trả lời không còn đủ để kết luận.
  const after = ledger.view(old.quote)
  if (after.inflight || after.begins !== before.begins) return pending()
  switch (outcome.outcome) {
    case 'confirmed':
    case 'request-received':
      return reply(
        { status: 'previous-booked' },
        {
          cookie: attemptCookie({
            ...old,
            resolved: 'booked',
            reference: outcome.reservationReference,
          }),
        },
      )
    case 'refused':
      return undefined
    case 'not-processed':
      return surelyNotBooked(old, Date.now()) ? undefined : pending()
    default:
      return pending()
  }
}

function start(quote: QuotePayload, replaced?: Attempt): Response {
  const now = Date.now()
  if (now >= quote.expiresAt) return reply({ status: 'new-quote', reason: 'expired' })
  // Đồng bộ ngay sau lần kiểm cuối (không có `await` ở giữa): request cũ tới muộn sẽ không gửi được.
  if (replaced) bookingLedger().abandon(replaced.quote, replaced.id)
  const attempt = newAttempt(quote, now)
  return reply({ status: 'ready', attemptId: attempt.id }, { cookie: attemptCookie(attempt) })
}
