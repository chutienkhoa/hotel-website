import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { WebsiteContentLocalizedResponse } from '@/lib/pms'
import { safeMapUrl, toHomeContent, type HomeSources } from './view-model'

const published = (name: string): WebsiteContentLocalizedResponse =>
  JSON.parse(
    readFileSync(
      join(process.cwd(), `docs/development/contracts/public-api-v1/fixtures/${name}.json`),
      'utf8',
    ),
  )

const photos = [1, 2, 3, 4, 5, 6].map((n) => ({
  src: `/instance/gallery/${n}.webp`,
  alt: `Ảnh ${n}`,
}))

const base = () => published('website-content.localized-vi').content

const sources = (changes: Partial<HomeSources> = {}): HomeSources => ({
  content: base(),
  localization: { locale: 'vi', fallbackFields: [] },
  tagline: 'Khẩu hiệu',
  address: '1 Đường Biển',
  gallery: [],
  ...changes,
})

const withContent = (changes: Partial<HomeSources['content']>) =>
  toHomeContent(sources({ content: { ...base(), ...changes } }))

const amenity = (n: number) => ({ icon: 'WIFI', title: `Tiện ích ${n}`, description: null })

describe('toHomeContent', () => {
  it('ánh xạ nội dung công bố', () => {
    const view = toHomeContent(
      sources({ heroImage: { src: '/instance/hero/home.webp' }, locationImageSrc: '/x.webp' }),
    )
    expect(view.hero).toEqual({
      title: 'Chào mừng đến Sunrise Boutique Hotel',
      eyebrow: 'Chốn nghỉ yên bình tại',
      description: 'Khẩu hiệu',
      slogan: 'Kỳ nghỉ an yên\nNgày thêm rạng rỡ',
      image: { src: '/instance/hero/home.webp' },
    })
    expect(view.highlights.map((item) => item.text)).toEqual([
      'Cách biển 50 m',
      'Hồ bơi ngoài trời',
      'Bữa sáng kiểu địa phương',
    ])
    expect(view.about).toMatch(/^Khách sạn boutique/)
    expect(view.amenities).toHaveLength(6)
    expect(view.amenities[0]).toEqual({
      icon: 'BEACH',
      title: 'Gần biển',
      description: 'Vài bước chân ra bãi biển',
    })
    expect(view.amenities[5].description).toBeUndefined()
    expect(view.location).toEqual({
      address: '1 Đường Biển',
      mapUrl: 'https://maps.example/sunrise-boutique',
      imageSrc: '/x.webp',
    })
  })

  it('bản công bố thưa: chỉ còn tiêu đề', () => {
    const view = toHomeContent(
      sources({
        content: published('website-content.localized-vi.sparse').content,
        tagline: undefined,
        address: undefined,
        locationImageSrc: '/x.webp',
      }),
    )
    expect(view.hero).toEqual({ title: 'Chào mừng đến Sunrise Boutique Hotel' })
    expect(view.highlights).toEqual([])
    expect(view.amenities).toEqual([])
    expect(view.about).toBeUndefined()
    // Có ảnh nhưng không địa chỉ, không bản đồ: vẫn ẩn khối.
    expect(view.location).toBeUndefined()
  })

  it.each([0, 1, 3, 4, 5, 6])('highlights %i mục: tối đa 4, không đẩy sang tiện nghi', (count) => {
    const highlights = Array.from({ length: count }, (_, index) => `Mục ${index + 1}`)
    const view = withContent({ highlights, amenities: [] })
    expect(view.highlights.map((item) => item.text)).toEqual(highlights.slice(0, 4))
    expect(view.amenities).toEqual([])
  })

  it.each([0, 1, 3, 6, 7, 12])('tiện ích %i mục: tối đa 6 mục đầu, đúng thứ tự', (count) => {
    const amenities = Array.from({ length: count }, (_, index) => amenity(index + 1))
    const view = withContent({
      amenities: amenities as HomeSources['content']['amenities'],
    })
    expect(view.amenities.map((item) => item.title)).toEqual(
      amenities.slice(0, 6).map((item) => item.title),
    )
  })

  it('bỏ mục chỉ có khoảng trắng; giữ xuống dòng của đoạn giới thiệu', () => {
    const view = withContent({
      highlights: [' ', 'A', ''],
      aboutText: '  Dòng một\nDòng hai  ',
    })
    expect(view.highlights.map((item) => item.text)).toEqual(['A'])
    expect(view.about).toBe('Dòng một\nDòng hai')
    expect(withContent({ aboutText: '  ' }).about).toBeUndefined()
  })

  it('điểm nổi bật nhận icon và mô tả theo đúng vị trí, kể cả khi có mục trống bị bỏ', () => {
    const view = withContent({
      highlights: ['Gần biển', ' ', 'Wi-Fi'],
      highlightDetails: [
        { icon: 'BEACH', description: ' Vài bước chân ' },
        { icon: 'POOL', description: 'Mục trống' },
        { icon: null, description: null },
      ],
    })
    expect(view.highlights).toEqual([
      { text: 'Gần biển', icon: 'BEACH', description: 'Vài bước chân' },
      { text: 'Wi-Fi' },
    ])
  })

  it('PMS chưa có highlightDetails: điểm nổi bật chỉ có tiêu đề', () => {
    const view = withContent({ highlights: ['Gần biển'], highlightDetails: undefined })
    expect(view.highlights).toEqual([{ text: 'Gần biển' }])
  })

  it('gallery lấy 4 ảnh đầu theo thứ tự khai báo', () => {
    expect(toHomeContent(sources({ gallery: photos })).gallery).toEqual(photos.slice(0, 4))
  })

  it('khối vị trí hiện khi có một trong hai: địa chỉ hoặc bản đồ', () => {
    expect(toHomeContent(sources({ address: undefined })).location).toMatchObject({
      mapUrl: expect.any(String),
    })
    expect(withContent({ mapUrl: null }).location).toEqual({
      address: '1 Đường Biển',
      mapUrl: undefined,
      imageSrc: undefined,
    })
  })
})

