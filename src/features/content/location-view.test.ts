// @vitest-environment node
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { WebsiteContentLocalizedResponse } from '@/lib/pms'
import { localizedMapEmbedUrl, safeMapEmbedUrl, toLocationContent } from './location-view'

const fixture = (name: string): WebsiteContentLocalizedResponse =>
  JSON.parse(
    readFileSync(
      join(process.cwd(), `docs/development/contracts/public-api-v1/fixtures/${name}.json`),
      'utf8',
    ),
  )
const view = (name: string) => {
  const { location, localization, content } = fixture(name)
  return toLocationContent({ location, localization, mapUrl: content.mapUrl })
}
const EMBED = 'https://www.google.com/maps/embed?pb=!1m18!2sNha%20Trang'

describe('nội dung trang Vị trí (ADR 029)', () => {
  it('lấy đúng từ khối location của PMS; ảnh qua route cùng origin; liên kết chỉ đường là mapUrl', () => {
    const content = view('website-content.localized-vi.location')
    expect(content.intro).toEqual({
      title: { text: 'Ngay trung tâm vịnh' },
      body: { text: 'Cách bãi biển và khu chợ cũ vài bước chân.' },
    })
    expect(content.directionsUrl).toBe(
      fixture('website-content.localized-vi.location').content.mapUrl,
    )
    expect(content.mapEmbedUrl).toMatch(/^https:\/\/www\.google\.com\/maps\/embed\?pb=/)
    expect(content.routes.map((route) => [route.type, route.distanceKm, route.duration])).toEqual([
      ['AIRPORT', 35.4, { from: 45, to: 60 }],
      ['TRAIN', 1.8, { from: 8 }],
    ])
    expect(content.routes[0]?.image?.src).toBe(
      '/media/gallery/d1e2f3a4-0000-4000-8000-000000000011?v=1&variant=detail',
    )
    expect(content.routes[1]?.image).toBeUndefined()
    expect(content.attractions.map((place) => [place.name.text, place.distanceKm])).toEqual([
      ['Bãi biển thành phố', 0.5],
      ['Chợ cũ', undefined],
    ])
    expect(content.closing?.title?.text).toBe('Lên kế hoạch chuyến đi')
  })

  it('chữ dùng bản gốc mang lang theo đúng vị trí PMS', () => {
    const content = view('website-content.localized-en.location')
    expect(content.attractions[1]?.name.lang).toBe('vi')
    expect(content.attractions[0]?.name.lang).toBeUndefined()
    expect(content.closing?.image?.lang).toBe('vi')
    expect(content.intro.title?.lang).toBeUndefined()
  })

  it('không có khối location (PMS chưa hỗ trợ) hoặc chưa nhập gì: chỉ còn liên kết chỉ đường', () => {
    const { localization } = fixture('website-content.localized-vi.location')
    const empty = {
      intro: { title: null, body: '  ' },
      mapEmbedUrl: null,
      routes: [],
      attractions: [],
      closing: { title: null, body: null, image: null },
    } satisfies NonNullable<WebsiteContentLocalizedResponse['location']>
    for (const location of [undefined, empty]) {
      expect(
        toLocationContent({ location, localization, mapUrl: 'https://maps.example/a' }),
      ).toEqual({
        intro: { title: undefined, body: undefined },
        mapEmbedUrl: undefined,
        directionsUrl: 'https://maps.example/a',
        routes: [],
        attractions: [],
        closing: undefined,
      })
    }
  })

  it('dải cuối cần tiêu đề hoặc nội dung: chỉ có ảnh thì không dựng', () => {
    const { location, localization } = fixture('website-content.localized-vi.location')
    if (!location) throw new Error('fixture')
    const content = toLocationContent({
      location: { ...location, closing: { ...location.closing, title: null, body: null } },
      localization,
      mapUrl: null,
    })
    expect(content.closing).toBeUndefined()
    expect(content.directionsUrl).toBeUndefined()
  })

  it('mapUrl không an toàn bị bỏ', () => {
    const { localization } = fixture('website-content.localized-vi.location')
    for (const mapUrl of [
      'http://maps.example/a',
      'javascript:alert(1)',
      'https://u:p@maps.example/',
    ]) {
      expect(toLocationContent({ location: undefined, localization, mapUrl }).directionsUrl).toBe(
        undefined,
      )
    }
  })

  it('bản đồ nhúng theo ngôn ngữ của trang, không theo ngôn ngữ lúc sao chép địa chỉ', () => {
    const copied = `${EMBED}!5e0!3m2!1svi!2s!4v1700000000000!5m2!1svi!2svn`
    for (const locale of ['vi', 'en', 'ja', 'zh-CN', 'ko'] as const) {
      expect(localizedMapEmbedUrl(copied, locale)).toBe(
        `${EMBED}!5e0!3m2!1s${locale}!2s!4v1700000000000!5m2!1s${locale}!2svn`,
      )
    }
    expect(localizedMapEmbedUrl(copied.replaceAll('1svi', '1szh-CN'), 'ko')).toBe(
      localizedMapEmbedUrl(copied, 'ko'),
    )
    // Không có đoạn ngôn ngữ thì giữ nguyên, kể cả đoạn `!3m2` mang kích thước khung và tên địa điểm.
    const plain = `${EMBED}!3m2!1i1024!2i768!3m3!1m2!1s0x31%3A0x62!2sPanorama`
    expect(localizedMapEmbedUrl(plain, 'ja')).toBe(plain)
  })

  it('chỉ nhận địa chỉ nhúng Google Maps đúng dạng', () => {
    expect(safeMapEmbedUrl(EMBED)).toBe(EMBED)
    for (const refused of [
      null,
      undefined,
      '',
      'https://www.google.com/maps/embed',
      'https://www.google.com/maps/embed?pb=',
      'https://google.com/maps/embed?pb=1',
      'http://www.google.com/maps/embed?pb=1',
      'https://www.google.com.evil.example/maps/embed?pb=1',
      'https://user@www.google.com/maps/embed?pb=1',
      'https://www.google.com/maps/embed?q=hotel',
      'https://www.google.com/maps/embed?pb=1&key=x',
      'https://www.google.com/maps/embed?pb=1#a',
      'https://www.google.com/maps/embed?pb=1"><script>',
      'https://maps.app.goo.gl/abc',
      '<iframe src="https://www.google.com/maps/embed?pb=1"></iframe>',
      'javascript:alert(1)',
      `https://www.google.com/maps/embed?pb=${'1'.repeat(2100)}`,
    ]) {
      expect(safeMapEmbedUrl(refused), String(refused)).toBeUndefined()
    }
  })
})
