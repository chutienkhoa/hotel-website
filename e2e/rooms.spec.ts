import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import en from '../messages/en.json'
import vi from '../messages/vi.json'
import { E2E_ORIGIN, SECRET_SENTINEL } from './support/env'
import { enqueue, resetMock, useDemoData } from './support/mock-control'
import type { MockScenario } from './support/mock-pms/server.mjs'

// Danh mục và chi tiết loại phòng (FE-05) trên bản build production, PMS là mock.
const DESKTOP = { width: 1440, height: 900 }

test.afterEach(async ({ request }) => {
  await resetMock(request)
})

const fixture = (name: string) =>
  JSON.parse(
    readFileSync(
      join(process.cwd(), `docs/development/contracts/public-api-v1/fixtures/${name}.json`),
      'utf8',
    ),
  )
const json = (body: unknown): MockScenario => ({
  kind: 'raw',
  status: 200,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

/** Chi tiết dựng từ fixture canonical với `count` ảnh, ảnh thứ hai là bìa. */
function detailWithPhotos(count: number): MockScenario {
  const detail = fixture('room-type-detail.localized-vi')
  const [image] = detail.roomType.gallery
  detail.roomType.gallery = Array.from({ length: count }, (_, index) => ({
    ...image,
    imageId: `a1b2c3d4-0000-4000-8000-00000000000${index}`,
    altText: `Ảnh ${index + 1}`,
    isCover: index === 1,
    displayOrder: index + 1,
  }))
  return json(detail)
}

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)

for (const { locale, messages, prefix } of [
  { locale: 'vi', messages: vi, prefix: '' },
  { locale: 'en', messages: en, prefix: '/en' },
]) {
  test(`danh mục và chi tiết (${locale}): nội dung PMS, metadata, không lộ dữ liệu nội bộ`, async ({
    page,
    request,
  }) => {
    await useDemoData(request)
    await page.setViewportSize(DESKTOP)
    const errors: string[] = []
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
    const response = await page.goto(`${prefix}/rooms`)
    expect(response?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(messages.rooms.catalog.title)
    await expect(page.locator('main article')).toHaveCount(3)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `${E2E_ORIGIN}${prefix}/rooms`,
    )
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'index, follow')
    // Banner có ảnh thì header nằm trên ảnh; instance chưa có ảnh thì header nền kem (ADR 027).
    const hasImage = await page.locator('main .mt-hero').getAttribute('data-has-image')
    await expect(page.locator('header.mt-header')).toHaveCSS(
      'position',
      hasImage === 'true' ? 'fixed' : 'relative',
    )

    await page.locator(`main a[href="${prefix}/rooms/double-room"]`).click()
    await expect(page).toHaveURL(`${E2E_ORIGIN}${prefix}/rooms/double-room`)
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      /\/media\/room-types\/double-room\/.*variant=hero/,
    )
    await expect(page.getByRole('tab')).toHaveCount(3)
    await expect(page.locator('main article')).toHaveCount(2)
    const stay = page.getByRole('region', { name: messages.rooms.stay.title })
    // Dữ liệu trình diễn đóng đặt phòng: khối báo đóng, không có nút tìm.
    await expect(stay).toContainText(messages.states.bookingClosed.title)
    await expect(stay.getByRole('button', { name: messages.search.check })).toHaveCount(0)
    await expect(stay.getByRole('link', { name: messages.rooms.contactHotel })).toHaveAttribute(
      'href',
      /^tel:/,
    )

    for (const path of [`${prefix}/rooms`, `${prefix}/rooms/double-room`]) {
      const html = await (await request.get(path)).text()
      expect(html).not.toContain(SECRET_SENTINEL)
      expect(html).not.toMatch(/roomTypeCode|"DBL"/)
    }
    expect(errors).toEqual([])
  })

  test(`phòng không tồn tại hoặc slug sai trả HTTP 404 trong vỏ (${locale})`, async ({
    page,
    request,
  }) => {
    await useDemoData(request)
    for (const slug of ['khong-co', 'SAI_MAU']) {
      const response = await page.goto(`${prefix}/rooms/${slug}`)
      expect(response?.status(), slug).toBe(404)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(
        messages.states.notFound.title,
      )
      await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute(
        'content',
        /noindex/,
      )
      await expect(page.locator('header')).toBeVisible()
    }
  })
}

