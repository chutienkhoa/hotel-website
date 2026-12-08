// TỆP SINH TỰ ĐỘNG. Không sửa tay.
// Nguồn: docs/development/contracts/public-api-v1/schemas/room-type-detail-localized.schema.json
// Sinh lại: pnpm contract:types
import 'server-only'

export interface RoomTypeDetailLocalized {
  roomType: {
    /**
     * The immutable PMS V1 room_type.code, verbatim (RoomTypeCreateRequest: not blank, at most 64 characters, no whitespace, no lowercase letter). This schema is a deliberate superset of the V1 rule so that no valid existing code is rejected: it enforces length and ASCII whitespace only; the PMS applies the full V1 rule (including no lowercase) with exact-match lookup. Never put the code in a URL path or query: the public URL identifier is the slug.
     */
    roomTypeCode: string
    slug: string
    name: string
    description: string
    capacity: number
    amenities: string[]
    gallery: Image[]
    /**
     * The long description, "" when none was written. Optional so that an answer of a PMS without the field is still accepted.
     */
    detailDescription?: string
    /**
     * Floor area in whole square metres, null when unset. Optional, as detailDescription.
     */
    areaSqm?: number | null
    /**
     * Bed type as staff wrote it, "" when unset. Optional, as detailDescription.
     */
    bedType?: string
    /**
     * View as staff wrote it, "" when unset. Optional, as detailDescription.
     */
    view?: string
  }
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
export interface Image {
  imageId: string
  altText: string
  isCover: boolean
  displayOrder: number
  contentVersion: number
  width: number
  height: number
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
