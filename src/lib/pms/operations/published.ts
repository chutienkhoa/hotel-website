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
 * Đọc nội dung công bố theo ngôn ngữ (`?locale=`), có `ETag`. Mỗi ngôn ngữ có bản lưu riêng nên `vi` và `en`
 * không bao giờ nhận thân của nhau. Trong một lần render, các lời gọi giống nhau (không kèm `signal`) dùng
 * chung một request nhờ `cache()` của React; đây là khử trùng lặp, không phải cache theo thời gian.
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
    )
  }

  const deduplicated = cache(
    (locale: ContentLocale, segment: string, clientIp: string | undefined) =>
      read(locale, segment, { clientIp }),
  )

  return (locale: ContentLocale, segment: string, context: PmsRequestContext = {}) =>
    context.signal
      ? read(locale, segment, context)
      : deduplicated(locale, segment, context.clientIp)
}