test('PMS lỗi: gián đoạn trong vỏ, không mã lỗi, noindex; hết lỗi thì có lại', async ({
  page,
  request,
}) => {
  for (const [path, operation] of [
    ['/rooms', 'listRoomTypes'],
    ['/rooms/deluxe-double', 'getRoomType'],
  ] as const) {
    await enqueue(request, operation, { kind: 'fixture', fixture: 'error.rate-limited' })
    const response = await page.goto(path)
    expect(response?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(vi.home.unavailable.title)
    await expect(page.locator('footer')).toBeVisible()
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    expect(await page.content()).not.toContain('RATE_LIMITED')
    await resetMock(request)
    await page.locator('main').getByRole('link', { name: vi.states.retry }).click()
    await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(vi.home.unavailable.title)
  }
})

test('danh mục rỗng và phòng khác lỗi', async ({ page, request }) => {
  await enqueue(request, 'listRoomTypes', json({ roomTypes: [], localization: { locale: 'vi' } }))
  await page.goto('/rooms')
  await expect(page.getByRole('heading', { name: vi.rooms.catalog.empty.title })).toBeVisible()
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)

  await enqueue(request, 'listRoomTypes', { kind: 'fixture', fixture: 'error.rate-limited' })
  await page.goto('/rooms/deluxe-double')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Deluxe Double')
  await expect(page.locator('main [aria-busy=true]')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: vi.rooms.more.title })).toHaveCount(0)
})

test('gallery: mở ở ảnh bìa, mũi tên, ảnh nhỏ, bàn phím; ảnh qua route cùng origin', async ({
  page,
  request,
}) => {
  await enqueue(request, 'getRoomType', detailWithPhotos(8))
  // Byte ảnh của mock mặc định không giải mã được; trình duyệt nhận một ảnh thật để khung không đổi sang
  // khung thay thế giữa chừng.
  await page.route('**/_next/image**', (route) =>
    route.fulfill({
      contentType: 'image/webp',
      path: join(process.cwd(), 'public/images/modern-tropical/rooms/double.webp'),
    }),
  )
  await page.setViewportSize(DESKTOP)
  await page.goto('/rooms/deluxe-double')
  await page.waitForLoadState('networkidle')
  const gallery = page.getByRole('group', { name: vi.rooms.gallery.label })
  await expect(gallery).toContainText('2 / 8')
  await expect(gallery.getByRole('img', { name: 'Ảnh 2' })).toBeVisible()
  await gallery.getByRole('button', { name: vi.rooms.gallery.next }).click()
  await expect(gallery).toContainText('3 / 8')
  await expect(gallery.getByRole('img', { name: 'Ảnh 3' })).toHaveAttribute(
    'src',
    /^\/_next\/image\?url=%2Fmedia%2Froom-types%2F/,
  )
  const third = gallery.getByRole('button', { name: 'Xem ảnh 3 trên 8' })
  await third.focus()
  await page.keyboard.press('End')
  await expect(gallery).toContainText('8 / 8')
  const last = gallery.getByRole('button', { name: 'Xem ảnh 8 trên 8' })
  await expect(last).toBeFocused()
  await expect(last).toBeInViewport()
  expect(await page.evaluate(() => window.scrollY)).toBe(0)

  const information = page.getByRole('tab', { name: vi.rooms.detail.tabs.information })
  await information.focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('tab', { name: vi.rooms.detail.tabs.amenities })).toBeFocused()
  await expect(page.getByRole('tabpanel')).toContainText(vi.amenities.wifi)
})

