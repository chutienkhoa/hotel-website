// Lỗi của lớp PMS → kết quả giao diện. Không để `message`, `requestId`, `roomTypeCode` đi ra (FE-06/01 mục 7).

import type { FieldProblem, PmsFailure } from '@/lib/pms'
import type { CriteriaErrors, CriteriaField, FieldError } from './criteria'
import type { BookingProblem } from './view-model'

/** Dùng khi PMS giới hạn mà không nêu số giây. */
const DEFAULT_WAIT_SECONDS = 60

const FIELDS = new Map<string, CriteriaField>([
  ['checkInDate', 'checkIn'],
  ['checkOutDate', 'checkOut'],
  ['adults', 'adults'],
  ['children', 'children'],
])
const CODES = new Map<string, FieldError>([
  ['PAST_DATE', 'past'],
  ['INVALID_RANGE', 'order'],
  ['OUT_OF_RANGE', 'outOfRange'],
  ['REQUIRED', 'required'],
  ['INVALID_FORMAT', 'invalid'],
  ['DUPLICATE', 'invalid'],
])

function fieldErrors(problems: readonly FieldProblem[]): CriteriaErrors {
  const errors: CriteriaErrors = {}
  for (const problem of problems) {
    const field = FIELDS.get(problem.field)
    if (!field || errors[field]) continue
    const code = CODES.get(problem.code) ?? 'invalid'
    // Ở ô ngày trả, "ngoài giới hạn" nghĩa là kỳ lưu trú quá dài.
    errors[field] = field === 'checkOut' && code === 'outOfRange' ? 'tooLong' : code
  }
  return errors
}

/** `slugOf`: đổi `roomTypeCode` của PMS sang slug công bố; mã không rời server. */
export function toProblem(
  failure: PmsFailure,
  slugOf: (roomTypeCode: string) => string | undefined = () => undefined,
): BookingProblem {
  if (failure.kind !== 'pms-error') return { status: 'unavailable' }
  const { details } = failure
  switch (failure.code) {
    case 'INVALID_INPUT': {
      const fields = fieldErrors(failure.fields)
      return Object.keys(fields).length > 0
        ? { status: 'invalid', fields }
        : { status: 'unavailable' }
    }
    case 'BOOKING_UNAVAILABLE':
      return { status: 'closed' }
    case 'RATE_LIMITED':
      return {
        status: 'limited',
        retryAfterSeconds: failure.retryAfterSeconds ?? DEFAULT_WAIT_SECONDS,
      }
    case 'SOLD_OUT':
      return {
        status: 'sold-out',
        slug: details.roomTypeCode === undefined ? undefined : slugOf(details.roomTypeCode),
      }
    case 'CAPACITY_EXCEEDED':
      return { status: 'capacity' }
    case 'STAY_RULE_VIOLATION':
      return details.rule && details.limit !== undefined
        ? { status: 'stay-rule', rule: details.rule, limit: details.limit }
        : { status: 'unavailable' }
    case 'ROOM_TYPE_NOT_PUBLISHED':
      return { status: 'not-published' }
    default:
      return { status: 'unavailable' }
  }
}
