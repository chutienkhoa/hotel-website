import 'server-only'
import { cache } from 'react'
import { getLocalizationVersion } from '../config'
import { checkContract, type ContractTypes } from '../contract/validator'
import { readRevalidated } from '../etag-store'
import type { PmsRequestContext, PmsResult } from '../result'
import type { AppLocale } from '@/i18n/locales'
import type { OperationName } from './catalog'
import { callJson } from './execute'

type PublishedContract =
  | 'site-config-localized'
  | 'website-content-localized-response'
  | 'room-type-list-localized'
  | 'room-type-detail-localized'

/**
 * Đọc nội dung công bố theo ngôn ngữ (`?locale=`, hợp đồng v2 thêm `localizationVersion=2`), có `ETag`, qua bộ nhớ của
 * `etag-store.ts` (còn tươi 60 giây, hỏi lại có điều kiện khi hết hạn, bản cũ có giới hạn khi PMS trả `429`). Mỗi hợp
 * đồng, ngôn ngữ và tham số `include` có bản lưu riêng nên ngôn ngữ này không bao giờ nhận thân của ngôn ngữ khác. Trong một lần render, các lời gọi giống nhau
 * (không kèm `signal`) còn dùng chung một lời gọi nhờ `cache()` của React.
 */
export function publishedRead<N extends PublishedContract>(
  operation: OperationName,
  contract: N,
  pathOf: (segment: string) => { pathParams?: Record<string, string>; invalidFields?: string[] },
  /** Tham số cố định của lần đọc, gửi cùng `locale`. */
  query: Record<string, string> = {},
) {
  function isStored(data: unknown): data is ContractTypes[N] {
    return checkContract(contract, data).ok
  }

  function read(
    locale: AppLocale,
    segment: string,
    context: PmsRequestContext,
  ): Promise<PmsResult<ContractTypes[N]>> {
    const version = getLocalizationVersion()
    const selector: Record<string, string> = version === 2 ? { localizationVersion: '2' } : {}
    return readRevalidated(
      `${operation}:${version === 2 ? 'v2:' : ''}${locale}:${segment}`,
      (ifNoneMatch) =>
        callJson(
          {
            operation,
            ...pathOf(segment),
            query: { locale, ...selector, ...query },
            headers: ifNoneMatch === undefined ? {} : { ifNoneMatch },
            acceptNotModified: ifNoneMatch !== undefined,
          },
          context,
          contract,
        ),
      isStored,
      {
        clientIp: context.clientIp,
        bypass: context.bypassCache === true,
        // Lời gọi có tín hiệu hủy riêng không dùng chung lời gọi với request khác.
        shared: context.signal === undefined,
      },
    )
  }

  const deduplicated = cache(
    (locale: AppLocale, segment: string, clientIp: string | undefined, bypassCache: boolean) =>
      read(locale, segment, { clientIp, bypassCache }),
  )

  return (locale: AppLocale, segment: string, context: PmsRequestContext = {}) =>
    context.signal
      ? read(locale, segment, context)
      : deduplicated(locale, segment, context.clientIp, context.bypassCache === true)
}
