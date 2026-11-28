import 'server-only'
import type { WebsiteContentPreviewResponse } from '../contract/generated/website-content-preview-response'
import type { WebsiteContentResponse } from '../contract/generated/website-content-response'
import type { PmsRequestContext, PmsResult } from '../result'
import { callJson, toResult } from './execute'
import { publishedRead } from './published'

const readPublished = publishedRead('getWebsiteContent', 'website-content-response', () => ({}))

/** `GET /website-content`: bản đang công bố. Chưa xuất bản: `pms-error` `NOT_FOUND`. */
export function getWebsiteContent(
  context?: PmsRequestContext,
): Promise<PmsResult<WebsiteContentResponse>> {
  return readPublished('', context)
}

/**
 * `GET /website-content/preview`: bản NHÁP, cần token do PMS phát. Không cache, không ETag. Kiểu trả về
 * riêng (`preview: true`, `draftVersion`) để không nhầm với bản công bố. Route và giao diện xem trước là
 * việc của task khác (PO-5): KHÔNG mở hàm này ra route không xác thực.
 */
export async function getWebsiteContentPreview(
  previewToken: string,
  context: PmsRequestContext = {},
): Promise<PmsResult<WebsiteContentPreviewResponse>> {
  return toResult(
    await callJson(
      { operation: 'getWebsiteContentPreview', headers: { previewToken } },
      context,
      'website-content-preview-response',
    ),
  )
}
