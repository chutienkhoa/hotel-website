import 'server-only'
import { cache } from 'react'
import { checkContract, type ContractTypes } from '../contract/validator'
import { readRevalidated } from '../etag-store'
import type { PmsRequestContext, PmsResult } from '../result'
import type { OperationName } from './catalog'
import { callJson } from './execute'

type PublishedContract =
  'site-config' | 'website-content-response' | 'room-type-list' | 'room-type-detail'

/**
 * Đọc nội dung công bố có `ETag`. Trong một lần render, các lời gọi giống nhau (không kèm `signal`) dùng
 * chung một request nhờ `cache()` của React; đây là khử trùng lặp, không phải cache theo thời gian.
 */
export function publishedRead<N extends PublishedContract>(
  operation: OperationName,
  contract: N,
  pathOf: (segment: string) => { pathParams?: Record<string, string>; invalidFields?: string[] },
) {
  function isStored(data: unknown): data is ContractTypes[N] {
    return checkContract(contract, data).ok
  }

  function read(segment: string, context: PmsRequestContext): Promise<PmsResult<ContractTypes[N]>> {
    return readRevalidated(
      `${operation}:${segment}`,
      (ifNoneMatch) =>
        callJson(
          {
            operation,
            ...pathOf(segment),
            headers: ifNoneMatch === undefined ? {} : { ifNoneMatch },
            acceptNotModified: ifNoneMatch !== undefined,
          },
          context,
          contract,
        ),
      isStored,
    )
  }

  const deduplicated = cache((segment: string, clientIp: string | undefined) =>
    read(segment, { clientIp }),
  )

  return (segment: string, context: PmsRequestContext = {}) =>
    context.signal ? read(segment, context) : deduplicated(segment, context.clientIp)
}
