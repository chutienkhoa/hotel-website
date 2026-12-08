// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fixture, fixtureText } from '../../../e2e/support/pms-contract'
import {
  captureLogs,
  pointWebsiteAt,
  startMockWebsiteTarget,
} from '../../../e2e/support/pms-harness'
import type { MockPms } from '../../../e2e/support/mock-pms/server.mjs'
import { fallbackLang } from '../../features/localization/content'
import { resetServerConfigForTests } from '../config/server'
import {
  createQuote,
  getLegalContent,
  getManageBooking,
  getLocalizationReadiness,
  getRoomType,
  getSiteConfig,
  getWebsiteContent,
  listRoomTypes,
} from './index'

// WEB-I18N-01: hai hợp đồng nội dung đa ngôn ngữ cho cùng một hình dạng; cách ly theo ngôn ngữ; văn bản pháp lý.

let mock: MockPms

beforeAll(async () => {
  mock = await startMockWebsiteTarget()
})

beforeEach(() => {
  vi.restoreAllMocks()
  captureLogs()
  mock.reset()
  version('2')
})

afterAll(async () => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  await mock.close()
})

function version(value: '1' | '2') {
  vi.stubEnv('PMS_LOCALIZATION_VERSION', value)
  pointWebsiteAt(mock.origin)
  resetServerConfigForTests()
}

const queries = () => mock.requests.map((request) => request.query)

function body<T>(result: { ok: true; data: T } | { ok: false }): T {
  if (!result.ok) throw new Error('phải đọc được')
  return result.data
}

const json = (value: unknown) => ({
  kind: 'raw' as const,
  status: 200,
  headers: { 'Content-Type': 'application/json', ETag: '"v2"' },
  body: JSON.stringify(value),
})

describe('hợp đồng v2', () => {
  it('hỏi đúng locale của trang kèm localizationVersion=2', async () => {
    await getSiteConfig('ja')
    await getWebsiteContent('zh-CN')
    await listRoomTypes('ko')
    await getRoomType('deluxe-room', 'en')
    expect(queries()).toEqual([
      { locale: 'ja', localizationVersion: '2' },
      { locale: 'zh-CN', localizationVersion: '2', include: 'gallery' },
      { locale: 'ko', localizationVersion: '2' },
      { locale: 'en', localizationVersion: '2' },
    ])
  })

  it('mỗi locale có bản lưu riêng; lần đọc sau trong thời gian còn tươi không gọi PMS', async () => {
    const names = []
    for (const locale of ['ja', 'ko', 'en', 'vi', 'ja', 'ko', 'en', 'vi'] as const) {
      names.push(body(await listRoomTypes(locale)).roomTypes[0]?.name)
    }
    expect(mock.requests).toHaveLength(4)
    expect(names.slice(0, 4)).toEqual(names.slice(4))
    expect(names[0]).toMatch(/^\[ja\] /)
    expect(names[1]).toMatch(/^\[ko\] /)
    expect(new Set(names).size).toBeGreaterThanOrEqual(3)
  })

  it('đánh dấu lang theo fieldLocales; không đánh dấu chữ đúng ngôn ngữ trang', async () => {
    mock.enqueue('listRoomTypes', json(fixture('room-types.v2-ko')))
    const { localization } = body(await listRoomTypes('ko'))
    expect(fallbackLang(localization, 'roomTypes[0].name')).toBeUndefined()
    expect(fallbackLang(localization, 'roomTypes[1].name')).toBe('en')
    expect(fallbackLang(localization, 'roomTypes[0].coverImage.altText')).toBe('vi')
  })

  it('văn bản pháp lý: bản của trang thì không cảnh báo, bản vi thì mang lang', async () => {
    const config: { cancellationPolicy: object } = fixture('site-config.v2-ja')
    mock.enqueue('getSiteConfig', json(config))
    const original = body(await getSiteConfig('ja'))
    expect(fallbackLang(original.localization, 'cancellationPolicy.text')).toBe('vi')

    version('2')
    mock.enqueue(
      'getSiteConfig',
      json({
        ...config,
        cancellationPolicy: { ...config.cancellationPolicy, textLocale: 'ja' },
        localization: { locale: 'ja', fallbackFields: [], fieldLocales: {} },
      }),
    )
    const approved = body(await getSiteConfig('ja'))
    expect(fallbackLang(approved.localization, 'cancellationPolicy.text')).toBeUndefined()
  })

  it.each([
    ['thiếu textLocale', undefined],
    ['textLocale null', null],
    ['bản tiếng Anh cho trang tiếng Nhật', 'en'],
  ])('văn bản pháp lý %s thì coi như đọc lỗi, không hiện chữ', async (_, textLocale) => {
    const config: { cancellationPolicy: object } = fixture('site-config.v2-ja')
    mock.enqueue(
      'getSiteConfig',
      json({ ...config, cancellationPolicy: { ...config.cancellationPolicy, textLocale } }),
    )
    expect(await getSiteConfig('ja')).toMatchObject({
      ok: false,
      failure: { kind: 'invalid-response' },
    })
  })

  it('phản hồi của ngôn ngữ khác hoặc hình dạng cũ bị từ chối', async () => {
    mock.enqueue('getSiteConfig', json(fixture('site-config.v2-ja')))
    expect(await getSiteConfig('ko')).toMatchObject({ failure: { kind: 'invalid-response' } })
    mock.enqueue('getSiteConfig', json(fixture('site-config.localized-en')))
    version('2')
    expect(await getSiteConfig('en')).toMatchObject({ failure: { kind: 'invalid-response' } })
  })

  it('trang pháp lý đọc một lần bằng locale của trang', async () => {
    const result = body(await getLegalContent('ja'))
    expect(queries()).toEqual([{ locale: 'ja', localizationVersion: '2' }])
    expect(fallbackLang(result.localization, 'privacyText')).toBe('vi')
  })

  it('mức sẵn sàng đọc không kèm locale và được lưu', async () => {
    const first = body(await getLocalizationReadiness())
    await getLocalizationReadiness()
    expect(queries()).toEqual([{}])
    expect(first.locales.map((entry) => entry.locale)).toEqual(['vi', 'en', 'ja', 'zh-CN', 'ko'])
  })
})

