import 'server-only'
// 29 JSON Schema canonical, import trực tiếp từ nơi sở hữu hợp đồng (không sao chép sang `src/`).
// Vì vậy `docs/development/contracts/` PHẢI có mặt khi build (FE-11: gồm trong Docker build context).
import availabilitySearchRequest from '../../../../docs/development/contracts/public-api-v1/schemas/availability-search-request.schema.json'
import availabilitySearchResponse from '../../../../docs/development/contracts/public-api-v1/schemas/availability-search-response.schema.json'
import bookingSubmitRequest from '../../../../docs/development/contracts/public-api-v1/schemas/booking-submit-request.schema.json'
import bookingSubmitResponse from '../../../../docs/development/contracts/public-api-v1/schemas/booking-submit-response.schema.json'
import bookingStatusResponse from '../../../../docs/development/contracts/public-api-v1/schemas/booking-status-response.schema.json'
import common from '../../../../docs/development/contracts/public-api-v1/schemas/common.schema.json'
import contactInquiryRequest from '../../../../docs/development/contracts/public-api-v1/schemas/contact-inquiry-request.schema.json'
import contactInquiryResponse from '../../../../docs/development/contracts/public-api-v1/schemas/contact-inquiry-response.schema.json'
import errorEnvelope from '../../../../docs/development/contracts/public-api-v1/schemas/error-envelope.schema.json'
import localizationReadinessResponse from '../../../../docs/development/contracts/public-api-v1/schemas/localization-readiness-response.schema.json'
import manageCancelResponse from '../../../../docs/development/contracts/public-api-v1/schemas/manage-cancel-response.schema.json'
import manageDetailResponse from '../../../../docs/development/contracts/public-api-v1/schemas/manage-detail-response.schema.json'
import manageExchangeRequest from '../../../../docs/development/contracts/public-api-v1/schemas/manage-exchange-request.schema.json'
import manageExchangeResponse from '../../../../docs/development/contracts/public-api-v1/schemas/manage-exchange-response.schema.json'
import manageLookupRequest from '../../../../docs/development/contracts/public-api-v1/schemas/manage-lookup-request.schema.json'
import manageLookupResponse from '../../../../docs/development/contracts/public-api-v1/schemas/manage-lookup-response.schema.json'
import quoteRequest from '../../../../docs/development/contracts/public-api-v1/schemas/quote-request.schema.json'
import quoteResponse from '../../../../docs/development/contracts/public-api-v1/schemas/quote-response.schema.json'
import reconcileResponse from '../../../../docs/development/contracts/public-api-v1/schemas/reconcile-response.schema.json'
import roomTypeDetail from '../../../../docs/development/contracts/public-api-v1/schemas/room-type-detail.schema.json'
import roomTypeList from '../../../../docs/development/contracts/public-api-v1/schemas/room-type-list.schema.json'
import siteConfig from '../../../../docs/development/contracts/public-api-v1/schemas/site-config.schema.json'
import roomTypeDetailLocalized from '../../../../docs/development/contracts/public-api-v1/schemas/room-type-detail-localized.schema.json'
import roomTypeListLocalized from '../../../../docs/development/contracts/public-api-v1/schemas/room-type-list-localized.schema.json'
import siteConfigLocalized from '../../../../docs/development/contracts/public-api-v1/schemas/site-config-localized.schema.json'
import websiteContentLocalizedPreviewResponse from '../../../../docs/development/contracts/public-api-v1/schemas/website-content-localized-preview-response.schema.json'
import websiteContentLocalizedResponse from '../../../../docs/development/contracts/public-api-v1/schemas/website-content-localized-response.schema.json'
import websiteContentPreviewResponse from '../../../../docs/development/contracts/public-api-v1/schemas/website-content-preview-response.schema.json'
import websiteContentResponse from '../../../../docs/development/contracts/public-api-v1/schemas/website-content-response.schema.json'

/** Tiền tố `$id` của hợp đồng. Miền `.invalid`: không bao giờ tra cứu mạng. */
export const SCHEMA_BASE = 'https://schemas.hotel.invalid/pms/public/v1/'

/** Khóa là tên tệp không đuôi `.schema.json`. Test đối chiếu danh sách này với thư mục canonical. */
export const CONTRACT_SCHEMAS = {
  'availability-search-request': availabilitySearchRequest,
  'availability-search-response': availabilitySearchResponse,
  'booking-submit-request': bookingSubmitRequest,
  'booking-status-response': bookingStatusResponse,
  'booking-submit-response': bookingSubmitResponse,
  common: common,
  'contact-inquiry-request': contactInquiryRequest,
  'contact-inquiry-response': contactInquiryResponse,
  'error-envelope': errorEnvelope,
  'localization-readiness-response': localizationReadinessResponse,
  'manage-cancel-response': manageCancelResponse,
  'manage-detail-response': manageDetailResponse,
  'manage-exchange-request': manageExchangeRequest,
  'manage-exchange-response': manageExchangeResponse,
  'manage-lookup-request': manageLookupRequest,
  'manage-lookup-response': manageLookupResponse,
  'quote-request': quoteRequest,
  'quote-response': quoteResponse,
  'reconcile-response': reconcileResponse,
  'room-type-detail': roomTypeDetail,
  'room-type-detail-localized': roomTypeDetailLocalized,
  'room-type-list': roomTypeList,
  'room-type-list-localized': roomTypeListLocalized,
  'site-config': siteConfig,
  'site-config-localized': siteConfigLocalized,
  'website-content-localized-preview-response': websiteContentLocalizedPreviewResponse,
  'website-content-localized-response': websiteContentLocalizedResponse,
  'website-content-preview-response': websiteContentPreviewResponse,
  'website-content-response': websiteContentResponse,
}
