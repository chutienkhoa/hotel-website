import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import en from '../messages/en.json'
import vi from '../messages/vi.json'
import { E2E_ORIGIN, MOCK_PMS_ORIGIN, SECRET_SENTINEL } from './support/env'
import { enqueue, resetMock, useDemoData } from './support/mock-control'
import { fixture } from './support/pms-contract'
import type { MockRequest, MockScenario } from './support/mock-pms/server.mjs'

// Thư viện ảnh (FE-05, ADR 026) trên bản build production. Ảnh, danh mục và thứ tự đến từ PMS (mock: dữ
// liệu trình diễn 12 ảnh theo M10); website không còn đọc ảnh thư viện của instance.
const PHOTOS_PER_CATEGORY = { resort: 2, rooms: 3, pool: 1, dining: 2, garden: 2, beach: 2 }
const LABELS = {
  vi: ['Khu nghỉ dưỡng', 'Phòng', 'Hồ bơi', 'Ẩm thực', 'Sân vườn', 'Biển'],
  en: ['Resort', 'Rooms', 'Pool', 'Dining', 'Garden', 'Beach'],
}
const IMAGE = '/media/gallery/e0000000-0000-4000-8000-000000000001?v=1&variant=detail'

test.afterEach(async ({ request }) => {
  await resetMock(request)
})

const tiles = (page: Page) => page.locator('.mt-mosaic > li')

const calls = async (request: APIRequestContext): Promise<MockRequest[]> =>
  (await request.get(`${MOCK_PMS_ORIGIN}/__mock/requests`)).json()

const json = (body: unknown): MockScenario => ({
  kind: 'raw',
  status: 200,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

for (const { locale, messages, path, first } of [
  { locale: 'vi', messages: vi, path: '/gallery', first: 'Hồ bơi giữa khu nhà và hàng dừa' },
  {
    locale: 'en',
    messages: en,
    path: '/en/gallery',
    first: 'Pool between the house and the palm trees',
  },
] as const) {
  test(`thư viện (${locale}): ảnh PMS đúng thứ tự, chip lọc tại chỗ, metadata`, async ({
    page,
    request,
  }) => {
    // Bỏ các lời gọi có từ trước (kiểm tra server sẵn sàng mở trang chủ).
    await resetMock(request)
    await useDemoData(request)
    await page.setViewportSize({ width: 1440, height: 900 })
    const errors: string[] = []
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
    const response = await page.goto(path)
    expect(response?.status()).toBe(200)
    await page.waitForLoadState('networkidle')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(messages.gallery.title)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `${E2E_ORIGIN}${path}`,
    )
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'index, follow')
    // Banner có ảnh thì header nằm trên ảnh; instance chưa có ảnh thì header nền kem (ADR 027).
    const hasImage = await page.locator('main .mt-hero').getAttribute('data-has-image')
    await expect(page.locator('header.mt-header')).toHaveCSS(
      'position',
      hasImage === 'true' ? 'absolute' : 'relative',
    )
    await expect(tiles(page).locator('img')).toHaveCount(12)
    await expect(tiles(page).locator('img').first()).toHaveAttribute('alt', first)
    await expect(tiles(page).locator('img').first()).toHaveAttribute('src', /%2Fmedia%2Fgallery%2F/)
    await expect(page.getByRole('group', { name: messages.gallery.filterLabel })).toHaveText(
      [messages.gallery.all, ...LABELS[locale]].join(''),
    )

    const requests: string[] = []
    page.on('request', (sent) => {
      if (sent.resourceType() === 'document' || sent.headers()['rsc']) requests.push(sent.url())
    })
    const before = (await calls(request)).filter((call) => call.operation !== 'getGalleryImage')
    for (const [index, count] of Object.values(PHOTOS_PER_CATEGORY).entries()) {
      await page.getByRole('button', { name: LABELS[locale][index], exact: true }).click()
      await expect(tiles(page)).toHaveCount(count)
    }
    await page.getByRole('button', { name: messages.gallery.all, exact: true }).click()
    await expect(tiles(page)).toHaveCount(12)
    expect(requests).toEqual([])
    // Chọn chip không gọi lại PMS; mở trang chỉ cần cấu hình của vỏ và nội dung kèm thư viện.
    const after = (await calls(request)).filter((call) => call.operation !== 'getGalleryImage')
    expect(after).toHaveLength(before.length)
    expect([...new Set(after.map((call) => call.operation))].sort()).toEqual([
      'getSiteConfig',
      'getWebsiteContent',
    ])
    expect(
      after.filter((call) => call.operation === 'getWebsiteContent').map((call) => call.query),
    ).toEqual([{ locale, include: 'gallery' }])
    expect(errors).toEqual([])
  })
}