describe('hợp đồng cũ', () => {
  beforeEach(() => version('1'))

  /** Bản `en` mang một bản dịch chính sách hủy chưa ai duyệt. */
  function translated() {
    const config: { cancellationPolicy: object } = fixture('site-config.localized-en')
    return json({
      ...config,
      cancellationPolicy: { ...config.cancellationPolicy, text: 'Unapproved translation' },
      localization: { locale: 'en', fallbackFields: [] },
    })
  }

  it('chỉ hỏi vi, en; không gửi localizationVersion; chính sách hủy lấy nguyên bản vi', async () => {
    mock.enqueue('getSiteConfig', translated())
    const config = body(await getSiteConfig('ja'))
    expect(queries()).toEqual([{ locale: 'en' }, { locale: 'vi' }])
    const original: { cancellationPolicy: { text: string } } = fixture('site-config.localized-vi')
    expect(config.cancellationPolicy?.text).toBe(original.cancellationPolicy.text)
    expect(fallbackLang(config.localization, 'cancellationPolicy.text')).toBe('vi')
    // Chữ thường của trang CJK đang là tiếng Anh.
    expect(fallbackLang(config.localization, 'tagline')).toBe('en')
  })

  it('trang tiếng Anh cũng không hiện bản dịch pháp lý chưa duyệt', async () => {
    const legal = body(await getLegalContent('en'))
    expect(queries()).toEqual([{ locale: 'vi' }])
    expect(fallbackLang(legal.localization, 'privacyText')).toBe('vi')
    expect(fallbackLang(legal.localization, 'termsText')).toBe('vi')
  })

  it('PMS đã đánh dấu chính sách là bản vi thì không đọc thêm', async () => {
    const config: { localization: object } = fixture('site-config.localized-en')
    mock.enqueue(
      'getSiteConfig',
      json({
        ...config,
        localization: { locale: 'en', fallbackFields: ['cancellationPolicy.text'] },
      }),
    )
    const result = body(await getSiteConfig('en'))
    expect(queries()).toEqual([{ locale: 'en' }])
    expect(fallbackLang(result.localization, 'cancellationPolicy.text')).toBe('vi')
  })

  it('đọc được bản dịch nhưng không đọc được nguyên bản vi thì cả lần đọc là lỗi', async () => {
    mock.enqueue('getSiteConfig', translated())
    mock.enqueue('getSiteConfig', { kind: 'fixture', fixture: 'error.internal-error' })
    expect(await getSiteConfig('en')).toMatchObject({ ok: false })
  })

  it('trang tiếng Việt một lời gọi, không đánh dấu gì', async () => {
    const config = body(await getSiteConfig('vi'))
    expect(queries()).toEqual([{ locale: 'vi' }])
    expect(fallbackLang(config.localization, 'cancellationPolicy.text')).toBeUndefined()
  })
})

