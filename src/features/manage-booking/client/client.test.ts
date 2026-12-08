// Phần trình duyệt của quản lý đặt phòng: giữ token, chỉ đổi khi khách bấm, không tự gửi lại (Q8-4; T8-04).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ExchangeResponse } from '../model'
import { cancelBooking, exchangeLink, readBooking, requestLink } from './api'
import {
  captureLinkToken,
  hasLinkToken,
  openLink,
  resetLinkTokenForTests,
  subscribeLinkToken,
} from './link-token'

const TOKEN = 'link-token-probe-000000000000000000000000000'

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockReset()
  resetLinkTokenForTests()
  window.history.replaceState(null, '', '/')
})

afterEach(() => {
  vi.unstubAllGlobals()
  window.localStorage.clear()
  window.sessionStorage.clear()
})

const visit = (path: string) => window.history.replaceState(null, '', path)

const respond = (body: unknown, init?: ResponseInit) =>
  fetchMock.mockResolvedValue(Response.json(body, init))

describe('giữ token', () => {
  it.each([
    '/manage-booking',
    '/en/manage-booking',
    '/vi/manage-booking',
    '/ja/manage-booking',
    '/zh-CN/manage-booking',
    '/ko/manage-booking/booking',
    '/manage-booking/',
    '/manage-booking/booking',
  ])('%s: gỡ khỏi địa chỉ, giữ query, không gọi mạng, không ghi bộ nhớ lưu bền', (path) => {
    visit(`${path}?utm=1#token=${TOKEN}`)
    expect(captureLinkToken()).toBe(true)
    expect(window.location.hash).toBe('')
    expect(window.location.pathname).toBe(path)
    expect(window.location.search).toBe('?utm=1')
    expect(window.location.href).not.toContain(TOKEN)
    expect(hasLinkToken()).toBe(true)
    expect(fetchMock).not.toHaveBeenCalled()
    expect(JSON.stringify([window.localStorage, window.sessionStorage])).not.toContain(TOKEN)
    expect(document.cookie).not.toContain(TOKEN)
    expect(JSON.stringify(window.history.state)).not.toContain(TOKEN)
  })

  it.each(['/', '/rooms', '/booking/result', '/manage-booking-other', '/de/manage-booking'])(
    '%s: không đụng tới fragment',
    (path) => {
      visit(`${path}#token=${TOKEN}`)
      expect(captureLinkToken()).toBe(false)
      expect(window.location.hash).toBe(`#token=${TOKEN}`)
      expect(hasLinkToken()).toBe(false)
    },
  )

  it('neo khác trong trang được giữ; `#token=` rỗng bị gỡ mà không giữ gì', () => {
    visit('/manage-booking#help')
    expect(captureLinkToken()).toBe(false)
    expect(window.location.hash).toBe('#help')
    visit('/manage-booking#token=')
    expect(captureLinkToken()).toBe(true)
    expect(window.location.hash).toBe('')
    expect(hasLinkToken()).toBe(false)
  })

  it('báo cho giao diện khi có liên kết mới', () => {
    const listener = vi.fn()
    const stop = subscribeLinkToken(listener)
    visit(`/manage-booking#token=${TOKEN}`)
    captureLinkToken()
    expect(listener).toHaveBeenCalledTimes(1)
    stop()
  })
})

describe('đổi token chỉ khi khách bấm', () => {
  const capture = (token = TOKEN) => {
    visit(`/manage-booking#token=${token}`)
    captureLinkToken()
  }

  it('một lời gọi POST, token chỉ nằm trong thân', async () => {
    capture()
    respond({ status: 'ok' })
    expect(await openLink()).toEqual({ status: 'ok' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]!
    expect(url).toBe('/api/manage-booking/exchange')
    expect(init).toMatchObject({ method: 'POST', cache: 'no-store', credentials: 'same-origin' })
    expect(JSON.parse(init!.body as string)).toEqual({ token: TOKEN })
    expect(hasLinkToken()).toBe(false)
  })

  it('bấm nhiều lần khi đang chờ: vẫn một lời gọi', async () => {
    capture()
    respond({ status: 'ok' })
    const [first, second] = await Promise.all([openLink(), openLink()])
    expect(first).toBe(second)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('không có token: không gọi', async () => {
    expect(await openLink()).toEqual({ status: 'no-token' })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each<ExchangeResponse>([{ status: 'link-invalid' }, { status: 'unknown' }, { status: 'ok' }])(
    '$status: bỏ token, bấm lại không gửi nữa',
    async (answer) => {
      capture()
      const send = vi.fn().mockResolvedValue(answer)
      await openLink(send)
      expect(hasLinkToken()).toBe(false)
      expect(await openLink(send)).toEqual({ status: 'no-token' })
      expect(send).toHaveBeenCalledTimes(1)
    },
  )

  it.each<ExchangeResponse>([
    { status: 'limited', retryAfterSeconds: 5 },
    { status: 'unavailable' },
  ])('$status (chắc chắn chưa dùng): giữ token, không tự gửi lại', async (answer) => {
    capture()
    const send = vi.fn().mockResolvedValue(answer)
    await openLink(send)
    expect(send).toHaveBeenCalledTimes(1)
    expect(hasLinkToken()).toBe(true)
  })

  it('mất mạng: chưa rõ, một lời gọi', async () => {
    capture()
    fetchMock.mockRejectedValue(new TypeError('offline'))
    expect(await openLink()).toEqual({ status: 'unknown' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('liên kết mới mở trong lúc chờ không bị bỏ nhầm', async () => {
    capture()
    let finish: (value: ExchangeResponse) => void = () => undefined
    const pending = openLink(() => new Promise((resolve) => (finish = resolve)))
    capture(`${TOKEN}-newer`)
    finish({ status: 'ok' })
    await pending
    expect(hasLinkToken()).toBe(true)
  })
})

describe('đọc câu trả lời của website', () => {
  it('phản hồi lạ (proxy, HTML) thành câu trả lời an toàn của từng thao tác', async () => {
    fetchMock.mockImplementation(async () => new Response('<html>502</html>', { status: 502 }))
    expect(await requestLink({ reference: 'x', email: 'y' })).toEqual({ status: 'unknown' })
    expect(await exchangeLink({ token: TOKEN })).toEqual({ status: 'unknown' })
    expect(await readBooking({ locale: 'vi' })).toEqual({ status: 'unavailable' })
    expect(await cancelBooking({ viewId: 'a', confirm: true })).toEqual({ status: 'unknown' })
  })

  it('không bao giờ coi phản hồi thiếu dữ liệu là thành công', async () => {
    for (const incomplete of [{ status: 'ok' }, { status: 'ok', viewId: 'a' }]) {
      fetchMock.mockImplementation(async () => Response.json(incomplete))
      expect(await readBooking({ locale: 'vi' })).toEqual({ status: 'unavailable' })
    }
    respond({ status: 'deleted' })
    expect(await cancelBooking({ viewId: 'a', confirm: true })).toEqual({ status: 'unknown' })
  })

  it('limited lấy số giây từ thân hoặc header', async () => {
    respond({ status: 'limited' }, { status: 429, headers: { 'Retry-After': '7' } })
    expect(await requestLink({ reference: 'x', email: 'y' })).toEqual({
      status: 'limited',
      retryAfterSeconds: 7,
    })
  })
})
