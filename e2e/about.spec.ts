import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import en from '../messages/en.json'
import vi from '../messages/vi.json'
import { E2E_ORIGIN, MOCK_PMS_ORIGIN, SECRET_SENTINEL } from './support/env'
import { enqueue, resetMock, useDemoData } from './support/mock-control'
import { fixture } from './support/pms-contract'
import type { MockRequest, MockScenario } from './support/mock-pms/server.mjs'

// Trang Giới thiệu (FE-05, M11, ADR 028) trên bản build production. Dữ liệu trình diễn của mock mang đúng
// khung chữ của M11 nên số đo so được với mockup (quy về khung 1440).
test.afterEach(async ({ request }) => {
  await resetMock(request)
})

const calls = async (request: APIRequestContext): Promise<MockRequest[]> =>
  (await request.get(`${MOCK_PMS_ORIGIN}/__mock/requests`)).json()

const json = (body: unknown): MockScenario => ({
  kind: 'raw',
  status: 200,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

const box = async (page: Page, selector: string) => {
  const found = await page.locator(selector).first().boundingBox()
  if (!found) throw new Error(`Không thấy ${selector}`)
  return found
}

const band = (id: string) => `section[aria-labelledby="${id}"]`

async function open(page: Page, path: string) {
  await page.goto(path)
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => document.fonts.ready)
}

for (const { locale, messages, path, headings, features, commitments } of [
  {
    locale: 'vi',
    messages: vi,
    path: '/about',
    headings: ['Mái nhà ở Nha Trang', 'Một kỳ nghỉ đáng nhớ'],
    features: ['Không gian lưu trú', 'Phong cách thiết kế', 'Trải nghiệm nghỉ dưỡng'],
    commitments: [
      'Phục vụ thân thiện, tận tình',
      'Phòng sạch sẽ, thoải mái và đầy đủ tiện nghi',
      'Môi trường yên bình, an toàn',
      'Vị trí thuận tiện để khám phá thành phố',
    ],
  },
  {
    locale: 'en',
    messages: en,
    path: '/en/about',
    headings: ['A Home in Nha Trang', 'A Stay to Remember'],
    features: ['The House', 'The Design', 'The Experience'],
    commitments: [
      'Friendly and attentive service',
      'Clean, comfortable and well-equipped rooms',
      'Peaceful and safe environment',
      'Great location to explore the city',
    ],
  },
] as const) {
  test(`giới thiệu (${locale}): nội dung PMS theo M11, metadata, không lỗi, hai lời gọi`, async ({
    page,
    request,
  }) => {
    await resetMock(request)
    await useDemoData(request)
    await page.setViewportSize({ width: 1440, height: 900 })
    const errors: string[] = []
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
    const response = await page.goto(path)
    expect(response?.status()).toBe(200)
    await page.waitForLoadState('networkidle')
    // Tên khách sạn của dữ liệu trình diễn.
    const hotel = 'Sunset House'
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      messages.about.title.replace('{hotel}', hotel),
    )
    await expect(page).toHaveTitle(`${messages.shell.nav.about} | ${hotel}`)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `${E2E_ORIGIN}${path}`,
    )
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'index, follow')
    await expect(
      page
        .getByRole('navigation', { name: messages.shell.nav.label, exact: true })
        .locator(`a[href="${path}"][aria-current="page"]`),
    ).toBeVisible()

    await expect(page.getByRole('heading', { level: 2 })).toHaveText([
      headings[0],
      messages.about.features.title,
      headings[1],
    ])
    await expect(page.locator(`${band('about-story')} div[class*="space-y"] > p`)).toHaveCount(2)
    await expect(page.locator(`${band('about-features')} h3`)).toHaveText([...features])
    await expect(page.locator(`${band('about-stay')} li`)).toHaveText([...commitments])
    for (const id of ['about-story', 'about-stay']) {
      await expect(page.locator(`${band(id)} img`)).toHaveAttribute('src', /%2Fmedia%2Fgallery%2F/)
    }
    await expect(page.locator('main blockquote')).toHaveText(/^“.+”$/)
    const quoteFont = await page
      .locator('.mt-quote-text')
      .evaluate((node) => getComputedStyle(node).fontFamily)
    expect(quoteFont).toContain('scriptVietnamese')
    await expect(page.locator('main form, main iframe')).toHaveCount(0)

    // Ảnh PMS và ảnh trang trí tải được.
    for (const image of await page.locator('main img').all()) {
      await image.scrollIntoViewIfNeeded()
      await expect
        .poll(() => image.evaluate((node: HTMLImageElement) => node.naturalWidth))
        .toBeGreaterThan(0)
    }
    expect(errors).toEqual([])
    const operations = (await calls(request))
      .map((call) => call.operation)
      .filter((operation) => !operation?.endsWith('Image'))
    expect(operations.sort()).toEqual(['getSiteConfig', 'getWebsiteContent'])
    expect(await page.content()).not.toContain(SECRET_SENTINEL)
  })
}

