// @vitest-environment node
import { spawn } from 'node:child_process'
import { join } from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fixture, manifest } from '../../../e2e/support/pms-contract'
import { pointWebsiteAt, TEST_SERVICE_KEY } from '../../../e2e/support/pms-harness'
import { startMockPms, type MockPms } from '../../../e2e/support/mock-pms/server.mjs'
import { getRoomType, getRoomTypeImage, getSiteConfig, getWebsiteContent, listRoomTypes } from '.'

// TP-F2-85, 86: hành vi của chính mock server (gọi thẳng HTTP, không qua adapter).

let mock: MockPms

beforeAll(async () => {
  mock = await startMockPms({ serviceKey: TEST_SERVICE_KEY })
})

beforeEach(() => mock.reset())

afterAll(async () => {
  await mock.close()
})

const KEY = 'mock-idempotency-key-000001'

function post(path: string, body: unknown, headers: Record<string, string> = {}) {
  return fetch(`${mock.origin}/api/public/v1${path}`, {
    method: 'POST',
    headers: {
      'X-PMS-Service-Key': TEST_SERVICE_KEY,
      'Content-Type': 'application/json',
      ...headers,
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}

const submit = (body: unknown, headers: Record<string, string> = { 'Idempotency-Key': KEY }) =>
  post('/bookings', body, headers)

describe('TP-F2-85: mock kiểm đầu vào như hợp đồng', () => {
  it('thiếu hoặc sai khóa dịch vụ ⇒ 401', async () => {
    for (const key of ['', 'wrong']) {
      const response = await post('/quotes', fixture('quote.request'), { 'X-PMS-Service-Key': key })
      expect(response.status).toBe(401)
      expect(await response.json()).toEqual(fixture('error.unauthenticated'))
    }
  })

  it('submit thiếu Idempotency-Key ⇒ 400', async () => {
    expect((await submit(fixture('booking-submit.request'), {})).status).toBe(400)
  })

  it('body sai schema, JSON hỏng, sai content-type ⇒ 400', async () => {
    expect((await post('/quotes', { nonsense: true })).status).toBe(400)
    expect((await post('/quotes', '{')).status).toBe(400)
    const plain = await post('/quotes', fixture('quote.request'), { 'Content-Type': 'text/plain' })
    expect(plain.status).toBe(400)
  })

  it('cùng khóa khác body ⇒ 409 IDEMPOTENCY_KEY_REUSED', async () => {
    await submit(fixture('booking-submit.request'))
    const response = await submit({ ...fixture('booking-submit.request'), adults: 9 })
    expect(response.status).toBe(409)
    expect((await response.json()).error.code).toBe('IDEMPOTENCY_KEY_REUSED')
  })

  it('body quá 65 536 byte ⇒ 413; đường dẫn lạ ⇒ 404', async () => {
    expect((await post('/quotes', 'x'.repeat(65_537))).status).toBe(413)
    expect((await post('/nowhere', {})).status).toBe(404)
  })
})

describe('TP-F2-86: replay', () => {
  it('cùng status và thân, thêm header Idempotency-Replayed', async () => {
    const first = await submit(fixture('booking-submit.request'))
    const second = await submit(fixture('booking-submit.request'))
    expect(second.status).toBe(first.status)
    expect(await second.text()).toBe(await first.text())
    expect(first.headers.get('idempotency-replayed')).toBeNull()
    const replay = manifest().find((row) => row.scenario === 'REPLAY')
    expect(second.headers.get('idempotency-replayed')).toBe(
      replay?.responseHeaders?.['Idempotency-Replayed'],
    )
  })

  it('lỗi hạ tầng không được lưu', async () => {
    mock.enqueue('submitBooking', { kind: 'fixture', fixture: 'error.booking-unavailable' })
    expect((await submit(fixture('booking-submit.request'))).status).toBe(503)
    const retry = await submit(fixture('booking-submit.request'))
    expect(retry.status).toBe(201)
    expect(retry.headers.get('idempotency-replayed')).toBeNull()
  })
})

describe('endpoint điều khiển', () => {
  it('đặt kịch bản, đọc request, reset qua HTTP', async () => {
    const control = (path: string, body?: unknown) =>
      fetch(`${mock.origin}/__mock/${path}`, {
        method: body === undefined ? 'GET' : 'POST',
        body: body === undefined ? undefined : JSON.stringify(body),
      })
    await control('scenarios', {
      operation: 'createQuote',
      scenario: { kind: 'fixture', fixture: 'error.sold-out' },
    })
    expect((await post('/quotes', fixture('quote.request'))).status).toBe(409)
    expect(await (await control('requests')).json()).toHaveLength(1)
    await control('reset', {})
    expect(await (await control('requests')).json()).toHaveLength(0)
  })

  it('chạy độc lập bằng dòng lệnh (pnpm mock:pms) và chỉ nghe loopback', async () => {
    const script = join(process.cwd(), 'e2e', 'support', 'mock-pms', 'server.mjs')
    const child = spawn(process.execPath, [script], {
      env: {
        PATH: process.env.PATH ?? '',
        NODE_ENV: 'test',
        MOCK_PMS_SERVICE_KEY: TEST_SERVICE_KEY,
        MOCK_PMS_PORT: '0',
      },
    })
    try {
      const origin = await new Promise<string>((resolve, reject) => {
        child.stdout.on('data', (chunk) => {
          const match = /http:\/\/127\.0\.0\.1:\d+/.exec(String(chunk))
          if (match) resolve(match[0])
        })
        child.on('exit', (code) => reject(new Error(`mock thoát mã ${code}`)))
      })
      const response = await fetch(`${origin}/api/public/v1/site-config`, {
        headers: { 'X-PMS-Service-Key': TEST_SERVICE_KEY },
      })
      expect(await response.json()).toEqual(fixture('site-config.ok'))
    } finally {
      child.kill('SIGKILL')
    }
  })
})

describe('dữ liệu trình diễn (FE-04): đúng schema canonical qua adapter thật', () => {
  it('site-config, nội dung, loại phòng, chi tiết và ảnh đều hợp lệ', async () => {
    const demo = await startMockPms({ serviceKey: TEST_SERVICE_KEY, demo: true })
    try {
      pointWebsiteAt(demo.origin)
      vi.spyOn(console, 'info').mockImplementation(() => {})
      for (const locale of ['vi', 'en'] as const) {
        expect(await getSiteConfig(locale)).toMatchObject({ ok: true })
        expect(await getWebsiteContent(locale)).toMatchObject({ ok: true })
        expect(await listRoomTypes(locale)).toMatchObject({ ok: true })
        expect(await getRoomType('single-room', locale)).toMatchObject({ ok: true })
      }
      const list = await listRoomTypes('en')
      if (!list.ok) throw new Error('danh sách trình diễn không hợp lệ')
      expect(list.data.roomTypes.map((room) => room.name)).toEqual([
        'Single Room',
        'Double Room',
        'Family Room',
      ])
      for (const room of list.data.roomTypes) {
        expect(await getRoomType(room.slug, 'vi')).toMatchObject({ ok: true })
        const imageId = room.coverImage?.imageId ?? ''
        const image = await getRoomTypeImage({ slug: room.slug, imageId, variant: 'card' })
        if (!image.ok || image.data.status !== 200) throw new Error('thiếu ảnh trình diễn')
        const bytes = Buffer.from(await new Response(image.data.body).arrayBuffer())
        expect(bytes.subarray(8, 12).toString()).toBe('WEBP')
        expect(bytes.length).toBeGreaterThan(1000)
      }
      expect(await getRoomType('khong-co', 'vi')).toMatchObject({ failure: { code: 'NOT_FOUND' } })
    } finally {
      await demo.close()
      vi.restoreAllMocks()
    }
  })
})
