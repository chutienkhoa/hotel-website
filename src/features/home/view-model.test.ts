import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { WebsiteContentResponse } from '@/lib/pms'
import { safeMapUrl, toHomeContent, type HomeSources } from './view-model'

const published = (name: string): WebsiteContentResponse =>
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

const sources = (changes: Partial<HomeSources> = {}): HomeSources => ({
  content: published('website-content.ok').content,
  tagline: 'Khẩu hiệu',
  address: '1 Đường Biển',
  gallery: [],
  ...changes,
})

const withContent = (changes: Partial<HomeSources['content']>) =>
  toHomeContent(sources({ content: { ...published('website-content.ok').content, ...changes } }))

describe('toHomeContent', () => {
  it('ánh xạ nội dung công bố; tiện nghi chưa có nguồn nên rỗng', () => {
    const view = toHomeContent(
      sources({ heroImage: { src: '/instance/hero/home.webp' }, locationImageSrc: '/x.webp' }),
    )
    expect(view.hero).toEqual({
      title: 'Chào mừng đến Sunrise Boutique Hotel',
      description: 'Khẩu hiệu',
      image: { src: '/instance/hero/home.webp' },
    })
    expect(view.highlights).toEqual([
      'Cách biển 50 m',
      'Hồ bơi ngoài trời',
      'Bữa sáng kiểu địa phương',
    ])
    expect(view.about).toMatch(/^Khách sạn boutique/)
    expect(view.amenities).toEqual([])
    expect(view.location).toEqual({
      address: '1 Đường Biển',
      mapUrl: 'https://maps.example/sunrise-boutique',
      imageSrc: '/x.webp',
    })
  })

  it('bản công bố thưa: chỉ còn tiêu đề', () => {
    const view = toHomeContent(
      sources({
        content: published('website-content.sparse').content,
        tagline: undefined,
        address: undefined,
        locationImageSrc: '/x.webp',
      }),
    )
    expect(view.hero).toEqual({
      title: 'Chào mừng đến Sunrise Boutique Hotel',
      description: undefined,
      image: undefined,
    })
    expect(view.highlights).toEqual([])
    expect(view.about).toBeUndefined()
    // Có ảnh nhưng không địa chỉ, không bản đồ: vẫn ẩn khối.
    expect(view.location).toBeUndefined()
  })

  it.each([0, 1, 3, 4, 5, 6])('highlights %i mục: tối đa 4, không đẩy sang tiện nghi', (count) => {
    const highlights = Array.from({ length: count }, (_, index) => `Mục ${index + 1}`)
    const view = withContent({ highlights })
    expect(view.highlights).toEqual(highlights.slice(0, 4))
    expect(view.amenities).toEqual([])
  })

  it('bỏ mục chỉ có khoảng trắng; giữ xuống dòng của đoạn giới thiệu', () => {
    const view = withContent({
      highlights: [' ', 'A', ''],
      aboutText: '  Dòng một\nDòng hai  ',
    })
    expect(view.highlights).toEqual(['A'])
    expect(view.about).toBe('Dòng một\nDòng hai')
    expect(withContent({ aboutText: '  ' }).about).toBeUndefined()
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
