// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fixture, fixtureText } from '../../../../e2e/support/pms-contract'
import {
  captureLogs,
  pointWebsiteAt,
  shortenTimeouts,
  startMockWebsiteTarget,
} from '../../../../e2e/support/pms-harness'
import {
  MOCK_IMAGE_BYTES,
  MOCK_PREVIEW_TOKEN,
  type MockPms,
  type MockScenario,
} from '../../../../e2e/support/mock-pms/server.mjs'
import { disableContentCacheForTests } from '../etag-store'
import {
  createQuote,
  getManageBooking,
  getRoomType,
  getRoomTypeImage,
  getSiteConfig,
  getLegalContent,
  getWebsiteContent,
  getWebsiteContentPreview,
  listRoomTypes,
  PmsStreamError,
  searchAvailability,
} from '../index'

// TP-F2-60…64, nội dung công bố, preview và ảnh.

const IMAGE = {
  slug: 'deluxe-room',
  imageId: '6b1f0f8e-3c1a-4b57-9d2a-1f6a0c2b9e11',
  variant: 'detail' as const,
}

let mock: MockPms

beforeAll(async () => {
  mock = await startMockWebsiteTarget()
})

beforeEach(() => {
  vi.restoreAllMocks()
  captureLogs()
  mock.reset()
  pointWebsiteAt(mock.origin)
  // Các ca dưới đây kiểm hỏi lại có điều kiện, nên coi bản lưu luôn đã hết hạn và không có bản cũ khi 429.
  // Chính sách thật (60 giây, bản cũ có giới hạn) được kiểm ở `content-cache.test.ts`.
  disableContentCacheForTests()
})

afterAll(async () => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  await mock.close()
})

function jsonResponse(value: unknown, headers: Record<string, string> = {}): MockScenario {
  return {
    kind: 'raw',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(value),
  }
}

const conditionalHeader = (index: number) => mock.requests[index]?.headers['if-none-match']

const PUBLISHED = [
  ['getSiteConfig', () => getSiteConfig('vi'), 'site-config.localized-vi'],
  ['getWebsiteContent', () => getWebsiteContent('vi'), 'website-content.localized-vi.gallery'],
  ['listRoomTypes', () => listRoomTypes('vi'), 'room-types.localized-vi'],
  ['getRoomType', () => getRoomType('deluxe-room', 'vi'), 'room-type-detail.localized-vi'],
] as const

