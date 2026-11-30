// TỆP SINH TỰ ĐỘNG. Không sửa tay.
// Nguồn: docs/development/contracts/public-api-v1/schemas/availability-search-response.schema.json
// Sinh lại: pnpm contract:types
import 'server-only'

export interface AvailabilitySearchResponse {
  currency: 'VND' | 'USD'
  roomTypes: {
    /**
     * The immutable PMS V1 room_type.code, verbatim (RoomTypeCreateRequest: not blank, at most 64 characters, no whitespace, no lowercase letter). This schema is a deliberate superset of the V1 rule so that no valid existing code is rejected: it enforces length and ASCII whitespace only; the PMS applies the full V1 rule (including no lowercase) with exact-match lookup. Never put the code in a URL path or query: the public URL identifier is the slug.
     */
    roomTypeCode: string
    soldOut: boolean
    availableQuantity: number
    maxSelectable: number
    nightlyBreakdown: NightlyRate[]
    subtotal: string
  }[]
}
export interface NightlyRate {
  date: string
  rate: string
}
