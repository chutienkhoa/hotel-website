import 'server-only'
import { contentLocale, type AppLocale, type ContentLanguages } from '@/i18n/locales'
import { getLocalizationVersion } from './config'
import type { PmsResult } from './result'

// WEB-I18N-01: nơi duy nhất biết hai hợp đồng nội dung đa ngôn ngữ của PMS. Feature chỉ nhận chữ và
// `ContentLanguages`, không rẽ nhánh theo phiên bản.

/** Phản hồi nội dung sau khi chuẩn hóa: cùng thân của hợp đồng, `localization` theo một hình dạng. */
export type Localized<T> = Omit<T, 'localization'> & { localization: ContentLanguages }

type RawLocalization = {
  locale: AppLocale
  fallbackFields?: readonly string[]
  fieldLocales?: Partial<Record<string, AppLocale>>
}

/** Một văn bản pháp lý trong phản hồi: đường dẫn trường, chữ và ngôn ngữ PMS khai. */
export type LegalText = {
  field: string
  text: string | null | undefined
  textLocale: AppLocale | null | undefined
}

/** Ngôn ngữ gửi trong `locale` của một lần đọc nội dung cho trang `page`. */
export function requestLocale(page: AppLocale): AppLocale {
  return getLocalizationVersion() === 2 ? page : contentLocale(page)
}

const rejected = (requestId: string, status: number): PmsResult<never> => ({
  ok: false,
  failure: { kind: 'invalid-response', reason: 'schema', requestId, status },
})

/**
 * Văn bản pháp lý của giao dịch (báo giá, Manage Booking) ở hợp đồng v2: có chữ thì ngôn ngữ chỉ được là ngôn ngữ
 * trang (bản đã duyệt) hoặc bản gốc `vi`. Sai thì coi như đọc lỗi, không hiện chữ không rõ ngôn ngữ.
 */
export function checkLegal<T>(
  result: PmsResult<T>,
  page: AppLocale,
  legal: (data: T) => LegalText[] | undefined,
): PmsResult<T> {
  if (!result.ok) return result
  const texts = legal(result.data)
  const known = texts?.every(
    ({ text, textLocale }) => !text?.trim() || textLocale === page || textLocale === 'vi',
  )
  return known ? result : rejected(result.meta.requestId, result.meta.status)
}

/**
 * Chuẩn hóa một lần đọc nội dung.
 *
 * Hợp đồng v2: PMS phải trả đúng ngôn ngữ đã hỏi kèm `fieldLocales`; văn bản pháp lý có chữ phải kèm ngôn ngữ của
 * chữ, và chỉ có thể là ngôn ngữ trang (bản đã duyệt) hoặc bản gốc `vi` (PO-4, PO-5). Sai thì coi như đọc lỗi: không
 * hiện chữ không rõ ngôn ngữ và không hiện nhầm ngôn ngữ.
 *
 * Hợp đồng cũ: chữ không đánh dấu dự phòng là ngôn ngữ đã hỏi (`en` cho trang CJK), chữ dự phòng là bản gốc `vi`.
 * Danh sách loại phòng cũ không có `fallbackFields` nên không đánh dấu gì.
 */
export function localize<T extends { localization: RawLocalization }>(
  result: PmsResult<T>,
  page: AppLocale,
  legal: (data: T) => LegalText[] = () => [],
): PmsResult<Localized<T>> {
  if (!result.ok) return result
  const raw = result.data.localization
  if (getLocalizationVersion() === 1) {
    const base = raw.fallbackFields === undefined ? page : contentLocale(page)
    return {
      ...result,
      data: {
        ...result.data,
        localization: {
          locale: page,
          fallbackFields: raw.fallbackFields ?? [],
          ...(base === page ? {} : { base }),
        },
      },
    }
  }
  const { requestId, status } = result.meta
  if (raw.locale !== page || !raw.fieldLocales) return rejected(requestId, status)
  const fieldLocales: Record<string, AppLocale> = {}
  for (const [field, language] of Object.entries(raw.fieldLocales)) {
    if (language) fieldLocales[field] = language
  }
  for (const { field, text, textLocale } of legal(result.data)) {
    if (!text?.trim()) continue
    if (textLocale !== page && textLocale !== 'vi') return rejected(requestId, status)
    fieldLocales[field] = textLocale
  }
  return {
    ...result,
    data: {
      ...result.data,
      localization: { locale: page, fallbackFields: raw.fallbackFields ?? [], fieldLocales },
    },
  }
}
