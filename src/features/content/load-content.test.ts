// @vitest-environment node
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { SiteView } from '@/features/website-config/view-model'
import type { WebsiteContentLocalizedResponse } from '@/lib/pms'
import { loadAbout, loadContact, loadContentPaths, loadLocation, loadPolicy } from './load-content'
import { hasAboutContent, paragraphs, toAboutContent } from './view-model'

const pms = vi.hoisted(() => ({
  getAboutContent: vi.fn(),
  getContactContent: vi.fn(),
  getFullWebsiteContent: vi.fn(),
  getLegalContent: vi.fn(),
  getLocationContent: vi.fn(),
}))
vi.mock('@/lib/pms', () => pms)
// Địa chỉ khách của request đang dựng trang: loader phải đưa nó vào mọi lời gọi PMS (AC-F6-21).
const CONTEXT = vi.hoisted(() => ({ clientIp: '203.0.113.7' }))
vi.mock('@/lib/request/pms-context', () => ({ pagePmsContext: async () => CONTEXT }))
const sites = vi.hoisted(() => ({ loadSite: vi.fn() }))
vi.mock('@/features/website-config/load-site', () => sites)

const fixture = (name: string): WebsiteContentLocalizedResponse =>
  JSON.parse(
    readFileSync(
      join(process.cwd(), `docs/development/contracts/public-api-v1/fixtures/${name}.json`),
      'utf8',
    ),
  )
const vietnamese = () => fixture('website-content.localized-vi.about')
const english = () => fixture('website-content.localized-en.about')
const nothing: NonNullable<WebsiteContentLocalizedResponse['about']> = {
  story: { title: null, body: null, image: null },
  features: [],
  hospitality: { title: null, body: null, image: null, commitments: [] },
}
const ok = <T>(data: T) => ({ ok: true, data })
const failed = { ok: false, failure: { kind: 'transport', reason: 'timeout' } }

const site: SiteView = {
  hotelName: 'Khách sạn A',
  tagline: 'Khẩu hiệu',
  templateCode: 'modern-tropical',
  bookingEnabled: false,
  bookingMode: 'INSTANT',
  contact: {},
}

beforeEach(() => {
  vi.resetAllMocks()
})

describe('nội dung trang Giới thiệu (ADR 028)', () => {
  it('các phần lấy đúng từ khối about của PMS; ảnh qua route cùng origin', () => {
    const { about, localization } = vietnamese()
    const content = toAboutContent({ about, localization, tagline: 'Khẩu hiệu' })
    expect(content.story).toEqual({
      title: { text: 'Một mái nhà bên biển' },
      body: { text: about?.story.body },
      image: {
        src: '/media/gallery/d1e2f3a4-0000-4000-8000-000000000001?v=1&variant=detail',
        alt: 'Hồ bơi giữa khu nhà và hàng dừa',
      },
    })
    expect(content.features.map((item) => [item.title, item.icon])).toEqual([
      ['Không gian lưu trú', 'HOUSE'],
      ['Phong cách thiết kế', 'DESIGN'],
      ['Trải nghiệm nghỉ dưỡng', undefined],
    ])
    expect(content.hospitality?.commitments.map((item) => item.text)).toHaveLength(4)
    expect(content.quote).toEqual({ text: 'Khẩu hiệu', lang: undefined })
  })

  it('chữ dùng bản gốc mang lang theo đúng vị trí PMS', () => {
    const { about, localization } = english()
    const content = toAboutContent({
      about,
      localization: {
        ...localization,
        fallbackFields: [
          'about.story.title',
          'about.features[1].title',
          'about.hospitality.image.altText',
          'about.hospitality.commitments[3]',
        ],
      },
    })
    expect(content.story?.title?.lang).toBe('vi')
    expect(content.story?.body?.lang).toBeUndefined()
    expect(content.features.map((item) => item.titleLang)).toEqual([undefined, 'vi', undefined])
    expect(content.hospitality?.image?.lang).toBe('vi')
    expect(content.hospitality?.commitments.map((item) => item.lang)).toEqual([
      undefined,
      undefined,
      undefined,
      'vi',
    ])
  })

  it('không đọc điểm nổi bật, tiện ích hay giới thiệu ngắn của trang chủ', () => {
    const { about, localization } = vietnamese()
    const content = toAboutContent({ about: nothing, localization })
    expect(content).toEqual({
      story: undefined,
      features: [],
      hospitality: undefined,
      quote: undefined,
    })
    expect(hasAboutContent(content)).toBe(false)
    // PMS chưa có trang Giới thiệu: như chưa nhập gì.
    expect(hasAboutContent(toAboutContent({ about: undefined, localization }))).toBe(false)
    expect(hasAboutContent(toAboutContent({ about, localization }))).toBe(true)
    expect(hasAboutContent(toAboutContent({ about: undefined, localization, tagline: 'A' }))).toBe(
      true,
    )
  })

  it('phần chỉ có một thành phần vẫn được dựng', () => {
    const content = toAboutContent({
      about: {
        ...nothing,
        hospitality: { ...nothing.hospitality, commitments: ['Một cam kết'] },
      },
      localization: { locale: 'vi', fallbackFields: [] },
    })
    expect(content.story).toBeUndefined()
    expect(content.hospitality?.commitments).toEqual([{ text: 'Một cam kết' }])
  })

  it('dòng trống tách đoạn, xuống dòng đơn giữ trong đoạn', () => {
    expect(paragraphs('Đoạn một\ndòng hai\n\n \nĐoạn hai\n')).toEqual([
      'Đoạn một\ndòng hai',
      'Đoạn hai',
    ])
  })
})

