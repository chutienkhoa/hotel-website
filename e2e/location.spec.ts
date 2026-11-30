import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import en from '../messages/en.json'
import vi from '../messages/vi.json'
import { E2E_ORIGIN, MOCK_PMS_ORIGIN, SECRET_SENTINEL } from './support/env'
import { stubMap } from './support/map'
import { enqueue, resetMock, useDemoData } from './support/mock-control'
import { fixture } from './support/pms-contract'
import type { MockRequest, MockScenario } from './support/mock-pms/server.mjs'

// Trang Vị trí (FE-05, M12, ADR 029) trên bản build production. Dữ liệu trình diễn của mock mang đúng khung của
// M12 nên số đo so được với mockup (quy về khung 1440). Bản đồ Google được chặn và thay bằng trang giả: test
// không gọi ra ngoài.
test.beforeEach(async ({ context }) => {
  await stubMap(context)
})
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

async function loadImages(page: Page) {
  for (const image of await page.locator('main img:visible').all()) {
    await image.scrollIntoViewIfNeeded()
    await expect
      .poll(() => image.evaluate((node: HTMLImageElement) => node.naturalWidth))
      .toBeGreaterThan(0)
  }
}

for (const { locale, messages, path, headings, places, time } of [
  {
    locale: 'vi',
    messages: vi,
    path: '/location',
    headings: ['Ngay trung tâm Phú Quốc', 'Lên kế hoạch đến Phú Quốc'],
    places: ['Chợ đêm Dương Đông', 'Bãi Dài', 'Dinh Cậu', 'Cáp treo Hòn Thơm'],
    time: ['≈ 15–20 phút', '(8,6 km)', '≈ 10 phút'],
  },
  {
    locale: 'en',
    messages: en,
    path: '/en/location',
    headings: ['In the Heart of Phu Quoc', 'Plan Your Trip to Phu Quoc'],
    places: ['Duong Dong Night Market', 'Long Beach', 'Dinh Cau Temple', 'Hon Thom Cable Car'],
    time: ['≈ 15–20 minutes', '(8.6 km)', '≈ 10 minutes'],
  },
] as const) {
  test(`vị trí (${locale}): nội dung PMS theo M12, metadata, không lỗi, hai lời gọi`, async ({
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
    const hotel = 'Sunset House'
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(messages.location.title)
    await expect(page).toHaveTitle(`${messages.shell.nav.location} | ${hotel}`)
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
    await expect(page.getByRole('navigation', { name: messages.ui.breadcrumb })).toContainText(
      messages.shell.nav.location,
    )
    await expect(page.getByRole('heading', { level: 2 })).toHaveText([
      headings[0],
      messages.location.routes.title.replace('{hotel}', hotel),
      messages.location.attractions.title.replace('{hotel}', hotel),
      headings[1],
    ])
    await expect(page.locator(`${band('location-attractions')} h3`)).toHaveText([...places])
    for (const text of time) await expect(page.locator(band('location-routes'))).toContainText(text)

    // Bốn địa điểm: không có nút "Xem tất cả".
    await expect(page.getByRole('button', { name: messages.location.attractions.all })).toHaveCount(
      0,
    )

    const map = page.locator('main iframe')
    await expect(map).toHaveCount(1)
    await expect(map).toHaveAttribute('src', /^https:\/\/www\.google\.com\/maps\/embed\?pb=/)
    await expect(map).toHaveAttribute('loading', 'lazy')
    await expect(map).toHaveAttribute(
      'title',
      messages.location.map.title.replace('{hotel}', hotel),
    )

    const directions = page.locator('main a[target="_blank"]')
    await expect(directions).toHaveCount(2)
    for (const link of await directions.all()) {
      await expect(link).toHaveAttribute('href', 'https://maps.example.com/demo-location')
      await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    }
    await expect(page.locator('main a[href="tel:+84900000000"]')).toBeVisible()
    await expect(page.locator('main a[href="mailto:stay@example.com"]')).toBeVisible()
    await expect(page.locator('main form')).toHaveCount(0)

    await loadImages(page)
    expect(await page.locator('main img').count()).toBe(8)
    expect(errors).toEqual([])
    const operations = (await calls(request))
      .map((call) => call.operation)
      .filter((operation) => !operation?.endsWith('Image'))
    expect(operations.sort()).toEqual(['getSiteConfig', 'getWebsiteContent'])
    expect(await page.content()).not.toContain(SECRET_SENTINEL)
  })
}

test('1440px: bố cục và tỉ lệ theo M12; chữ, icon theo cỡ của trang Giới thiệu', async ({
  page,
  request,
}) => {
  await useDemoData(request)
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page, '/en/location')
  await loadImages(page)
  await page.evaluate(() => window.scrollTo(0, 0))
  const near = (actual: number, expected: number, tolerance: number, what: string) =>
    expect(Math.abs(actual - expected), `${what}: ${actual} ≈ ${expected}`).toBeLessThanOrEqual(
      tolerance,
    )

  // Banner chuẩn ADR 027 (318 dưới header 76).
  near((await box(page, '.mt-hero')).height, 394, 1, 'cao banner')

  // Bản đồ và thẻ liên hệ: 840 : 425 trên bề rộng 1296, khe 20, cùng chiều cao.
  const map = await box(page, `${band('location-intro')} iframe`)
  const card = await box(page, `${band('location-intro')} [role="group"]`)
  near(map.x, 72, 2, 'mép trái bản đồ')
  near(map.width, 847, 4, 'rộng bản đồ')
  near(map.height, 424, 4, 'cao bản đồ')
  near(card.x - (map.x + map.width), 20, 1, 'khe')
  near(card.width, 429, 4, 'rộng thẻ')
  near(card.y, map.y, 1, 'cùng mép trên')
  near(card.height, map.height, 1, 'cùng chiều cao')
  await expect(page.locator(`${band('location-intro')} [role="group"] .border-t`)).toHaveCount(2)

  // Hai thẻ đường đi cạnh nhau, ảnh ≈ 191 × 197 bên trái chữ.
  const routes = await page.locator(`${band('location-routes')} li`).all()
  const first = await routes[0]?.boundingBox()
  const second = await routes[1]?.boundingBox()
  near(first?.width ?? 0, 639, 3, 'rộng thẻ đường đi')
  near((second?.x ?? 0) - ((first?.x ?? 0) + (first?.width ?? 0)), 18, 1, 'khe thẻ')
  near(second?.y ?? 0, first?.y ?? -9, 1, 'cùng hàng')
  near(first?.height ?? 0, 223, 20, 'cao thẻ')
  const routeImage = await box(page, `${band('location-routes')} li img`)
  const routeTitle = await box(page, `${band('location-routes')} li h3`)
  near(routeImage.width, 191, 2, 'rộng ảnh đường đi')
  near(routeImage.height, 197, 20, 'cao ảnh đường đi')
  expect(routeTitle.x).toBeGreaterThan(routeImage.x + routeImage.width)

  // Bốn thẻ địa điểm một hàng, ảnh tỉ lệ 1,94, nhãn km ở góc dưới trái.
  const cards = await page.locator(`${band('location-attractions')} li`).all()
  const tops = new Set<number>()
  for (const item of cards) tops.add(Math.round((await item.boundingBox())?.y ?? -1))
  expect(tops.size).toBe(1)
  const picture = await box(page, `${band('location-attractions')} li img`)
  near(picture.width, 314, 3, 'rộng ảnh địa điểm')
  near(picture.width / picture.height, 1.94, 0.03, 'tỉ lệ ảnh địa điểm')
  const badge = await box(page, `${band('location-attractions')} li p`)
  near(badge.x - picture.x, 8, 2, 'nhãn lề trái')
  near(picture.y + picture.height - (badge.y + badge.height), 8, 2, 'nhãn lề dưới')

  // Dải cuối tràn ngang: ảnh trái ≈ 53%, chữ từ ≈ 55%.
  const cta = await box(page, '.mt-cta')
  const art = await box(page, '.mt-cta-art')
  const title = await box(page, '#location-closing')
  near(cta.x, 0, 1, 'tràn trái')
  near(cta.width, 1440, 16, 'tràn ngang')
  near(cta.height, 253, 20, 'cao dải')
  near(art.width / cta.width, 0.53, 0.01, 'rộng ảnh dải')
  near(title.x / cta.width, 0.57, 0.02, 'mép chữ')

  // Cỡ chữ và icon như trang Giới thiệu.
  const type = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((node) => {
        const style = getComputedStyle(node)
        return `${parseFloat(style.fontSize)}/${parseFloat(style.lineHeight)}`
      })
  for (const id of ['location-intro', 'location-routes', 'location-attractions']) {
    expect(await type(`#${id}`), id).toMatch(/^32\//)
    expect(await type(`${band(id)} p`), `eyebrow ${id}`).toMatch(/^12\//)
  }
  expect(await type(`${band('location-intro')} div[class*="space-y"] p`)).toBe('15/24')
  for (const selector of [
    `${band('location-intro')} h3`,
    `${band('location-routes')} h3`,
    `${band('location-attractions')} h3`,
  ]) {
    expect(await type(selector), selector).toMatch(/^22\//)
  }
  for (const selector of [
    `${band('location-intro')} [role="group"] svg`,
    `${band('location-routes')} li svg`,
  ]) {
    const icon = await box(page, selector)
    expect([icon.width, icon.height], selector).toEqual([32, 32])
  }
  const font = await page
    .locator('#location-closing')
    .evaluate((node) => getComputedStyle(node).fontFamily)
  expect(font).toContain('bodyVietnamese')
})

for (const width of [320, 390, 768, 1280, 1440]) {
  test(`bố cục ${width}px: thứ tự khối, không cuộn ngang, chữ không tràn thẻ`, async ({
    page,
    request,
  }) => {
    await useDemoData(request)
    await page.setViewportSize({ width, height: 900 })
    for (const path of ['/location', '/en/location']) {
      await open(page, path)
      const wide = width >= 1280
      const map = await box(page, `${band('location-intro')} iframe`)
      const card = await box(page, `${band('location-intro')} [role="group"]`)
      if (wide) expect(card.x).toBeGreaterThan(map.x + map.width)
      else expect(card.y).toBeGreaterThanOrEqual(map.y + map.height)

      const route = `${band('location-routes')} li`
      const routes = await page.locator(route).all()
      const tops = new Set<number>()
      for (const item of routes) tops.add(Math.round((await item.boundingBox())?.y ?? -1))
      expect(tops.size).toBe(wide ? 1 : 2)
      const image = await box(page, `${route} img`)
      const title = await box(page, `${route} h3`)
      if (width < 768) expect(title.y).toBeGreaterThanOrEqual(image.y + image.height)
      else expect(title.x).toBeGreaterThan(image.x + image.width)

      const places = await page.locator(`${band('location-attractions')} li`).all()
      const columns = new Set<number>()
      for (const item of places) columns.add(Math.round((await item.boundingBox())?.x ?? -1))
      expect(columns.size).toBe(wide ? 4 : width >= 768 ? 2 : 1)

      const art = await box(page, '.mt-cta-art')
      const closing = await box(page, '#location-closing')
      if (wide) expect(closing.x).toBeGreaterThanOrEqual(art.x + art.width)
      else expect(closing.y).toBeGreaterThanOrEqual(art.y + art.height)

      // Không phần tử chữ nào tràn khỏi thẻ chứa nó.
      const overflowing = await page.evaluate(
        () =>
          [...document.querySelectorAll('main li, main [role="group"]')].filter(
            (node) => node.scrollWidth > node.clientWidth + 1,
          ).length,
      )
      expect(overflowing, `${path} tràn trong thẻ`).toBe(0)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
        path,
      ).toBeLessThanOrEqual(0)
    }
  })
}

const content = () =>
  fixture('website-content.localized-vi.location') as {
    location: { attractions: { name: string }[]; mapEmbedUrl: string | null }
  }

test('hơn bốn địa điểm: "Xem tất cả" mở phần còn lại tại chỗ, không tải lại, không thêm lời gọi', async ({
  page,
  request,
}) => {
  const body = content()
  body.location.attractions = Array.from({ length: 7 }, (_, index) => ({
    ...body.location.attractions[0]!,
    name: `Địa điểm ${index + 1}`,
  }))
  await enqueue(request, 'getWebsiteContent', json(body))
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page, '/location')
  const items = page.locator(`${band('location-attractions')} li`)
  await expect(items).toHaveCount(7)
  await expect(items.filter({ visible: true })).toHaveCount(4)
  const before = (await calls(request)).filter((call) => !call.operation?.endsWith('Image')).length
  const button = page.getByRole('button', { name: vi.location.attractions.all })

  await button.focus()
  await page.keyboard.press('Enter')

  await expect(items.filter({ visible: true })).toHaveCount(7)
  await expect(page.getByRole('button', { name: vi.location.attractions.less })).toHaveAttribute(
    'aria-expanded',
    'true',
  )
  expect(new URL(page.url()).pathname).toBe('/location')
  expect((await calls(request)).filter((call) => !call.operation?.endsWith('Image')).length).toBe(
    before,
  )
})

test('bản đồ bị chặn: thay bằng thông báo và nút mở bản đồ cùng kích thước', async ({
  page,
  request,
}) => {
  await useDemoData(request)
  await page.context().unroute('https://www.google.com/**')
  await page.context().route('https://www.google.com/**', (route) => route.abort())
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page, '/location')
  const section = page.locator(band('location-intro'))
  await expect(section.getByRole('status')).toHaveText(vi.location.map.failed)
  await expect(section.locator('iframe')).toHaveCount(0)
  await expect(
    section.getByRole('link', { name: new RegExp(vi.location.map.open) }),
  ).toHaveAttribute('href', 'https://maps.example.com/demo-location')
})

