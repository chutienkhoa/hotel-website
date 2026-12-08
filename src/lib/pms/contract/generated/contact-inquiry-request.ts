// TỆP SINH TỰ ĐỘNG. Không sửa tay.
// Nguồn: docs/development/contracts/public-api-v1/schemas/contact-inquiry-request.schema.json
// Sinh lại: pnpm contract:types
import 'server-only'

export interface ContactInquiryRequest {
  submissionId: string
  locale: 'vi' | 'en' | 'ja' | 'zh-CN' | 'ko'
  fullName: string
  email: string
  /**
   * FE-05 (hotel-website ADR 030): what a message of the website Contact form is about.
   */
  subject: 'BOOKING' | 'ROOMS' | 'EXISTING_BOOKING' | 'DIRECTIONS' | 'OTHER'
  message: string
}
