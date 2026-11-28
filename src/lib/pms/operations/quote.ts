import 'server-only'
import type { QuoteRequest } from '../contract/generated/quote-request'
import type { QuoteResponse } from '../contract/generated/quote-response'
import type { PmsRequestContext, PmsResult } from '../result'
import { callJson, toResult } from './execute'

/**
 * `POST /quotes` (`201`). Mỗi lần gọi PMS tạo một báo giá mới (TTL 15 phút), không có khóa idempotency,
 * nên chỉ gọi theo thao tác của khách. Timeout là lỗi truyền tải, không phải từ chối nghiệp vụ.
 */
export async function createQuote(
  request: QuoteRequest,
  context: PmsRequestContext = {},
): Promise<PmsResult<QuoteResponse>> {
  return toResult(
    await callJson(
      { operation: 'createQuote', body: { contract: 'quote-request', value: request } },
      context,
      'quote-response',
    ),
  )
}
