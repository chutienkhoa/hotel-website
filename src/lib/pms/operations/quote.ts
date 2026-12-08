import 'server-only'
import type { AppLocale } from '@/i18n/locales'
import { getLocalizationVersion } from '../config'
import type { QuoteRequest } from '../contract/generated/quote-request'
import type { QuoteResponse } from '../contract/generated/quote-response'
import { checkLegal } from '../localization'
import type { PmsRequestContext, PmsResult } from '../result'
import { callJson, toResult } from './execute'

/**
 * `POST /quotes` (`201`). Mỗi lần gọi PMS tạo một báo giá mới (TTL 15 phút), không có khóa idempotency,
 * nên chỉ gọi theo thao tác của khách. Timeout là lỗi truyền tải, không phải từ chối nghiệp vụ.
 *
 * `page`: ngôn ngữ trang của khách. Hợp đồng v2 thì PMS lưu ngôn ngữ này cho đặt phòng và trả văn bản pháp lý theo
 * bản đã duyệt; hợp đồng cũ không gửi gì thêm.
 */
export async function createQuote(
  request: QuoteRequest,
  context: PmsRequestContext = {},
  page?: AppLocale,
): Promise<PmsResult<QuoteResponse>> {
  const localized = page !== undefined && getLocalizationVersion() === 2
  const value: QuoteRequest = localized
    ? { ...request, locale: page, localizationVersion: 2 }
    : request
  const result = toResult(
    await callJson(
      { operation: 'createQuote', body: { contract: 'quote-request', value } },
      context,
      'quote-response',
    ),
  )
  if (!localized) return result
  return checkLegal(result, page, ({ quote: { cancellationPolicy, deposit, documents } }) =>
    // `documents` vắng ở hợp đồng v2 nghĩa là PMS không trả lời theo ngôn ngữ đã hỏi.
    documents === undefined
      ? undefined
      : [
          {
            field: 'cancellationPolicy.text',
            text: cancellationPolicy.text,
            textLocale: cancellationPolicy.textLocale,
          },
          { field: 'deposit.text', text: deposit.text, textLocale: deposit.textLocale },
          ...(['terms', 'privacy'] as const).map((name) => ({
            field: name,
            // Văn bản chưa công bố có `textLocale: null`.
            text: documents[name].textLocale,
            textLocale: documents[name].textLocale,
          })),
        ],
  )
}
