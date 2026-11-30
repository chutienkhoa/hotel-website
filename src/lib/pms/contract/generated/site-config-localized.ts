// TỆP SINH TỰ ĐỘNG. Không sửa tay.
// Nguồn: docs/development/contracts/public-api-v1/schemas/site-config-localized.schema.json
// Sinh lại: pnpm contract:types
import 'server-only'

export interface SiteConfigLocalized {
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
  /**
   * UI-02: the language of a localized answer and the fields served from the Vietnamese original because the translation is empty. Always empty for vi.
   */
  localization:
    | {
        locale: 'vi'
        /**
         * @maxItems 0
         */
        fallbackFields: []
      }
    | {
        locale: 'en'
        fallbackFields: string[]
      }
}
export interface CancellationPolicy {
  revision: number
  freeCancellationHours: 24 | 48 | 72
  text: string
}
