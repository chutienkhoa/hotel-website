import 'server-only'
import type { AvailabilitySearchRequest } from '../contract/generated/availability-search-request'
import type { AvailabilitySearchResponse } from '../contract/generated/availability-search-response'
import type { PmsRequestContext, PmsResult } from '../result'
import { callJson, toResult } from './execute'

/** `POST /availability/search`. Không ghi dữ liệu, không cache. Giá trả về nguyên văn, không tính lại. */
export async function searchAvailability(
  request: AvailabilitySearchRequest,
  context: PmsRequestContext = {},
): Promise<PmsResult<AvailabilitySearchResponse>> {
  return toResult(
    await callJson(
      {
        operation: 'searchAvailability',
        body: { contract: 'availability-search-request', value: request },
      },
      context,
      'availability-search-response',
    ),
  )
}
