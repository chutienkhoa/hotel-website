/**
 * Cửa DUY NHẤT của website tới Public API v1 của PMS (FE-02). Chỉ chạy phía server: import từ Client
 * Component làm build thất bại. Feature tự lọc trường cần cho UI trước khi truyền xuống client.
 */
import 'server-only'

export { searchAvailability } from './operations/availability'
export {
  getBookingStatus,
  reconcileBooking,
  submitBooking,
  type BookingOutcome,
  type CurrentBooking,
  type DepositStatus,
  type NotProcessedReason,
} from './operations/booking'
export {
  cancelManageBooking,
  exchangeManageToken,
  getManageBooking,
  requestManageLink,
  type CancellationOutcome,
} from './operations/manage-booking'
export { sendContactInquiry } from './operations/contact-inquiry'
export { createQuote } from './operations/quote'
export { getGalleryImage, type GalleryImageRequest } from './operations/gallery-image'
export {
  getRoomTypeImage,
  IMAGE_VARIANTS,
  type ImageVariant,
  type RoomTypeImage,
  type RoomTypeImageRequest,
} from './operations/room-type-image'
export {
  getRoomType,
  listRoomTypes,
  type RoomTypeCatalog as RoomTypeListLocalized,
  type RoomTypeContent as RoomTypeDetailLocalized,
} from './operations/room-types'
export {
  getSiteConfig,
  type SiteConfigContent as SiteConfigLocalized,
} from './operations/site-config'
export { getLocalizationReadiness } from './operations/localization-readiness'
export { requestLocale } from './localization'
export {
  getAboutContent,
  getContactContent,
  getFullWebsiteContent,
  getLegalContent,
  getLocationContent,
  getWebsiteContent,
  getWebsiteContentPreview,
  type WebsiteContent as WebsiteContentLocalizedResponse,
} from './operations/website-content'
export { newIdempotencyKey } from './idempotency'
export { PmsStreamError } from './transport/send'
export type { ErrorCategory, ErrorCode, ErrorDetails, NextStep } from './errors'
export type {
  ContentLocale,
  FieldProblem,
  PmsFailure,
  PmsMeta,
  PmsRequestContext,
  PmsResult,
} from './result'
export type { AvailabilitySearchRequest } from './contract/generated/availability-search-request'
export type { AvailabilitySearchResponse } from './contract/generated/availability-search-response'
export type { BookingSubmitRequest } from './contract/generated/booking-submit-request'
export type { ContactInquiryRequest } from './contract/generated/contact-inquiry-request'
export type { LocalizationReadinessResponse } from './contract/generated/localization-readiness-response'
export type { ManageDetailResponse } from './contract/generated/manage-detail-response'
export type { ManageExchangeResponse } from './contract/generated/manage-exchange-response'
export type { ManageLookupRequest } from './contract/generated/manage-lookup-request'
export type { ManageLookupResponse } from './contract/generated/manage-lookup-response'
export type { QuoteRequest } from './contract/generated/quote-request'
export type { QuoteResponse } from './contract/generated/quote-response'
export type { WebsiteContentLocalizedPreviewResponse } from './contract/generated/website-content-localized-preview-response'