test('bản đồ ngoài màn hình: chưa gọi Google cho tới khi cuộn tới gần', async ({
  page,
  request,
}) => {
  await useDemoData(request)
  const foreign: string[] = []
  page.on('request', (item) => {
    if (new URL(item.url()).hostname === 'www.google.com') foreign.push(item.resourceType())
  })
  await page.setViewportSize({ width: 390, height: 200 })
  await open(page, '/location')
  expect(foreign).toEqual([])
  await expect(page.locator('main iframe')).toHaveCount(0)
  await page.getByText(vi.location.map.loading).scrollIntoViewIfNeeded()
  await expect(page.locator('main iframe')).toHaveCount(1)
  await expect.poll(() => foreign).toContain('fetch')
})

test('chưa có địa chỉ nhúng: khối mở bản đồ, không iframe, không gọi Google', async ({
  page,
  request,
}) => {
  const body = content()
  body.location.mapEmbedUrl = null
  await enqueue(request, 'getWebsiteContent', json(body))
  const foreign: string[] = []
  page.on('request', (item) => {
    if (new URL(item.url()).hostname !== 'localhost') foreign.push(item.url())
  })
  await open(page, '/location')
  await expect(page.locator('main iframe')).toHaveCount(0)
  await expect(page.getByText(vi.location.map.external)).toBeVisible()
  expect(foreign).toEqual([])
})

test('nội dung công bố lỗi: banner, thẻ liên hệ, thông báo "Thử lại", HTTP 200, noindex', async ({
  page,
  request,
}) => {
  await enqueue(request, 'getWebsiteContent', { kind: 'fixture', fixture: 'error.rate-limited' })
  const response = await page.goto('/en/location')
  expect(response?.status()).toBe(200)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(en.location.title)
  await expect(page.getByText(en.location.unavailable.title)).toBeVisible()
  await expect(page.getByRole('group', { name: en.location.contact.label })).toBeVisible()
  await expect(page.getByRole('link', { name: en.states.retry })).toBeVisible()
  await expect(page.locator('main iframe')).toHaveCount(0)
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
})

test('sitemap có trang Vị trí ở cả hai ngôn ngữ', async ({ request }) => {
  await useDemoData(request)
  const sitemap = await (await request.get('/sitemap.xml')).text()
  expect(sitemap).toContain(`<loc>${E2E_ORIGIN}/location</loc>`)
  expect(sitemap).toContain(`<loc>${E2E_ORIGIN}/en/location</loc>`)
})
