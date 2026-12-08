// @vitest-environment node
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fixture } from '../../../e2e/support/pms-contract'
import {
  captureLogs,
  pointWebsiteAt,
  startMockWebsiteTarget,
  type CapturedLog,
} from '../../../e2e/support/pms-harness'
import type { MockPms, MockScenario } from '../../../e2e/support/mock-pms/server.mjs'
import { resetServerConfigForTests } from '@/lib/config/server'
import { effectiveContentCachePolicy } from './etag-store'
import {
  createQuote,
  getLegalContent,
  getRoomType,
  getSiteConfig,
  getWebsiteContent,
  listRoomTypes,
  searchAvailability,
} from './index'

// STG-WEB-BUG-03: bộ nhớ nội dung công bố (60 giây), gộp lời gọi đồng thời, xử lý 429 và bản cũ có giới hạn.
// Dùng chính sách THẬT; chỉ đồng hồ (`Date`) được giả lập. Mock trả `Retry-After: 2` cho `error.rate-limited`.

const FRESH = 60_000
const START = Date.parse('2026-12-02T00:00:00Z')

let mock: MockPms
let logs: CapturedLog[]

beforeAll(async () => {
  mock = await startMockWebsiteTarget()
})

beforeEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  logs = captureLogs()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(START)
  mock.reset()
  pointWebsiteAt(mock.origin)
})

afterEach(() => {
  vi.useRealTimers()
})

afterAll(async () => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  await mock.close()
})

const later = (ms: number) => vi.setSystemTime(Date.now() + ms)
const calls = (operation?: string) =>
  mock.requests.filter((request) => operation === undefined || request.operation === operation)
const rateLimited: MockScenario = { kind: 'fixture', fixture: 'error.rate-limited' }
const jsonOk = (value: unknown, etag: string): MockScenario => ({
  kind: 'raw',
  headers: { 'Content-Type': 'application/json', ETag: etag },
  body: JSON.stringify(value),
})
const hotelName = (result: Awaited<ReturnType<typeof getSiteConfig>>) =>
  result.ok ? result.data.hotelName : undefined

describe('chính sách thật', () => {
  it('còn tươi 60 giây, bản cũ chỉ khi PMS giới hạn tần suất, tối đa 5 phút sau đó', () => {
    expect(effectiveContentCachePolicy()).toEqual({
      freshMs: 60_000,
      staleOnRateLimitMs: 300_000,
      defaultBackoffMs: 60_000,
      maxBackoffMs: 300_000,
    })
  })
})

describe('cấu hình PMS_CONTENT_CACHE_TTL_SECONDS', () => {
  it('đổi thời gian còn tươi theo cấu hình', async () => {
    vi.stubEnv('PMS_CONTENT_CACHE_TTL_SECONDS', '120')
    resetServerConfigForTests()
    await getSiteConfig('vi')
    later(119_000)
    await getSiteConfig('vi')
    expect(calls('getSiteConfig')).toHaveLength(1)
    later(1_000)
    await getSiteConfig('vi')
    expect(calls('getSiteConfig')).toHaveLength(2)
  })

  it('0 tắt hoàn toàn: mỗi lần đọc hỏi PMS, 429 không có bản cũ, không chờ', async () => {
    vi.stubEnv('PMS_CONTENT_CACHE_TTL_SECONDS', '0')
    resetServerConfigForTests()
    expect(effectiveContentCachePolicy()).toEqual({
      freshMs: 0,
      staleOnRateLimitMs: 0,
      defaultBackoffMs: 0,
      maxBackoffMs: 0,
    })
    await getSiteConfig('vi')
    await getSiteConfig('vi')
    expect(calls('getSiteConfig')).toHaveLength(2)
    mock.enqueue('getSiteConfig', rateLimited)
    expect(await getSiteConfig('vi')).toMatchObject({
      ok: false,
      failure: { code: 'RATE_LIMITED' },
    })
    expect(await getSiteConfig('vi')).toMatchObject({ ok: true })
    expect(calls('getSiteConfig')).toHaveLength(4)
  })
})

