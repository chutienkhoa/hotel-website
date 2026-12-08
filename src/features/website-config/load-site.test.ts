import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { SiteConfigLocalized } from '@/lib/pms'
import { loadSite, toSiteView } from './load-site'

const { getSiteConfig, connection } = vi.hoisted(() => ({
  getSiteConfig: vi.fn(),
  connection: vi.fn(),
}))
vi.mock('@/lib/pms', () => ({ getSiteConfig }))
vi.mock('next/server', () => ({ connection }))
// Địa chỉ khách của request đang dựng trang: loader phải đưa nó vào mọi lời gọi PMS (AC-F6-21).
const CONTEXT = vi.hoisted(() => ({ clientIp: '203.0.113.7' }))
vi.mock('@/lib/request/pms-context', () => ({ pagePmsContext: async () => CONTEXT }))

const fixture: SiteConfigLocalized = JSON.parse(
  readFileSync(
    join(
      process.cwd(),
      'docs/development/contracts/public-api-v1/fixtures/site-config.localized-vi.json',
    ),
    'utf8',
  ),
)

describe('toSiteView', () => {
  it('chỉ giữ trường giao diện cần', () => {
    expect(toSiteView(fixture)).toEqual({
      hotelName: 'Sunrise Boutique Hotel',
      tagline: 'Nghỉ dưỡng gần biển',
      templateCode: 'modern-tropical',
      bookingEnabled: true,
      bookingMode: 'INSTANT',
      contact: {
        phone: '+842838000000',
        email: 'hello@example.com',
        address: '1 Đường Biển, Nha Trang',
      },
      cancellationText: fixture.cancellationPolicy?.text,
    })
  })

  it('chính sách hủy: chỉ văn bản; chưa công bố thì vắng; bản gốc mang lang="vi"', () => {
    expect(toSiteView({ ...fixture, cancellationPolicy: null })?.cancellationText).toBeUndefined()
    const english = toSiteView({
      ...fixture,
      localization: { locale: 'en', fallbackFields: ['cancellationPolicy.text'] },
    })
    expect(english?.cancellationTextLang).toBe('vi')
  })

  it('chuỗi rỗng hoặc chỉ khoảng trắng thành vắng', () => {
    const view = toSiteView({
      ...fixture,
      tagline: '  ',
      contact: { phone: '', email: ' ', address: '' },
    })
    expect(view?.tagline).toBeUndefined()
    expect(view?.contact).toEqual({ phone: undefined, email: undefined, address: undefined })
  })

  it('khẩu hiệu thiếu bản dịch mang lang="vi" ở trang tiếng Anh', () => {
    const english = toSiteView({
      ...fixture,
      localization: { locale: 'en', fallbackFields: ['tagline'] },
    })
    expect(english?.taglineLang).toBe('vi')
    expect(toSiteView(fixture)?.taglineLang).toBeUndefined()
  })

  it('thiếu tên khách sạn là dữ liệu thiết yếu sai', () => {
    expect(toSiteView({ ...fixture, hotelName: '   ' })).toBeUndefined()
  })
})

describe('loadSite', () => {
  beforeEach(() => {
    getSiteConfig.mockReset()
    connection.mockReset()
  })

  it('chờ request trước rồi mới gọi PMS (build không gọi PMS)', async () => {
    const order: string[] = []
    connection.mockImplementation(async () => void order.push('connection'))
    getSiteConfig.mockImplementation(async () => {
      order.push('pms')
      return { ok: true, data: fixture }
    })
    await expect(loadSite('en')).resolves.toMatchObject({ kind: 'ready' })
    expect(getSiteConfig).toHaveBeenCalledWith('en', CONTEXT)
    expect(order).toEqual(['connection', 'pms'])
  })

  it('PMS thất bại ⇒ tạm gián đoạn, không mang chi tiết lỗi ra ngoài', async () => {
    getSiteConfig.mockResolvedValue({
      ok: false,
      failure: { kind: 'transport', reason: 'timeout', sent: 'unknown' },
    })
    await expect(loadSite('vi')).resolves.toEqual({ kind: 'unavailable' })
  })

  it.each(['ja', 'zh-CN', 'ko'] as const)(
    '%s: hỏi adapter bằng locale của trang và giữ lang adapter đã đánh dấu',
    async (locale) => {
      getSiteConfig.mockResolvedValue({
        ok: true,
        data: {
          ...fixture,
          localization: {
            locale,
            fallbackFields: [],
            fieldLocales: { 'cancellationPolicy.text': 'vi', tagline: 'en' },
          },
        },
      })
      await expect(loadSite(locale)).resolves.toMatchObject({
        kind: 'ready',
        site: { cancellationTextLang: 'vi', taglineLang: 'en' },
      })
      expect(getSiteConfig).toHaveBeenCalledExactlyOnceWith(locale, CONTEXT)
    },
  )

  it('tên khách sạn rỗng ⇒ tạm gián đoạn', async () => {
    getSiteConfig.mockResolvedValue({ ok: true, data: { ...fixture, hotelName: '' } })
    await expect(loadSite('vi')).resolves.toEqual({ kind: 'unavailable' })
  })
})
