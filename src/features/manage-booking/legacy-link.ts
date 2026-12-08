// Đường dẫn cũ của liên kết trong email (FE-08, BE-19 CF-5). Đường dẫn chuẩn là `/manage-booking`; ví dụ cấu hình cũ
// của PMS dùng `/manage`, nên email đã gửi theo mẫu đó vẫn phải mở được khi token còn hạn. Tệp thuần, `proxy` dùng.
//
// Token nằm sau `#`: trình duyệt không gửi phần đó lên server và tự giữ nguyên nó khi theo chuyển hướng HTTP có
// `Location` không kèm `#` (RFC 9110 mục 10.2.2). Website không đọc, không chép token sang query hay log.

import { routing } from '../../i18n/routing'
import { localizedPath } from '../seo/public-routes'

const CANONICAL_PATH = '/manage-booking'
const LEGACY = new RegExp(`^(?:/(${routing.locales.join('|')}))?/manage/?$`)

/** Đường dẫn chuẩn thay cho một đường dẫn cũ, đúng ngôn ngữ; `undefined` khi không phải đường dẫn cũ. */
export function legacyManageTarget(pathname: string): string | undefined {
  const match = LEGACY.exec(pathname)
  if (!match) return undefined
  const locale = routing.locales.find((item) => item === match[1]) ?? routing.defaultLocale
  return localizedPath(CANONICAL_PATH, locale)
}
