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
