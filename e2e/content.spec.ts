import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import en from '../messages/en.json'
import vi from '../messages/vi.json'
import { MOCK_PMS_ORIGIN } from './support/env'
import { enqueue, resetMock, siteConfigScenario, useDemoData } from './support/mock-control'
import type { MockRequest, MockScenario } from './support/mock-pms/server.mjs'

// UI-01…UI-03 trên bản build production: Hero Eyebrow và Slogan, nội dung theo ngôn ngữ, khối About và lưới
// tiện ích. PMS là mock: dữ liệu trình diễn theo M01 hoặc fixture canonical.

const fixture = (name: string) =>
  JSON.parse(
    readFileSync(
      join(process.cwd(), `docs/development/contracts/public-api-v1/fixtures/${name}.json`),
      'utf8',
    ),
  )

function content(changes: Record<string, unknown>): MockScenario {
  const base = fixture('website-content.localized-vi')
  return {
    kind: 'raw',
    status: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...base, content: { ...base.content, ...changes } }),
  }
}

const amenities = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    icon: ['BEACH', 'MOTORBIKE', 'WIFI', 'BREAKFAST', 'GARDEN', 'CAR'][index % 6],
    title: `Tiện ích ${index + 1}`,
    description: `Mô tả ngắn ${index + 1}`,
  }))

async function pmsRequests(request: APIRequestContext): Promise<MockRequest[]> {
  return (await request.get(`${MOCK_PMS_ORIGIN}/__mock/requests`)).json()
}

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)

const box = async (page: Page, selector: string) => {
  const result = await page.locator(selector).first().boundingBox()
  if (!result) throw new Error(`không thấy ${selector}`)
  return result
}

const settled = (page: Page) => expect(page.locator('main [aria-busy=true]')).toHaveCount(0)

test.afterEach(async ({ request }) => {
  await resetMock(request)
})

