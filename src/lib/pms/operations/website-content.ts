import 'server-only'
import type { AppLocale } from '@/i18n/locales'
import { getLocalizationVersion } from '../config'
import type { WebsiteContentLocalizedPreviewResponse } from '../contract/generated/website-content-localized-preview-response'
import type { WebsiteContentLocalizedResponse as ContentBody } from '../contract/generated/website-content-localized-response'
import { localize, requestLocale, type Localized } from '../localization'
import type { ContentLocale, PmsRequestContext, PmsResult } from '../result'
import { callJson, toResult } from './execute'
import { publishedRead } from './published'

export type WebsiteContent = Localized<ContentBody>

const legal = ({ content }: ContentBody) => [
  { field: 'privacyText', text: content.privacyText, textLocale: content.privacyTextLocale },
  { field: 'termsText', text: content.termsText, textLocale: content.termsTextLocale },
]

// `include` thêm phần nội dung vào cùng một lời gọi: thư viện ảnh (ADR 026), trang Giới thiệu (ADR 028), trang
// Vị trí (ADR 029), trang Liên hệ (ADR 030). Mỗi tổ hợp có bản lưu `ETag` riêng (khóa theo giá trị `include`).
// PMS chưa có một trang từ chối giá trị `include` của trang đó: triển khai PMS trước website.
type Include = 'gallery' | 'about' | 'location' | 'contact' | 'gallery,about,location'
const published = (include: Include) => {
  const read = publishedRead(
    'getWebsiteContent',
    'website-content-localized-response',
    () => ({}),
    { include },
  )
  return async (
    locale: AppLocale,
    context?: PmsRequestContext,
  ): Promise<PmsResult<WebsiteContent>> =>
    localize(await read(requestLocale(locale), include, context), locale, legal)
}
const readWithGallery = published('gallery')
const readWithAbout = published('about')
const readWithLocation = published('location')
const readWithContact = published('contact')
const readWithAll = published('gallery,about,location')
const readText = publishedRead(
  'getWebsiteContent',
  'website-content-localized-response',
  () => ({}),
)

/**
 * `GET /website-content?locale=&include=gallery`: bản đang công bố kèm thư viện ảnh. Chưa xuất bản:
 * `pms-error` `NOT_FOUND`.
 */
export function getWebsiteContent(
  locale: AppLocale,
  context?: PmsRequestContext,
): Promise<PmsResult<WebsiteContent>> {
  return readWithGallery(locale, context)
}

/**
 * Không `include`: bản đang công bố chỉ gồm các trường chữ, cho trang Quyền riêng tư và Điều khoản (ADR 031). Bản
 * lưu `ETag` riêng. Hợp đồng cũ không có trạng thái duyệt bản dịch: luôn đọc nguyên bản `vi` (PO-5).
 */
export async function getLegalContent(
  locale: AppLocale,
  context: PmsRequestContext = {},
): Promise<PmsResult<WebsiteContent>> {
  if (getLocalizationVersion() === 2) {
    return localize(await readText(locale, '', context), locale, legal)
  }
  const result = await readText('vi', '', context)
  if (!result.ok) return result
  return {
    ...result,
    data: { ...result.data, localization: { locale, fallbackFields: [], base: 'vi' } },
  }
}

/** `include=about`: bản đang công bố kèm nội dung trang Giới thiệu. */
export function getAboutContent(
  locale: AppLocale,
  context?: PmsRequestContext,
): Promise<PmsResult<WebsiteContent>> {
  return readWithAbout(locale, context)
}

/** `include=location`: bản đang công bố kèm nội dung trang Vị trí. */
export function getLocationContent(
  locale: AppLocale,
  context?: PmsRequestContext,
): Promise<PmsResult<WebsiteContent>> {
  return readWithLocation(locale, context)
}

/** `include=contact`: bản đang công bố kèm nội dung trang Liên hệ và việc biểu mẫu có nhận lời nhắn không. */
export function getContactContent(
  locale: AppLocale,
  context?: PmsRequestContext,
): Promise<PmsResult<WebsiteContent>> {
  return readWithContact(locale, context)
}

/** `include=gallery,about,location`: một lời gọi cho nơi cần cả ba (sitemap). */
export function getFullWebsiteContent(
  locale: AppLocale,
  context?: PmsRequestContext,
): Promise<PmsResult<WebsiteContent>> {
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
