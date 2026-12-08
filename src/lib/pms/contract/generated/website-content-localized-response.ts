// TỆP SINH TỰ ĐỘNG. Không sửa tay.
// Nguồn: docs/development/contracts/public-api-v1/schemas/website-content-localized-response.schema.json
// Sinh lại: pnpm contract:types
import 'server-only'

export interface WebsiteContentLocalizedResponse {
  contentVersion: number
  templateCode: string
  publishedAt: string
  content: WebsiteContentPublishedLocalized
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
  gallery?: PublishedGallery
  about?: PublishedAbout
  location?: PublishedLocation
  contact?: PublishedContact
}
/**
 * UI-01..UI-03: the published presentation text in one language. Every field is always present.
 */
export interface WebsiteContentPublishedLocalized {
  tagline: string | null
  aboutText: string | null
  heroTitle: string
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
  /**
   * WEB-I18N-01: the language of a legal text (the approved translation of the page language, else the Vietnamese original). Absent or null when there is no text.
   */
  privacyTextLocale?: 'vi' | 'en' | 'ja' | 'zh-CN' | 'ko' | null
  /**
   * WEB-I18N-01: the language of a legal text (the approved translation of the page language, else the Vietnamese original). Absent or null when there is no text.
   */
  termsTextLocale?: 'vi' | 'en' | 'ja' | 'zh-CN' | 'ko' | null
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
/**
 * FE-05 (hotel-website ADR 026): the published hotel photo gallery in one language, both lists in display order. Only in the answer asked for with include=gallery. A category without a photo is listed too; the website leaves its filter out. PMS limits: 8 categories, 48 photos.
 */
export interface PublishedGallery {
  categories: GalleryCategory[]
  images: GalleryImage[]
}
export interface GalleryCategory {
  id: string
  name: string
}
/**
 * The bytes behind an imageId never change: replacing a photo gives a new imageId. No URL, file name or storage key.
 */
export interface GalleryImage {
  imageId: string
  contentVersion: number
  categoryId: string | null
  altText: string
  width: number
  height: number
}
/**
 * FE-05 (hotel-website ADR 028): the published About page in one language. Only in the answer asked for with include=about. A text or photo that is not written is null; an unwritten characteristic or commitment is left out.
 */
export interface PublishedAbout {
  story: AboutStory
  /**
   * @maxItems 3
   */
  features:
    [] | [AboutFeature] | [AboutFeature, AboutFeature] | [AboutFeature, AboutFeature, AboutFeature]
  hospitality: AboutHospitality
}
export interface AboutStory {
  title: string | null
  body: string | null
  image: AboutPhoto | null
}
/**
 * A photo of the About page. Its bytes are read like a gallery photo (GET /gallery/images/{imageId}) and never change behind an imageId.
 */
export interface AboutPhoto {
  imageId: string
  contentVersion: number
  altText: string
  width: number
  height: number
}
export interface AboutFeature {
  icon: string | null
  title: string
  description: string | null
}
export interface AboutHospitality {
  title: string | null
  body: string | null
  image: AboutPhoto | null
  /**
   * @maxItems 8
   */
  commitments:
    | []
    | [string]
    | [string, string]
    | [string, string, string]
    | [string, string, string, string]
    | [string, string, string, string, string]
    | [string, string, string, string, string, string]
    | [string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string]
}
/**
 * FE-05 (hotel-website ADR 029): the published Location page in one language. Only in the answer asked for with include=location. A text, value or photo that is not written is null; an unwritten route or attraction is left out. Photos are read like gallery photos.
 */
export interface PublishedLocation {
  intro: LocationIntro
  mapEmbedUrl: string | null
  /**
   * @maxItems 4
   */
  routes:
    | []
    | [LocationRoute]
    | [LocationRoute, LocationRoute]
    | [LocationRoute, LocationRoute, LocationRoute]
    | [LocationRoute, LocationRoute, LocationRoute, LocationRoute]
  /**
   * @maxItems 8
   */
  attractions:
    | []
    | [LocationAttraction]
    | [LocationAttraction, LocationAttraction]
    | [LocationAttraction, LocationAttraction, LocationAttraction]
    | [LocationAttraction, LocationAttraction, LocationAttraction, LocationAttraction]
    | [
        LocationAttraction,
        LocationAttraction,
        LocationAttraction,
        LocationAttraction,
        LocationAttraction,
      ]
    | [
        LocationAttraction,
        LocationAttraction,
        LocationAttraction,
        LocationAttraction,
        LocationAttraction,
        LocationAttraction,
      ]
    | [
        LocationAttraction,
        LocationAttraction,
        LocationAttraction,
        LocationAttraction,
        LocationAttraction,
        LocationAttraction,
        LocationAttraction,
      ]
    | [
        LocationAttraction,
        LocationAttraction,
        LocationAttraction,
        LocationAttraction,
        LocationAttraction,
        LocationAttraction,
        LocationAttraction,
        LocationAttraction,
      ]
  closing: LocationClosing
}
export interface LocationIntro {
  title: string | null
  body: string | null
}
export interface LocationRoute {
  /**
   * AIRPORT, FERRY, BUS, TRAIN or OTHER; the website draws a general icon for a key it does not know.
   */
  type: string
  title: string
  description: string | null
  origin: string | null
  distanceKm: number | null
  durationMinutes: LocationDuration | null
  image: AboutPhoto | null
}
/**
 * Travel time in minutes as the hotel entered it: one value (to is null) or a range with to >= from.
 */
export interface LocationDuration {
  from: number
  to: number | null
}
export interface LocationAttraction {
  name: string
  description: string | null
  distanceKm: number | null
  image: AboutPhoto | null
}
export interface LocationClosing {
  title: string | null
  body: string | null
  image: AboutPhoto | null
}
/**
 * FE-05 (hotel-website ADR 030): the published Contact page in one language. Only in the answer asked for with include=contact. A text or photo that is not written is null; an unwritten support item is left out. The contact details come from site-config, the map link and the reception hours from content. inquiryAvailable is computed at read time: the publication switches the form on and the PMS can deliver a message.
 */
export interface PublishedContact {
  intro: ContactIntro
  image: AboutPhoto | null
  /**
   * @maxItems 4
   */
  features:
    | []
    | [ContactFeature]
    | [ContactFeature, ContactFeature]
    | [ContactFeature, ContactFeature, ContactFeature]
    | [ContactFeature, ContactFeature, ContactFeature, ContactFeature]
  inquiryAvailable: boolean
}
export interface ContactIntro {
  title: string | null
  body: string | null
}
export interface ContactFeature {
  icon: string | null
  title: string
  description: string | null
}
