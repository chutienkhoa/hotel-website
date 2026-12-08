// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  captureLogs,
  pointWebsiteAt,
  startMockWebsiteTarget,
  TEST_SERVICE_KEY,
} from '../../../e2e/support/pms-harness'
import { MOCK_IMAGE_BYTES, type MockPms } from '../../../e2e/support/mock-pms/server.mjs'
import { serveRoomImage } from './image-proxy'
import { resetServerConfigForTests } from '@/lib/config/server'
import { roomImageUrl } from './image-url'

// Route ảnh qua ADAPTER THẬT tới mock PMS (hợp đồng PMS 3.2).
const IMAGE_ID = 'a1b2c3d4-0000-4000-8000-000000000001'
const params = { slug: 'deluxe-double', imageId: IMAGE_ID }
const IMMUTABLE = 'public, max-age=31536000, immutable'

let mock: MockPms

beforeAll(async () => {
  mock = await startMockWebsiteTarget()
})
beforeEach(() => {
  mock.reset()
  pointWebsiteAt(mock.origin)
  captureLogs()
})
afterAll(async () => {
  await mock.close()
})

const get = (
  query = '?v=2',
  init: RequestInit = {},
  target: { slug: string; imageId: string } = params,
) =>
  serveRoomImage(new Request(`https://website.invalid/media/room-types/x/y${query}`, init), target)

describe('roomImageUrl', () => {
  it('URL tương đối mang contentVersion; biến thể mặc định không ghi', () => {
    const image = { imageId: IMAGE_ID, contentVersion: 7 }
    expect(roomImageUrl('deluxe-double', image)).toBe(
      `/media/room-types/deluxe-double/${IMAGE_ID}?v=7`,
    )
    expect(roomImageUrl('deluxe-double', image, 'hero')).toBe(
      `/media/room-types/deluxe-double/${IMAGE_ID}?v=7&variant=hero`,
    )
  })
})

describe('serveRoomImage', () => {
  it('200: byte WebP, cache bất biến, ETag, không lộ khóa dịch vụ', async () => {
    const response = await get()
    expect(response.status).toBe(200)
    expect(Buffer.from(await response.arrayBuffer())).toEqual(MOCK_IMAGE_BYTES)
    expect(response.headers.get('content-type')).toBe('image/webp')
    expect(response.headers.get('cache-control')).toBe(IMMUTABLE)
    expect(response.headers.get('x-content-type-options')).toBe('nosniff')
    expect(response.headers.get('etag')).toBeTruthy()
    expect(JSON.stringify([...response.headers])).not.toContain(TEST_SERVICE_KEY)
    expect(mock.requests).toHaveLength(1)
    expect(mock.requests[0]).toMatchObject({
      operation: 'getRoomTypeImage',
      query: { variant: 'card' },
    })
  })

  it('biến thể được chuyển tới PMS; `v` không đi tới PMS', async () => {
    await (await get('?v=2&variant=detail')).arrayBuffer()
    expect(mock.requests[0]?.query).toEqual({ variant: 'detail' })
  })

  it('If-None-Match khớp ⇒ 304 giữ header cache', async () => {
    const first = await get()
    await first.arrayBuffer()
    const etag = first.headers.get('etag') ?? ''
    const response = await get('?v=2', { headers: { 'If-None-Match': etag } })
    expect(response.status).toBe(304)
    expect(response.headers.get('cache-control')).toBe(IMMUTABLE)
    expect(response.headers.get('etag')).toBe(etag)
    expect(await response.text()).toBe('')
  })

  it('If-None-Match lạ thì bỏ qua và trả đủ ảnh', async () => {
    const response = await get('?v=2', { headers: { 'If-None-Match': '"a", "b"' } })
    expect(response.status).toBe(200)
    await response.arrayBuffer()
    expect(mock.requests[0]?.headers['if-none-match']).toBeUndefined()
  })

  it('HEAD: header như GET, không thân', async () => {
    const response = await get('?v=2', { method: 'HEAD' })
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('image/webp')
    expect(response.body).toBeNull()
  })

  it.each([
    '',
    '?v=0',
    '?v=-1',
    '?v=1.5',
    '?v=abc',
    '?v=2&variant=original',
    '?v=2&width=9000',
    '?v=2&v=3',
    '?variant=card',
  ])('tham số sai "%s" ⇒ 404 no-store, không gọi PMS', async (query) => {
    const response = await get(query)
    expect(response.status).toBe(404)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(mock.requests).toHaveLength(0)
  })

  it.each([
    { slug: '..', imageId: IMAGE_ID },
    { slug: 'Deluxe', imageId: IMAGE_ID },
    { slug: 'deluxe-double', imageId: '1' },
    { slug: 'deluxe-double', imageId: '../x' },
  ])('đường dẫn sai %o ⇒ 404, không gọi PMS', async (target) => {
    expect((await get('?v=2', {}, target)).status).toBe(404)
    expect(mock.requests).toHaveLength(0)
  })

  it.each([
    ['error.not-found', 404, null],
    ['error.rate-limited', 503, '2'],
    ['error.internal-error', 502, null],
    ['error.unauthenticated', 502, null],
  ])('PMS trả %s ⇒ %i no-store, thân rỗng', async (fixture, status, retryAfter) => {
    mock.enqueue('getRoomTypeImage', { kind: 'fixture', fixture })
    const response = await get()
    expect(response.status).toBe(status)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(response.headers.get('retry-after')).toBe(retryAfter)
    expect(await response.text()).toBe('')
  })

  it('PMS ngắt kết nối hoặc trả sai kiểu nội dung ⇒ 502', async () => {
    mock.enqueue('getRoomTypeImage', { kind: 'disconnect' })
    expect((await get()).status).toBe(502)
    mock.enqueue('getRoomTypeImage', {
      kind: 'raw',
      headers: { 'Content-Type': 'text/html' },
      body: '<p>x</p>',
    })
    expect((await get()).status).toBe(502)
  })

  it('PMS đứt giữa luồng: đọc thân thất bại, không thành ảnh cụt "hợp lệ"', async () => {
    mock.enqueue('getRoomTypeImage', { kind: 'truncate', contentType: 'image/webp' })
    const response = await get()
    expect(response.status).toBe(200)
    await expect(response.arrayBuffer()).rejects.toThrow()
  })

  it('sau proxy: yêu cầu ảnh trực tiếp mang địa chỉ khách; bộ tối ưu ảnh (không header) thì không, và không cảnh báo', async () => {
    vi.stubEnv('TRUSTED_CLIENT_IP_HEADER', 'x-client-ip')
    resetServerConfigForTests()
    const logs = captureLogs()
    const direct = await get('?v=2', {
      headers: { 'x-client-ip': '2001:db8::9', 'x-forwarded-for': '198.51.100.1' },
    })
    await direct.arrayBuffer()
    const optimized = await get('?v=3', { headers: { 'x-forwarded-for': '172.18.0.2' } })
    await optimized.arrayBuffer()
    expect(mock.requests.map((item) => item.headers['x-forwarded-for'])).toEqual([
      '2001:db8::9',
      undefined,
    ])
    expect(optimized.headers.get('cache-control')).toBe(IMMUTABLE)
    const text = logs.map((line) => line.text).join('\n')
    expect(text).not.toContain('client_ip_unavailable')
    expect(text).not.toContain('2001:db8')
  })

  it('trình duyệt đã hủy ⇒ không gửi tới PMS', async () => {
    const controller = new AbortController()
    controller.abort()
    expect((await get('?v=2', { signal: controller.signal })).status).toBe(502)
    expect(mock.requests).toHaveLength(0)
  })
})