describe('TTL 60 giây', () => {
  it.each([
    ['getSiteConfig', () => getSiteConfig('vi')],
    ['getWebsiteContent', () => getWebsiteContent('vi')],
    ['listRoomTypes', () => listRoomTypes('vi')],
    ['getRoomType', () => getRoomType('deluxe-room', 'vi')],
  ] as const)(
    '%s: trong 60 giây không gọi PMS, hết hạn thì hỏi lại có điều kiện',
    async (name, read) => {
      const first = await read()
      later(FRESH - 1)
      const again = await read()
      expect(calls(name)).toHaveLength(1)
      expect(again).toEqual(first)

      later(1)
      const revalidated = await read()
      expect(calls(name)).toHaveLength(2)
      expect(calls(name)[1]?.headers['if-none-match']).toBe(first.ok ? first.meta.etag : 'x')
      expect(revalidated).toMatchObject({
        ok: true,
        data: first.ok ? first.data : 'x',
        meta: { status: 304 },
      })

      // 304 gia hạn thêm 60 giây tính từ lúc PMS xác nhận.
      later(FRESH - 1)
      await read()
      expect(calls(name)).toHaveLength(2)
    },
  )

  it('PMS đổi nội dung: khách thấy bản mới sau khi hết hạn, không trước đó', async () => {
    expect(hotelName(await getSiteConfig('vi'))).toBe(fixture('site-config.localized-vi').hotelName)
    const changed = fixture('site-config.localized-vi')
    changed.hotelName = 'Tên mới'
    mock.enqueue('getSiteConfig', jsonOk(changed, '"v2"'))

    later(FRESH - 1)
    expect(hotelName(await getSiteConfig('vi'))).toBe(fixture('site-config.localized-vi').hotelName)
    expect(calls('getSiteConfig')).toHaveLength(1)

    later(1)
    expect(hotelName(await getSiteConfig('vi'))).toBe('Tên mới')
    later(FRESH - 1)
    expect(hotelName(await getSiteConfig('vi'))).toBe('Tên mới')
    expect(calls('getSiteConfig')).toHaveLength(2)
  })

  it('NOT_FOUND bỏ bản lưu: không trả bản cũ của nội dung đã gỡ', async () => {
    await getRoomType('deluxe-room', 'vi')
    later(FRESH)
    mock.enqueue('getRoomType', { kind: 'fixture', fixture: 'error.not-found' })
    expect(await getRoomType('deluxe-room', 'vi')).toMatchObject({ failure: { code: 'NOT_FOUND' } })
    expect(await getRoomType('deluxe-room', 'vi')).toMatchObject({ ok: true })
    expect(calls('getRoomType')[2]?.headers['if-none-match']).toBeUndefined()
  })

  it('người gọi sửa dữ liệu nhận được không làm hỏng bản lưu còn tươi', async () => {
    const first = await listRoomTypes('vi')
    if (!first.ok) throw new Error('phải đọc được')
    Object.assign(first.data, { injected: true })
    const second = await listRoomTypes('vi')
    const stored: object = fixture('room-types.localized-vi')
    expect(second.ok && second.data).toEqual({
      ...stored,
      localization: { locale: 'vi', fallbackFields: [] },
    })
  })
})

describe('khóa bộ nhớ theo ngôn ngữ và tham số', () => {
  it('vi và en có bản lưu riêng: không nhận thân của nhau, mỗi bên một lời gọi trong 60 giây', async () => {
    const english = fixture('site-config.localized-vi')
    english.hotelName = 'English name'
    mock.enqueue('getSiteConfig', jsonOk(fixture('site-config.localized-vi'), '"vi"'))
    mock.enqueue('getSiteConfig', jsonOk(english, '"en"'))
    expect(hotelName(await getSiteConfig('vi'))).toBe(fixture('site-config.localized-vi').hotelName)
    expect(hotelName(await getSiteConfig('en'))).toBe('English name')
    for (let i = 0; i < 3; i++) {
      later(10_000)
      expect(hotelName(await getSiteConfig('vi'))).toBe(
        fixture('site-config.localized-vi').hotelName,
      )
      expect(hotelName(await getSiteConfig('en'))).toBe('English name')
    }
    expect(calls('getSiteConfig').map((request) => request.query.locale)).toEqual(['vi', 'en'])
  })

  it('mỗi slug và mỗi tham số include có bản lưu riêng', async () => {
    await getRoomType('deluxe-room', 'vi')
    await getRoomType('family-room', 'vi')
    await getWebsiteContent('vi')
    await getLegalContent('vi')
    expect(calls()).toHaveLength(4)
    await getRoomType('deluxe-room', 'vi')
    await getRoomType('family-room', 'vi')
    await getWebsiteContent('vi')
    await getLegalContent('vi')
    expect(calls()).toHaveLength(4)
  })
})

