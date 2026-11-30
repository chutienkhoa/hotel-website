// TỆP SINH TỰ ĐỘNG. Không sửa tay.
// Nguồn: docs/development/contracts/public-api-v1/schemas/error-envelope.schema.json
// Sinh lại: pnpm contract:types
import 'server-only'

export type ErrorEnvelope = {
  error: {
    code:
      | 'INVALID_INPUT'
      | 'UNAUTHENTICATED'
      | 'FORBIDDEN'
      | 'NOT_FOUND'
      | 'BOOKING_NOT_FOUND'
      | 'SOLD_OUT'
      | 'PRICE_CHANGED'
      | 'MODE_CHANGED'
      | 'POLICY_CHANGED'
      | 'DEPOSIT_POLICY_CHANGED'
      | 'QUOTE_EXPIRED'
      | 'IDEMPOTENCY_KEY_REUSED'
      | 'REQUEST_IN_PROGRESS'
      | 'RESERVATION_NOT_CANCELLABLE'
      | 'CANCELLATION_WINDOW_PASSED'
      | 'CANCELLATION_NOT_AVAILABLE'
      | 'MANAGE_TOKEN_INVALID'
      | 'PAYLOAD_TOO_LARGE'
      | 'QUOTE_INVALID'
      | 'ROOM_TYPE_NOT_PUBLISHED'
      | 'CAPACITY_EXCEEDED'
      | 'STAY_RULE_VIOLATION'
      | 'RATE_LIMITED'
      | 'INTERNAL_ERROR'
      | 'BOOKING_UNAVAILABLE'
      | 'CONTACT_UNAVAILABLE'
    message: string
    retryable: boolean
    fields: {
      field: string
      code: string
      message: string
    }[]
    details: {}
  }
  requestId: string
}
