// Xử lý nội dung đa ngôn ngữ dùng chung (UI-02). Tệp thuần: không import lớp PMS, dùng được ở mọi trang.
// PMS đã chọn chữ theo ngôn ngữ; website chỉ cần biết chữ nào đang là bản gốc tiếng Việt.

import type { AppLocale } from '@/i18n/messages'

/** Khối `localization` của phản hồi theo ngôn ngữ. */
export type Localization = { locale: AppLocale; fallbackFields: readonly string[] }

/** Thuộc tính `lang` của chữ thiếu bản dịch (đang hiện bản gốc tiếng Việt); chữ đúng ngôn ngữ trang: không có. */
export function fallbackLang(localization: Localization, field: string): 'vi' | undefined {
  return localization.locale !== 'vi' && localization.fallbackFields.includes(field)
    ? 'vi'
    : undefined
}
