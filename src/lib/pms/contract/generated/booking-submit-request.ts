// TỆP SINH TỰ ĐỘNG. Không sửa tay.
// Nguồn: docs/development/contracts/public-api-v1/schemas/booking-submit-request.schema.json
// Sinh lại: pnpm contract:types
import 'server-only'

export interface BookingSubmitRequest {
  quoteId: string
  checkInDate: string
  checkOutDate: string
  adults: number
  children: number
  bookingMode: 'INSTANT' | 'REQUEST'
  /**
   * @minItems 1
   */
  rooms: [BasketLine, ...BasketLine[]]
  acceptedCancellationPolicyRevision: number
  acceptedDepositPolicyRevision: number
  guest: {
    fullName: string
    email: string
    phone: string
    notes?: string
  }
}
export interface BasketLine {
  /**
   * The immutable PMS V1 room_type.code, verbatim (RoomTypeCreateRequest: not blank, at most 64 characters, no whitespace, no lowercase letter). This schema is a deliberate superset of the V1 rule so that no valid existing code is rejected: it enforces length and ASCII whitespace only; the PMS applies the full V1 rule (including no lowercase) with exact-match lookup. Never put the code in a URL path or query: the public URL identifier is the slug.
   */
  roomTypeCode: string
  quantity: number
}
