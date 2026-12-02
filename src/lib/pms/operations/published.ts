import 'server-only'
import { cache } from 'react'
import { checkContract, type ContractTypes } from '../contract/validator'
import { readRevalidated } from '../etag-store'
import type { ContentLocale, PmsRequestContext, PmsResult } from '../result'
import type { OperationName } from './catalog'
import { callJson } from './execute'

type PublishedContract =
  | 'site-config-localized'
  | 'website-content-localized-response'
  | 'room-type-list-localized'
  | 'room-type-detail-localized'

/**
 * Đọc nội dung công bố theo ngôn ngữ (`?locale=`), có `ETag`, qua bộ nhớ của `etag-store.ts` (còn tươi 60 giây,
 * hỏi lại có điều kiện khi hết hạn, bản cũ có giới hạn khi PMS trả `429`). Mỗi ngôn ngữ và mỗi tham số `include` có
 * bản lưu riêng nên `vi` và `en` không bao giờ nhận thân của nhau. Trong một lần render, các lời gọi giống nhau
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
    locale: ContentLocale,
    segment: string,
    context: PmsRequestContext,
  ): Promise<PmsResult<ContractTypes[N]>> {
    return readRevalidated(
      `${operation}:${locale}:${segment}`,
      (ifNoneMatch) =>
        callJson(
          {
            operation,
            ...pathOf(segment),
            query: { locale, ...query },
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
    (locale: ContentLocale, segment: string, clientIp: string | undefined, bypassCache: boolean) =>
      read(locale, segment, { clientIp, bypassCache }),
  )

  return (locale: ContentLocale, segment: string, context: PmsRequestContext = {}) =>
    context.signal
      ? read(locale, segment, context)
      : deduplicated(locale, segment, context.clientIp, context.bypassCache === true)
}
