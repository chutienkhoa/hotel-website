import 'server-only'
import type { ContactInquiryRequest } from '../contract/generated/contact-inquiry-request'
import type { ContactInquiryResponse } from '../contract/generated/contact-inquiry-response'
import type { PmsRequestContext, PmsResult } from '../result'
import { callJson, toResult } from './execute'

/**
 * `POST /contact-inquiries`: lời nhắn từ trang Liên hệ (ADR 030). `202` nghĩa là PMS đã LƯU lời nhắn vào hàng
 * đợi email, không phải email đã tới hộp thư. Người nhận do PMS quyết định từ Cài đặt khách sạn; request không
 * có trường người nhận. Không tự retry: gửi lại cùng `submissionId` và cùng nội dung không tạo lời nhắn thứ hai,
 * cùng `submissionId` với nội dung khác trả `IDEMPOTENCY_KEY_REUSED`. Body chứa dữ liệu khách, không vào log.
 */
export async function sendContactInquiry(
  request: ContactInquiryRequest,
  context: PmsRequestContext = {},
): Promise<PmsResult<ContactInquiryResponse>> {
  return toResult(
    await callJson(
      {
        operation: 'sendContactInquiry',
        body: { contract: 'contact-inquiry-request', value: request },
      },
      context,
      'contact-inquiry-response',
    ),
  )
}
