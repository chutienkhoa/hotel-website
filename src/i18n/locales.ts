// Registry của năm locale (WEB-I18N-01 PO-1, đặc tả M1 mục 3.1). Tệp thuần, không phụ thuộc gì: `next.config.ts`
// đọc gián tiếp, server và trình duyệt đều dùng. Thuộc tính theo locale khai ở đây, nơi dùng không tự rẽ nhánh.

export const LOCALE_CODES = ['vi', 'en', 'ja', 'zh-CN', 'ko'] as const

export type AppLocale = (typeof LOCALE_CODES)[number]

type LocaleInfo = {
  /** Tên bản địa, không dịch. */
  name: string
  /** Nhãn ngắn trên nút đổi ngôn ngữ. */
  short: string
  /** Thẻ ngôn ngữ cho `Intl`. */
  intl: string
  openGraph: string
  turnstile: string
  /**
   * Ngôn ngữ nội dung dùng ở hợp đồng cũ của PMS (chỉ có `vi`, `en`): ba locale mới đọc `en`, PMS tự rơi về `vi` khi
   * thiếu (PO-3). Hợp đồng v2 hỏi thẳng locale của trang.
   */
  content: 'vi' | 'en'
}

export const LOCALES: Record<AppLocale, LocaleInfo> = {
  vi: {
    name: 'Tiếng Việt',
    short: 'VI',
    intl: 'vi-VN',
    openGraph: 'vi_VN',
    turnstile: 'vi',
    content: 'vi',
  },
  en: {
    name: 'English',
    short: 'EN',
    intl: 'en-US',
    openGraph: 'en_US',
    turnstile: 'en',
    content: 'en',
  },
  ja: {
    name: '日本語',
    short: '日本語',
    intl: 'ja-JP',
    openGraph: 'ja_JP',
    turnstile: 'ja',
    content: 'en',
  },
  'zh-CN': {
    name: '简体中文',
    short: '中文',
    intl: 'zh-CN',
    openGraph: 'zh_CN',
    turnstile: 'zh-cn',
    content: 'en',
  },
  ko: {
    name: '한국어',
    short: '한국어',
    intl: 'ko-KR',
    openGraph: 'ko_KR',
    turnstile: 'ko',
    content: 'en',
  },
}

/**
 * Phiên bản luôn đủ điều kiện lập chỉ mục (D11). Locale khác chỉ được lập chỉ mục khi instance công bố và PMS báo
 * trang đó đã dịch đủ (`features/seo/eligibility.ts`).
 */
export const INDEXABLE_LOCALES = ['vi', 'en'] as const satisfies readonly AppLocale[]

/** Hai locale đang phục vụ khách: luôn công bố. Locale khác chỉ công bố khi cấu hình instance nêu. */
export const REQUIRED_LOCALES = ['vi', 'en'] as const satisfies readonly AppLocale[]

export const contentLocale = (locale: AppLocale) => LOCALES[locale].content

/**
 * Ngôn ngữ thực của chữ trong một phản hồi nội dung của PMS. Trường không nêu trong `fieldLocales` hay
 * `fallbackFields` là ngôn ngữ `base`, vắng `base` là ngôn ngữ trang.
 */
export type ContentLanguages = {
  /** Ngôn ngữ trang đã hỏi. */
  locale: AppLocale
  /** Trường đang là bản dự phòng; không có `fieldLocales` thì đó là bản gốc tiếng Việt. */
  fallbackFields: readonly string[]
  fieldLocales?: Readonly<Record<string, AppLocale>>
  base?: AppLocale
}
