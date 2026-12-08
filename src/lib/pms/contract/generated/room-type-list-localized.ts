// TỆP SINH TỰ ĐỘNG. Không sửa tay.
// Nguồn: docs/development/contracts/public-api-v1/schemas/room-type-list-localized.schema.json
// Sinh lại: pnpm contract:types
import 'server-only'

export interface RoomTypeListLocalized {
  roomTypes: {
    /**
     * The immutable PMS V1 room_type.code, verbatim (RoomTypeCreateRequest: not blank, at most 64 characters, no whitespace, no lowercase letter). This schema is a deliberate superset of the V1 rule so that no valid existing code is rejected: it enforces length and ASCII whitespace only; the PMS applies the full V1 rule (including no lowercase) with exact-match lookup. Never put the code in a URL path or query: the public URL identifier is the slug.
     */
    roomTypeCode: string
    slug: string
    name: string
    capacity: number
    coverImage: Image | null
    /**
     * Floor area in whole square metres, null when unset. Optional so that an answer of a PMS without the field is still accepted.
     */
    areaSqm?: number | null
  }[]
  localization:
    | {
        locale: 'vi' | 'en'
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