describe('chữ thiếu bản dịch (UI-02)', () => {
  const english = published('website-content.localized-en')

  it('chỉ chữ đang dùng bản gốc mang lang="vi", theo đúng vị trí PMS nêu', () => {
    const view = toHomeContent(
      sources({
        content: english.content,
        localization: english.localization,
        tagline: 'Original tagline',
        taglineLang: 'vi',
      }),
    )
    expect(view.hero.slogan).toBe('Good Stays\nBrighter Days')
    expect(view.hero.sloganLang).toBeUndefined()
    expect(view.hero.descriptionLang).toBe('vi')
    expect(view.highlights.map((item) => item.lang)).toEqual([undefined, undefined, 'vi'])
    expect(view.amenities[5].titleLang).toBe('vi')
    expect(view.amenities[0].titleLang).toBeUndefined()
  })

  it('mô tả điểm nổi bật dùng bản gốc mang lang="vi"', () => {
    const view = toHomeContent(
      sources({
        content: english.content,
        localization: { locale: 'en', fallbackFields: ['highlightDetails[1].description'] },
      }),
    )
    expect(view.highlights.map((item) => item.descriptionLang)).toEqual([
      undefined,
      'vi',
      undefined,
    ])
  })

  it('trang tiếng Việt không bao giờ gắn lang', () => {
    const view = toHomeContent(
      sources({ localization: { locale: 'vi', fallbackFields: ['heroTitle'] } }),
    )
    expect(view.hero.titleLang).toBeUndefined()
  })
})

describe('safeMapUrl', () => {
  it('chấp nhận https', () => {
    expect(safeMapUrl(' https://maps.example/a?q=1 ')).toBe('https://maps.example/a?q=1')
  })

  it.each([
    'http://maps.example/a',
    'javascript:alert(1)',
    'data:text/html,x',
    'https://user:pass@maps.example/',
    '//maps.example/a',
    'maps.example',
    '',
  ])('từ chối %s', (value) => {
    expect(safeMapUrl(value)).toBeUndefined()
  })

  it('null ⇒ không liên kết', () => {
    expect(safeMapUrl(null)).toBeUndefined()
  })
})
