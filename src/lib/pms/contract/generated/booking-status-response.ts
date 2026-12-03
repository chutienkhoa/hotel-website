// TỆP SINH TỰ ĐỘNG. Không sửa tay.
// Nguồn: docs/development/contracts/public-api-v1/schemas/booking-status-response.schema.json
// Sinh lại: pnpm contract:types
import 'server-only'

export type BookingStatusResponse =
  | {
      state: 'NOT_AVAILABLE'
    }
  | {
      state: 'AVAILABLE'
      booking: {
        reservationReference: string
        status:
          | 'PENDING_APPROVAL'
          | 'CONFIRMED'
          | 'CANCELLED'
          | 'REJECTED'
          | 'EXPIRED'
          | 'CHECKED_IN'
          | 'CHECKED_OUT'
          | 'NO_SHOW'
        totalAmount: string
        currency: 'VND' | 'USD'
        deposit:
          | {
              state: 'NO_TERMS' | 'ZERO_DEPOSIT' | 'CLOSED'
            }
          | {
              state: 'AWAITING_DEPOSIT' | 'GRACE' | 'CANCEL_PENDING'
              total: string
              required: string
              received: string
              outstanding: string
              depositDeadlineAt: string
              graceEndsAt: string
              timeZone: string
              instruction: {
                transferReference: string
                recipient: {
                  bankName: string
                  /**
                   * Stable bank directory code of the frozen bank account revision (the code of src/main/resources/vietqr/banks.json whose bin equals the revision's bankBin). Optional and never null: omitted when the revision has no BIN ("Other bank") or the BIN is not in the directory. Identifies the bank for display only (logo); independent of VietQR availability.
                   */
                  bankCode?: string
                  accountNumber: string
                  accountHolder: string
                  branch?: string
                }
                qr?: {
                  format: 'VIETQR'
                  payload: string
                }
              } | null
              cancellation: null
            }
          | {
              state: 'DEPOSIT_PAID'
              total: string
              required: string
              received: string
              outstanding: string
              depositDeadlineAt: string
              graceEndsAt: string
              timeZone: string
              instruction: null
              cancellation: null
            }
          | {
              state: 'CANCELLED_DEPOSIT_TIMEOUT'
              total: string
              required: string
              received: string
              outstanding: string
              depositDeadlineAt: string
              graceEndsAt: string
              timeZone: string
              instruction: null
              cancellation: {
                reason: 'DEPOSIT_PAYMENT_TIMEOUT'
                refund: {
                  amount: string
                  status: 'PENDING' | 'COMPLETED'
                } | null
              }
            }
      }
    }