describe.each(PUBLISHED)('nội dung công bố: %s', (operation, read, name) => {
  // Danh sách loại phòng của hợp đồng cũ không có `fallbackFields`; adapter thêm mảng rỗng.
  const served = () => {
    const body: { localization: object } = fixture(name)
    return { ...body, localization: { fallbackFields: [], ...body.localization } }
  }

  it('TP-F2-60: lần hai gửi If-None-Match, 304 trả thân đã lưu', async () => {
    const first = await read()
    const second = await read()
    expect(conditionalHeader(0)).toBeUndefined()
    expect(first.ok && first.meta.etag).toBeTruthy()
    expect(conditionalHeader(1)).toBe(first.ok ? first.meta.etag : 'x')
    expect(second).toMatchObject({ ok: true, data: fixture(name), meta: { status: 304 } })
    expect(mock.requests).toHaveLength(2)
  })

  it('TP-F2-61: nội dung đổi thì trả thân mới và ETag mới', async () => {
    await read()
    mock.enqueue(operation, jsonResponse(fixture(name), { ETag: '"changed"' }))
    expect(await read()).toMatchObject({ ok: true, meta: { status: 200, etag: '"changed"' } })
    await read()
    expect(conditionalHeader(2)).toBe('"changed"')
  })

  it.each<[string, MockScenario, string]>([
    ['500', { kind: 'fixture', fixture: 'error.internal-error' }, 'pms-error'],
    ['429', { kind: 'fixture', fixture: 'error.rate-limited' }, 'pms-error'],
    ['đứt kết nối', { kind: 'disconnect' }, 'transport'],
    ['phản hồi sai schema', jsonResponse({ nonsense: true }), 'invalid-response'],
    [
      'proxy 502 HTML',
      { kind: 'raw', status: 502, headers: { 'Content-Type': 'text/html' }, body: '<html>' },
      'invalid-response',
    ],
  ])('TP-F2-62: PMS lỗi (%s) thì trả lỗi, không bao giờ trả bản cũ', async (_, scenario, kind) => {
    const first = await read()
    mock.enqueue(operation, scenario)
    const failed = await read()
    expect(failed).toMatchObject({ ok: false, failure: { kind } })
    expect(failed).not.toHaveProperty('data')
    // PMS sống lại và xác nhận chưa đổi: bản lưu được dùng lại.
    expect(await read()).toMatchObject({ ok: true, meta: { status: 304 } })
    expect(conditionalHeader(2)).toBe(first.ok ? first.meta.etag : 'x')
  })

  it('NOT_FOUND bỏ bản lưu', async () => {
    await read()
    mock.enqueue(operation, { kind: 'fixture', fixture: 'error.not-found' })
    expect(await read()).toMatchObject({ failure: { code: 'NOT_FOUND' } })
    await read()
    expect(conditionalHeader(2)).toBeUndefined()
  })

  it('200 không có ETag thì không lưu', async () => {
    mock.enqueue(operation, jsonResponse(fixture(name)))
    await read()
    await read()
    expect(conditionalHeader(1)).toBeUndefined()
  })

  it('TP-F2-64: 304 khi không có bản lưu ⇒ invalid-response', async () => {
    mock.enqueue(operation, { kind: 'raw', status: 304, headers: { ETag: '"ghost"' } })
    expect(await read()).toMatchObject({
      ok: false,
      failure: { kind: 'invalid-response', reason: 'status', status: 304 },
    })
  })

  it('người gọi sửa dữ liệu nhận được không làm hỏng bản lưu', async () => {
    const first = await read()
    if (!first.ok) throw new Error('phải đọc được')
    Object.assign(first.data, { injected: true })
    const second = await read()
    if (!second.ok) throw new Error('phải đọc được')
    expect(second.data).toEqual(served())
    Object.assign(second.data, { injected: true })
    const third = await read()
    expect(third.ok && third.data).toEqual(served())
  })
})

describe('bản lưu theo từng tài nguyên', () => {
  it('vi và en có request, ETag và bản lưu riêng: không bao giờ nhận thân của nhau', async () => {
    const vietnamese = await getWebsiteContent('vi')
    const english = await getWebsiteContent('en')
    expect(mock.requests.map((request) => request.query)).toEqual([
      { locale: 'vi', include: 'gallery' },
      { locale: 'en', include: 'gallery' },
    ])
    expect(conditionalHeader(1)).toBeUndefined()
    expect(vietnamese.ok && english.ok && vietnamese.meta.etag).not.toBe(
      english.ok && english.meta.etag,
    )
    const again = [await getWebsiteContent('en'), await getWebsiteContent('vi')]
    expect(conditionalHeader(2)).toBe(english.ok ? english.meta.etag : 'x')
    expect(conditionalHeader(3)).toBe(vietnamese.ok ? vietnamese.meta.etag : 'x')
    expect(again[0]).toMatchObject({
      meta: { status: 304 },
      data: fixture('website-content.localized-en.gallery'),
    })
    expect(again[1]).toMatchObject({
      meta: { status: 304 },
      data: fixture('website-content.localized-vi.gallery'),
    })
  })

  it('văn bản pháp lý: không include, bản lưu và ETag riêng với bản kèm thư viện (ADR 031)', async () => {
    const first = await getLegalContent('vi')
    await getWebsiteContent('vi')
    const again = await getLegalContent('vi')
    expect(mock.requests.map((request) => request.query)).toEqual([
      { locale: 'vi' },
      { locale: 'vi', include: 'gallery' },
      { locale: 'vi' },
    ])
    expect(conditionalHeader(1)).toBeUndefined()
    expect(conditionalHeader(2)).toBe(first.ok ? first.meta.etag : 'x')
    expect(again).toMatchObject({
      meta: { status: 304 },
      data: fixture('website-content.localized-vi'),
    })
  })

  it('PMS cũ bỏ qua locale và trả hình dạng cũ ⇒ phản hồi sai, không dùng nửa vời', async () => {
    mock.enqueue('getSiteConfig', jsonResponse(fixture('site-config.ok')))
    expect(await getSiteConfig('vi')).toMatchObject({
      failure: { kind: 'invalid-response', reason: 'schema' },
    })
  })

  it('304 luôn ứng với đúng ETag đã gửi dù lời gọi khác đổi bản lưu', async () => {
    await getSiteConfig('vi')
    mock.enqueue('getSiteConfig', { kind: 'delay', ms: 150 })
    const changed = fixture('site-config.localized-vi')
    changed.hotelName = 'Tên mới'
    mock.enqueue('getSiteConfig', jsonResponse(changed, { ETag: '"new"' }))
    const slow = getSiteConfig('vi')
    await vi.waitFor(() => expect(mock.requests).toHaveLength(2))
    // `bypassCache`: không dùng chung lời gọi đang chạy, nên hai lời gọi thật sự chạy song song.
    const fast = await getSiteConfig('vi', { bypassCache: true })
    expect(fast.ok && fast.data.hotelName).toBe('Tên mới')
    const old = await slow
    expect(old).toMatchObject({ ok: true, meta: { status: 304 } })
    expect(old.ok && old.data).toEqual(fixture('site-config.localized-vi'))
  })

  it('mỗi slug có bản lưu riêng', async () => {
    await getRoomType('deluxe-room', 'vi')
    await getRoomType('family-room', 'vi')
    expect(conditionalHeader(1)).toBeUndefined()
  })

  it('trả nguyên văn cả biến thể: booking tắt, không có chính sách hủy, nội dung thưa', async () => {
    for (const name of ['site-config.booking-disabled', 'site-config.no-cancellation-policy']) {
      const variant = { ...fixture(name), localization: { locale: 'vi', fallbackFields: [] } }
      mock.enqueue('getSiteConfig', jsonResponse(variant))
      const result = await getSiteConfig('vi')
      expect(result.ok && result.data, name).toEqual(variant)
    }
    mock.enqueue('getWebsiteContent', jsonResponse(fixture('website-content.localized-vi.sparse')))
    const content = await getWebsiteContent('vi')
    expect(content.ok && content.data).toEqual(fixture('website-content.localized-vi.sparse'))
  })
})

