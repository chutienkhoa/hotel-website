import 'server-only'
import type { WebsiteContentLocalizedPreviewResponse } from '../contract/generated/website-content-localized-preview-response'
import type { WebsiteContentLocalizedResponse } from '../contract/generated/website-content-localized-response'
import type { ContentLocale, PmsRequestContext, PmsResult } from '../result'
import { callJson, toResult } from './execute'
import { publishedRead } from './published'

// `include` thêm phần nội dung vào cùng một lời gọi: thư viện ảnh (ADR 026), trang Giới thiệu (ADR 028). Mỗi tổ
// hợp có bản lưu `ETag` riêng (khóa theo giá trị `include`). PMS chưa có trang Giới thiệu từ chối
// `include=about`: triển khai PMS trước website.
const published = (include: 'gallery' | 'about' | 'gallery,about') => {
  const read = publishedRead(
    'getWebsiteContent',
    'website-content-localized-response',
    () => ({}),
    { include },
  )
  return (locale: ContentLocale, context?: PmsRequestContext) => read(locale, include, context)
}
const readWithGallery = published('gallery')
const readWithAbout = published('about')
const readWithAll = published('gallery,about')

/**
 * `GET /website-content?locale=&include=gallery`: bản đang công bố kèm thư viện ảnh. Chưa xuất bản:
 * `pms-error` `NOT_FOUND`.
 */
export function getWebsiteContent(
  locale: ContentLocale,
  context?: PmsRequestContext,
): Promise<PmsResult<WebsiteContentLocalizedResponse>> {
  return readWithGallery(locale, context)
}

/** `include=about`: bản đang công bố kèm nội dung trang Giới thiệu. */
export function getAboutContent(
  locale: ContentLocale,
  context?: PmsRequestContext,
): Promise<PmsResult<WebsiteContentLocalizedResponse>> {
  return readWithAbout(locale, context)
}

/** `include=gallery,about`: một lời gọi cho nơi cần cả hai (sitemap). */
export function getFullWebsiteContent(
  locale: ContentLocale,
  context?: PmsRequestContext,
): Promise<PmsResult<WebsiteContentLocalizedResponse>> {
  return readWithAll(locale, context)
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
