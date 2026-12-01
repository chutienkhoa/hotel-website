import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import en from '../messages/en.json'
import vi from '../messages/vi.json'
import { E2E_ORIGIN, MOCK_PMS_ORIGIN, SECRET_SENTINEL } from './support/env'
import { enqueue, resetMock, useDemoData } from './support/mock-control'
import { fixture } from './support/pms-contract'
import type { MockRequest, MockScenario } from './support/mock-pms/server.mjs'

// Trang Giới thiệu (mockup about-v2, ADR 028) trên bản build production. Dữ liệu trình diễn của mock mang đúng
// chữ của mockup nên số đo phản ánh trang nghiệm thu.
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

for (const { locale, messages, path, headings, features, rooms, commitments } of [
  {
    locale: 'vi',
    messages: vi,
    path: '/about',
    headings: ['Một mái nhà nhỏ bên biển Nha Trang', 'Tận tâm trong từng chi tiết'],
    features: ['Không gian riêng tư', 'Phong cách tinh tế', 'Hiếu khách chân thành'],
    rooms: '/rooms',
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
    headings: ['A little home by the sea in Nha Trang', 'Care in every detail'],
    features: ['Private spaces', 'Refined style', 'Genuine hospitality'],
    rooms: '/en/rooms',
    commitments: [
      'Friendly and attentive service',
      'Clean, comfortable and well-equipped rooms',
      'Peaceful and safe environment',
      'Great location to explore the city',
    ],
  },
] as const) {
  test(`giới thiệu (${locale}): nội dung PMS, metadata, không lỗi, hai lời gọi`, async ({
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

  test(`nút phòng nghỉ (${locale}): sang danh mục đúng ngôn ngữ, không tải lại tài liệu`, async ({
    page,
    request,
  }) => {
    await useDemoData(request)
    await open(page, path)
    await page.evaluate(() => Object.assign(window, { sameDocument: true }))
    const cta = page.getByRole('link', { name: messages.about.stay.cta })
    await expect(cta).toHaveAttribute('href', rooms)
    await cta.click()
    await expect(page).toHaveURL(new RegExp(`${rooms}$`))
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    expect(await page.evaluate(() => 'sameDocument' in window)).toBe(true)
  })
}

const style = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((node) => {
      const value = getComputedStyle(node)
      return {
        size: `${parseFloat(value.fontSize)}/${parseFloat(value.lineHeight)}`,
        family: value.fontFamily,
        weight: value.fontWeight,
        color: value.color,
        spacing: value.letterSpacing,
        background: value.backgroundColor,
        shadow: value.boxShadow,
      }
    })

test('1440px: bố cục, chữ và màu theo mockup about-v2', async ({ page, request }) => {
  await useDemoData(request)
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page, '/about')
  const near = (actual: number, expected: number, tolerance: number, what: string) =>
    expect(Math.abs(actual - expected), `${what}: ${actual} ≈ ${expected}`).toBeLessThanOrEqual(
      tolerance,
    )
  const middle = (found: { y: number; height: number }) => found.y + found.height / 2
  const GREEN = 'rgb(23, 57, 31)'
  const BODY = 'rgb(82, 87, 79)'

  // Câu chuyện: chữ : ảnh ≈ 40 : 60, đoạn văn không quá 480px, hai khối cùng tâm dọc, đường kẻ 80px.
  const storyImage = await box(page, `${band('about-story')} img`)
  const storyText = await box(page, `${band('about-story')} div:has(> #about-story)`)
  near(storyText.width / (storyText.width + storyImage.width), 0.4, 0.01, 'tỉ lệ cột chữ')
  near(middle(storyText), middle(storyImage), 2, 'tâm dọc câu chuyện')
  expect(
    (await box(page, `${band('about-story')} div[class*="space-y"]`)).width,
  ).toBeLessThanOrEqual(480)
  const rule = await box(page, '#about-story + span')
  expect([rule.width, rule.height]).toEqual([80, 3])

  // Dịch vụ: ảnh trái, hai khối cùng tâm dọc, cam kết hai cột đọc theo cột.
  const stayImage = await box(page, `${band('about-stay')} img`)
  const stayText = await box(page, `${band('about-stay')} div:has(> #about-stay)`)
  near(middle(stayText), middle(stayImage), 2, 'tâm dọc dịch vụ')
  const checks = []
  for (const item of await page.locator(`${band('about-stay')} li`).all()) {
    checks.push(await item.boundingBox())
  }
  expect(checks[1]?.x).toBe(checks[0]?.x)
  expect(checks[2]?.y).toBe(checks[0]?.y)
  expect(checks[2]?.x ?? 0).toBeGreaterThan(checks[0]?.x ?? 0)

  // Ba cột rộng bằng nhau trên dải olive, icon trong nền tròn, không đổ bóng.
  const columns = []
  for (const column of await page.locator(`${band('about-features')} li`).all()) {
    columns.push(await column.boundingBox())
  }
  expect(new Set(columns.map((size) => Math.round(size?.width ?? 0))).size).toBe(1)
  expect(new Set(columns.map((size) => Math.round(size?.y ?? 0))).size).toBe(1)
  const panel = await style(page, `${band('about-features')} > div`)
  expect(panel.background).toBe('rgb(240, 240, 229)')
  expect(panel.shadow).toBe('none')
  expect((await style(page, `${band('about-features')} li`)).shadow).toBe('none')
  const circle = await box(page, `${band('about-features')} li > span`)
  expect([circle.width, circle.height]).toEqual([64, 64])

  // Mọi chữ là Reddit Sans; tiêu đề mục đậm 600, giãn dòng 1,25.
  for (const id of ['about-story', 'about-features', 'about-stay']) {
    const title = await style(page, `#${id}`)
    expect(title.size, id).toBe('42/52.5')
    expect(title.weight, id).toBe('600')
    expect(title.family, id).toContain('bodyVietnamese')
    expect(title.color, id).toBe(GREEN)
  }
  const subtitle = await style(page, `${band('about-features')} h3`)
  expect(subtitle.size).toMatch(/^22\//)
  expect(subtitle.family).toContain('bodyVietnamese')
  for (const selector of [
    `${band('about-story')} div[class*="space-y"] p`,
    `${band('about-features')} li p`,
    `${band('about-stay')} div[class*="space-y"] p`,
  ]) {
    const body = await style(page, selector)
    expect(body.size, selector).toBe('16/28')
    expect(body.color, selector).toBe(BODY)
    expect(body.family, selector).toContain('bodyVietnamese')
  }
  const eyebrow = await style(page, `${band('about-story')} p`)
  expect(eyebrow.size).toMatch(/^13\//)
  expect(eyebrow.spacing).toBe('2px')

  // Trích dẫn giữ nguyên: dải 210, chữ viết tay căn giữa ở 60,6% bề rộng, vạch 83px, chữ không đè cọ.
  const quoteBand = await box(page, '.mt-quote')
  const quote = await box(page, '.mt-quote-text')
  const art = await box(page, '.mt-quote-art')
  near(quoteBand.height, 210, 6, 'cao dải trích dẫn')
  near(quote.x + quote.width / 2, 873, 6, 'tâm chữ')
  expect(quote.x, 'chữ ngoài vùng cọ').toBeGreaterThan(art.x + art.width * 0.7)
  near((await box(page, '.mt-quote-figure > span')).width, 83, 1, 'vạch')
})

for (const width of [320, 390, 768, 1024, 1280, 1440]) {
  test(`bố cục ${width}px: thứ tự ảnh và chữ, cỡ tiêu đề, không cuộn ngang, trích dẫn không đè cọ`, async ({
    page,
    request,
  }) => {
    await useDemoData(request)
    await page.setViewportSize({ width, height: 900 })
    for (const path of ['/about', '/en/about']) {
      await open(page, path)
      const stacked = width < 1024
      for (const [id, imageFirst] of [
        ['about-story', false],
        ['about-stay', true],
      ] as const) {
        const text = await box(page, `#${id}`)
        const image = await box(page, `${band(id)} img`)
        if (stacked) expect(image.y + image.height, id).toBeLessThanOrEqual(text.y)
        else if (imageFirst) expect(image.x + image.width, id).toBeLessThan(text.x)
        else expect(image.x, id).toBeGreaterThan(text.x + text.width)
        const size = width < 768 ? 30 : width < 1280 ? 36 : 42
        expect((await style(page, `#${id}`)).size, id).toMatch(new RegExp(`^${size}/`))
      }
      const tops = new Set<number>()
      for (const column of await page.locator(`${band('about-features')} li`).all()) {
        tops.add(Math.round((await column.boundingBox())?.y ?? -1))
      }
      expect(tops.size).toBe(stacked ? 3 : 1)
      const art = await box(page, '.mt-quote-art')
      const quote = await box(page, '.mt-quote-text')
      if (width < 1280) expect(quote.y).toBeGreaterThanOrEqual(art.y + art.height)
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
