// TỆP SINH TỰ ĐỘNG. Không sửa tay.
// Nguồn: docs/development/contracts/public-api-v1/schemas/availability-search-request.schema.json
// Sinh lại: pnpm contract:types
import 'server-only'

export interface AvailabilitySearchRequest {
  checkInDate: string
  checkOutDate: string
  adults: number
  children: number
}
