import 'server-only'
import { TIMEOUT_MS } from '../config'

export type OperationDefinition = {
  method: 'GET' | 'POST'
  /** Đứng sau `/api/public/v1`. Đoạn `{…}` được kiểm rồi mã hóa trước khi ghép. */
  path: string
  successStatus: 200 | 201 | 202
  timeoutMs: number
}

/**
 * Kiểm kê DUY NHẤT của 18 operation công khai (FE-02/03 mục 1; ảnh thư viện: ADR 026; liên hệ: ADR 030; trạng thái
 * đặt phòng: PMS-WEB-04; mức sẵn sàng đa ngôn ngữ: WEB-I18N-01).
 */
export const OPERATIONS = {
  getSiteConfig: {
    method: 'GET',
    path: '/site-config',
    successStatus: 200,
    timeoutMs: TIMEOUT_MS.publishedRead,
  },
  getWebsiteContent: {
    method: 'GET',
    path: '/website-content',
    successStatus: 200,
    timeoutMs: TIMEOUT_MS.publishedRead,
  },
  getWebsiteContentPreview: {
    method: 'GET',
    path: '/website-content/preview',
    successStatus: 200,
    timeoutMs: TIMEOUT_MS.preview,
  },
  listRoomTypes: {
    method: 'GET',
    path: '/room-types',
    successStatus: 200,
    timeoutMs: TIMEOUT_MS.publishedRead,
  },
  getRoomType: {
    method: 'GET',
    path: '/room-types/{slug}',
    successStatus: 200,
    timeoutMs: TIMEOUT_MS.publishedRead,
  },
  getLocalizationReadiness: {
    method: 'GET',
    path: '/localization-readiness',
    successStatus: 200,
    timeoutMs: TIMEOUT_MS.publishedRead,
  },
  getRoomTypeImage: {
    method: 'GET',
    path: '/room-types/{slug}/images/{imageId}',
    successStatus: 200,
    timeoutMs: TIMEOUT_MS.image,
  },
  getGalleryImage: {
    method: 'GET',
    path: '/gallery/images/{imageId}',
    successStatus: 200,
    timeoutMs: TIMEOUT_MS.image,
  },
  searchAvailability: {
    method: 'POST',
    path: '/availability/search',
    successStatus: 200,
    timeoutMs: TIMEOUT_MS.availabilityAndQuote,
  },
  createQuote: {
    method: 'POST',
    path: '/quotes',
    successStatus: 201,
    timeoutMs: TIMEOUT_MS.availabilityAndQuote,
  },
  submitBooking: {
    method: 'POST',
    path: '/bookings',
    successStatus: 201,
    timeoutMs: TIMEOUT_MS.bookingMutation,
  },
  reconcileBooking: {
    method: 'GET',
    path: '/bookings/reconcile',
    successStatus: 200,
    timeoutMs: TIMEOUT_MS.reconcile,
  },
  getBookingStatus: {
    method: 'GET',
    path: '/bookings/status',
    successStatus: 200,
    timeoutMs: TIMEOUT_MS.reconcile,
  },
  requestManageLink: {
    method: 'POST',
    path: '/manage-booking/lookup',
    successStatus: 202,
    timeoutMs: TIMEOUT_MS.manageBooking,
  },
  exchangeManageToken: {
    method: 'POST',
    path: '/manage-booking/exchange',
    successStatus: 200,
    timeoutMs: TIMEOUT_MS.manageBooking,
  },
  getManageBooking: {
    method: 'GET',
    path: '/manage-booking/detail',
    successStatus: 200,
    timeoutMs: TIMEOUT_MS.manageBooking,
  },
  cancelManageBooking: {
    method: 'POST',
    path: '/manage-booking/cancel',
    successStatus: 200,
    timeoutMs: TIMEOUT_MS.bookingMutation,
  },
  sendContactInquiry: {
    method: 'POST',
    path: '/contact-inquiries',
    successStatus: 202,
    timeoutMs: TIMEOUT_MS.contactInquiry,
  },
} satisfies Record<string, OperationDefinition>

export type OperationName = keyof typeof OPERATIONS
