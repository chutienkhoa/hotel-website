// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetServerConfigForTests } from '@/lib/config/server'
import { resetClientIpReportsForTests } from '@/lib/request/pms-context'
import { captureLogs } from '../../../e2e/support/pms-harness'
import {
  bookingLimitedResponse,
  CLIENT_RULES,
  createBookingLimiter,
  resetBookingLimitsForTests,
  SYSTEM_RULES,
  takeBookingSlot,
  takeSlot,
  type BookingOperation,
} from './limit'

const T0 = 1_000_000
const client = (index: number) => `4:10.0.${Math.floor(index / 256)}.${index % 256}`

function take(operation: BookingOperation, who: string, times: number, now = T0) {
  return Array.from({ length: times }, () => takeSlot(operation, who, now))
}
const admitted = (slots: ReturnType<typeof take>) => slots.filter((slot) => slot.allowed).length

beforeEach(() => resetBookingLimitsForTests())

describe('mức theo khách và trần đúng FE-06/08 mục 5', () => {
  it('giá trị đã được PO chấp nhận', () => {
    expect(CLIENT_RULES).toEqual({
      availability: [{ limit: 20, windowMs: 60_000 }],
      quote: [
        { limit: 6, windowMs: 60_000 },
        { limit: 30, windowMs: 3_600_000 },
      ],
      attempt: [{ limit: 10, windowMs: 60_000 }],
      submit: [
        { limit: 5, windowMs: 60_000 },
        { limit: 20, windowMs: 3_600_000 },
      ],
      status: [{ limit: 30, windowMs: 60_000 }],
    })
    expect(SYSTEM_RULES).toEqual({
      availability: [{ limit: 100, windowMs: 60_000 }],
      quote: [{ limit: 30, windowMs: 60_000 }],
      attempt: [{ limit: 30, windowMs: 60_000 }],
      submit: [{ limit: 15, windowMs: 60_000 }],
      status: [{ limit: 60, windowMs: 60_000 }],
    })
  })

  it('đặt phòng: 5 lượt gửi mỗi phút và 20 mỗi giờ cho một khách', () => {
    for (let minute = 0; minute < 4; minute += 1) {
      expect(admitted(take('submit', client(1), 6, T0 + minute * 60_000))).toBe(5)
    }
    expect(takeSlot('submit', client(1), T0 + 4 * 60_000)).toEqual({
      allowed: false,
      retryAfterSeconds: 3_360,
    })
    // Kiểm trạng thái và mở lần đặt đếm riêng.
    expect(admitted(take('status', client(1), 31))).toBe(30)
    expect(admitted(take('attempt', client(1), 11))).toBe(10)
  })

  it('tìm phòng: 20 lượt mỗi phút, lượt sau nêu số giây còn lại', () => {
    expect(admitted(take('availability', client(1), 20))).toBe(20)
    expect(takeSlot('availability', client(1), T0 + 15_000)).toEqual({
      allowed: false,
      retryAfterSeconds: 45,
    })
    expect(takeSlot('availability', client(1), T0 + 59_999)).toEqual({
      allowed: false,
      retryAfterSeconds: 1,
    })
    expect(takeSlot('availability', client(1), T0 + 60_000)).toEqual({ allowed: true })
  })

  it('báo giá: 6 mỗi phút và 30 mỗi giờ', () => {
    for (let minute = 0; minute < 5; minute += 1) {
      const slots = take('quote', client(1), 7, T0 + minute * 60_000)
      expect(admitted(slots)).toBe(6)
      // Phút thứ năm đạt đủ 30: lúc đó phải chờ hết giờ, không chỉ hết phút.
      expect(slots[6]).toEqual({ allowed: false, retryAfterSeconds: minute < 4 ? 60 : 3_360 })
    }
    // Phút thứ sáu: cửa sổ phút đã mở lại nhưng đủ 30 trong giờ.
    expect(takeSlot('quote', client(1), T0 + 5 * 60_000)).toEqual({
      allowed: false,
      retryAfterSeconds: 3_300,
    })
    expect(takeSlot('quote', client(1), T0 + 3_600_000)).toEqual({ allowed: true })
  })

  it('tìm phòng và báo giá đếm riêng', () => {
    take('availability', client(1), 20)
    expect(takeSlot('quote', client(1), T0)).toEqual({ allowed: true })
  })

  it('10 khách đồng thời trong mức: không ai bị từ chối', () => {
    const slots = Array.from({ length: 10 }, (_, index) => [
      ...take('availability', client(index), 10),
      ...take('quote', client(index), 3),
    ]).flat()
    expect(slots.every((slot) => slot.allowed)).toBe(true)
  })

  it('một khách vượt mức không ảnh hưởng khách khác và không ăn vào trần chung', () => {
    expect(admitted(take('availability', client(0), 500))).toBe(20)
    // Còn đúng 80 lượt của trần cho bốn khách khác.
    for (let index = 1; index <= 4; index += 1) {
      expect(admitted(take('availability', client(index), 20))).toBe(20)
    }
    expect(takeSlot('availability', client(5), T0)).toEqual({
      allowed: false,
      retryAfterSeconds: 60,
    })
  })

  it('trần chung tìm phòng 100 mỗi phút, mở lại ở phút sau', () => {
    const slots = Array.from({ length: 12 }, (_, index) =>
      take('availability', client(index), 10),
    ).flat()
    expect(admitted(slots)).toBe(100)
    expect(takeSlot('availability', client(99), T0 + 60_000)).toEqual({ allowed: true })
  })

  it('trần chung báo giá 30 mỗi phút; bị trần từ chối không tính vào lượt giờ của khách', () => {
    for (let index = 0; index < 5; index += 1) take('quote', client(index), 6)
    expect(takeSlot('quote', client(5), T0)).toMatchObject({ allowed: false })
    expect(admitted(take('quote', client(5), 6, T0 + 60_000))).toBe(6)
  })

  it('nhiều khách chung một địa chỉ chia một mức', () => {
    const shared = '4:203.0.113.50'
    const slots = [...take('quote', shared, 3), ...take('quote', shared, 4)]
    expect(admitted(slots)).toBe(6)
  })
})

