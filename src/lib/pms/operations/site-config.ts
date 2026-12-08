import 'server-only'
import type { AppLocale } from '@/i18n/locales'
import { getLocalizationVersion } from '../config'
import type { SiteConfigLocalized as SiteConfigBody } from '../contract/generated/site-config-localized'
import { localize, requestLocale, type Localized } from '../localization'
import type { PmsRequestContext, PmsResult } from '../result'
import { publishedRead } from './published'

export type SiteConfigContent = Localized<SiteConfigBody>

const read = publishedRead('getSiteConfig', 'site-config-localized', () => ({}))

const legal = (config: SiteConfigBody) => [
  {
    field: 'cancellationPolicy.text',
    text: config.cancellationPolicy?.text,
    textLocale: config.cancellationPolicy?.textLocale,
  },
]

/**
 * `GET /site-config?locale=` cho trang ngôn ngữ `locale`. Chưa xuất bản: `pms-error` `NOT_FOUND`.
 * `cancellationPolicy` có thể là `null`.
 *
 * Hợp đồng cũ không có trạng thái duyệt bản dịch, nên trang khác tiếng Việt không được hiện bản dịch chính sách hủy
 * (PO-5). Bản đọc theo `en` đã là nguyên bản `vi` khi PMS đánh dấu dự phòng; chỉ khi nó mang một bản dịch mới đọc thêm
 * bản `vi` (có bộ nhớ, dùng chung với trang tiếng Việt). Đọc bản `vi` không được thì cả lần đọc là lỗi.
 */
export async function getSiteConfig(
  locale: AppLocale,
  context?: PmsRequestContext,
): Promise<PmsResult<SiteConfigContent>> {
  const requested = requestLocale(locale)
  const result = localize(await read(requested, '', context), locale, legal)
  if (!result.ok || getLocalizationVersion() === 2 || locale === 'vi') return result

  const { cancellationPolicy, localization } = result.data
  const translated =
    Boolean(cancellationPolicy?.text.trim()) &&
    !localization.fallbackFields.includes('cancellationPolicy.text')
  const original = translated ? await read('vi', '', context) : undefined
  if (original && !original.ok) return original
  return {
    ...result,
    data: {
      ...result.data,
      cancellationPolicy: original ? original.data.cancellationPolicy : cancellationPolicy,
      localization: { ...localization, fieldLocales: { 'cancellationPolicy.text': 'vi' } },
    },
  }
}
