import 'server-only'
import type { WebsiteContentLocalizedPreviewResponse } from '../contract/generated/website-content-localized-preview-response'
import type { WebsiteContentLocalizedResponse } from '../contract/generated/website-content-localized-response'
import type { ContentLocale, PmsRequestContext, PmsResult } from '../result'
import { callJson, toResult } from './execute'
import { publishedRead } from './published'

const readPublished = publishedRead(
  'getWebsiteContent',
  'website-content-localized-response',
  () => ({}),
)

/** `GET /website-content?locale=`: bản đang công bố. Chưa xuất bản: `pms-error` `NOT_FOUND`. */
export function getWebsiteContent(
  locale: ContentLocale,
  context?: PmsRequestContext,
): Promise<PmsResult<WebsiteContentLocalizedResponse>> {
  return readPublished(locale, '', context)
}

/**
 * `GET /website-content/preview?locale=`: bản NHÁP, cần token do PMS phát. Không cache, không ETag. Kiểu trả
 * về riêng (`preview: true`, `draftVersion`) để không nhầm với bản công bố. Route và giao diện xem trước là
 * việc của task khác (PO-5): KHÔNG mở hàm này ra route không xác thực.
 */
export async function getWebsiteContentPreview(
  previewToken: string,
  locale: ContentLocale,
  context: PmsRequestContext = {},
): Promise<PmsResult<WebsiteContentLocalizedPreviewResponse>> {
  return toResult(
    await callJson(
      { operation: 'getWebsiteContentPreview', query: { locale }, headers: { previewToken } },
      context,
      'website-content-localized-preview-response',
    ),
  )
}