test('thông tin phòng đầy đủ: hai mô tả, diện tích, giường, hướng nhìn, tiện nghi; 4 ảnh nhỏ chia đều', async ({
  page,
  request,
}) => {
  const detail = fixture('room-type-detail.localized-vi')
  const [image] = detail.roomType.gallery
  detail.roomType.gallery = [1, 2, 3, 4].map((n) => ({
    ...image,
    imageId: `a1b2c3d4-0000-4000-8000-00000000000${n}`,
    isCover: n === 1,
    displayOrder: n,
  }))
  detail.roomType.amenities = ['WIFI', 'AIR_CONDITIONING', 'PRIVATE_BATHROOM', 'BALCONY']
  const list = fixture('room-types.localized-vi')
  list.roomTypes[1].areaSqm = 36
  await enqueue(request, 'getRoomType', json(detail))
  await enqueue(request, 'listRoomTypes', json(list))
  await page.setViewportSize(DESKTOP)
  await page.goto('/rooms/deluxe-double')
  const main = page.locator('main')
  await expect(main.getByText('32 m²').first()).toBeVisible()
  await expect(main.getByText(detail.roomType.description)).toHaveCount(1)
  await expect(main.getByText(detail.roomType.detailDescription)).toHaveCount(1)
  const grid = main.getByRole('list', { name: vi.amenities.label }).first()
  await expect(grid.getByRole('listitem')).toHaveText([
    vi.amenities.wifi,
    vi.amenities.airConditioning,
    vi.amenities.privateBathroom,
    vi.amenities.balcony,
    detail.roomType.view,
  ])
  await expect(page.getByRole('tabpanel').getByRole('listitem')).toHaveText([
    `${vi.rooms.detail.bedType}: ${detail.roomType.bedType}`,
    `${vi.rooms.detail.size}: 32 m²`,
    `${vi.rooms.detail.view}: ${detail.roomType.view}`,
    `${vi.rooms.detail.occupancy}: 2 khách`,
  ])
  await expect(main.locator('article').first()).toContainText('36 m²')

  // Bốn ảnh nhỏ lấp đủ bề ngang gallery.
  const gallery = page.getByRole('group', { name: vi.rooms.gallery.label })
  const edges = await gallery.evaluate((node) => {
    const items = [...node.querySelectorAll('li')].map((item) => item.getBoundingClientRect())
    const box = node.getBoundingClientRect()
    return { count: items.length, gap: box.right - (items.at(-1)?.right ?? 0) }
  })
  expect(edges.count).toBe(4)
  expect(Math.abs(edges.gap)).toBeLessThanOrEqual(1)

  // Header đặc có đường phân cách mà chiều cao không đổi; trang chủ ở đầu trang (header trên ảnh) không có.
  const header = page.locator('header.mt-header')
  await expect(header).toHaveCSS('box-shadow', 'rgb(232, 228, 222) 0px -1px 0px 0px inset')
  await expect(header).toHaveCSS('height', '76px')
  await page.goto('/')
  await expect(header).toHaveCSS('box-shadow', 'none')
})

test('đi lại giữa danh mục, chi tiết, phòng khác và đổi ngôn ngữ không tải lại tài liệu', async ({
  page,
  request,
}) => {
  await useDemoData(request)
  await page.setViewportSize(DESKTOP)
  await page.goto('/rooms')
  await page.waitForLoadState('networkidle')
  const documents: string[] = []
  const prefetches: string[] = []
  page.on('request', (sent) => {
    if (sent.resourceType() === 'document') documents.push(sent.url())
    if (sent.headers()['next-router-prefetch']) prefetches.push(sent.url())
  })
  const title = page.getByRole('heading', { level: 1 })
  await page.locator('main a[href="/rooms/double-room"]').click()
  await expect(title).toHaveText('Phòng đôi')
  await page.locator('main article a[href="/rooms/family-room"]').click()
  await expect(title).toHaveText('Phòng gia đình')
  await page.locator('footer a[hreflang="en"]').filter({ visible: true }).click()
  await expect(page).toHaveURL(/\/en\/rooms\/family-room$/)
  await expect(title).toHaveText('Family Room')
  await page.goBack()
  await expect(title).toHaveText('Phòng gia đình')
  await page.goBack()
  await expect(title).toHaveText('Phòng đôi')
  await page.locator('main a[href="/rooms"]').first().click()
  await expect(title).toHaveText(vi.rooms.catalog.title)
  expect(documents).toEqual([])
  expect(prefetches).toEqual([])
})

for (const width of [320, 390, 768, 1280, 1440]) {
  test(`không cuộn ngang ở ${width}px, kể cả tên dài không khoảng trắng`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width, height: 800 })
    const detail = fixture('room-type-detail.localized-vi')
    detail.roomType.name = 'W'.repeat(80)
    detail.roomType.description = 'm'.repeat(1000)
    const list = fixture('room-types.localized-vi')
    list.roomTypes[0].name = 'W'.repeat(80)
    await enqueue(request, 'listRoomTypes', json(list))
    await enqueue(request, 'getRoomType', json(detail))
    for (const path of ['/rooms', '/rooms/deluxe-double']) {
      await page.goto(path)
      await page.waitForLoadState('networkidle')
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      expect(await overflow(page), `${path} @ ${width}`).toBeLessThanOrEqual(0)
    }
  })
}
