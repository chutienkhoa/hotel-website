import { describe, expect, it } from 'vitest'
import { bookingAction } from './view-model'

const closed = (contact: { phone?: string; email?: string }) =>
  bookingAction({ bookingEnabled: false, contact })

describe('bookingAction (U-6)', () => {
  it('đặt trực tuyến mở ⇒ trang đặt phòng, bất kể thông tin liên hệ', () => {
    expect(bookingAction({ bookingEnabled: true, contact: { phone: '+842838000000' } })).toEqual({
      kind: 'book',
      href: '/booking',
    })
  })

  it('đóng ⇒ ưu tiên điện thoại, bỏ ký tự trình bày', () => {
    expect(closed({ phone: '+84 (28) 3800-0000', email: 'a@b.vn' })).toEqual({
      kind: 'contact',
      href: 'tel:+842838000000',
      external: true,
    })
  })

  it('điện thoại không dùng được ⇒ email', () => {
    for (const phone of [undefined, '12345', 'gọi lễ tân', '1;ext=2', 'javascript:alert(1)']) {
      expect(closed({ phone, email: ' hello@example.com ' }), String(phone)).toEqual({
        kind: 'contact',
        href: 'mailto:hello@example.com',
        external: true,
      })
    }
  })

  it('email chứa ký tự chèn được tham số `mailto:` bị loại ⇒ trang liên hệ', () => {
    for (const email of [
      'a@b.vn?bcc=x@y.vn',
      'a@b.vn&cc=x',
      'a b@c.vn',
      'a%0a@b.vn',
      'a@b',
      '#a@b.vn',
    ]) {
      expect(closed({ email }), email).toEqual({
        kind: 'contact',
        href: '/contact',
        external: false,
      })
    }
  })

  it('không có liên hệ nào ⇒ trang liên hệ trong website', () => {
    expect(closed({})).toEqual({ kind: 'contact', href: '/contact', external: false })
  })
})