describe('TP-F2-63: không cache', () => {
  it('giao dịch, preview và ảnh không gửi If-None-Match tự động; mọi fetch là no-store', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    for (let round = 0; round < 2; round += 1) {
      await searchAvailability(fixture('availability-search.request'))
      await createQuote(fixture('quote.request'))
      await getManageBooking('session-token-0000000000000000')
      mock.enqueue(
        'getWebsiteContentPreview',
        jsonResponse(fixture('website-content.localized-preview'), { ETag: '"never-store"' }),
      )
      await getWebsiteContentPreview(MOCK_PREVIEW_TOKEN, 'vi')
      const image = await getRoomTypeImage(IMAGE)
      if (image.ok && image.data.status === 200) await image.data.body.cancel()
    }
    expect(mock.requests).toHaveLength(10)
    for (const request of mock.requests) {
      expect(request.headers, request.operation).not.toHaveProperty('if-none-match')
    }
    for (const [, init] of fetchSpy.mock.calls) expect(init?.cache).toBe('no-store')
  })
})

describe('preview', () => {
  it('trả kiểu bản nháp; token chỉ ở header', async () => {
    const result = await getWebsiteContentPreview(MOCK_PREVIEW_TOKEN, 'vi')
    expect(result.ok && result.data).toEqual(fixture('website-content.localized-preview'))
    expect(result.ok && result.data.preview).toBe(true)
    expect(mock.requests[0].url).not.toContain(MOCK_PREVIEW_TOKEN)
  })

  it('token sai ⇒ NOT_FOUND', async () => {
    expect(await getWebsiteContentPreview('wrong-token', 'vi')).toMatchObject({
      failure: { kind: 'pms-error', code: 'NOT_FOUND', category: 'not-found' },
    })
  })

  it('bản công bố bị trả ở route preview là phản hồi sai, không lẫn kiểu', async () => {
    mock.enqueue('getWebsiteContentPreview', jsonResponse(fixture('website-content.localized-vi')))
    expect(await getWebsiteContentPreview(MOCK_PREVIEW_TOKEN, 'vi')).toMatchObject({
      failure: { kind: 'invalid-response', reason: 'schema' },
    })
  })
})

