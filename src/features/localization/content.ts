// Xử lý nội dung đa ngôn ngữ dùng chung (UI-02, WEB-I18N-01). Tệp thuần: không import lớp PMS, dùng được ở mọi trang.
// PMS đã chọn chữ theo ngôn ngữ; website chỉ cần biết chữ nào đang khác ngôn ngữ trang.

import type { AppLocale, ContentLanguages } from '@/i18n/locales'

export type Localization = ContentLanguages

/** Thuộc tính `lang` của chữ đang khác ngôn ngữ trang; chữ đúng ngôn ngữ trang: không có. */
export function fallbackLang(localization: Localization, field: string): AppLocale | undefined {
  const { locale, base = locale, fieldLocales, fallbackFields } = localization
  const actual = fieldLocales?.[field] ?? (fallbackFields.includes(field) ? 'vi' : base)
  return actual === locale ? undefined : actual
}

/**
 * `lang` của một văn bản pháp lý trong giao dịch (báo giá, Manage Booking): khác ngôn ngữ trang thì đang là bản gốc
 * tiếng Việt và phải kèm cảnh báo. Hợp đồng cũ không nêu `textLocale`: chữ là bản gốc.
 */
export function originalLang(
  textLocale: AppLocale | null | undefined,
  page: AppLocale,
): 'vi' | undefined {
  return page === 'vi' || textLocale === page ? undefined : 'vi'
}
