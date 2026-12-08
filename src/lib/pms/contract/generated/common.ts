// TỆP SINH TỰ ĐỘNG. Không sửa tay.
// Nguồn: docs/development/contracts/public-api-v1/schemas/common.schema.json
// Sinh lại: pnpm contract:types
import 'server-only'

/**
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "money".
 */
export type Money = string
/**
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "date".
 */
export type Date = string
/**
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "instant".
 */
export type Instant = string
/**
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "currency".
 */
export type Currency = 'VND' | 'USD'
/**
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "uuid".
 */
export type Uuid = string
/**
 * The immutable PMS V1 room_type.code, verbatim (RoomTypeCreateRequest: not blank, at most 64 characters, no whitespace, no lowercase letter). This schema is a deliberate superset of the V1 rule so that no valid existing code is rejected: it enforces length and ASCII whitespace only; the PMS applies the full V1 rule (including no lowercase) with exact-match lookup. Never put the code in a URL path or query: the public URL identifier is the slug.
 *
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "roomTypeCode".
 */
export type RoomTypeCode = string
/**
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "bookingMode".
 */
export type BookingMode = 'INSTANT' | 'REQUEST'
/**
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "reservationReference".
 */
export type ReservationReference = string
/**
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "idempotencyKey".
 */
export type IdempotencyKey = string
/**
 * WEB-I18N-01: the language of a legal text (the approved translation of the page language, else the Vietnamese original). Absent or null when there is no text.
 *
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "textLocale".
 */
export type TextLocale = 'vi' | 'en' | 'ja' | 'zh-CN' | 'ko' | null
/**
 * A whole amount (no decimals) as a plain decimal string, for example a deposit in VND (numeric(19,0) in the PMS).
 *
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "wholeAmount".
 */
export type WholeAmount = string
/**
 * The payment reference the guest writes in the bank transfer, Crockford base32. Since PMS-WEB-03 (PO decision 2026-12-03) a new booking uses its public reference (exactly 10 characters, equal to reservationReference); a booking made before keeps its random 12-character reference. Exactly 10 or 12 characters, never 11; unique; frozen with the deposit terms and never generated again.
 *
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "depositTransferReference".
 */
export type DepositTransferReference = string
/**
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "nullableText".
 */
export type NullableText = string | null
/**
 * BE-17: the deposit block of a CONFIRMED answer. {required:false} alone, or every field of a required deposit with the bank recipient. Instants are UTC (Z). state is evaluated by the PMS at answer time (OQ-01 = B: GRACE or CANCEL_PENDING when booked at or after the deadline).
 *
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "bookingDeposit".
 */
export type BookingDeposit =
  | {
      required: false
    }
  | {
      required: true
      state: 'AWAITING_DEPOSIT' | 'GRACE' | 'CANCEL_PENDING'
      requiredAmount: string
      depositDeadlineAt: Instant
      graceEndsAt: Instant
      timeZone: string
      transferReference: DepositTransferReference
      recipient: {
        bankName: string
        accountNumber: string
        accountHolder: string
        branch?: string
      }
      consequence: 'AUTO_CANCEL_AFTER_GRACE'
    }
/**
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "contentLocale".
 */
export type ContentLocale = 'vi' | 'en'
/**
 * UI-02: the language of a localized answer and the fields served from the Vietnamese original because the translation is empty. Always empty for vi.
 *
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "localization".
 */
export type Localization =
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
/**
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "appLocale".
 */
export type AppLocale = 'vi' | 'en' | 'ja' | 'zh-CN' | 'ko'
/**
 * FE-05 (hotel-website ADR 030): what a message of the website Contact form is about.
 *
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "contactSubject".
 */
export type ContactSubject = 'BOOKING' | 'ROOMS' | 'EXISTING_BOOKING' | 'DIRECTIONS' | 'OTHER'

export interface Common {
  [k: string]: unknown
}
/**
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "nightlyRate".
 */
export interface NightlyRate {
  date: Date
  rate: Money
}
/**
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "basketLine".
 */
export interface BasketLine {
  roomTypeCode: RoomTypeCode
  quantity: number
}
/**
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "image".
 */
export interface Image {
  imageId: Uuid
  altText: string
  isCover: boolean
  displayOrder: number
  contentVersion: number
  width: number
  height: number
}
/**
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "cancellationPolicy".
 */
export interface CancellationPolicy {
  revision: number
  freeCancellationHours: 24 | 48 | 72
  text: string
  textLocale?: TextLocale
}
export interface QuoteDeposit {
  policyRevision: number
  type: 'NONE' | 'PERCENTAGE' | 'FIXED_AMOUNT' | 'FULL'
  percentage?: string
  fixedAmount?: string
  required: boolean
  requiredAmount: WholeAmount
  currency: Currency
  depositDeadlineHours: number
  graceMinutes: number
  text: string
  textLocale?: TextLocale
}
/**
 * BE-05: the published presentation text. Every field is always present; a text may be null (not written), highlights may be empty. heroTitle is never null or empty: publishing is refused without it (WebsitePublishReadiness).
 *
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "websiteContentPublished".
 */
export interface WebsiteContentPublished {
  tagline: NullableText
  aboutText: NullableText
  heroTitle: string
  heroCtaLabel: NullableText
  highlights: string[]
  mapUrl: NullableText
  receptionHours: NullableText
  privacyText: NullableText
  termsText: NullableText
  displayDomain: NullableText
}
/**
 * BE-05: the saved draft text shown by a preview. Every field is always present; a text may be null, heroTitle included (a draft need not have one).
 *
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "websiteContentDraft".
 */