describe('gộp lời gọi đồng thời', () => {
  it('nhiều request cùng cần một tài nguyên chỉ tạo một lời gọi tới PMS', async () => {
    mock.enqueue('getSiteConfig', { kind: 'delay', ms: 120 })
    const results = await Promise.all(Array.from({ length: 8 }, () => getSiteConfig('vi')))
    expect(calls('getSiteConfig')).toHaveLength(1)
    expect(results.every((result) => result.ok)).toBe(true)
    // Mỗi người nhận bản sao riêng.
    const [a, b] = results
    if (!a?.ok || !b?.ok) throw new Error('phải đọc được')
    Object.assign(a.data, { injected: true })
    expect(b.data).not.toHaveProperty('injected')
  })

  it('tài nguyên khác nhau không bị gộp', async () => {
    await Promise.all([
      getSiteConfig('vi'),
      getSiteConfig('en'),
      listRoomTypes('vi'),
      getRoomType('deluxe-room', 'vi'),
    ])
    expect(calls()).toHaveLength(4)
  })

  it('hết hạn: nhiều request cùng lúc chỉ hỏi lại một lần', async () => {
    await getSiteConfig('vi')
    later(FRESH)
    mock.enqueue('getSiteConfig', { kind: 'delay', ms: 120 })
    await Promise.all(Array.from({ length: 6 }, () => getSiteConfig('vi')))
    expect(calls('getSiteConfig')).toHaveLength(2)
  })

  it('lời gọi bỏ qua bộ nhớ không dùng chung lời gọi của người khác', async () => {
    mock.enqueue('getSiteConfig', { kind: 'delay', ms: 100 })
    await Promise.all([getSiteConfig('vi'), getSiteConfig('vi', { bypassCache: true })])
    expect(calls('getSiteConfig')).toHaveLength(2)
  })
})