test('trang chủ hiện bốn ảnh đầu của cùng thư viện', async ({ page, request }) => {
  await useDemoData(request)
  await page.goto('/en')
  const images = page.locator('main section[aria-labelledby="home-gallery"] li img')
  await expect(images).toHaveCount(4)
  expect(await images.evaluateAll((list) => list.map((item) => item.getAttribute('alt')))).toEqual([
    'Pool between the house and the palm trees',
    'Double room opening onto a balcony',
    'Stone path through the garden',
    'Open-air dining area',
  ])
})

test('chữ chưa dịch mang lang="vi"; danh mục không có ảnh thì không có chip', async ({
  page,
  request,
}) => {
  await enqueue(request, 'getWebsiteContent', {
    kind: 'fixture',
    fixture: 'website-content.localized-en.gallery',
  })
  await page.goto('/en/gallery')
  await expect(page.locator('.mt-mosaic img[lang="vi"]')).toHaveAttribute(
    'alt',
    'Ghế nằm bên hồ bơi nhìn ra biển',
  )
  const chips = page.getByRole('group', { name: en.gallery.filterLabel }).getByRole('button')
  await expect(chips).toHaveText([en.gallery.all, 'Resort', 'Pool'])
})

for (const [name, scenario] of [
  ['chưa cấu hình ảnh', json(fixture('website-content.localized-vi'))],
  [
    'thư viện rỗng',
    json({ ...fixture('website-content.localized-vi'), gallery: { categories: [], images: [] } }),
  ],
] as const) {
  test(`${name}: trạng thái rỗng, noindex, trang chủ ẩn dải ảnh`, async ({ page, request }) => {
    await enqueue(request, 'getWebsiteContent', scenario)
    await page.goto('/gallery')
    await expect(page.getByRole('heading', { name: vi.gallery.empty.title })).toBeVisible()
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    await expect(tiles(page)).toHaveCount(0)
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.locator('section[aria-labelledby="home-gallery"]')).toHaveCount(0)
  })
}

test('PMS lỗi: gián đoạn trong vỏ, noindex, không ảnh thay thế', async ({ page, request }) => {
  await enqueue(request, 'getWebsiteContent', { kind: 'fixture', fixture: 'error.rate-limited' })
  await page.goto('/gallery')
  await expect(page.locator('header.mt-header')).toBeVisible()
  await expect(page.locator('main')).toContainText(vi.home.unavailable.title)
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  await expect(tiles(page)).toHaveCount(0)
  await expect(page.locator('main')).not.toContainText('RATE_LIMITED')
})

test('ảnh không tải được: khung thay thế, các ảnh khác không bị ảnh hưởng', async ({
  page,
  request,
}) => {
  // `contentVersion` mới ở mỗi lần chạy để trình tối ưu ảnh không trả bản đã cache.
  const content = fixture('website-content.localized-vi.gallery')
  const version = Date.now() % 1_000_000_000
  for (const image of content.gallery.images) image.contentVersion = version
  await enqueue(request, 'getWebsiteContent', json(content))
  await enqueue(request, 'getGalleryImage', { kind: 'fixture', fixture: 'error.not-found' }, 100)
  await page.goto('/gallery')
  await expect(tiles(page)).toHaveCount(3)
  await expect(tiles(page).first().getByText(vi.ui.imageUnavailable)).toHaveCount(1)
})

test('route ảnh thư viện: cache bất biến, 304, tham số sai, giới hạn tần suất', async ({
  request,
}) => {
  await useDemoData(request)
  const image = await request.get(IMAGE)
  expect(image.status()).toBe(200)
  expect(image.headers()['content-type']).toBe('image/webp')
  expect(image.headers()['cache-control']).toBe('public, max-age=31536000, immutable')
  expect(JSON.stringify(image.headersArray())).not.toContain(SECRET_SENTINEL)
  const again = await request.get(IMAGE, {
    headers: { 'If-None-Match': image.headers().etag ?? '' },
  })
  expect(again.status()).toBe(304)
  for (const path of [
    `${IMAGE}&x=1`,
    IMAGE.split('?')[0] ?? '',
    '/media/gallery/khong-phai-id?v=1',
  ]) {
    expect((await request.get(path)).status(), path).toBe(404)
  }
  await enqueue(request, 'getGalleryImage', { kind: 'fixture', fixture: 'error.rate-limited' }, 1)
  const limited = await request.get(IMAGE)
  expect(limited.status()).toBe(503)
  expect(limited.headers()['cache-control']).toBe('no-store')
})