test.describe('Hero Eyebrow và Slogan', () => {
  for (const [width, height] of [
    [320, 700],
    [390, 844],
    [768, 1024],
    [1280, 800],
    [1440, 900],
  ] as const) {
    for (const path of ['/', '/en']) {
      test(`${path} ở ${width}px: đúng thứ tự, không đè header, thanh tìm phòng, không cuộn ngang`, async ({
        page,
        request,
      }) => {
        await useDemoData(request)
        await page.setViewportSize({ width, height })
        await page.goto(path)
        await settled(page)
        await page.evaluate(() => document.fonts.ready)
        const eyebrow = await box(page, '.mt-hero-eyebrow')
        const title = await box(page, '.mt-hero h1')
        const description = await box(page, '.mt-hero-description')
        const slogan = await box(page, '.mt-hero-slogan')
        const header = await box(page, 'header')
        const dock = await box(page, '.mt-banner-dock > div')
        // Từ 1280 khối chữ cách header ít nhất 56px (ADR 027).
        expect(eyebrow.y).toBeGreaterThanOrEqual(
          header.y + header.height + (width >= 1280 ? 55 : 0),
        )
        expect(title.y).toBeGreaterThanOrEqual(eyebrow.y + eyebrow.height)
        expect(description.y).toBeGreaterThanOrEqual(title.y + title.height - 1)
        expect(slogan.y).toBeGreaterThanOrEqual(description.y + description.height - 1)
        // Phần chữ đã xoay vẫn nằm trong chỗ của đoạn, phía trên thanh tìm phòng.
        const ink = await box(page, '.mt-hero-slogan-text')
        expect(ink.y + ink.height).toBeLessThanOrEqual(dock.y)
        expect(slogan.y + slogan.height).toBeLessThanOrEqual(dock.y + 1)
        expect(await overflow(page)).toBeLessThanOrEqual(0)
      })
    }
  }

  test('1440: banner thấp, chữ cách header 56px, thanh tìm phòng chồng 48px lên đáy', async ({
    page,
    request,
  }) => {
    await useDemoData(request)
    await page.setViewportSize({ width: 1440, height: 900 })
    for (const path of ['/', '/en']) {
      await page.goto(path)
      await settled(page)
      await page.evaluate(() => document.fonts.ready)
      const hero = await box(page, '.mt-hero')
      const form = await box(page, '.mt-banner-dock > div')
      const copy = await box(page, '.mt-hero-copy')
      // Tối thiểu 460; chữ cao hơn thì đúng bằng header 76, đệm 56, khối chữ và đệm 88.
      const expected = Math.max(460, 76 + 56 + copy.height + 88)
      expect(Math.abs(hero.height - expected), path).toBeLessThanOrEqual(1)
      expect(Math.abs(copy.y - 132), path).toBeLessThanOrEqual(2)
      expect(Math.round(hero.y + hero.height - form.y), path).toBe(48)
    }
  })

  for (const [width, overlap] of [
    [320, 24],
    [390, 24],
    [768, 24],
    [1280, 48],
    [1440, 48],
  ] as const) {
    test(`thanh tìm phòng nửa trên ảnh, không che slogan hay dải tiện ích ở ${width}px`, async ({
      page,
      request,
    }) => {
      await useDemoData(request)
      await page.setViewportSize({ width, height: 900 })
      for (const path of ['/', '/en']) {
        await page.goto(path)
        await settled(page)
        await page.evaluate(() => document.fonts.ready)
        const hero = await box(page, '.mt-hero')
        const form = await box(page, '.mt-banner-dock > div')
        const slogan = await box(page, '.mt-hero-slogan')
        const highlights = await box(page, '[aria-labelledby="home-highlights"] ul')
        expect(Math.round(hero.y + hero.height - form.y), path).toBe(overlap)
        expect(form.y - (slogan.y + slogan.height), path).toBeGreaterThanOrEqual(16)
        expect(highlights.y - (form.y + form.height), path).toBeGreaterThanOrEqual(24)
        expect(form.width, path).toBeLessThanOrEqual(1093)
        await expect(page.locator('.mt-hero-image')).toHaveCSS('object-fit', 'cover')
      }
    })
  }

  test('không eyebrow, không slogan: không phần tử rỗng, banner như trước', async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await enqueue(request, 'getWebsiteContent', content({ heroEyebrow: null, heroSlogan: null }))
    await page.goto('/')
    await settled(page)
    await expect(page.locator('.mt-hero')).toBeVisible()
    await expect(page.locator('.mt-hero-copy > *')).toHaveCount(2)
    await expect(page.locator('.mt-hero-eyebrow, .mt-hero-slogan')).toHaveCount(0)
    expect((await box(page, '.mt-hero')).height).toBeCloseTo(460, 0)
  })

  // Giới hạn nhập của PMS: eyebrow 50, slogan 60 ký tự trên hai dòng, tiêu đề 80, khẩu hiệu 120; chữ có dấu
  // chồng cao để thấy phần chữ viết tay không đè lên nhau hay ra ngoài banner.
  for (const width of [320, 390, 768, 1280, 1440]) {
    test(`nội dung dài tối đa ở ${width}px: đúng thứ tự, không đè, không cuộn ngang`, async ({
      page,
      request,
    }) => {
      const long = (length: number) =>
        'Kỳ nghỉ ở Vịnh Ữ Ẵng rạng rỡ '.repeat(5).slice(0, length).trim()
      const slogan = `${long(29)}\n${long(30)}`
      await page.setViewportSize({ width, height: 900 })
      await enqueue(request, 'getSiteConfig', siteConfigScenario({ tagline: long(120) }), 100)
      await enqueue(
        request,
        'getWebsiteContent',
        content({ heroTitle: long(80), heroEyebrow: long(50), heroSlogan: slogan }),
        100,
      )
      await page.goto('/')
      await settled(page)
      await page.evaluate(() => document.fonts.ready)
      const header = await box(page, 'header')
      let bottom = header.y + header.height
      for (const selector of [
        '.mt-hero-eyebrow',
        '.mt-hero h1',
        '.mt-hero-description',
        '.mt-hero-slogan',
      ]) {
        const own = await box(page, selector)
        expect(own.y, selector).toBeGreaterThanOrEqual(bottom - 1)
        expect(own.x + own.width, selector).toBeLessThanOrEqual(width)
        bottom = own.y + own.height
      }
      const ink = await box(page, '.mt-hero-slogan-text')
      const description = await box(page, '.mt-hero-description')
      const dock = await box(page, '.mt-banner-dock > div')
      expect(ink.y, 'chữ nghiêng không chạm mô tả').toBeGreaterThanOrEqual(
        description.y + description.height - 1,
      )
      expect(ink.y + ink.height, 'chữ nghiêng nằm trên thanh tìm phòng').toBeLessThanOrEqual(dock.y)
      expect(ink.x).toBeGreaterThanOrEqual(0)
      expect(ink.x + ink.width).toBeLessThanOrEqual(width)
      expect(await overflow(page)).toBeLessThanOrEqual(0)
    })
  }

  for (const missing of ['heroEyebrow', 'heroSlogan']) {
    test(`chỉ thiếu ${missing}`, async ({ page, request }) => {
      await enqueue(request, 'getWebsiteContent', content({ [missing]: null }))
      await page.goto('/')
      await expect(page.locator('.mt-hero-eyebrow, .mt-hero-slogan')).toHaveCount(1)
    })
  }
})

