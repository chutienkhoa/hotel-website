import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type Pending = typeof import('./pending')

let navigation: Pending

/** Router đang hiển thị `path`, thanh địa chỉ trùng. */
function showing(path: string): void {
  window.history.replaceState(null, '', path)
  navigation.reportLocation(path)
}

const waiting = () => navigation.isNavigationPending()

beforeEach(async () => {
  vi.useFakeTimers()
  vi.resetModules()
  navigation = await import('./pending')
  showing('/rooms')
})
afterEach(() => vi.useRealTimers())

describe('bắt đầu và kết thúc', () => {
  it('chờ từ lúc bắt đầu tới khi router hiển thị đích', () => {
    expect(waiting()).toBe(false)
    navigation.startNavigation('/about')
    expect(waiting()).toBe(true)
    showing('/about')
    expect(waiting()).toBe(false)
  })

  it('URL tuyệt đối của Back/Forward, có tham số và neo', () => {
    navigation.startNavigation(`${window.location.origin}/en/rooms?adults=2#main`)
    expect(waiting()).toBe(true)
    showing('/en/rooms?adults=2')
    expect(waiting()).toBe(false)
  })

  it('Back: thanh địa chỉ đã đổi trước khi bắt đầu vẫn được tính', () => {
    window.history.replaceState(null, '', '/about')
    navigation.startNavigation('/about')
    expect(waiting()).toBe(true)
  })

  it.each(['/rooms', '/rooms#main', '#main', 'https://example.com/rooms', 'tel:+842838000000'])(
    'không chờ với %s',
    (url) => {
      navigation.startNavigation(url)
      expect(waiting()).toBe(false)
    },
  )

  it('đích bị chuyển hướng sang đường dẫn khác vẫn kết thúc', () => {
    navigation.startNavigation('/vi/about')
    showing('/about')
    expect(waiting()).toBe(false)
  })

  it('router báo lại đường dẫn cũ thì vẫn chờ', () => {
    navigation.startNavigation('/about')
    showing('/rooms')
    expect(waiting()).toBe(true)
  })
})

describe('hủy, chuyển liên tiếp và lỗi', () => {
  it('bấm trang khác khi đang chờ: chờ tiếp tới đích mới nhất', () => {
    navigation.startNavigation('/about')
    navigation.startNavigation('/contact')
    expect(waiting()).toBe(true)
    showing('/contact')
    expect(waiting()).toBe(false)
  })

  it('quay lại trang đang hiển thị khi đang chờ: hủy ngay', () => {
    navigation.startNavigation('/about')
    navigation.startNavigation('/rooms')
    expect(waiting()).toBe(false)
  })

  it('đích không bao giờ hiển thị: tắt ở chốt an toàn, tính từ lần chuyển mới nhất', () => {
    navigation.startNavigation('/about')
    vi.advanceTimersByTime(navigation.NAVIGATION_LIMIT_MS - 1)
    navigation.startNavigation('/contact')
    vi.advanceTimersByTime(navigation.NAVIGATION_LIMIT_MS - 1)
    expect(waiting()).toBe(true)
    vi.advanceTimersByTime(1)
    expect(waiting()).toBe(false)
  })

  it('trang khôi phục từ bfcache: bỏ trạng thái chờ', () => {
    navigation.startNavigation('/about')
    navigation.endNavigation()
    expect(waiting()).toBe(false)
  })

  it('chỉ báo nơi đăng ký khi trạng thái đổi; hủy đăng ký thì thôi', () => {
    const listener = vi.fn()
    const unsubscribe = navigation.subscribeNavigation(listener)
    navigation.startNavigation('/about')
    navigation.startNavigation('/contact')
    expect(listener).toHaveBeenCalledTimes(1)
    unsubscribe()
    navigation.endNavigation()
    expect(listener).toHaveBeenCalledTimes(1)
  })
})
