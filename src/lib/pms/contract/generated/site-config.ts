// TỆP SINH TỰ ĐỘNG. Không sửa tay.
// Nguồn: docs/development/contracts/public-api-v1/schemas/site-config.schema.json
// Sinh lại: pnpm contract:types
import 'server-only'

export interface SiteConfig {
  hotelName: string
  tagline: string
  template: string
  bookingEnabled: boolean
  bookingMode: 'INSTANT' | 'REQUEST'
  contentVersion: number
  contact: {
    phone: string
    email: string
    address: string
  }
  cancellationPolicy: CancellationPolicy | null
}
export interface CancellationPolicy {
  revision: number
  freeCancellationHours: 24 | 48 | 72
  text: string
}
