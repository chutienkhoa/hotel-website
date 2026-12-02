import 'server-only'
import { createQuote, getSiteConfig, listRoomTypes, type QuoteRequest } from '@/lib/pms'
import { pmsContextFrom } from '@/lib/request/pms-context'
import { acceptRequest, answer, quoteBody } from './api'
import { toProblem } from './errors'
import { toQuoteView } from './quote-view'
import { sealQuote } from './quote-token'

type Line = QuoteRequest['rooms'][number]

/**
 * `POST /api/booking/quote`: mỗi lượt được nhận tạo MỘT báo giá ở PMS, chỉ theo thao tác của khách; không tự gọi
 * lại (PMS không có khóa chống trùng cho báo giá). `vi`: 2 lời gọi; `en`: thêm `site-config` để lấy chữ chính sách
 * hủy tiếng Anh.
 */
export async function handleQuote(request: Request): Promise<Response> {
  const accepted = await acceptRequest(request, quoteBody, 'quote')
  if ('refusal' in accepted) return accepted.refusal
  const { locale, rooms, checkIn, checkOut, adults, children } = accepted.data
  const context = pmsContextFrom(request.headers)

  const list = await listRoomTypes(locale, context)
  if (!list.ok) return answer(toProblem(list.failure))
  const bySlug = new Map(list.data.roomTypes.map((room) => [room.slug, room]))
  const lines: Line[] = []
  for (const { slug, quantity } of rooms) {
    const room = bySlug.get(slug)
    if (!room) return answer({ status: 'not-published' })
    lines.push({ roomTypeCode: room.roomTypeCode, quantity })
  }
  const [first, ...rest] = lines
  if (!first) return answer({ status: 'invalid', fields: {} })

  const [quote, english] = await Promise.all([
    createQuote(
      { checkInDate: checkIn, checkOutDate: checkOut, adults, children, rooms: [first, ...rest] },
      context,
    ),
    // Chữ chính sách hủy đi cùng báo giá: luôn do PMS xác nhận, không lấy từ bộ nhớ nội dung (STG-WEB-BUG-03).
    locale === 'en' ? getSiteConfig('en', { ...context, bypassCache: true }) : undefined,
  ])
  if (!quote.ok) {
    const codes = new Map(list.data.roomTypes.map((room) => [room.roomTypeCode, room.slug]))
    return answer(toProblem(quote.failure, (code) => codes.get(code)))
  }
  const view = toQuoteView({
    response: quote.data,
    listed: list.data.roomTypes,
    locale,
    english: english?.ok ? english.data : undefined,
  })
  if (!view) return answer({ status: 'unavailable' })
  const token = sealQuote({
    quoteId: view.quoteId,
    issuedAt: Date.now(),
    expiresAt: Date.parse(quote.data.quote.expiresAt),
    stay: { checkIn, checkOut, adults, children },
    // `view.lines` cùng thứ tự với phòng của báo giá.
    rooms: quote.data.quote.rooms.map((room, index) => ({
      slug: view.lines[index]!.slug,
      code: room.roomTypeCode,
      quantity: room.quantity,
    })),
    mode: view.bookingMode,
    cancellationRevision: view.cancellation.revision,
    depositRevision: view.deposit.policyRevision,
  })
  return answer({ status: 'ok', quote: token === undefined ? view : { ...view, token } })
}