describe('ảnh', () => {
  async function bytesOf(stream: ReadableStream<Uint8Array>) {
    return Buffer.from(await new Response(stream).arrayBuffer())
  }

  it('200: truyền nguyên byte WebP và ETag', async () => {
    const result = await getRoomTypeImage(IMAGE)
    if (!result.ok || result.data.status !== 200) throw new Error('phải là 200')
    expect(result.data.contentType).toBe('image/webp')
    expect(result.data.etag).toContain('detail')
    expect(await bytesOf(result.data.body)).toEqual(MOCK_IMAGE_BYTES)
  })

  it('304 khi ETag người gọi khớp', async () => {
    const first = await getRoomTypeImage(IMAGE)
    if (!first.ok || first.data.status !== 200) throw new Error('phải là 200')
    await first.data.body.cancel()
    const etag = first.data.etag
    const second = await getRoomTypeImage({ ...IMAGE, ifNoneMatch: etag })
    expect(second).toMatchObject({ ok: true, data: { status: 304, etag } })
    expect(conditionalHeader(1)).toBe(etag)
  })

  it('304 không do người gọi yêu cầu ⇒ invalid-response', async () => {
    mock.enqueue('getRoomTypeImage', { kind: 'raw', status: 304 })
    expect(await getRoomTypeImage(IMAGE)).toMatchObject({
      failure: { kind: 'invalid-response', reason: 'status' },
    })
  })

  it.each(['image/png', 'text/html', 'application/json'])(
    'content-type %s bị từ chối',
    async (contentType) => {
      mock.enqueue('getRoomTypeImage', {
        kind: 'raw',
        headers: { 'Content-Type': contentType },
        body: '{}',
      })
      expect(await getRoomTypeImage(IMAGE)).toMatchObject({
        failure: { kind: 'invalid-response', reason: 'content-type' },
      })
    },
  )

  it('404 và 400 đi qua phong bì lỗi', async () => {
    mock.enqueue('getRoomTypeImage', { kind: 'fixture', fixture: 'error.not-found' })
    expect(await getRoomTypeImage(IMAGE)).toMatchObject({ failure: { code: 'NOT_FOUND' } })
    mock.enqueue('getRoomTypeImage', { kind: 'fixture', fixture: 'error.invalid-input' })
    expect(await getRoomTypeImage(IMAGE)).toMatchObject({ failure: { code: 'INVALID_INPUT' } })
  })

  it('timeout phủ cả lúc đọc luồng', async () => {
    shortenTimeouts(150)
    mock.enqueue('getRoomTypeImage', {
      kind: 'stall-body',
      ms: 2_000,
      contentType: 'image/webp',
    })
    const result = await getRoomTypeImage(IMAGE)
    if (!result.ok || result.data.status !== 200) throw new Error('phải nhận được header')
    await expect(bytesOf(result.data.body)).rejects.toBeInstanceOf(PmsStreamError)
  })

  it('không cache byte: mỗi lần gọi là một request', async () => {
    for (let round = 0; round < 2; round += 1) {
      const result = await getRoomTypeImage(IMAGE)
      if (result.ok && result.data.status === 200) await result.data.body.cancel()
    }
    expect(mock.requests).toHaveLength(2)
  })
})

describe('timeout của lời đọc', () => {
  it('quá hạn ⇒ transport timeout; không trả bản lưu', async () => {
    await getSiteConfig('vi')
    shortenTimeouts(50)
    mock.enqueue('getSiteConfig', { kind: 'delay', ms: 400 })
    expect(await getSiteConfig('vi')).toEqual({
      ok: false,
      failure: { kind: 'transport', reason: 'timeout', sent: 'unknown' },
    })
  })

  it('người gọi hủy ⇒ aborted', async () => {
    const controller = new AbortController()
    mock.enqueue('listRoomTypes', { kind: 'delay', ms: 400 })
    const pending = listRoomTypes('vi', { signal: controller.signal })
    await vi.waitFor(() => expect(mock.requests).toHaveLength(1))
    controller.abort()
    expect(await pending).toMatchObject({ failure: { reason: 'aborted' } })
  })

  it('fixture manifest được dùng nguyên văn làm nội dung mock', () => {
    expect(JSON.parse(fixtureText('site-config.localized-vi'))).toEqual(
      fixture('site-config.localized-vi'),
    )
  })
})
