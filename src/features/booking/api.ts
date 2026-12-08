import 'server-only'
import { z } from 'zod'
import { isJson, readBody, sameSite } from '@/lib/request/guard'
import {
  earliestStayErrors,
  isRoomSlug,
  MAX_LINES,
  MAX_QUANTITY,
  type StayCriteria,
} from './criteria'
import { bookingLimitedResponse, takeBookingSlot, type BookingOperation } from './limit'
import type { BookingProblem, QuoteResponse, SearchResponse } from './view-model'
import { LOCALE_CODES } from '@/i18n/locales'

// Biên chung của hai cửa `POST /api/booking/*` (FE-06/02 mục 7, 8): cùng origin, JSON, cỡ thân, schema chặt,
// kiểm tiêu chí, rồi giới hạn tần suất — tất cả TRƯỚC khi gọi PMS. Không ghi thân vào log; mọi phản hồi `no-store`.

export const MAX_BODY_BYTES = 8 * 1024

const stay = {
  locale: z.enum(LOCALE_CODES),
  checkIn: z.string().max(10),
  checkOut: z.string().max(10),
  adults: z.number().int(),
  children: z.number().int(),
}

export const searchBody = z.strictObject(stay)

export const quoteBody = z.strictObject({
  ...stay,
  rooms: z
    .array(
      z.strictObject({
        slug: z.string().refine(isRoomSlug),
        quantity: z.number().int().min(1).max(MAX_QUANTITY),
      }),
    )
    .min(1)
    .max(MAX_LINES)
    .refine((rooms) => new Set(rooms.map((room) => room.slug)).size === rooms.length),
})

const STATUS: Record<BookingProblem['status'], number> = {
  limited: 429,
  invalid: 400,
  closed: 503,
  unavailable: 502,
  'sold-out': 409,
  capacity: 422,
  'stay-rule': 422,
  'not-published': 422,
}

export function answer(body: SearchResponse | QuoteResponse, status?: number): Response {
  if (body.status === 'limited') return bookingLimitedResponse(body.retryAfterSeconds)
  return Response.json(body, {
    status: status ?? (body.status === 'ok' ? 200 : STATUS[body.status]),
    headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow, noarchive' },
  })
}

const refused = (status: number) => answer({ status: 'unavailable' }, status)

/**
 * Trả dữ liệu đã kiểm, hoặc phản hồi từ chối. Lượt bị từ chối không gọi PMS; chỉ yêu cầu hợp lệ mới dùng một
 * lượt của khách (AC-F6-23).
 */
export async function acceptRequest<T extends StayCriteria>(
  request: Request,
  schema: z.ZodType<T>,
  operation: BookingOperation,
): Promise<{ data: T } | { refusal: Response }> {
  if (!sameSite(request)) return { refusal: refused(403) }
  if (!isJson(request)) return { refusal: refused(415) }
  const text = await readBody(request, MAX_BODY_BYTES)
  if (text === undefined) return { refusal: refused(413) }
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    return { refusal: answer({ status: 'invalid', fields: {} }) }
  }
  const parsed = schema.safeParse(value)
  if (!parsed.success) return { refusal: answer({ status: 'invalid', fields: {} }) }
  const fields = earliestStayErrors(parsed.data)
  if (fields) return { refusal: answer({ status: 'invalid', fields }) }
  const slot = takeBookingSlot(operation, request.headers)
  if (!slot.allowed) return { refusal: bookingLimitedResponse(slot.retryAfterSeconds) }
  return { data: parsed.data }
}
