// Mục menu theo mockup (6 mục) cộng "Đặt phòng của tôi" theo M07 (DV-05, D5-05). Đích chưa có trang hiện
// trang "không tìm thấy" cho tới task tương ứng (FE-04…FE-08).
export const NAV_ITEMS = [
  { key: 'home', href: '/' },
  { key: 'rooms', href: '/rooms' },
  { key: 'gallery', href: '/gallery' },
  { key: 'about', href: '/about' },
  { key: 'location', href: '/location' },
  { key: 'contact', href: '/contact' },
  { key: 'manageBooking', href: '/manage-booking' },
] as const

/** Liên kết chính sách ở chân trang (DV-04). */
export const POLICY_ITEMS = [
  { key: 'privacy', href: '/privacy' },
  { key: 'terms', href: '/terms' },
  { key: 'cancellation', href: '/cancellation-policy' },
] as const

export function isActivePath(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}

/**
 * Đường dẫn cùng trang ở ngôn ngữ khác. Locale mặc định không có tiền tố, nên không đi qua `/vi` rồi
 * chuyển hướng (sửa FE-01 D-34). `pathname` là đường dẫn đã bỏ tiền tố locale.
 */
export function localeHref(
  pathname: string,
  locale: string,
  defaultLocale: string,
  query = '',
): string {
  const path = locale === defaultLocale ? pathname : `/${locale}${pathname === '/' ? '' : pathname}`
  return query ? `${path}?${query}` : path
}
