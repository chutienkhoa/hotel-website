// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import robots from '@/app/robots'
import sitemap from '@/app/sitemap'
import { resetServerConfigForTests } from '@/lib/config/server'
import { metaDescription, publicPageMetadata } from './metadata'
import {
  languageAlternates,
  localizedPath,
  PRIVATE_PREFIXES,
  privateSources,
  noReferrerSources,
} from './public-routes'

function configure(origin: string) {
  vi.stubEnv('PMS_ORIGIN', 'http://localhost:3999')
  vi.stubEnv('PMS_PUBLIC_SERVICE_KEY', 'kqzv7-Wm3Xn9-Rt5Hp2-Ub8Ld4-Fy6Gc1-Sj0-SEO')
  vi.stubEnv('CANONICAL_ORIGIN', origin)
  vi.stubEnv('ALLOWED_HOSTS', new URL(origin).host)
  vi.stubEnv('TRUSTED_CLIENT_IP_HEADER', 'x-client-ip')
  vi.stubEnv('BOOKING_ATTEMPT_SECRET', 'Vt6-Hq2Mx8-Ln4Rc9-Dw3Kp7-Zs1Bf5-Ey0-SECRET')
  vi.stubEnv('TURNSTILE_SITE_KEY', 'unit-turnstile-site-key-01')
  vi.stubEnv('TURNSTILE_SECRET_KEY', 'unit-turnstile-secret-key-7Qm2Vx9Lp4')
  resetServerConfigForTests()
}

const pms = vi.hoisted(() => ({ listRoomTypes: vi.fn() }))
const content = vi.hoisted(() => ({ loadContentPaths: vi.fn() }))
vi.mock('@/features/content/load-content', () => content)
vi.mock('@/lib/pms', () => pms)
vi.mock('next/server', () => ({ connection: vi.fn() }))
vi.mock('@/lib/request/pms-context', () => ({ pagePmsContext: async () => ({}) }))

afterEach(() => {
  vi.resetAllMocks()
  vi.unstubAllEnvs()
  resetServerConfigForTests()
})

describe('đường dẫn theo locale', () => {
  it('vi không tiền tố, en ở /en, x-default là vi', () => {
    expect(localizedPath('/', 'vi')).toBe('/')
    expect(localizedPath('/', 'en')).toBe('/en')
    expect(localizedPath('/rooms', 'en')).toBe('/en/rooms')
    expect(languageAlternates('/')).toEqual({ vi: '/', en: '/en', 'x-default': '/' })
  })

  it('header noindex phủ mọi tiền tố giao dịch ở mọi locale', () => {
    expect(privateSources()).toEqual(
      expect.arrayContaining([
        '/booking/:path*',
        '/en/booking/:path*',
        '/manage-booking/:path*',
        '/en/manage-booking/:path*',
        '/vi/manage-booking/:path*',
      ]),
    )
    expect(privateSources()).toEqual(
      expect.arrayContaining([
        '/ja/booking/:path*',
        '/zh-CN/manage-booking/:path*',
        '/ko/booking/:path*',
      ]),
    )
    expect(privateSources()).toHaveLength(PRIVATE_PREFIXES.length * 6)
  })

  it('chỉ quản lý đặt phòng gắn Referrer-Policy: no-referrer', () => {
    expect(noReferrerSources()).toEqual([
      '/manage-booking/:path*',
      '/vi/manage-booking/:path*',
      '/en/manage-booking/:path*',
      '/ja/manage-booking/:path*',
      '/zh-CN/manage-booking/:path*',
      '/ko/manage-booking/:path*',
    ])
  })
})

describe('điều kiện SEO theo ngôn ngữ (D11)', () => {
  const page = { path: '/rooms', title: 'T', siteName: 'S' }

  it('vi và en: lập chỉ mục, hreflang chỉ gồm vi, en, x-default', () => {
    for (const locale of ['vi', 'en'] as const) {
      const metadata = publicPageMetadata({ ...page, locale })
      expect(metadata.robots).toEqual({ index: true, follow: true })
      expect(Object.keys(metadata.alternates?.languages ?? {})).toEqual(['vi', 'en', 'x-default'])
    }
  })

  it.each([
    ['ja', 'ja_JP'],
    ['zh-CN', 'zh_CN'],
    ['ko', 'ko_KR'],
  ] as const)('%s: noindex, canonical của chính nó, không hreflang', (locale, openGraph) => {
    const metadata = publicPageMetadata({ ...page, locale })
    expect(metadata.robots).toEqual({ index: false, follow: true })
    expect(metadata.alternates).toEqual({ canonical: `/${locale}/rooms` })
    expect(metadata.openGraph).toMatchObject({ locale: openGraph, url: `/${locale}/rooms` })
  })
})

