// TỆP SINH TỰ ĐỘNG. Không sửa tay.
// Nguồn: docs/development/contracts/public-api-v1/schemas/website-content-localized-preview-response.schema.json
// Sinh lại: pnpm contract:types
import 'server-only'

export interface WebsiteContentLocalizedPreviewResponse {
  preview: true
  draftVersion: number
  templateCode: string
  content: WebsiteContentDraftLocalized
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
/**
 * UI-01..UI-03: the saved draft text in one language, shown by a preview.
 */
export interface WebsiteContentDraftLocalized {
  tagline: string | null
  aboutText: string | null
  heroTitle: string | null
  heroCtaLabel: string | null
  highlights: string[]
  mapUrl: string | null
  receptionHours: string | null
  privacyText: string | null
  termsText: string | null
  displayDomain: string | null
  heroEyebrow: string | null
  heroSlogan: string | null
  /**
   * @maxItems 12
   */
  amenities:
    | []
    | [HotelAmenity]
    | [HotelAmenity, HotelAmenity]
    | [HotelAmenity, HotelAmenity, HotelAmenity]
    | [HotelAmenity, HotelAmenity, HotelAmenity, HotelAmenity]
    | [HotelAmenity, HotelAmenity, HotelAmenity, HotelAmenity, HotelAmenity]
    | [HotelAmenity, HotelAmenity, HotelAmenity, HotelAmenity, HotelAmenity, HotelAmenity]
    | [
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
      ]
    | [
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
      ]
    | [
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
      ]
    | [
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
      ]
    | [
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
      ]
    | [
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
        HotelAmenity,
      ]
  /**
   * UI-02: one entry per highlight, in the same order. Optional: added after the other fields, a PMS build without it sends none.
   */
  highlightDetails?: HighlightDetail[]
}
/**
 * UI-03: one visible hotel amenity, in display order. icon is a key of an open list; a client shows a general icon for a key it does not know.
 */
export interface HotelAmenity {
  icon: string
  title: string
  description: string | null
}
/**
 * UI-02: the icon and short description of the highlight at the same position. A client shows a general icon when icon is null or unknown.
 */
export interface HighlightDetail {
  icon: string | null
  description: string | null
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