describe('giao dịch theo ngôn ngữ của khách (M4)', () => {
  const SESSION = 'session-token-0000000000000000'
  const reply = (status: number, value: unknown) => ({
    kind: 'raw' as const,
    status,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(value),
  })

  function localizedQuote(textLocale: string, document: string | null = textLocale) {
    const value = JSON.parse(fixtureText('quote.ok.deposit-required'))
    value.quote.cancellationPolicy.textLocale = textLocale
    value.quote.deposit.textLocale = textLocale
    value.quote.documents = {
      contentVersion: 1,
      terms: { textLocale: document },
      privacy: { textLocale: document },
    }
    return value
  }

  it('báo giá gửi đúng locale của trang; PMS lưu ngôn ngữ đặt phòng từ đây', async () => {
    mock.enqueue('createQuote', reply(201, localizedQuote('ko')))
    expect((await createQuote(fixture('quote.request'), {}, 'ko')).ok).toBe(true)
    expect(JSON.parse(mock.requests[0]?.body ?? '')).toEqual({
      ...fixture('quote.request'),
      locale: 'ko',
      localizationVersion: 2,
    })
  })

  it('chấp nhận bản gốc vi và văn bản chưa công bố; từ chối ngôn ngữ thứ ba hoặc thiếu documents', async () => {
    mock.enqueue('createQuote', reply(201, localizedQuote('vi', null)))
    expect((await createQuote(fixture('quote.request'), {}, 'ko')).ok).toBe(true)
    for (const wrong of [localizedQuote('ja'), fixture('quote.ok')]) {
      mock.enqueue('createQuote', reply(201, wrong))
      expect(await createQuote(fixture('quote.request'), {}, 'ko')).toMatchObject({
        ok: false,
        failure: { kind: 'invalid-response' },
      })
    }
  })

  it('Manage Booking hỏi theo locale của trang và chỉ nhận locale đó hoặc vi', async () => {
    const detail = (textLocale: string | undefined) => {
      const value = JSON.parse(fixtureText('manage-detail.cancellable'))
      if (textLocale) value.booking.cancellation.policyTextLocale = textLocale
      return reply(200, value)
    }
    for (const [textLocale, ok] of [
      ['ko', true],
      ['vi', true],
      ['ja', false],
      [undefined, false],
    ] as const) {
      mock.enqueue('getManageBooking', detail(textLocale))
      expect((await getManageBooking(SESSION, {}, 'ko')).ok, String(textLocale)).toBe(ok)
    }
    expect(queries()[0]).toEqual({ locale: 'ko', localizationVersion: '2' })
  })

  it('hợp đồng cũ: báo giá và Manage Booking không gửi gì thêm', async () => {
    version('1')
    await createQuote(fixture('quote.request'), {}, 'ko')
    await getManageBooking(SESSION, {}, 'ko')
    expect(JSON.parse(mock.requests[0]?.body ?? '')).toEqual(fixture('quote.request'))
    expect(queries()[1]).toEqual({})
  })
})