test('menu tới thư viện và đổi ngôn ngữ không tải lại tài liệu', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  const documents: string[] = []
  page.on('request', (sent) => sent.resourceType() === 'document' && documents.push(sent.url()))
  await page.locator('header nav a[href="/gallery"]').filter({ visible: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(vi.gallery.title)
  await page.locator('footer a[hreflang="en"]').filter({ visible: true }).click()
  await expect(page).toHaveURL(/\/en\/gallery$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(en.gallery.title)
  await page.goBack()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(vi.gallery.title)
  expect(documents).toEqual([])
})

for (const width of [320, 390, 768, 1280, 1440]) {
  test(`thư viện không cuộn ngang ở ${width}px; số cột theo bề rộng`, async ({ page, request }) => {
    await useDemoData(request)
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/gallery')
    await expect(tiles(page).first()).toBeVisible()
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    ).toBeLessThanOrEqual(0)
    const rows = await tiles(page).evaluateAll((list) => {
      const boxes = list.map((item) => item.getBoundingClientRect())
      const first = boxes.filter((box) => Math.abs(box.top - (boxes[0]?.top ?? 0)) < 1)
      return {
        columns: first.length,
        sameHeight: first.every((box) => Math.abs(box.height - (first[0]?.height ?? 0)) < 2),
        gap: Math.abs(
          (first.at(-1)?.right ?? 0) - (list[0]?.parentElement?.getBoundingClientRect().right ?? 0),
        ),
      }
    })
    expect(rows.columns).toBe(width >= 1280 ? 3 : width >= 768 ? 2 : 1)
    expect(rows.sameHeight).toBe(true)
    expect(rows.gap).toBeLessThanOrEqual(2)
  })
}

// Phần mở đầu (PO 2026-12-01): căn giữa, tiêu đề Reddit Sans 600, vạch đồng 48px, mô tả tối đa 600px.
for (const [width, size] of [
  [390, 30],
  [768, 36],
  [1440, 42],
] as const) {
  test(`phần mở đầu ${width}px: chữ, màu và căn giữa ở VI và EN`, async ({ page, request }) => {
    await useDemoData(request)
    await page.setViewportSize({ width, height: 900 })
    for (const [path, intro] of [
      ['/gallery', vi.gallery],
      ['/en/gallery', en.gallery],
    ] as const) {
      await page.goto(path)
      await expect(tiles(page).first()).toBeVisible()
      await page.evaluate(() => document.fonts.ready)
      const section = page.locator('section[aria-labelledby="gallery-heading"]')
      await expect(section.getByRole('heading', { level: 2 })).toHaveText(intro.heading)
      const parts = await section.locator('> div:first-child > *').evaluateAll((nodes) =>
        nodes.map((node) => {
          const style = getComputedStyle(node)
          const box = node.getBoundingClientRect()
          return {
            text: node.textContent,
            size: parseFloat(style.fontSize),
            line: parseFloat(style.lineHeight),
            weight: style.fontWeight,
            family: style.fontFamily,
            color: style.color,
            background: style.backgroundColor,
            spacing: style.letterSpacing,
            width: box.width,
            height: box.height,
            offCentre: Math.abs(
              box.left + box.width / 2 - document.documentElement.clientWidth / 2,
            ),
          }
        }),
      )
      const [eyebrow, heading, rule, lead] = parts
      expect(eyebrow).toMatchObject({ text: intro.eyebrow, size: 13, spacing: '2px' })
      expect(heading).toMatchObject({ size, weight: '600', color: 'rgb(23, 57, 31)' })
      expect(heading?.line).toBeCloseTo(size * 1.25, 1)
      expect(heading?.family).toContain('bodyVietnamese')
      expect(rule).toMatchObject({ width: 48, height: 2, background: 'rgb(172, 139, 101)' })
      expect(lead).toMatchObject({ text: intro.lead, size: 16, color: 'rgb(98, 102, 92)' })
      expect(lead?.line).toBeCloseTo(27.2, 1)
      expect(lead?.family).toContain('bodyVietnamese')
      expect(lead?.width).toBeLessThanOrEqual(600)
      for (const part of parts) expect(part.offCentre, part.text ?? 'vạch').toBeLessThanOrEqual(1)
      await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(251, 247, 241)')
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
      ).toBeLessThanOrEqual(0)
    }
  })
}