test.describe('dải điểm nổi bật', () => {
  for (const width of [320, 768, 1440]) {
    test(`mỗi mục icon riêng, tiêu đề và mô tả ở ${width}px`, async ({ page, request }) => {
      await useDemoData(request)
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/en')
      await settled(page)
      const items = page.locator('[aria-labelledby="home-highlights"] li')
      await expect(items).toHaveCount(4)
      await expect(items.locator('p:nth-of-type(2)')).toHaveText([
        'Just a few minutes walk',
        'Close to local attractions',
        'Stay connected',
        'Explore the island easily',
      ])
      const icons = await items
        .locator('svg')
        .evaluateAll((list) => list.map((icon) => icon.innerHTML))
      expect(new Set(icons).size).toBe(4)
      expect(await overflow(page)).toBeLessThanOrEqual(0)
    })
  }
})

test.describe('khối About và tiện ích', () => {
  test('1440: sáu tiện ích 3 × 2 bên phải; tiêu đề, đoạn, nút cùng một khối bên trái', async ({
    page,
    request,
  }) => {
    await useDemoData(request)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/en')
    await settled(page)
    const story = 'main section[aria-labelledby="home-story"]'
    const items = page.locator(`${story} li`)
    await expect(items).toHaveCount(6)
    await expect(items.locator('p:first-of-type')).toHaveText([
      'Beach Nearby',
      'Motorbike Rental',
      'Free Wi-Fi',
      'Breakfast',
      'Garden Area',
      'Electric Cart',
    ])
    const boxes = await items.evaluateAll((list) =>
      list.map((item) => {
        const rect = item.getBoundingClientRect()
        return { x: Math.round(rect.x), y: Math.round(rect.y) }
      }),
    )
    expect(new Set(boxes.map((item) => item.x)).size).toBe(3)
    expect(new Set(boxes.map((item) => item.y)).size).toBe(2)
    const heading = await box(page, `${story} h2`)
    const text = await box(page, `${story} h2 >> xpath=../../.. >> p.whitespace-pre-line`)
    const cta = await box(page, `${story} a`)
    expect(Math.abs(text.x - heading.x)).toBeLessThanOrEqual(1)
    expect(Math.abs(cta.x - heading.x)).toBeLessThanOrEqual(1)
    expect(text.y).toBeGreaterThan(heading.y)
    expect(cta.y).toBeGreaterThan(text.y)
    expect(Math.min(...boxes.map((item) => item.x))).toBeGreaterThan(heading.x + heading.width - 40)
  })

  for (const count of [0, 1, 3, 6, 8]) {
    for (const width of [320, 390, 768, 1280, 1440]) {
      test(`${count} tiện ích ở ${width}px: đúng số mục, không tràn`, async ({ page, request }) => {
        await enqueue(request, 'getWebsiteContent', content({ amenities: amenities(count) }))
        await page.setViewportSize({ width, height: 900 })
        await page.goto('/')
        await settled(page)
        const list = page.getByRole('list', { name: vi.home.story.amenities })
        await expect(list).toHaveCount(count === 0 ? 0 : 1)
        await expect(list.getByRole('listitem')).toHaveCount(Math.min(count, 6))
        const heading = await box(page, '#home-story')
        const cta = await box(page, `a[href="/about"].inline-flex >> text=${vi.home.story.cta}`)
        expect(Math.abs(cta.x - heading.x)).toBeLessThanOrEqual(1)
        if (count > 0) {
          const grid = await list.boundingBox()
          if (!grid) throw new Error('không thấy lưới')
          if (width >= 1280) expect(grid.x).toBeGreaterThan(heading.x + 200)
          else expect(grid.y).toBeGreaterThan(cta.y)
        }
        expect(await overflow(page)).toBeLessThanOrEqual(0)
      })
    }
  }
})

