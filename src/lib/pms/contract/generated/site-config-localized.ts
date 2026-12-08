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
    | LocalizationV2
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
/**
 * WEB-I18N-01 (localizationVersion=2): the requested locale, the fields served in another language and the actual language of every non-empty text field.
 */
export interface LocalizationV2 {
  locale: 'vi' | 'en' | 'ja' | 'zh-CN' | 'ko'
  fallbackFields: string[]
  fieldLocales: {
    [k: string]: 'vi' | 'en' | 'ja' | 'zh-CN' | 'ko'
  }
}