test('1440px: bố cục và ảnh theo M11; chữ, icon theo cỡ PO duyệt', async ({ page, request }) => {
  await useDemoData(request)
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page, '/en/about')
  const near = (actual: number, expected: number, tolerance: number, what: string) =>
    expect(Math.abs(actual - expected), `${what}: ${actual} ≈ ${expected}`).toBeLessThanOrEqual(
      tolerance,
    )

  // Câu chuyện: chữ ≈ 508, ảnh ≈ 742 × 400, khối chữ ngang mép trên ảnh, tiêu đề một dòng.
  const story = await box(page, band('about-story'))
  const storyImage = await box(page, `${band('about-story')} img`)
  const storyEyebrow = await box(page, `${band('about-story')} p`)
  const storyTitle = await box(page, '#about-story')
  near(story.height, 481, 6, 'cao dải câu chuyện')
  near(storyImage.x, 626, 4, 'mép trái ảnh')
  near(storyImage.width, 742, 4, 'rộng ảnh')
  near(storyImage.height, 400, 4, 'cao ảnh')
  near(storyImage.y - story.y, 44, 2, 'lề trên')
  near(storyEyebrow.y - storyImage.y, 10, 3, 'eyebrow ngang mép trên ảnh')
  expect(storyTitle.height, 'tiêu đề một dòng').toBeLessThan(70)

  // Ba cột rộng bằng nhau, hai vạch dọc.
  const columns = await page.locator(`${band('about-features')} li`).all()
  const sizes = []
  for (const column of columns) sizes.push(await column.boundingBox())
  expect(new Set(sizes.map((size) => Math.round(size?.width ?? 0))).size).toBe(1)
  expect(new Set(sizes.map((size) => Math.round(size?.y ?? 0))).size).toBe(1)
  near((await box(page, band('about-features'))).height, 219, 8, 'cao dải đặc trưng')
  for (const selector of [`${band('about-features')} svg`, `${band('about-stay')} svg`]) {
    const icon = await box(page, selector)
    const size = selector.includes('features') ? 32 : 18
    expect([icon.width, icon.height], selector).toEqual([size, size])
  }
  // Cỡ chữ và giãn dòng PO duyệt 2026-11-30.
  const type = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((node) => {
        const style = getComputedStyle(node)
        return `${parseFloat(style.fontSize)}/${parseFloat(style.lineHeight)}`
      })
  for (const id of ['about-story', 'about-stay']) {
    expect(await type(`#${id}`), id).toMatch(/^32\//)
    expect(await type(`${band(id)} p`), `eyebrow ${id}`).toMatch(/^12\//)
    expect(await type(`${band(id)} div[class*="space-y"] p`), `thân ${id}`).toBe('15/24')
  }
  expect(await type(`${band('about-features')} h3`)).toMatch(/^22\//)
  expect(await type(`${band('about-features')} li p`)).toBe('15/24')
  expect(await type(`${band('about-stay')} li span`)).toBe('15/24')
  for (const text of await page.locator(`${band('about-features')} li p`).all()) {
    expect(
      Math.round(((await text.boundingBox())?.height ?? 0) / 24),
      'mô tả 2–3 dòng',
    ).toBeLessThanOrEqual(3)
  }

  // Dịch vụ: ảnh ≈ 700 × 419 trái, chữ phải ngang mép trên, bốn cam kết cách nhau 40px.
  const stay = await box(page, band('about-stay'))
  const stayImage = await box(page, `${band('about-stay')} img`)
  const stayEyebrow = await box(page, `${band('about-stay')} p`)
  near(stay.height, 495, 8, 'cao dải dịch vụ')
  near(stayImage.x, 72, 2, 'mép trái ảnh')
  near(stayImage.width, 700, 4, 'rộng ảnh')
  near(stayImage.height, 419, 4, 'cao ảnh')
  near(stayEyebrow.x, 843, 4, 'mép trái chữ')
  near(stayEyebrow.y - stayImage.y, 9, 3, 'eyebrow ngang mép trên ảnh')
  const checks = await page.locator(`${band('about-stay')} li`).all()
  const first = await checks[0]?.boundingBox()
  const last = await checks[3]?.boundingBox()
  near(((last?.y ?? 0) - (first?.y ?? 0)) / 3, 34, 2, 'khoảng cách cam kết')

  // Trích dẫn: dải 210, chữ căn giữa ở 60,6% bề rộng, vạch 83px, chữ không đè cọ.
  const quoteBand = await box(page, '.mt-quote')
  const quote = await box(page, '.mt-quote-text')
  const art = await box(page, '.mt-quote-art')
  near(quoteBand.height, 210, 6, 'cao dải trích dẫn')
  near(quote.x + quote.width / 2, 873, 6, 'tâm chữ')
  expect(quote.x, 'chữ ngoài vùng cọ').toBeGreaterThan(art.x + art.width * 0.7)
  near((await box(page, '.mt-quote-figure > span')).width, 83, 1, 'vạch')
})

for (const width of [320, 390, 768, 1280, 1440]) {
  test(`bố cục ${width}px: thứ tự ảnh và chữ, không cuộn ngang, trích dẫn không đè cọ`, async ({
    page,
    request,
  }) => {
    await useDemoData(request)
    await page.setViewportSize({ width, height: 900 })
    for (const path of ['/about', '/en/about']) {
      await open(page, path)
      const stacked = width < 1280
      for (const [id, imageFirst] of [
        ['about-story', false],
        ['about-stay', true],
      ] as const) {
        const text = await box(page, `#${id}`)
        const image = await box(page, `${band(id)} img`)
        if (stacked) expect(image.y + image.height, id).toBeLessThanOrEqual(text.y)
        else if (imageFirst) expect(image.x + image.width, id).toBeLessThan(text.x)
        else expect(image.x, id).toBeGreaterThan(text.x + text.width)
      }
      const columns = await page.locator(`${band('about-features')} li`).all()
      const tops = new Set<number>()
      for (const column of columns) tops.add(Math.round((await column.boundingBox())?.y ?? -1))
      expect(tops.size).toBe(width < 768 ? 3 : 1)
      const art = await box(page, '.mt-quote-art')
      const quote = await box(page, '.mt-quote-text')
      if (stacked) expect(quote.y).toBeGreaterThanOrEqual(art.y + art.height)
      else expect(quote.x).toBeGreaterThan(art.x + art.width * 0.7)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
        path,
      ).toBeLessThanOrEqual(0)
    }
  })
}

const content = () => fixture('website-content.localized-vi.about') as Record<string, unknown>
const NOTHING = {
  story: { title: null, body: null, image: null },
  features: [],
  hospitality: { title: null, body: null, image: null, commitments: [] },
}

test('khách sạn chưa nhập trang và không khẩu hiệu: banner, thông báo kèm liên hệ, noindex', async ({
  page,
  request,
}) => {
  await enqueue(request, 'getWebsiteContent', json({ ...content(), about: NOTHING }))
  const site = fixture('site-config.localized-vi') as Record<string, unknown>
  await enqueue(request, 'getSiteConfig', json({ ...site, tagline: '' }))
  await page.goto('/about')
  await expect(page.getByRole('heading', { level: 2 })).toHaveText([vi.about.empty.title])
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  await expect(page.locator('main blockquote')).toHaveCount(0)
})

test('chưa nhập trang nhưng có khẩu hiệu: chỉ banner và trích dẫn, không lấy dữ liệu trang chủ', async ({
  page,
  request,
}) => {
  await enqueue(request, 'getWebsiteContent', json({ ...content(), about: NOTHING }))
  await page.goto('/about')
  await expect(page.locator('main blockquote')).toHaveCount(1)
  await expect(page.locator('main section[aria-labelledby]')).toHaveCount(0)
  await expect(page.locator('main img')).toHaveCount(
    (await page.locator('main .mt-hero img').count()) + 1,
  )
})

test('nội dung công bố lỗi: gián đoạn trong vỏ, noindex, Thử lại', async ({ page, request }) => {
  await enqueue(request, 'getWebsiteContent', { kind: 'fixture', fixture: 'error.rate-limited' })
  await page.goto('/about')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(vi.home.unavailable.title)
  await expect(page.locator('header.mt-header')).toBeVisible()
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  expect(await page.content()).not.toContain('RATE_LIMITED')
  await resetMock(request)
  await page.locator('main').getByRole('link', { name: vi.states.retry }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Sunrise Boutique Hotel')
})

test('sitemap có /about khi nội dung đủ điều kiện', async ({ request }) => {
  await useDemoData(request)
  const body = await (await request.get('/sitemap.xml')).text()
  expect(body).toContain(`<loc>${E2E_ORIGIN}/about</loc>`)
  expect(body).toContain(`<loc>${E2E_ORIGIN}/en/about</loc>`)
})