export interface WebsiteContentDraft {
  tagline: NullableText
  aboutText: NullableText
  heroTitle: NullableText
  heroCtaLabel: NullableText
  highlights: string[]
  mapUrl: NullableText
  receptionHours: NullableText
  privacyText: NullableText
  termsText: NullableText
  displayDomain: NullableText
}
/**
 * WEB-I18N-01 (localizationVersion=2): the requested locale, the fields served in another language and the actual language of every non-empty text field.
 *
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "localizationV2".
 */
export interface LocalizationV2 {
  locale: AppLocale
  fallbackFields: string[]
  fieldLocales: {
    [k: string]: AppLocale
  }
}
/**
 * UI-03: one visible hotel amenity, in display order. icon is a key of an open list; a client shows a general icon for a key it does not know.
 *
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "hotelAmenity".
 */
export interface HotelAmenity {
  icon: string
  title: string
  description: NullableText
}
/**
 * UI-02: the icon and short description of the highlight at the same position. A client shows a general icon when icon is null or unknown.
 *
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "highlightDetail".
 */
export interface HighlightDetail {
  icon: string | null
  description: NullableText
}
/**
 * UI-01..UI-03: the published presentation text in one language. Every field is always present.
 *
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "websiteContentPublishedLocalized".
 */
export interface WebsiteContentPublishedLocalized {
  tagline: NullableText
  aboutText: NullableText
  heroTitle: string
  heroCtaLabel: NullableText
  highlights: string[]
  mapUrl: NullableText
  receptionHours: NullableText
  privacyText: NullableText
  termsText: NullableText
  displayDomain: NullableText
  heroEyebrow: NullableText
  heroSlogan: NullableText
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
  privacyTextLocale?: TextLocale
  termsTextLocale?: TextLocale
}
/**
 * UI-01..UI-03: the saved draft text in one language, shown by a preview.
 *
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "websiteContentDraftLocalized".
 */
export interface WebsiteContentDraftLocalized {
  tagline: NullableText
  aboutText: NullableText
  heroTitle: NullableText
  heroCtaLabel: NullableText
  highlights: string[]
  mapUrl: NullableText
  receptionHours: NullableText
  privacyText: NullableText
  termsText: NullableText
  displayDomain: NullableText
  heroEyebrow: NullableText
  heroSlogan: NullableText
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
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "galleryCategory".
 */
export interface GalleryCategory {
  id: string
  name: string
}
/**
 * The bytes behind an imageId never change: replacing a photo gives a new imageId. No URL, file name or storage key.
 *
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "galleryImage".
 */
export interface GalleryImage {
  imageId: Uuid
  contentVersion: number
  categoryId: string | null
  altText: string
  width: number
  height: number
}
/**
 * FE-05 (hotel-website ADR 026): the published hotel photo gallery in one language, both lists in display order. Only in the answer asked for with include=gallery. A category without a photo is listed too; the website leaves its filter out. PMS limits: 8 categories, 48 photos.
 *
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "publishedGallery".
 */
export interface PublishedGallery {
  categories: GalleryCategory[]
  images: GalleryImage[]
}
/**
 * A photo of the About page. Its bytes are read like a gallery photo (GET /gallery/images/{imageId}) and never change behind an imageId.
 *
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "aboutPhoto".
 */
export interface AboutPhoto {
  imageId: Uuid
  contentVersion: number
  altText: string
  width: number
  height: number
}
/**
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "aboutStory".
 */
export interface AboutStory {
  title: NullableText
  body: NullableText
  image: AboutPhoto | null
}
/**
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "aboutFeature".
 */
export interface AboutFeature {
  icon: string | null
  title: string
  description: NullableText
}
/**
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "aboutHospitality".
 */
export interface AboutHospitality {
  title: NullableText
  body: NullableText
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
 * FE-05 (hotel-website ADR 028): the published About page in one language. Only in the answer asked for with include=about. A text or photo that is not written is null; an unwritten characteristic or commitment is left out.
 *
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "publishedAbout".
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
/**
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "locationIntro".
 */
export interface LocationIntro {
  title: NullableText
  body: NullableText
}
/**
 * Travel time in minutes as the hotel entered it: one value (to is null) or a range with to >= from.
 *
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "locationDuration".
 */
export interface LocationDuration {
  from: number
  to: number | null
}
/**
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "locationRoute".
 */
export interface LocationRoute {
  /**
   * AIRPORT, FERRY, BUS, TRAIN or OTHER; the website draws a general icon for a key it does not know.
   */
  type: string
  title: string
  description: NullableText
  origin: NullableText
  distanceKm: number | null
  durationMinutes: LocationDuration | null
  image: AboutPhoto | null
}
/**
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "locationAttraction".
 */
export interface LocationAttraction {
  name: string
  description: NullableText
  distanceKm: number | null
  image: AboutPhoto | null
}
/**
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "locationClosing".
 */
export interface LocationClosing {
  title: NullableText
  body: NullableText
  image: AboutPhoto | null
}
/**
 * FE-05 (hotel-website ADR 029): the published Location page in one language. Only in the answer asked for with include=location. A text, value or photo that is not written is null; an unwritten route or attraction is left out. Photos are read like gallery photos.
 *
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "publishedLocation".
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
/**
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "contactIntro".
 */
export interface ContactIntro {
  title: NullableText
  body: NullableText
}
/**
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "contactFeature".
 */
export interface ContactFeature {
  icon: string | null
  title: string
  description: NullableText
}
/**
 * FE-05 (hotel-website ADR 030): the published Contact page in one language. Only in the answer asked for with include=contact. A text or photo that is not written is null; an unwritten support item is left out. The contact details come from site-config, the map link and the reception hours from content. inquiryAvailable is computed at read time: the publication switches the form on and the PMS can deliver a message.
 *
 * This interface was referenced by `Common`'s JSON-Schema
 * via the `definition` "publishedContact".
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