describe('metaDescription', () => {
  it('lấy ứng viên đầu tiên có chữ và gộp khoảng trắng', () => {
    expect(metaDescription('  ', 'Dòng một\n\n dòng   hai')).toBe('Dòng một dòng hai')
    expect(metaDescription(undefined, '')).toBeUndefined()
  })

  it('cắt ở ranh giới từ, không quá 160 ký tự cộng dấu ba chấm', () => {
    const cut = metaDescription('từ '.repeat(100)) ?? ''
    expect([...cut].length).toBeLessThanOrEqual(161)
    expect(cut.endsWith('từ…')).toBe(true)
  })

  it('chuỗi không khoảng trắng và ký tự ngoài BMP không bị cắt đôi', () => {
    const cut = metaDescription('🌴'.repeat(200)) ?? ''
    expect([...cut]).toHaveLength(161)
    expect(cut).toBe(`${'🌴'.repeat(160)}…`)
  })
})

describe('publicPageMetadata', () => {
  const page = { path: '/', title: 'Khách sạn A', siteName: 'Khách sạn A' }

  it('canonical, hreflang, Open Graph theo locale', () => {
    expect(
      publicPageMetadata({ ...page, locale: 'en', description: 'About', image: '/i.webp' }),
    ).toEqual({
      description: 'About',
      alternates: { canonical: '/en', languages: { vi: '/', en: '/en', 'x-default': '/' } },
      openGraph: {
        type: 'website',
        siteName: 'Khách sạn A',
        title: 'Khách sạn A',
        description: 'About',
        url: '/en',
        locale: 'en_US',
        images: [{ url: '/i.webp' }],
      },
      robots: { index: true, follow: true },
    })
  })

  it('không ảnh banner thì không phát thẻ ảnh', () => {
    expect(publicPageMetadata({ ...page, locale: 'vi' }).openGraph).not.toHaveProperty('images')
  })
})

describe('sitemap và robots', () => {
  it('sitemap chỉ gồm trang công khai đang tồn tại, theo canonical origin', async () => {
    configure('https://hotel.example')
    content.loadContentPaths.mockResolvedValue(['/gallery', '/about'])
    pms.listRoomTypes.mockResolvedValue({
      ok: true,
      data: { roomTypes: [{ slug: 'phong-doi', roomTypeCode: 'MA-NOI-BO' }] },
    })
    const entries = await sitemap()
    expect(entries.map((entry) => entry.url)).toEqual([
      'https://hotel.example/',
      'https://hotel.example/en',
      'https://hotel.example/rooms',
      'https://hotel.example/en/rooms',
      'https://hotel.example/rooms/phong-doi',
      'https://hotel.example/en/rooms/phong-doi',
      'https://hotel.example/gallery',
      'https://hotel.example/en/gallery',
      'https://hotel.example/about',
      'https://hotel.example/en/about',
    ])
    expect(entries[0]?.alternates?.languages).toEqual({
      vi: 'https://hotel.example/',
      en: 'https://hotel.example/en',
      'x-default': 'https://hotel.example/',
    })
    expect(JSON.stringify(entries)).not.toMatch(/booking|preview|lastModified|MA-NOI-BO/)
  })

  it.each([
    { ok: false, failure: { kind: 'transport', reason: 'timeout' } },
    { ok: true, data: { roomTypes: [] } },
  ])(
    'không đọc được hoặc không có phòng, không có nội dung ⇒ chỉ còn trang chủ: %o',
    async (result) => {
      configure('https://hotel.example')
      content.loadContentPaths.mockResolvedValue([])
      pms.listRoomTypes.mockResolvedValue(result)
      expect((await sitemap()).map((entry) => entry.url)).toEqual([
        'https://hotel.example/',
        'https://hotel.example/en',
      ])
    },
  )

  it('robots cho phép trang công khai, chặn /api/, trỏ sitemap tuyệt đối', () => {
    configure('https://hotel.example')
    expect(robots()).toEqual({
      rules: { userAgent: '*', allow: '/', disallow: '/api/' },
      sitemap: 'https://hotel.example/sitemap.xml',
    })
  })
})
