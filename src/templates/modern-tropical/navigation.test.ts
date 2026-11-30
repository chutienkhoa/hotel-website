import { describe, expect, it } from 'vitest'
import { NAV_ITEMS, POLICY_ITEMS, isActivePath, localeHref } from './navigation'

describe('mục điều hướng (DV-04, DV-05)', () => {
  it('đủ bảy mục menu và ba trang chính sách theo đặc tả Cổng 1', () => {
    expect(NAV_ITEMS.map((item) => item.href)).toEqual([
      '/',
      '/rooms',
      '/gallery',
      '/about',
      '/location',
      '/contact',
      '/manage-booking',
    ])
    expect(POLICY_ITEMS.map((item) => item.href)).toEqual([
      '/privacy',
      '/terms',
      '/cancellation-policy',
    ])
  })
})

describe('isActivePath', () => {
  it('trang chủ chỉ chọn đúng "/"', () => {
    expect(isActivePath('/', '/')).toBe(true)
    expect(isActivePath('/rooms', '/')).toBe(false)
  })

  it('trang con giữ mục cha, tiền tố trùng chữ thì không', () => {
    expect(isActivePath('/rooms/deluxe', '/rooms')).toBe(true)
    expect(isActivePath('/rooms', '/rooms')).toBe(true)
    expect(isActivePath('/rooms-extra', '/rooms')).toBe(false)
  })
})

describe('localeHref (đổi ngôn ngữ giữ trang)', () => {
  it('locale mặc định không có tiền tố', () => {
    expect(localeHref('/', 'vi', 'vi')).toBe('/')
    expect(localeHref('/rooms', 'vi', 'vi')).toBe('/rooms')
  })

  it('locale khác thêm tiền tố, trang chủ không có dấu "/" thừa', () => {
    expect(localeHref('/', 'en', 'vi')).toBe('/en')
    expect(localeHref('/rooms/deluxe', 'en', 'vi')).toBe('/en/rooms/deluxe')
  })

  it('giữ tham số công khai trên URL', () => {
    expect(localeHref('/', 'en', 'vi', 'adults=2')).toBe('/en?adults=2')
    expect(localeHref('/rooms', 'vi', 'vi', 'adults=2&children=0')).toBe(
      '/rooms?adults=2&children=0',
    )
  })
})
