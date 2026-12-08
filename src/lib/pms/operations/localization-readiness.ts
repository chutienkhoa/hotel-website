import 'server-only'
import type { LocalizationReadinessResponse } from '../contract/generated/localization-readiness-response'
import { checkContract } from '../contract/validator'
import { readRevalidated } from '../etag-store'
import type { PmsRequestContext, PmsResult } from '../result'
import { callJson } from './execute'

const isStored = (data: unknown): data is LocalizationReadinessResponse =>
  checkContract('localization-readiness-response', data).ok

/**
 * `GET /localization-readiness`: trang và loại phòng nào đã dịch đủ ở mỗi ngôn ngữ. Chỉ có ở PMS hỗ trợ hợp đồng v2.
 * Cùng bộ nhớ `ETag` với nội dung công bố; chưa xuất bản: `pms-error` `NOT_FOUND`.
 */
export function getLocalizationReadiness(
  context: PmsRequestContext = {},
): Promise<PmsResult<LocalizationReadinessResponse>> {
  return readRevalidated(
    'getLocalizationReadiness',
    (ifNoneMatch) =>
      callJson(
        {
          operation: 'getLocalizationReadiness',
          headers: ifNoneMatch === undefined ? {} : { ifNoneMatch },
          acceptNotModified: ifNoneMatch !== undefined,
        },
        context,
        'localization-readiness-response',
      ),
    isStored,
    { clientIp: context.clientIp, shared: context.signal === undefined },
  )
}