describe('loadAbout', () => {
  it('một lời gọi nội dung kèm trang Giới thiệu theo ngôn ngữ', async () => {
    pms.getAboutContent.mockResolvedValue(ok(english()))
    const state = await loadAbout(site, 'en')
    expect(pms.getAboutContent.mock.calls).toEqual([['en', CONTEXT]])
    expect(state.kind === 'ready' && state.content.story?.title?.text).toBe('A home by the sea')
  })

  it('nội dung công bố không đọc được: gián đoạn', async () => {
    pms.getAboutContent.mockResolvedValue(failed)
    expect(await loadAbout(site, 'vi')).toEqual({ kind: 'unavailable' })
  })
})

describe('loadContentPaths (sitemap)', () => {
  // Hai văn bản pháp lý để trống: các ca dưới đây xét trang khác; trang chính sách có ca riêng.
  const full = (about = vietnamese().about) => {
    const base = fixture('website-content.localized-vi.gallery')
    return { ...base, about, content: { ...base.content, privacyText: null, termsText: null } }
  }

  it.each([
    [
      'cả hai văn bản và chính sách hủy',
      'Riêng tư',
      'Điều khoản',
      'Hủy',
      ['/privacy', '/terms', '/cancellation-policy'],
    ],
    ['chỉ khoảng trắng thì không vào', ' \n ', null, undefined, []],
    ['chỉ điều khoản', null, 'Điều khoản', undefined, ['/terms']],
    ['chỉ chính sách hủy', null, null, 'Hủy', ['/cancellation-policy']],
  ] as const)(
    'trang chính sách: %s',
    async (_, privacyText, termsText, cancellationText, added) => {
      const content = full()
      pms.getFullWebsiteContent.mockResolvedValue(
        ok({ ...content, content: { ...content.content, privacyText, termsText } }),
      )
      sites.loadSite.mockResolvedValue({ kind: 'ready', site: { ...site, cancellationText } })
      const paths = await loadContentPaths('vi')
      expect(paths.filter((path) => /privacy|terms|cancellation/.test(path))).toEqual(added)
      expect(sites.loadSite).toHaveBeenCalledTimes(1)
    },
  )

  it('một lời gọi nội dung quyết định Thư viện ảnh, Giới thiệu và Vị trí; site-config chỉ đọc một lần', async () => {
    pms.getFullWebsiteContent.mockResolvedValue(ok(full()))
    sites.loadSite.mockResolvedValue({ kind: 'ready', site })
    expect(await loadContentPaths('vi')).toEqual(['/gallery', '/about', '/location'])
    expect(pms.getFullWebsiteContent).toHaveBeenCalledTimes(1)
    expect(sites.loadSite).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['địa chỉ', { address: '1 Đường Biển' }],
    ['điện thoại', { phone: '+84900000000' }],
    ['email', { email: 'stay@example.com' }],
  ])('có %s: trang Liên hệ vào sitemap', async (_, contact) => {
    pms.getFullWebsiteContent.mockResolvedValue(ok(full()))
    sites.loadSite.mockResolvedValue({ kind: 'ready', site: { ...site, contact } })
    expect(await loadContentPaths('vi')).toContain('/contact')
  })

  it.each([
    ['có khẩu hiệu', { kind: 'ready', site }, ['/gallery', '/about', '/location']],
    [
      'không khẩu hiệu',
      { kind: 'ready', site: { ...site, tagline: undefined } },
      ['/gallery', '/location'],
    ],
    ['cấu hình site lỗi', { kind: 'unavailable' }, ['/gallery', '/location']],
  ])('trang Giới thiệu chưa nhập, %s', async (_, state, expected) => {
    pms.getFullWebsiteContent.mockResolvedValue(ok(full(nothing)))
    sites.loadSite.mockResolvedValue(state)
    expect(await loadContentPaths('vi')).toEqual(expected)
  })

  it.each([
    ['có địa chỉ', { address: '1 Đường Biển' }, ['/gallery', '/location', '/contact']],
    ['không địa chỉ', {}, ['/gallery']],
  ])(
    'không có liên kết bản đồ, %s: địa chỉ quyết định trang Vị trí',
    async (_, contact, expected) => {
      const content = full(nothing)
      pms.getFullWebsiteContent.mockResolvedValue(
        ok({ ...content, content: { ...content.content, mapUrl: null } }),
      )
      sites.loadSite.mockResolvedValue({
        kind: 'ready',
        site: { ...site, tagline: undefined, contact },
      })
      expect(await loadContentPaths('vi')).toEqual(expected)
      expect(sites.loadSite).toHaveBeenCalledTimes(1)
    },
  )

  it.each([
    ['có chính sách hủy', { ...site, cancellationText: 'Hủy' }, ['/cancellation-policy']],
    ['không chính sách hủy', site, []],
  ])('nội dung không đọc được, %s: chỉ còn đường dẫn của site-config', async (_, view, paths) => {
    pms.getFullWebsiteContent.mockResolvedValue(failed)
    sites.loadSite.mockResolvedValue({ kind: 'ready', site: view })
    expect(await loadContentPaths('vi')).toEqual(paths)
    expect(sites.loadSite).toHaveBeenCalledTimes(1)
  })
})

