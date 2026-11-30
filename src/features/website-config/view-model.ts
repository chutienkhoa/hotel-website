// View model công bố mà template và UI dùng. Tệp thuần: không import lớp PMS, dùng được ở client.

export type SiteView = {
  hotelName: string
  /** Vắng khi PMS chưa cấu hình (chuỗi rỗng). */
  tagline?: string
  /** `vi` khi `tagline` đang là bản gốc vì chưa có bản dịch cho ngôn ngữ trang. */
  taglineLang?: 'vi'
  templateCode: string
  bookingEnabled: boolean
  contact: { phone?: string; email?: string; address?: string }
  /** Văn bản chính sách hủy đang áp dụng; vắng khi khách sạn chưa công bố (không có nghĩa là miễn phí). */
  cancellationText?: string
  cancellationTextLang?: 'vi'
}

export type BookingAction =
  | { kind: 'book'; href: '/booking' }
  /** `external`: liên kết `tel:`/`mailto:`, không đi qua bộ định tuyến. */
  | { kind: 'contact'; href: string; external: boolean }

const PHONE = /^\+?\d{6,15}$/
// Không cho ký tự có nghĩa trong URL `mailto:` (`?`, `&`, `#`, khoảng trắng) lọt vào liên kết.
const EMAIL = /^[^\s@?&#%]+@[^\s@?&#%]+\.[^\s@?&#%]+$/

export type ContactLink = { href: string; external: boolean }

/** Cách liên hệ mà dữ liệu hiện có hỗ trợ: gọi, email, không có thì trang Liên hệ. */
export function contactLink(contact: SiteView['contact']): ContactLink {
  const phone = contact.phone?.replace(/[\s().-]/g, '')
  if (phone && PHONE.test(phone)) return { href: `tel:${phone}`, external: true }
  const email = contact.email?.trim()
  if (email && EMAIL.test(email)) return { href: `mailto:${email}`, external: true }
  return { href: '/contact', external: false }
}

/** Nút đặt phòng (U-6): đặt trực tuyến đóng thì chuyển thành hành động liên hệ mà dữ liệu hiện có hỗ trợ. */
export function bookingAction(site: Pick<SiteView, 'bookingEnabled' | 'contact'>): BookingAction {
  if (site.bookingEnabled) return { kind: 'book', href: '/booking' }
  return { kind: 'contact', ...contactLink(site.contact) }
}