describe('HTTP 429', () => {
  it('có bản lưu: trả bản cũ, không hỏi lại trong thời gian PMS yêu cầu chờ, rồi thử lại một lần', async () => {
    const first = await getSiteConfig('vi')
    later(FRESH)
    mock.enqueue('getSiteConfig', rateLimited)

    const limited = await getSiteConfig('vi')
    expect(limited).toMatchObject({ ok: true, data: first.ok ? first.data : 'x' })
    expect(calls('getSiteConfig')).toHaveLength(2)
    expect(logs.filter((log) => log.text.includes('pms_content_stale_served'))).toHaveLength(1)

    // Retry-After: 2 giây: trong lúc chờ không gọi PMS.
    for (let i = 0; i < 5; i++) {
      later(300)
      expect(await getSiteConfig('vi')).toMatchObject({ ok: true })
    }
    expect(calls('getSiteConfig')).toHaveLength(2)

    later(1_000)
    expect(await getSiteConfig('vi')).toMatchObject({ ok: true, meta: { status: 304 } })
    expect(calls('getSiteConfig')).toHaveLength(3)
  })

  it('bản cũ có giới hạn: quá 5 phút sau khi hết hạn thì trả lỗi, không trả bản quá cũ', async () => {
    await getSiteConfig('vi')
    later(FRESH + effectiveContentCachePolicy().staleOnRateLimitMs)
    mock.enqueue('getSiteConfig', rateLimited)
    expect(await getSiteConfig('vi')).toMatchObject({
      ok: false,
      failure: { kind: 'pms-error', code: 'RATE_LIMITED', retryAfterSeconds: 2 },
    })
  })

  it('không có bản lưu: trả lỗi 429, rồi không gọi lại PMS trong thời gian chờ', async () => {
    mock.enqueue('getSiteConfig', rateLimited)
    const limited = await getSiteConfig('vi')
    expect(limited).toMatchObject({ ok: false, failure: { code: 'RATE_LIMITED' } })
    for (let i = 0; i < 4; i++) {
      later(400)
      expect(await getSiteConfig('vi')).toMatchObject({
        ok: false,
        failure: { code: 'RATE_LIMITED' },
      })
    }
    expect(calls('getSiteConfig')).toHaveLength(1)

    later(1_000)
    expect(await getSiteConfig('vi')).toMatchObject({ ok: true })
    expect(calls('getSiteConfig')).toHaveLength(2)
  })

  it('không có Retry-After: chờ 60 giây mặc định', async () => {
    mock.enqueue('getSiteConfig', {
      kind: 'fixture',
      fixture: 'error.rate-limited',
      headers: { 'Retry-After': '' },
    })
    await getSiteConfig('vi')
    mock.reset()
    later(effectiveContentCachePolicy().defaultBackoffMs - 1)
    expect(await getSiteConfig('vi')).toMatchObject({ ok: false })
    expect(calls()).toHaveLength(0)
    later(1)
    expect(await getSiteConfig('vi')).toMatchObject({ ok: true })
    expect(calls()).toHaveLength(1)
  })

  it('chờ theo từng khách: khách khác không bị chặn vì 429 của một khách', async () => {
    mock.enqueue('getSiteConfig', rateLimited)
    expect(await getSiteConfig('vi', { clientIp: '203.0.113.1' })).toMatchObject({ ok: false })
    expect(await getSiteConfig('vi', { clientIp: '203.0.113.2' })).toMatchObject({ ok: true })
    expect(calls('getSiteConfig')).toHaveLength(2)
    expect(await getSiteConfig('vi', { clientIp: '203.0.113.1' })).toMatchObject({ ok: true })
    // Khách 1 vẫn đang chờ nhưng bản lưu còn tươi nhờ lời gọi của khách 2.
    expect(calls('getSiteConfig')).toHaveLength(2)
  })

  it('lỗi khác (500, mất kết nối) vẫn trả lỗi, không trả bản cũ', async () => {
    await getSiteConfig('vi')
    later(FRESH)
    mock.enqueue('getSiteConfig', { kind: 'fixture', fixture: 'error.internal-error' })
    expect(await getSiteConfig('vi')).toMatchObject({ ok: false, failure: { kind: 'pms-error' } })
    mock.enqueue('getSiteConfig', { kind: 'disconnect' })
    expect(await getSiteConfig('vi')).toMatchObject({ ok: false, failure: { kind: 'transport' } })
  })

  it('bypassCache (báo giá): luôn hỏi PMS, không bao giờ trả bản cũ', async () => {
    await getSiteConfig('vi')
    mock.enqueue('getSiteConfig', rateLimited)
    expect(await getSiteConfig('vi', { bypassCache: true })).toMatchObject({
      ok: false,
      failure: { code: 'RATE_LIMITED' },
    })
    // Trong lúc chờ vẫn không có bản cũ cho lời gọi bypass; lời gọi thường vẫn dùng bản còn tươi.
    expect(await getSiteConfig('vi', { bypassCache: true })).toMatchObject({ ok: false })
    expect(await getSiteConfig('vi')).toMatchObject({ ok: true })
    expect(calls('getSiteConfig')).toHaveLength(2)
  })

  it('log bản cũ không chứa dữ liệu của khách', async () => {
    await getSiteConfig('vi', { clientIp: '203.0.113.9' })
    later(FRESH)
    mock.enqueue('getSiteConfig', rateLimited)
    await getSiteConfig('vi', { clientIp: '203.0.113.9' })
    const line = logs.find((log) => log.text.includes('pms_content_stale_served'))?.text ?? ''
    expect(line).toBe('{"event":"pms_content_stale_served","resource":"getSiteConfig:vi:"}')
    expect(logs.some((log) => log.text.includes('203.0.113.9'))).toBe(false)
  })
})

describe('giao dịch không đi qua bộ nhớ', () => {
  it('tìm phòng và báo giá: mỗi lần gọi là một request tới PMS, kể cả khi 429', async () => {
    await searchAvailability(fixture('availability-search.request'))
    await searchAvailability(fixture('availability-search.request'))
    await createQuote(fixture('quote.request'))
    await createQuote(fixture('quote.request'))
    expect(calls('searchAvailability')).toHaveLength(2)
    expect(calls('createQuote')).toHaveLength(2)

    mock.enqueue('searchAvailability', rateLimited)
    expect(await searchAvailability(fixture('availability-search.request'))).toMatchObject({
      ok: false,
      failure: { code: 'RATE_LIMITED' },
    })
    // Không có thời gian chờ nào được ghi nhớ cho giao dịch: lần sau vẫn tới PMS.
    expect(await searchAvailability(fixture('availability-search.request'))).toMatchObject({
      ok: true,
    })
    expect(calls('searchAvailability')).toHaveLength(4)
  })
})