describe('loadPolicy (ADR 031)', () => {
  const legal = (privacyText: string | null, fallbackFields: string[] = []) => {
    const base = fixture('website-content.localized-en')
    return ok({
      ...base,
      localization: { locale: 'en' as const, fallbackFields },
      content: { ...base.content, privacyText, termsText: 'Terms body' },
    })
  }

  it('quyền riêng tư và điều khoản lấy đúng trường, một lời gọi, giữ xuống dòng', async () => {
    pms.getLegalContent.mockResolvedValue(legal('\n Dòng một\nDòng hai \n'))
    expect(await loadPolicy('privacy', site, 'en')).toEqual({
      kind: 'ready',
      text: { text: 'Dòng một\nDòng hai' },
    })
    expect(await loadPolicy('terms', site, 'en')).toEqual({
      kind: 'ready',
      text: { text: 'Terms body' },
    })
    expect(pms.getLegalContent.mock.calls).toEqual([
      ['en', CONTEXT],
      ['en', CONTEXT],
    ])
  })

  it('bản gốc vì thiếu bản dịch mang lang của đúng trường', async () => {
    pms.getLegalContent.mockResolvedValue(legal('Bản gốc', ['privacyText']))
    expect(await loadPolicy('privacy', site, 'en')).toMatchObject({ text: { lang: 'vi' } })
    const terms = await loadPolicy('terms', site, 'en')
    expect(terms.kind === 'ready' && terms.text?.lang).toBeUndefined()
  })

  it.each(['ja', 'zh-CN', 'ko'] as const)(
    '%s: hỏi bằng locale của trang; chữ là bản vi thì mang lang để hiện cảnh báo',
    async (locale) => {
      const read = legal('Bản gốc')
      pms.getLegalContent.mockResolvedValue(
        ok({ ...read.data, localization: { locale, fallbackFields: [], base: 'vi' } }),
      )
      expect(await loadPolicy('privacy', site, locale)).toEqual({
        kind: 'ready',
        text: { text: 'Bản gốc', lang: 'vi' },
      })
      expect(pms.getLegalContent.mock.calls).toEqual([[locale, CONTEXT]])
    },
  )

  it.each([null, '', '  \n '])('chưa công bố: %j', async (value) => {
    pms.getLegalContent.mockResolvedValue(legal(value))
    expect(await loadPolicy('privacy', site, 'vi')).toEqual({ kind: 'ready', text: undefined })
  })

  it('đọc lỗi là gián đoạn, không phải chưa công bố', async () => {
    pms.getLegalContent.mockResolvedValue(failed)
    expect(await loadPolicy('terms', site, 'vi')).toEqual({ kind: 'unavailable' })
  })

  it('chính sách hủy lấy từ site-config, không gọi thêm; vắng là chưa công bố', async () => {
    const withPolicy = {
      ...site,
      cancellationText: 'Hủy trước 24 giờ',
      cancellationTextLang: 'vi' as const,
    }
    expect(await loadPolicy('cancellation', withPolicy, 'en')).toEqual({
      kind: 'ready',
      text: { text: 'Hủy trước 24 giờ', lang: 'vi' },
    })
    expect(await loadPolicy('cancellation', site, 'vi')).toEqual({
      kind: 'ready',
      text: undefined,
    })
    expect(pms.getLegalContent).not.toHaveBeenCalled()
  })
})

