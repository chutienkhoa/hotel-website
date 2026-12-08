import type { AppLocale } from './locales'
import { routing } from './routing'

export type { AppLocale }

export function isAppLocale(value: unknown): value is AppLocale {
  return typeof value === 'string' && (routing.locales as readonly string[]).includes(value)
}

type MessageTree = { [key: string]: string | MessageTree }

function isTree(value: unknown): value is MessageTree {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Dự phòng khóa thiếu: lấy bản dịch của locale mặc định làm nền, rồi phủ bản dịch của locale đang dùng.
 * Khóa thiếu ở locale phụ vì vậy hiển thị chuỗi tiếng Việt thay vì khóa thô. Test đối chiếu khóa
 * (messages.test.ts) làm thất bại build kiểm tra khi hai bộ bản dịch lệch nhau.
 */
export function mergeMessages(base: MessageTree, override: MessageTree): MessageTree {
  const result: MessageTree = { ...base }
  for (const [key, value] of Object.entries(override)) {
    const current = result[key]
    result[key] = isTree(current) && isTree(value) ? mergeMessages(current, value) : value
  }
  return result
}

/** Locale lạ, thiếu hoặc sai chữ hoa/thường rơi về locale mặc định (đặc tả FE-01, mục 9). */
export function resolveLocale(requested: string | undefined): AppLocale {
  return isAppLocale(requested) ? requested : routing.defaultLocale
}

/** Thông điệp của locale; khóa thiếu lấy từ tiếng Anh rồi tiếng Việt (PO-3). */
export async function loadMessages(locale: AppLocale): Promise<MessageTree> {
  const read = async (code: AppLocale): Promise<MessageTree> =>
    (await import(`../../messages/${code}.json`)).default
  const chain: AppLocale[] = [...new Set<AppLocale>([routing.defaultLocale, 'en', locale])]
  // `vi` chỉ cần chính nó: không phủ tiếng Anh lên ngôn ngữ mặc định.
  const codes = locale === routing.defaultLocale ? [locale] : chain
  const trees = await Promise.all(codes.map(read))
  return trees.reduce(mergeMessages)
}