describe('hết hạn và giới hạn bộ nhớ', () => {
  const unlimited = {
    ...SYSTEM_RULES,
    availability: [{ limit: Number.MAX_SAFE_INTEGER, windowMs: 60_000 }],
    quote: [{ limit: Number.MAX_SAFE_INTEGER, windowMs: 60_000 }],
  }

  it('khách hết mọi cửa sổ bị bỏ khỏi bộ nhớ; khách báo giá còn trong giờ thì giữ', () => {
    const limiter = createBookingLimiter()
    limiter.take('availability', client(1), T0)
    limiter.take('quote', client(2), T0)
    expect(limiter.size()).toBe(2)
    limiter.take('availability', client(3), T0 + 120_000)
    expect(limiter.size()).toBe(2) // khách 2 (báo giá, còn trong giờ) và khách 3
    limiter.take('availability', client(4), T0 + 3_700_000)
    expect(limiter.size()).toBe(1)
  })

  it('ngập lượt từ rất nhiều địa chỉ trong ba giờ: số khóa bị trần chung giữ nhỏ', () => {
    const limiter = createBookingLimiter()
    let peak = 0
    // 3.000 địa chỉ mới mỗi phút cho mỗi thao tác.
    for (let step = 0; step < 540_000; step += 1) {
      const now = T0 + step * 20
      limiter.take(step % 2 === 0 ? 'availability' : 'quote', `4:${step}`, now)
      if (step % 1_000 === 0) peak = Math.max(peak, limiter.size())
    }
    // Tối đa: báo giá 30 × 61 phút, tìm phòng 100 × 2 phút.
    expect(peak).toBeLessThanOrEqual(30 * 61 + 100 * 2)
  })

  it('chạm trần số khóa: không tăng thêm; khách mới chia chung mức của khóa tràn', () => {
    const limiter = createBookingLimiter({ systemRules: unlimited, maxClients: 3 })
    for (let index = 0; index < 3; index += 1) limiter.take('availability', client(index), T0)
    const overflow = Array.from({ length: 30 }, (_, index) =>
      limiter.take('availability', client(100 + index), T0),
    )
    expect(overflow.filter((slot) => slot.allowed)).toHaveLength(20)
    expect(limiter.size()).toBe(4) // ba khách và một khóa tràn
    // Khách đã có khóa vẫn đếm riêng.
    expect(limiter.take('availability', client(0), T0)).toEqual({ allowed: true })
    // Khóa cũ hết hạn thì khách mới lại có khóa riêng.
    expect(limiter.take('availability', client(500), T0 + 61_000)).toEqual({ allowed: true })
    expect(limiter.size()).toBe(1)
  })
})

