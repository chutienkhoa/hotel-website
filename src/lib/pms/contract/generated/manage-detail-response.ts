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
    timeZone?: string
    adults: number
    children: number
    guestName: string | null
    rooms: {
      /**
       * The immutable PMS V1 room_type.code, verbatim (RoomTypeCreateRequest: not blank, at most 64 characters, no whitespace, no lowercase letter). This schema is a deliberate superset of the V1 rule so that no valid existing code is rejected: it enforces length and ASCII whitespace only; the PMS applies the full V1 rule (including no lowercase) with exact-match lookup. Never put the code in a URL path or query: the public URL identifier is the slug.
       */
      roomTypeCode?: string
      roomTypeName: string
      quantity: number
    }[]
    totalAmount: string
    currency: 'VND' | 'USD'
    cancellation: {
      available: boolean
      freeUntil: string | null
      policyText: string | null
      /**
       * WEB-I18N-01: the language of a legal text (the approved translation of the page language, else the Vietnamese original). Absent or null when there is no text.
       */
      policyTextLocale?: 'vi' | 'en' | 'ja' | 'zh-CN' | 'ko' | null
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
