// TỆP SINH TỰ ĐỘNG. Không sửa tay.
// Nguồn: docs/development/contracts/public-api-v1/schemas/manage-detail-response.schema.json
// Sinh lại: pnpm contract:types
import 'server-only'

export interface ManageDetailResponse {
  booking: {
    reference: string
    status:
      | 'PENDING_APPROVAL'
      | 'CONFIRMED'
      | 'CANCELLED'
      | 'REJECTED'
      | 'EXPIRED'
      | 'CHECKED_IN'
      | 'CHECKED_OUT'
      | 'NO_SHOW'
    checkInDate: string
    checkOutDate: string
    adults: number
    children: number
    guestName: string | null
    rooms: {
      roomTypeName: string
      quantity: number
    }[]
    totalAmount: string
    currency: 'VND' | 'USD'
    cancellation: {
      available: boolean
      freeUntil: string | null
      policyText: string | null
    }
    request: {
      expiresAt: string
      decidedAt: string | null
    } | null
    deposit: {
      state:
        | 'AWAITING_DEPOSIT'
        | 'GRACE'
        | 'CANCEL_PENDING'
        | 'DEPOSIT_PAID'
        | 'CANCELLED_DEPOSIT_TIMEOUT'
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
          accountNumber: string
          accountHolder: string
          branch?: string
        }
      } | null
      cancellation: {
        reason: 'DEPOSIT_PAYMENT_TIMEOUT'
        refund: {
          amount: string
          status: 'PENDING' | 'COMPLETED'
        } | null
      } | null
    } | null
  }
}