describe('takeBookingSlot theo request', () => {
  beforeEach(() => {
    resetClientIpReportsForTests()
    vi.stubEnv('PMS_ORIGIN', 'http://localhost:3999')
    vi.stubEnv('PMS_PUBLIC_SERVICE_KEY', 'kqzv7-Wm3Xn9-Rt5Hp2-Ub8Ld4-Fy6Gc1-Sj0-LIM')
    vi.stubEnv('CANONICAL_ORIGIN', 'http://localhost:3000')
    vi.stubEnv('ALLOWED_HOSTS', 'localhost:3000')
    vi.stubEnv('TRUSTED_CLIENT_IP_HEADER', 'x-client-ip')
    resetServerConfigForTests()
    captureLogs()
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
    resetServerConfigForTests()
  })

  const request = (headers: Record<string, string>) => new Headers(headers)
  const quotes = (headers: Record<string, string>, times: number) =>
    Array.from({ length: times }, () => takeBookingSlot('quote', request(headers))).filter(
      (slot) => slot.allowed,
    ).length

  it('khóa theo header cấu hình; đổi X-Forwarded-For giả không có thêm lượt', () => {
    let allowed = 0
    for (let index = 0; index < 20; index += 1) {
      const slot = takeBookingSlot(
        'quote',
        request({ 'x-client-ip': '203.0.113.9', 'x-forwarded-for': `198.51.100.${index}` }),
      )
      if (slot.allowed) allowed += 1
    }
    expect(allowed).toBe(6)
    expect(quotes({ 'x-client-ip': '203.0.113.10' }, 6)).toBe(6)
  })

  it('IPv6 cùng /64 chung một mức; IPv4 viết trong IPv6 chung với IPv4', () => {
    expect(quotes({ 'x-client-ip': '2001:db8:0:1::1' }, 4)).toBe(4)
    expect(quotes({ 'x-client-ip': '2001:db8:0:1:abcd::2' }, 4)).toBe(2)
    expect(quotes({ 'x-client-ip': '203.0.113.9' }, 6)).toBe(6)
    expect(quotes({ 'x-client-ip': '::ffff:203.0.113.9' }, 6)).toBe(0)
  })

  it('không xác định được khách: mọi request như vậy chung một mức', () => {
    expect(quotes({}, 4)).toBe(4)
    expect(quotes({ 'x-client-ip': 'khong-phai-ip' }, 4)).toBe(2)
  })
})

describe('bookingLimitedResponse', () => {
  it('429 kèm Retry-After, không cache, không lập chỉ mục', async () => {
    const response = bookingLimitedResponse(42)
    expect(response.status).toBe(429)
    expect(response.headers.get('retry-after')).toBe('42')
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(response.headers.get('x-robots-tag')).toContain('noindex')
    expect(await response.json()).toEqual({ status: 'limited', retryAfterSeconds: 42 })
  })
})