test.describe('nội dung theo ngôn ngữ', () => {
  test('đổi ngôn ngữ đổi cả nhãn và nội dung, không tải tài liệu, Back giữ đúng', async ({
    page,
    request,
  }) => {
    await useDemoData(request)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await settled(page)
    await expect(page.locator('.mt-hero-slogan')).toContainText('Kỳ nghỉ an yên')
    await expect(page.locator('main article').first()).toContainText('Phòng đơn')
    await page.evaluate(() => {
      ;(window as unknown as { marker: number }).marker = 1
    })
    const documents: string[] = []
    page.on('request', (item) => {
      if (item.resourceType() === 'document') documents.push(item.url())
    })
    await request.post(`${MOCK_PMS_ORIGIN}/__mock/reset`)
    await useDemoData(request)
    await page.locator('footer a[hreflang="en"]:visible').click()
    await expect(page).toHaveURL(/\/en$/)
    await settled(page)
    await expect(page.locator('.mt-hero-slogan')).toContainText('Good Stays')
    await expect(page.locator('main article').first()).toContainText('Single Room')
    await expect(page.getByRole('link', { name: en.home.story.cta })).toBeVisible()
    await expect(page.getByText('Beach Nearby')).toBeVisible()
    await expect(page.locator('footer')).toContainText('Comfortable stay.')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    // Mọi lời gọi nội dung của lượt này hỏi tiếng Anh, mỗi operation một lần (như khi mở trang).
    const calls = await pmsRequests(request)
    const reads = calls.filter((item) => !item.operation?.endsWith('Image'))
    expect(reads.map((item) => item.query)).toEqual(
      reads.map((item) =>
        item.operation === 'getWebsiteContent'
          ? { locale: 'en', include: 'gallery' }
          : { locale: 'en' },
      ),
    )
    expect(reads).toHaveLength(6)
    await page.goBack()
    await expect(page.locator('.mt-hero-slogan')).toContainText('Kỳ nghỉ an yên')
    expect(documents).toEqual([])
    expect(await page.evaluate(() => (window as unknown as { marker?: number }).marker)).toBe(1)
  })

  test('thiếu bản dịch: hiện bản gốc với lang="vi", không khóa dịch hay giá trị rỗng', async ({
    page,
  }) => {
    await page.goto('/en')
    await settled(page)
    const highlight = page.getByText('Bữa sáng kiểu địa phương')
    await expect(highlight).toHaveAttribute('lang', 'vi')
    await expect(page.getByText('50 m from the beach')).not.toHaveAttribute('lang', 'vi')
    await expect(page.getByText('Xe điện')).toHaveAttribute('lang', 'vi')
    await expect(page.locator('body')).not.toContainText(/undefined|\bnull\b|content\.|home\./)
  })
})

