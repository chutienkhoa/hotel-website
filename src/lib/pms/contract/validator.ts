import 'server-only'
import { Ajv2020 } from 'ajv/dist/2020'
import type { ErrorObject, ValidateFunction } from 'ajv/dist/2020'
import type { AnyValidateFunction } from 'ajv/dist/types'
import type { AvailabilitySearchRequest } from './generated/availability-search-request'
import type { AvailabilitySearchResponse } from './generated/availability-search-response'
import type { BookingStatusResponse } from './generated/booking-status-response'
import type { BookingSubmitRequest } from './generated/booking-submit-request'
import type { BookingSubmitResponse } from './generated/booking-submit-response'
import type { ContactInquiryRequest } from './generated/contact-inquiry-request'
import type { ContactInquiryResponse } from './generated/contact-inquiry-response'
import type { ErrorEnvelope } from './generated/error-envelope'
import type { LocalizationReadinessResponse } from './generated/localization-readiness-response'
import type { ManageCancelResponse } from './generated/manage-cancel-response'
import type { ManageDetailResponse } from './generated/manage-detail-response'
import type { ManageExchangeRequest } from './generated/manage-exchange-request'
import type { ManageExchangeResponse } from './generated/manage-exchange-response'
import type { ManageLookupRequest } from './generated/manage-lookup-request'
import type { ManageLookupResponse } from './generated/manage-lookup-response'
import type { QuoteRequest } from './generated/quote-request'
import type { QuoteResponse } from './generated/quote-response'
import type { ReconcileResponse } from './generated/reconcile-response'
import type { RoomTypeDetail } from './generated/room-type-detail'
import type { RoomTypeDetailLocalized } from './generated/room-type-detail-localized'
import type { RoomTypeList } from './generated/room-type-list'
import type { RoomTypeListLocalized } from './generated/room-type-list-localized'
import type { SiteConfig } from './generated/site-config'
import type { SiteConfigLocalized } from './generated/site-config-localized'
import type { WebsiteContentLocalizedPreviewResponse } from './generated/website-content-localized-preview-response'
import type { WebsiteContentLocalizedResponse } from './generated/website-content-localized-response'
import type { WebsiteContentPreviewResponse } from './generated/website-content-preview-response'
import type { WebsiteContentResponse } from './generated/website-content-response'
import { CONTRACT_SCHEMAS, SCHEMA_BASE } from './schemas'

/** Bảng DUY NHẤT gắn kiểu sinh ra cho tên schema (FE-02/02 mục 5.4). `common` không có kiểu gốc. */
export type ContractTypes = {
  'availability-search-request': AvailabilitySearchRequest
  'availability-search-response': AvailabilitySearchResponse
  'booking-status-response': BookingStatusResponse
  'booking-submit-request': BookingSubmitRequest
  'booking-submit-response': BookingSubmitResponse
  'contact-inquiry-request': ContactInquiryRequest
  'contact-inquiry-response': ContactInquiryResponse
  'error-envelope': ErrorEnvelope
  'localization-readiness-response': LocalizationReadinessResponse
  'manage-cancel-response': ManageCancelResponse
  'manage-detail-response': ManageDetailResponse
  'manage-exchange-request': ManageExchangeRequest
  'manage-exchange-response': ManageExchangeResponse
  'manage-lookup-request': ManageLookupRequest
  'manage-lookup-response': ManageLookupResponse
  'quote-request': QuoteRequest
  'quote-response': QuoteResponse
  'reconcile-response': ReconcileResponse
  'room-type-detail': RoomTypeDetail
  'room-type-detail-localized': RoomTypeDetailLocalized
  'room-type-list': RoomTypeList
  'room-type-list-localized': RoomTypeListLocalized
  'site-config': SiteConfig
  'site-config-localized': SiteConfigLocalized
  'website-content-localized-preview-response': WebsiteContentLocalizedPreviewResponse
  'website-content-localized-response': WebsiteContentLocalizedResponse
  'website-content-preview-response': WebsiteContentPreviewResponse
  'website-content-response': WebsiteContentResponse
}

export type ContractName = keyof ContractTypes

export type ContractCheck<T> = { ok: true; value: T } | { ok: false; fields: string[] }

let instance: Ajv2020 | undefined

function engine(): Ajv2020 {
  if (!instance) {
    const ajv = new Ajv2020({
      strict: true,
      // PO-1: chỉ tắt hai kiểm tra CÁCH VIẾT schema này (3/20 schema canonical không compile nếu bật);
      // chúng không đổi phán quyết hợp lệ/không hợp lệ.
      strictTypes: false,
      strictRequired: false,
      // Không biến đổi dữ liệu.
      coerceTypes: false,
      useDefaults: false,
      removeAdditional: false,
      ownProperties: true,
      allErrors: false,
    })
    for (const schema of Object.values(CONTRACT_SCHEMAS)) ajv.addSchema(schema)
    instance = ajv
  }
  return instance
}

function isSynchronous<T>(validate: AnyValidateFunction<T>): validate is ValidateFunction<T> {
  return !('$async' in validate && validate.$async === true)
}

/** Compile lười theo `$ref`, một lần mỗi tiến trình (Ajv tự giữ bản đã compile). */
function compiled<T>(reference: string): ValidateFunction<T> {
  const validate = engine().getSchema<T>(`${SCHEMA_BASE}${reference}`)
  if (!validate || !isSynchronous(validate)) {
    throw new Error(`Không tìm thấy schema hợp đồng: ${reference}`)
  }
  return validate
}

/**
 * Đường dẫn trường sai, chỉ gồm tên do schema định nghĩa và chỉ số mảng: không bao giờ chứa giá trị
 * hay tên thuộc tính lạ lấy từ dữ liệu.
 */
function fieldPaths(errors: ErrorObject[] | null | undefined): string[] {
  const paths = (errors ?? []).map((error) => {
    const missing: unknown = error.params.missingProperty
    if (error.keyword === 'required' && typeof missing === 'string') {
      return `${error.instancePath}/${missing}`
    }
    return error.instancePath || '/'
  })
  return [...new Set(paths)]
}

/** Kiểm một payload theo schema canonical. Dữ liệu không bị sửa; schema là phán quyết duy nhất. */
export function checkContract<N extends ContractName>(
  name: N,
  value: unknown,
): ContractCheck<ContractTypes[N]> {
  const validate = compiled<ContractTypes[N]>(`${name}.schema.json`)
  if (validate(value)) return { ok: true, value }
  return { ok: false, fields: fieldPaths(validate.errors) }
}

function matches(reference: string, value: unknown): value is string {
  return compiled<string>(reference)(value)
}

export function isIdempotencyKey(value: unknown): value is string {
  return matches('common.schema.json#/$defs/idempotencyKey', value)
}

export function isImageId(value: unknown): value is string {
  return matches('common.schema.json#/$defs/uuid', value)
}

/** Slug dùng trong đường dẫn: mẫu của `room-type-list` loại `.`, `..`, `/`, chữ hoa. */
export function isRoomTypeSlug(value: unknown): value is string {
  return matches('room-type-list.schema.json#/properties/roomTypes/items/properties/slug', value)
}
