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
  /**
   * WEB-I18N-01: the language of a legal text (the approved translation of the page language, else the Vietnamese original). Absent or null when there is no text.
   */
  textLocale?: 'vi' | 'en' | 'ja' | 'zh-CN' | 'ko' | null
}