test.describe('chữ và chiều cao banner (ADR 027)', () => {
  const PAGES = [
    '/',
    '/en',
    '/rooms',
    '/en/rooms',
    '/gallery',
    '/en/gallery',
    '/about',
    '/en/about',
  ]
  // [bề rộng, cỡ eyebrow và mô tả, tiêu đề trang chủ, tiêu đề trang khác, chiều cao banner trang khác].
  // Chiều cao gồm phần header nằm trên ảnh: 192 + 64, 240 + 64, 318 + 76.
  const VIEWS = [
    [320, 18, 36, 32, 256],
    [390, 18, 36, 32, 256],
    [768, 20, 44, 38, 304],
    [1280, 22, 52, 44, 394],
    [1440, 22, 52, 44, 394],
  ] as const

  async function open(page: Page, path: string) {
    await page.goto(path)
    await settled(page)
    await expect(page.locator('main .mt-hero h1')).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
  }

  const copyStyles = (page: Page) =>
    page.evaluate(() => {
      const style = (node: Element) => {
        const own = getComputedStyle(node)
        return {
          script: own.fontFamily.includes('scriptVietnamese'),
          size: parseFloat(own.fontSize),
          weight: own.fontWeight,
          transform: own.textTransform,
          spacing: own.letterSpacing,
        }
      }
      return {
        parts: [...document.querySelectorAll('.mt-hero-copy > *')].map((node) => ({
          part: node.classList[0] ?? '',
          ...style(node),
        })),
        // Phông viết tay chỉ nằm trong khối chữ banner (và trích dẫn trang Giới thiệu, ADR 028): menu, nút,
        // form, thẻ, tiêu đề mục, footer giữ phông chung.
        outside: [...document.querySelectorAll('body *')].filter(
          (node) => !node.closest('.mt-hero-copy, .mt-quote-text') && style(node).script,
        ).length,
      }
    })

  for (const path of PAGES) {
    test(`${path}: phông viết tay, cỡ theo bề rộng, ngoài banner giữ phông chung`, async ({
      page,
      request,
    }) => {
      await useDemoData(request)
      await open(page, path)
      const home = path === '/' || path === '/en'
      for (const [width, small, homeTitle, pageTitle] of VIEWS) {
        await page.setViewportSize({ width, height: 900 })
        const { parts, outside } = await copyStyles(page)
        expect(outside, `ngoài banner @ ${width}`).toBe(0)
        expect(parts.length).toBeGreaterThanOrEqual(3)
        for (const part of parts) {
          expect(part.script, `${part.part} @ ${width}`).toBe(true)
          expect(part.transform, part.part).toBe('none')
          expect(part.spacing, part.part).toBe('normal')
          expect(part.weight, part.part).toBe('400')
          if (part.part === 'mt-hero-slogan') continue
          const expected = part.part === 'mt-hero-title' ? (home ? homeTitle : pageTitle) : small
          expect(part.size, `${part.part} @ ${width}`).toBe(expected)
        }
        expect(await overflow(page)).toBeLessThanOrEqual(0)
      }
    })
  }

  test('mọi ký tự Việt và Anh do đúng một phông vẽ, không xen phông hệ thống', async ({
    page,
    request,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'đọc phông thực dùng qua DevTools của Chromium')
    await useDemoData(request)
    await open(page, '/gallery')
    const letters = [...'aăâeêioôơuưy']
      .flatMap((vowel) => ['', '̀', '́', '̉', '̃', '̣'].map((tone) => (vowel + tone).normalize('NFC')))
      .join('')
    const sample = `${letters}đ ${letters.toUpperCase()}Đ ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789 .,;:!?'"()-–—’“”&%@/`
    await page.locator('.mt-hero-description').evaluate((node, text) => {
      node.textContent = text
    }, sample)
    await page.evaluate(() => document.fonts.ready)
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('DOM.enable')
    await cdp.send('CSS.enable')
    await expect
      .poll(async () => {
        const { root } = await cdp.send('DOM.getDocument', { depth: -1 })
        const { nodeId } = await cdp.send('DOM.querySelector', {
          nodeId: root.nodeId,
          selector: '.mt-hero-description',
        })
        const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId })
        return fonts.map((font) => `${font.familyName}:${font.isCustomFont}`)
      })
      .toEqual(['Oooh Baby:true'])
  })

  for (const locale of ['', '/en']) {
    test(`Phòng, Thư viện ảnh, Giới thiệu${locale}: cùng chiều cao, chữ thẳng hàng, thanh tìm phòng không che chữ hay danh sách`, async ({
      page,
      request,
    }) => {
      await useDemoData(request)
      for (const [width, , , , height] of VIEWS) {
        await page.setViewportSize({ width, height: 900 })
        const seen: Record<string, number[]> = {}
        for (const name of ['gallery', 'rooms', 'about']) {
          const path = `${locale}/${name}`
          await open(page, path)
          const hero = await box(page, 'main .mt-hero')
          test.skip(
            (await page.locator('main .mt-hero').getAttribute('data-has-image')) !== 'true',
            'máy không có ảnh banner',
          )
          // Ảnh bắt đầu từ mép trên, header nằm trên ảnh và không che chữ.
          const header = await box(page, 'header.mt-header')
          expect(hero.y, `${path} @ ${width}`).toBe(0)
          expect(header.y).toBe(0)
          expect((await box(page, '.mt-hero-image')).y).toBe(0)
          expect((await box(page, '.mt-hero-copy')).y).toBeGreaterThanOrEqual(header.height + 16)
          // Tiêu đề dài trên màn hẹp được phép làm banner cao thêm, không bao giờ thấp hơn.
          if (name === 'about') expect(Math.round(hero.height)).toBeGreaterThanOrEqual(height)
          if (name !== 'about' || width >= 768) {
            expect(Math.round(hero.height), `${path} @ ${width}`).toBe(height)
          }
          const tops = []
          for (const selector of ['.mt-hero-eyebrow', '.mt-hero h1', '.mt-hero-description']) {
            tops.push(Math.round((await box(page, selector)).y - hero.y))
          }
          seen[name] = tops
          // Ảnh nền phủ khung bằng cắt xén, không kéo giãn.
          await expect(page.locator('.mt-hero-image')).toHaveCSS('object-fit', 'cover')
          if (name !== 'rooms') continue
          const form = await box(page, '.mt-banner-dock > div')
          const copy = await box(page, '.mt-hero-copy')
          const list = await box(page, '#rooms-count')
          expect(form.y, 'thanh tìm phòng chồng lên đáy banner').toBeLessThan(hero.y + hero.height)
          expect(form.y, 'không che chữ').toBeGreaterThanOrEqual(copy.y + copy.height)
          expect(list.y, 'không chồng danh sách').toBeGreaterThanOrEqual(form.y + form.height + 24)
        }
        // Eyebrow và tiêu đề cùng vị trí; mô tả cùng vị trí khi eyebrow và tiêu đề đều một dòng.
        expect(seen.rooms, `vị trí chữ @ ${width}`).toEqual(seen.gallery)
        // Tiêu đề "Giới thiệu {khách sạn}" dài hơn nên có thể xuống dòng: eyebrow và tiêu đề vẫn cùng mép trên.
        expect(seen.about?.slice(0, 2), `vị trí chữ Giới thiệu @ ${width}`).toEqual(
          seen.gallery?.slice(0, 2),
        )
      }
    })
  }

  for (const width of [390, 1440]) {
    test(`header trên banner trang con giống hệt trang chủ ở ${width}px`, async ({
      page,
      request,
    }) => {
      await useDemoData(request)
      await page.setViewportSize({ width, height: 900 })
      const effects = async (path: string) => {
        await open(page, path)
        return page.evaluate(() => {
          const header = document.querySelector('header.mt-header') as HTMLElement
          const own = getComputedStyle(header)
          const scrim = getComputedStyle(header, '::before')
          const shade = document.querySelector('.mt-hero-shade')
          const menu = header.querySelector('a, button') as HTMLElement
          return {
            position: own.position,
            background: [own.backgroundColor, own.backgroundImage, own.boxShadow],
            height: header.getBoundingClientRect().height,
            gradient: [scrim.backgroundImage, scrim.bottom],
            shade: shade && [
              getComputedStyle(shade).top,
              getComputedStyle(shade).maskImage || getComputedStyle(shade).webkitMaskImage,
            ],
            text: getComputedStyle(menu).color,
          }
        })
      }
      const { shade: homeShade, ...homeHeader } = await effects('/')
      test.skip(homeShade === null, 'máy không có ảnh banner')
      const shades = []
      for (const path of ['/rooms', '/gallery', '/about']) {
        const { shade, ...header } = await effects(path)
        expect(header, path).toEqual(homeHeader)
        shades.push(shade)
        // Cuộn xuống: header ở nguyên đầu màn hình, đổi sang nền kem và chữ xanh đậm, chiều cao không đổi.
        await page.evaluate(() => window.scrollTo(0, 400))
        const bar = page.locator('header.mt-header')
        await expect(bar).toHaveCSS('background-color', 'rgb(251, 247, 241)')
        await expect(bar.locator('a').first()).toHaveCSS('color', 'rgb(23, 57, 31)')
        expect(await box(page, 'header.mt-header'), path).toMatchObject({
          y: 0,
          height: homeHeader.height,
        })
        // Quay lại đầu trang: khôi phục chữ trắng trên banner.
        await page.evaluate(() => window.scrollTo(0, 0))
        await expect(bar).toHaveCSS('background-color', 'rgba(0, 0, 0, 0.35)')
        await expect(bar.locator('a').first()).toHaveCSS('color', 'rgb(255, 255, 255)')
      }
      // Lớp tối dưới header giống nhau giữa các trang con; trang chủ chuyển dài hơn (ADR 027).
      expect(shades.slice(1)).toEqual([shades[0], shades[0]])
    })
  }

  for (const width of [320, 768, 1440]) {
    test(`tên khách sạn dài ở ${width}px: chữ xuống dòng trong banner, không cuộn ngang`, async ({
      page,
      request,
    }) => {
      const hotelName = 'Khu Nghỉ Dưỡng Ven Biển Ở Vịnh Ữ Ẵng Rạng Rỡ Bốn Mùa'
      await enqueue(request, 'getSiteConfig', siteConfigScenario({ hotelName }), 100)
      await page.setViewportSize({ width, height: 900 })
      for (const path of ['/rooms', '/gallery', '/about']) {
        await open(page, path)
        const hero = await box(page, 'main .mt-hero')
        const copy = await box(page, '.mt-hero-copy')
        expect(copy.y, path).toBeGreaterThanOrEqual(hero.y)
        expect(copy.y + copy.height, path).toBeLessThanOrEqual(hero.y + hero.height)
        expect(copy.x + copy.width, path).toBeLessThanOrEqual(width)
        if (path === '/rooms') {
          const form = await box(page, '.mt-banner-dock > div')
          expect(form.y).toBeGreaterThanOrEqual(copy.y + copy.height)
        }
        expect(await overflow(page)).toBeLessThanOrEqual(0)
      }
    })
  }
})
