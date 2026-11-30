// TỆP SINH TỰ ĐỘNG. Không sửa tay.
// Nguồn: docs/development/contracts/public-api-v1/schemas/booking-submit-response.schema.json
// Sinh lại: pnpm contract:types
import 'server-only'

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
             * The payment reference the guest writes in the bank transfer: Crockford base32, 12 characters, random, unique (BE-17 PublicBookingCodes.transferReference).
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
