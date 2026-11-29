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
        const dock = await box(page, '.mt-hero-dock')
        expect(eyebrow.y).toBeGreaterThanOrEqual(
          header.y + header.height + (width >= 1280 ? 79 : 0),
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

  test('1440: đủ eyebrow và slogan với chữ ngắn, banner giữ chiều cao của M01', async ({
    page,
    request,
  }) => {
    await useDemoData(request)
    await page.setViewportSize({ width: 1440, height: 900 })
    for (const path of ['/', '/en']) {
      await page.goto(path)
      await settled(page)
      await page.evaluate(() => document.fonts.ready)
      expect(Math.round((await box(page, '.mt-hero')).height), path).toBe(572)
      expect(Math.round((await box(page, '.mt-hero-dock')).y), path).toBe(448)
    }
  })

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
    expect((await box(page, '.mt-hero')).height).toBeCloseTo(572, 0)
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
      const dock = await box(page, '.mt-hero-dock')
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
    expect(
      calls.filter((item) => item.operation !== 'getRoomTypeImage').map((c) => c.query),
    ).toEqual(Array.from({ length: 6 }, () => ({ locale: 'en' })))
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
