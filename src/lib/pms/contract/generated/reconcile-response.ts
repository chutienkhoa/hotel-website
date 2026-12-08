// TỆP SINH TỰ ĐỘNG. Không sửa tay.
// Nguồn: docs/development/contracts/public-api-v1/schemas/reconcile-response.schema.json
// Sinh lại: pnpm contract:types
import 'server-only'

export type ReconcileResponse =
  | {
      state: 'PROCESSING'
    }
  | {
      state: 'FAILED_RETRYABLE'
    }
  | {
      state: 'NOT_FOUND'
    }
  | {
      state: 'SUCCEEDED'
      response: {
        httpStatus: 201
        body: BookingSubmitResponse
      }
    }
  | {
      state: 'REJECTED'
      response:
        | {
            httpStatus: 422
            body: ErrorEnvelope & {
              error: {
                code: 'QUOTE_INVALID'
              }
            }
          }
        | {
            httpStatus: 409
            body: ErrorEnvelope & {
              error: {
                code: 'QUOTE_EXPIRED'
              }
            }
          }
        | {
            httpStatus: 409
            body: ErrorEnvelope & {
              error: {
                code: 'MODE_CHANGED'
              }
            }
          }
        | {
            httpStatus: 409
            body: ErrorEnvelope & {
              error: {
                code: 'POLICY_CHANGED'
              }
            }
          }
        | {
            httpStatus: 409
            body: ErrorEnvelope & {
              error: {
                code: 'DEPOSIT_POLICY_CHANGED'
              }
            }
          }
        | {
            httpStatus: 409
            body: ErrorEnvelope & {
              error: {
                code: 'PRICE_CHANGED'
              }
            }
          }
        | {
            httpStatus: 409
            body: ErrorEnvelope & {
              error: {
                code: 'SOLD_OUT'
              }
            }
          }
        | {
            httpStatus: 422
            body: ErrorEnvelope & {
              error: {
                code: 'CAPACITY_EXCEEDED'
              }
            }
          }
        | {
            httpStatus: 422
            body: ErrorEnvelope & {
              error: {
                code: 'ROOM_TYPE_NOT_PUBLISHED'
              }
            }
          }
        | {
            httpStatus: 422
            body: ErrorEnvelope & {
              error: {
                code: 'STAY_RULE_VIOLATION'
              }
            }
          }
    }
export type BookingSubmitResponse =
  | {
      outcome: 'CONFIRMED'
      reservationReference: string
      totalAmount: string
      currency: 'VND' | 'USD'
      /**
       * BE-17: the deposit block of a CONFIRMED answer. {required:false} alone, or every field of a required deposit with the bank recipient. Instants are UTC (Z). state is evaluated by the PMS at answer time (OQ-01 = B: GRACE or CANCEL_PENDING when booked at or after the deadline).
       */
      deposit?:
        | {
            required: false
          }
        | {
            required: true
            state: 'AWAITING_DEPOSIT' | 'GRACE' | 'CANCEL_PENDING'
            requiredAmount: string
            depositDeadlineAt: string
            graceEndsAt: string
            timeZone: string
            /**
             * The payment reference the guest writes in the bank transfer, Crockford base32. Since PMS-WEB-03 (PO decision 2026-12-03) a new booking uses its public reference (exactly 10 characters, equal to reservationReference); a booking made before keeps its random 12-character reference. Exactly 10 or 12 characters, never 11; unique; frozen with the deposit terms and never generated again.
             */
            transferReference: string
            recipient: {
              bankName: string
              accountNumber: string
              accountHolder: string
              branch?: string
            }
            consequence: 'AUTO_CANCEL_AFTER_GRACE'
          }
    }
  | {
      outcome: 'PENDING_APPROVAL'
      reservationReference: string
      expiresAt: string
    }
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