describe('loadContact', () => {
  it('một lời gọi nội dung kèm trang Liên hệ; giờ lễ tân và bản đồ lấy từ nội dung công bố', async () => {
    pms.getContactContent.mockResolvedValue(ok(fixture('website-content.localized-en.contact')))
    const state = await loadContact('en')
    expect(pms.getContactContent.mock.calls).toEqual([['en', CONTEXT]])
    expect(state.kind === 'ready' && state.content).toMatchObject({
      intro: { title: { text: "Let's Stay in Touch" } },
      receptionHours: { text: 'Reception open 24/7' },
      mapUrl: 'https://maps.example/sunrise-boutique',
      inquiryAvailable: true,
    })
  })

  it('nội dung công bố không đọc được: gián đoạn, không có biểu mẫu', async () => {
    pms.getContactContent.mockResolvedValue(failed)
    expect(await loadContact('vi')).toEqual({ kind: 'unavailable' })
  })
})

describe('loadLocation', () => {
  it('một lời gọi nội dung kèm trang Vị trí theo ngôn ngữ', async () => {
    pms.getLocationContent.mockResolvedValue(ok(fixture('website-content.localized-en.location')))
    const state = await loadLocation('en')
    expect(pms.getLocationContent.mock.calls).toEqual([['en', CONTEXT]])
    expect(state.kind === 'ready' && state.content.intro.title?.text).toBe(
      'In the heart of the bay',
    )
  })

  it('nội dung công bố không đọc được: gián đoạn', async () => {
    pms.getLocationContent.mockResolvedValue(failed)
    expect(await loadLocation('vi')).toEqual({ kind: 'unavailable' })
  })
})
