// View model công bố mà template và UI dùng. Tệp thuần: không import lớp PMS, dùng được ở client.

import type { AppLocale } from '@/i18n/locales'

export type SiteView = {
  hotelName: string
  /** Vắng khi PMS chưa cấu hình (chuỗi rỗng). */
  tagline?: string
  /** `vi` khi `tagline` đang là bản gốc vì chưa có bản dịch cho ngôn ngữ trang. */
  taglineLang?: AppLocale
  templateCode: string
  bookingEnabled: boolean
  /** Chế độ đặt đang áp dụng; chế độ chốt theo báo giá. */
  bookingMode: 'INSTANT' | 'REQUEST'
  contact: { phone?: string; email?: string; address?: string }
  /** Văn bản chính sách hủy đang áp dụng; vắng khi khách sạn chưa công bố (không có nghĩa là miễn phí). */
  cancellationText?: string
  cancellationTextLang?: AppLocale
}

export type BookingAction =
  /** Đặt phòng bắt đầu ở trang phòng: chọn ngày rồi chọn phòng (S8). */
  | { kind: 'book'; href: '/rooms' }
  /** `external`: liên kết `tel:`/`mailto:`, không đi qua bộ định tuyến. */
  | { kind: 'contact'; href: string; external: boolean }

const PHONE = /^\+?\d{6,15}$/
// Không cho ký tự có nghĩa trong URL `mailto:` (`?`, `&`, `#`, khoảng trắng) lọt vào liên kết.
const EMAIL = /^[^\s@?&#%]+@[^\s@?&#%]+\.[^\s@?&#%]+$/

export type ContactLink = { href: string; external: boolean }

/** Liên kết gọi điện; vắng khi số không ở dạng gọi được. */
export function phoneHref(phone: string | undefined): string | undefined {
  const digits = phone?.replace(/[\s().-]/g, '')
  return digits && PHONE.test(digits) ? `tel:${digits}` : undefined
}

/** Liên kết gửi email; vắng khi địa chỉ không an toàn để đưa vào `mailto:`. */
export function mailHref(email: string | undefined): string | undefined {
  const address = email?.trim()
  return address && EMAIL.test(address) ? `mailto:${address}` : undefined
}

/** Cách liên hệ mà dữ liệu hiện có hỗ trợ: gọi, email, không có thì trang Liên hệ. */
export function contactLink(contact: SiteView['contact']): ContactLink {
  const href = phoneHref(contact.phone) ?? mailHref(contact.email)
  return href ? { href, external: true } : { href: '/contact', external: false }
}

/** Nút đặt phòng (U-6): đặt trực tuyến đóng thì chuyển thành hành động liên hệ mà dữ liệu hiện có hỗ trợ. */
export function bookingAction(site: Pick<SiteView, 'bookingEnabled' | 'contact'>): BookingAction {
  if (site.bookingEnabled) return { kind: 'book', href: '/rooms' }
  return { kind: 'contact', ...contactLink(site.contact) }
}
