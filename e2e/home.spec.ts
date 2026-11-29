import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import en from '../messages/en.json'
import vi from '../messages/vi.json'
import { E2E_ORIGIN, MOCK_PMS_ORIGIN, SECRET_SENTINEL } from './support/env'
import { enqueue, resetMock, siteConfigScenario, useDemoData } from './support/mock-control'
import type { MockRequest, MockScenario } from './support/mock-pms/server.mjs'

// Trang chủ và hạ tầng SEO (FE-04) trên bản build production, PMS là mock từ fixture canonical hoặc dữ liệu
// trình diễn. Ảnh instance (banner, gallery) là cấu hình của máy chạy test nên được đọc từ chính tệp đó.
const HERO_TITLE = 'Chào mừng đến Sunrise Boutique Hotel'
const HERO_TITLE_EN = 'Welcome to Sunrise Boutique Hotel'
const IMAGE_ID = 'a1b2c3d4-0000-4000-8000-000000000001'
const DEMO_IMAGE = '/media/room-types/single-room/d0000000-0000-4000-8000-000000000001?v=1'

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

function contentScenario(changes: Record<string, unknown>): MockScenario {
  const base = fixture('website-content.localized-vi')
  return json({ ...base, content: { ...base.content, ...changes } })
}

/** Số ảnh dải gallery mà cấu hình instance của máy này cho phép hiển thị. */
function instanceGallerySize(): number {
  const directory = join(process.cwd(), 'public', 'instance', 'gallery')
  if (!existsSync(join(directory, 'gallery.json'))) return 0
  const manifest: { images: { file: string }[] } = JSON.parse(
    readFileSync(join(directory, 'gallery.json'), 'utf8'),
  )
  return Math.min(4, manifest.images.filter((i) => existsSync(join(directory, i.file))).length)
}

async function pmsRequests(request: APIRequestContext): Promise<MockRequest[]> {
  return (await request.get(`${MOCK_PMS_ORIGIN}/__mock/requests`)).json()
}

const count = (requests: MockRequest[], operation: string) =>
  requests.filter((item) => item.operation === operation).length

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)

const section = (page: Page, id: string) => page.locator(`main section[aria-labelledby="${id}"]`)

const sectionIds = (page: Page) =>
  page
    .locator('main section[aria-labelledby]')
    .evaluateAll((list) => list.map((item) => item.getAttribute('aria-labelledby')))

/** Cuộn qua trang để ảnh tải trễ được yêu cầu, rồi chờ mọi ảnh xong. */
async function loadImages(page: Page) {
  for (const image of await page.locator('main img').all()) await image.scrollIntoViewIfNeeded()
  await expect
    .poll(() =>
      page
        .locator('main img')
        .evaluateAll((list) => list.filter((item) => !(item as HTMLImageElement).complete).length),
    )
    .toBe(0)
}

/** Độ chói tương đối của chữ trắng kem (`--ds-on-image-eyebrow`, #fbf1e3): eyebrow và slogan. */
const CREAM = 0.886

/** `light`: độ chói của màu chữ nằm trên vùng, mặc định là trắng. */
type Region = { x: number; y: number; width: number; height: number; light?: number }

/** Đọc điểm ảnh của ảnh chụp (giữ trong bộ nhớ, không ghi tệp): tương phản thấp nhất với chữ trắng. */
function readRegions(page: Page, shot: Buffer, regions: Region[]) {
  return page.evaluate(
    async ({ data, regions }) => {
      const image = new Image()
      image.src = `data:image/png;base64,${data}`
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.width
      canvas.height = image.height
      const context = canvas.getContext('2d')
      if (!context) throw new Error('không đọc được điểm ảnh')
      context.drawImage(image, 0, 0)
      const linear = (value: number) => {
        const c = value / 255
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
      }
      return regions.map((region) => {
        const pixels = context.getImageData(
          Math.floor(region.x),
          Math.floor(region.y),
          Math.max(1, Math.floor(region.width)),
          Math.max(1, Math.floor(region.height)),
        ).data
        let contrast = 21
        for (let i = 0; i < pixels.length; i += 4) {
          const luminance =
            0.2126 * linear(pixels[i] ?? 0) +
            0.7152 * linear(pixels[i + 1] ?? 0) +
            0.0722 * linear(pixels[i + 2] ?? 0)
          contrast = Math.min(contrast, ((region.light ?? 1) + 0.05) / (luminance + 0.05))
        }
        return { contrast, all: Array.from(pixels) }
      })
    },
    { data: shot.toString('base64'), regions },
  )
}

/** Hộp từng dòng chữ của phần tử, theo toạ độ của banner. */
function lineBoxes(page: Page, selector: string): Promise<Region[]> {
  return page.locator(selector).evaluate((node) => {
    const origin = node.closest('.mt-hero')?.getBoundingClientRect()
    const range = document.createRange()
    range.selectNodeContents(node)
    return [...range.getClientRects()].map((box) => ({
      x: box.x - (origin?.x ?? 0),
      y: box.y - (origin?.y ?? 0),
      width: box.width,
      height: box.height,
    }))
  })
}

test.afterEach(async ({ request }) => {
  await resetMock(request)
})

test.describe('trang chủ', () => {
  test('đủ mục theo thứ tự M01 với dữ liệu công bố; không dữ liệu bịa thêm', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(HERO_TITLE)
    await expect(section(page, 'home-rooms').locator('article')).toHaveCount(2)
    const gallery = instanceGallerySize()
    expect(await sectionIds(page)).toEqual([
      'home-highlights',
      'home-rooms',
      'home-story',
      ...(gallery > 0 ? ['home-gallery'] : []),
      'home-location',
    ])
    const highlights = section(page, 'home-highlights').getByRole('listitem')
    await expect(highlights.locator('p:first-of-type')).toHaveText([
      'Cách biển 50 m',
      'Hồ bơi ngoài trời',
      'Bữa sáng kiểu địa phương',
    ])
    await expect(highlights.first().locator('p').nth(1)).toHaveText('Đi bộ vài bước là tới biển')
    await expect(section(page, 'home-gallery').getByRole('listitem')).toHaveCount(gallery)
    await expect(
      page.getByRole('list', { name: vi.home.story.amenities }).getByRole('listitem'),
    ).toHaveCount(6)
    const first = section(page, 'home-rooms').locator('article').first()
    await expect(first).toContainText('Deluxe Double')
    await expect(first).toContainText('Phòng 32 m², ban công.')
    await expect(first).toContainText(vi.home.rooms.viewDetails)
    await expect(page.locator('main')).not.toContainText(/VND|₫/)
    await expect(section(page, 'home-location')).toContainText('1 Đường Biển, Nha Trang')
    expect(errors).toEqual([])
  })

  test('CTA đúng đích; bản đồ mở tab mới an toàn', async ({ page }) => {
    await page.goto('/en')
    const link = (name: string) => page.locator('main').getByRole('link', { name, exact: true })
    await expect(link(en.home.rooms.viewAll)).toHaveAttribute('href', '/en/rooms')
    await expect(link('Deluxe Double')).toHaveAttribute('href', '/en/rooms/deluxe-double')
    await expect(link(en.home.story.cta)).toHaveAttribute('href', '/en/about')
    if (instanceGallerySize() > 0) {
      await expect(link(en.home.gallery.viewMore)).toHaveAttribute('href', '/en/gallery')
    }
    const map = page.getByRole('link', { name: new RegExp(en.home.location.directions) })
    await expect(map).toHaveAttribute('href', 'https://maps.example/sunrise-boutique')
    await expect(map).toHaveAttribute('target', '_blank')
    await expect(map).toHaveAttribute('rel', 'noopener noreferrer')
    // Nội dung của PMS theo ngôn ngữ của trang.
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(HERO_TITLE_EN)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  })

  test('thanh tìm phòng chỉ trình bày: vô hiệu, có thông báo, không điều hướng hay gọi PMS', async ({
    page,
    request,
  }) => {
    await page.goto('/')
    const search = page.getByRole('group').filter({ hasText: vi.home.search.checkIn })
    for (const control of await search.locator('input, select, button').all()) {
      await expect(control).toBeDisabled()
    }
    await expect(page.getByText(vi.home.search.unavailable)).toBeVisible()
    await expect(page.locator('main form')).toHaveCount(0)
    await page.getByRole('button', { name: vi.home.search.submit }).click({ force: true })
    expect(new URL(page.url()).pathname).toBe('/')
    const requests = await pmsRequests(request)
    expect(count(requests, 'searchAvailability') + count(requests, 'createQuote')).toBe(0)
  })

  test('ảnh phòng đi qua route cùng origin và hiển thị được; trình duyệt không gọi máy chủ khác', async ({
    page,
    request,
  }) => {
    await useDemoData(request)
    const foreign: string[] = []
    page.on('request', (item) => {
      if (new URL(item.url()).origin !== E2E_ORIGIN) foreign.push(item.url())
    })
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/en')
    const images = section(page, 'home-rooms').locator('img')
    await expect(images).toHaveCount(3)
    await loadImages(page)
    for (const image of await images.all()) {
      // Trình tối ưu ảnh cùng origin, nguồn là route ảnh phòng.
      const source = new URL((await image.getAttribute('src')) ?? '', E2E_ORIGIN)
      expect(source.origin).toBe(E2E_ORIGIN)
      expect(source.pathname).toBe('/_next/image')
      expect(source.searchParams.get('url')).toMatch(/^\/media\/room-types\//)
      await expect
        .poll(() => image.evaluate((item) => (item as HTMLImageElement).naturalWidth))
        .toBeGreaterThan(0)
    }
    expect(foreign).toEqual([])
    const html = await page.content()
    expect(html).not.toContain(SECRET_SENTINEL)
    expect(html).not.toContain(MOCK_PMS_ORIGIN)
    expect(html).not.toContain('/api/public/v1')
  })

  test('route ảnh: cache bất biến, 304, tham số sai, giới hạn tần suất, URL ngoài bị từ chối', async ({
    request,
  }) => {
    await useDemoData(request)
    const image = await request.get(DEMO_IMAGE)
    expect(image.status()).toBe(200)
    expect(image.headers()['content-type']).toBe('image/webp')
    expect(image.headers()['cache-control']).toBe('public, max-age=31536000, immutable')
    expect(image.headers()['x-content-type-options']).toBe('nosniff')
    expect(JSON.stringify(image.headersArray())).not.toContain(SECRET_SENTINEL)
    const again = await request.get(DEMO_IMAGE, {
      headers: { 'If-None-Match': image.headers().etag ?? '' },
    })
    expect(again.status()).toBe(304)
    for (const path of [`${DEMO_IMAGE}&x=1`, DEMO_IMAGE.split('?')[0] ?? '', '/media/room-types']) {
      expect((await request.get(path)).status(), path).toBe(404)
    }
    await enqueue(
      request,
      'getRoomTypeImage',
      { kind: 'fixture', fixture: 'error.rate-limited' },
      1,
    )
    const limited = await request.get(DEMO_IMAGE)
    expect(limited.status()).toBe(503)
    expect(limited.headers()['cache-control']).toBe('no-store')
    for (const url of [
      'https://example.com/a.png',
      '/sitemap.xml',
      '/instance/hero/home.webp?x=1',
    ]) {
      const response = await request.get(`/_next/image?url=${encodeURIComponent(url)}&w=640&q=75`)
      expect(response.status(), url).toBe(400)
    }
  })

  test('ảnh phòng lỗi hoặc thiếu: khung thay thế đúng kích thước', async ({ page, request }) => {
    // Phòng đầu: PMS không trả được ảnh. Phòng thứ hai: không có ảnh cover. `contentVersion` mới ở mỗi lần
    // chạy để trình tối ưu ảnh không trả bản đã cache.
    const rooms: { roomTypes: { coverImage: Record<string, unknown> | null }[] } =
      fixture('room-types.localized-vi')
    const version = Date.now() % 1_000_000_000
    for (const room of rooms.roomTypes) {
      if (room.coverImage) room.coverImage.contentVersion = version
    }
    await enqueue(request, 'listRoomTypes', json(rooms))
    await enqueue(request, 'getRoomTypeImage', { kind: 'fixture', fixture: 'error.not-found' }, 100)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    const cards = section(page, 'home-rooms').locator('article')
    await expect(cards).toHaveCount(2)
    await cards.first().scrollIntoViewIfNeeded()
    for (const card of await cards.all()) {
      await expect(card.getByText(vi.ui.imageUnavailable)).toHaveCount(1)
      const box = await card.locator('div > div').first().boundingBox()
      expect(box && Math.abs(box.width / box.height - 1.92)).toBeLessThan(0.05)
    }
  })

  test('nội dung công bố thưa và danh mục rỗng: mục không có dữ liệu bị ẩn', async ({
    page,
    request,
  }) => {
    await enqueue(request, 'getWebsiteContent', {
      kind: 'fixture',
      fixture: 'website-content.localized-vi.sparse',
    })
    await enqueue(request, 'listRoomTypes', json({ roomTypes: [], localization: { locale: 'vi' } }))
    await enqueue(
      request,
      'getSiteConfig',
      siteConfigScenario({ tagline: '', contact: { phone: '', email: '', address: '' } }),
      500,
    )
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(HERO_TITLE)
    await expect(page.locator('main [aria-busy=true]')).toHaveCount(0)
    expect(await sectionIds(page)).toEqual(instanceGallerySize() > 0 ? ['home-gallery'] : [])
    await expect(page.locator('main article')).toHaveCount(0)
  })

  test('lỗi danh sách phòng: thông báo tại mục, phần còn lại vẫn hiển thị', async ({
    page,
    request,
  }) => {
    await enqueue(request, 'listRoomTypes', { kind: 'fixture', fixture: 'error.rate-limited' })
    await page.goto('/')
    await expect(section(page, 'home-rooms')).toContainText(vi.home.rooms.error)
    await expect(section(page, 'home-location')).toBeVisible()
    await expect(page.locator('main')).not.toContainText('RATE_LIMITED')
  })

  test('lỗi chi tiết phòng: thẻ vẫn có, không có mô tả; phòng ngừng công bố bị bỏ', async ({
    page,
    request,
  }) => {
    await enqueue(request, 'getRoomType', { kind: 'fixture', fixture: 'error.internal-error' })
    await page.goto('/')
    await expect(section(page, 'home-rooms').locator('article')).toHaveCount(2)
    await expect(section(page, 'home-rooms')).not.toContainText('Phòng 32 m²')
    await resetMock(request)
    await enqueue(request, 'getRoomType', { kind: 'fixture', fixture: 'error.not-found' })
    await page.goto('/en')
    await expect(page.locator('main [aria-busy=true]')).toHaveCount(0)
    await expect(section(page, 'home-rooms')).toHaveCount(0)
  })

  for (const [name, scenario] of [
    ['lỗi nội bộ', { kind: 'fixture', fixture: 'error.internal-error' }],
    ['chưa xuất bản', { kind: 'fixture', fixture: 'error.not-found' }],
    ['ngắt kết nối', { kind: 'disconnect' }],
    ['sai schema', { kind: 'raw', headers: { 'Content-Type': 'application/json' }, body: '{}' }],
  ] satisfies [string, MockScenario][]) {
    test(`nội dung công bố ${name}: gián đoạn trong vỏ, noindex, không bản cũ`, async ({
      page,
      request,
    }) => {
      await page.goto('/')
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(HERO_TITLE)
      await enqueue(request, 'getWebsiteContent', scenario)
      const response = await page.goto('/')
      expect(response?.status()).toBe(200)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(vi.home.unavailable.title)
      await expect(page.locator('header')).toBeVisible()
      await expect(page.locator('footer')).toBeVisible()
      await expect(page.locator('main section[aria-labelledby]')).toHaveCount(0)
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
        'content',
        'noindex, nofollow',
      )
      await expect(page.locator('link[rel="canonical"]')).toHaveCount(0)
      const html = await page.content()
      expect(html).not.toContain('INTERNAL_ERROR')
      expect(html).not.toContain(HERO_TITLE)
      await resetMock(request)
      await page.getByRole('link', { name: vi.states.retry }).click()
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(HERO_TITLE)
    })
  }

  test('phòng chậm không chặn banner: khung chờ hiện trước, thẻ đến sau', async ({
    page,
    request,
  }) => {
    await enqueue(request, 'listRoomTypes', { kind: 'delay', ms: 3000 }, 1)
    await page.goto('/', { waitUntil: 'commit' })
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(HERO_TITLE)
    await expect(page.locator('main [aria-busy=true]')).toBeVisible()
    await expect(page.locator('main article')).toHaveCount(0)
    await expect(page.locator('main article')).toHaveCount(2)
  })

  // Một mục dài nhiều dòng không được làm lệch icon hay dòng chữ đầu của mục khác trong cùng hàng.
  for (const width of [320, 390, 768, 1280, 1440]) {
    test(`điểm nổi bật thẳng hàng khi độ dài khác nhau ở ${width}px`, async ({ page, request }) => {
      await enqueue(
        request,
        'getWebsiteContent',
        contentScenario({
          highlights: [
            'Không gian nghỉ dưỡng yên tĩnh bên khu vườn nhiều cây xanh',
            'Wi-Fi miễn phí',
            'Phòng nghỉ thoáng sáng',
            'Hỗ trợ khách tận tình',
          ],
        }),
        100,
      )
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/')
      const items = section(page, 'home-highlights').getByRole('listitem')
      await expect(items).toHaveCount(4)
      const tops = await items.evaluateAll((list) =>
        list.map((item) => {
          const top = (node: Element | null) => Math.round(node?.getBoundingClientRect().top ?? -1)
          return { icon: top(item.querySelector('svg')), text: top(item.querySelector('p')) }
        }),
      )
      const perRow = width >= 1280 ? 4 : 2
      for (let start = 0; start < tops.length; start += perRow) {
        const row = tops.slice(start, start + perRow)
        expect(new Set(row.map((item) => item.icon)).size, `icon @ ${width}`).toBe(1)
        expect(new Set(row.map((item) => item.text)).size, `chữ @ ${width}`).toBe(1)
      }
    })
  }

  test('thẻ phòng: rê chuột đổi màu thẻ và nút tròn, con trỏ tay, không xê dịch; giữ focus bàn phím', async ({
    page,
    browserName,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    const card = section(page, 'home-rooms').locator('article').first()
    const arrow = card.locator('span[aria-hidden]')
    await card.scrollIntoViewIfNeeded()
    const style = async () => ({
      card: await card.evaluate((node) => getComputedStyle(node).backgroundColor),
      arrow: await arrow.evaluate((node) => getComputedStyle(node).backgroundColor),
      boxes: await section(page, 'home-rooms')
        .locator('article')
        .evaluateAll((list) =>
          list.map((node) => {
            const box = node.getBoundingClientRect()
            return [box.x, box.y + window.scrollY, box.width, box.height].map(Math.round)
          }),
        ),
    })
    await page.mouse.move(0, 0)
    const rest = await style()
    // Mọi điểm trên thẻ, gồm ảnh và nút tròn, đều thuộc liên kết của thẻ và hiện con trỏ tay.
    for (const target of [card.locator('img, .sr-only').first(), card.locator('h3'), arrow]) {
      const box = await target.boundingBox()
      const hit = await page.evaluate(
        ([x, y]) => {
          const node = document.elementFromPoint(x ?? 0, y ?? 0)
          return {
            link: node?.closest('a')?.getAttribute('href'),
            cursor: node ? getComputedStyle(node).cursor : '',
          }
        },
        [(box?.x ?? 0) + 2, (box?.y ?? 0) + 2],
      )
      expect(hit).toEqual({ link: '/rooms/deluxe-double', cursor: 'pointer' })
    }
    const box = await arrow.boundingBox()
    await page.mouse.move((box?.x ?? 0) + 20, (box?.y ?? 0) + 20)
    await expect.poll(async () => (await style()).card).not.toBe(rest.card)
    await expect.poll(async () => (await style()).arrow).not.toBe(rest.arrow)
    expect((await style()).boxes).toEqual(rest.boxes)

    await page.mouse.move(0, 0)
    await expect.poll(async () => (await style()).card).toBe(rest.card)
    // Focus bàn phím vẫn hiện vòng quanh thẻ.
    const key = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'
    const link = card.getByRole('link')
    for (let step = 0; step < 30; step += 1) {
      await page.keyboard.press(key)
      if (await link.evaluate((node) => node === document.activeElement)) break
    }
    await expect(link).toBeFocused()
    await expect(card).not.toHaveCSS('box-shadow', 'none')
    await expect(link).toHaveCSS('outline-style', 'solid')
  })

  const HIDE_HERO_TEXT = '.mt-hero h1, .mt-hero-copy p { color: transparent !important }'
  const WHITE_HERO = `.mt-hero-image { visibility: hidden !important }
    .mt-hero { background: #fff !important }`

  async function openHero(
    page: Page,
    request: APIRequestContext,
    title: string,
    tagline: string,
    changes: Record<string, unknown> = {},
  ) {
    await enqueue(request, 'getSiteConfig', siteConfigScenario({ tagline }), 100)
    await enqueue(
      request,
      'getWebsiteContent',
      contentScenario({ heroTitle: title, ...changes }),
      100,
    )
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
    const hero = page.locator('.mt-hero')
    test.skip((await hero.getAttribute('data-has-image')) !== 'true', 'máy không có ảnh banner')
    await settle(page, '.mt-hero-image')
    await page.evaluate(() => document.fonts.ready)
    return hero
  }

  /** Chờ ảnh của phần tử (hoặc chính nó) giải mã xong trước khi chụp. */
  async function settle(page: Page, selector: string) {
    const target = page.locator(selector).first()
    await target.scrollIntoViewIfNeeded()
    await target.evaluate(async (node) => {
      const image = node instanceof HTMLImageElement ? node : node.querySelector('img')
      if (!image) return
      if (!image.complete) await new Promise((done) => (image.onload = image.onerror = done))
      await image.decode().catch(() => {})
    })
  }

  for (const width of [320, 390, 768, 1280, 1440]) {
    // Ảnh banner của máy chạy test, tiêu đề ngắn như nội dung đang công bố: mọi điểm ảnh sau chữ đạt ngưỡng.
    test(`chữ trên ảnh banner đạt tương phản ở ${width}px`, async ({ page, request }) => {
      await page.setViewportSize({ width, height: 900 })
      const title = 'Biển Xanh'
      const hero = await openHero(page, request, title, 'Nghỉ ngơi thư thái bên bờ biển.')
      await page.addStyleTag({ content: HIDE_HERO_TEXT })
      const heading = await lineBoxes(page, '.mt-hero h1')
      const text = await lineBoxes(page, '.mt-hero h1 + p')
      const shot = await hero.screenshot({ scale: 'css' })
      const results = await readRegions(page, shot, [...heading, ...text])
      results.forEach((result, index) => {
        const need = index < heading.length ? 3 : 4.5
        expect(result.contrast, `dòng ${index} @ ${width}`).toBeGreaterThanOrEqual(need)
      })
      // Lớp cục bộ không làm tối header và phần phải của ảnh.
      const size = await hero.boundingBox()
      const header = await page.locator('header').boundingBox()
      const outside = [
        // Phần có chữ menu; 12px đệm đáy header là nơi ranh giới lớp tối bắt đầu dưới 1280.
        { x: 0, y: 0, width, height: (header?.height ?? 0) - 12 },
        ...(width >= 1280
          ? [{ x: width * 0.7, y: 0, width: width * 0.3, height: size?.height ?? 0 }]
          : []),
      ]
      const withScrim = await readRegions(page, shot, outside)
      await page.addStyleTag({
        content: '.mt-hero-copy::before, .mt-hero-copy p::before { display: none !important }',
      })
      const without = await readRegions(page, await hero.screenshot({ scale: 'css' }), outside)
      withScrim.forEach((region, index) => {
        const other = without[index]?.all ?? []
        const largest = region.all.reduce(
          (max, value, at) => Math.max(max, Math.abs(value - (other[at] ?? 0))),
          0,
        )
        expect(largest, `vùng ${index} @ ${width}`).toBeLessThanOrEqual(2)
      })
    })

    // Bảo đảm với MỌI ảnh (đo trên nền trắng) và mọi độ dài: tiêu đề một hay nhiều dòng, mô tả ba dòng.
    test(`chữ dài trên banner đạt tương phản trên ảnh trắng ở ${width}px`, async ({
      page,
      request,
    }) => {
      await page.setViewportSize({ width, height: 900 })
      const long = 'Khu nghỉ dưỡng ven biển Ở Vịnh Ữ Ẵng '.repeat(3)
      for (const title of [
        'Biển Xanh',
        'NGHỈ DƯỠNG VỊNH Ữ',
        'Nghỉ Dưỡng Ở Vịnh Ữ Ẵng',
        long.slice(0, 48).trim(),
        long.slice(0, 80).trim(),
      ]) {
        const tagline = 'Nghỉ ngơi thư thái bên bờ biển. '.repeat(4).slice(0, 120).trim()
        const hero = await openHero(page, request, title, tagline)
        await page.addStyleTag({ content: `${WHITE_HERO} ${HIDE_HERO_TEXT}` })
        const heading = await lineBoxes(page, '.mt-hero h1')
        const cream = [
          ...(await lineBoxes(page, '.mt-hero-eyebrow')),
          ...(await lineBoxes(page, '.mt-hero-slogan-text')),
        ].map((region) => ({ ...region, light: CREAM }))
        const text = [...(await lineBoxes(page, '.mt-hero h1 + p')), ...cream]
        const results = await readRegions(page, await hero.screenshot({ scale: 'css' }), [
          ...heading,
          ...text,
        ])
        results.forEach((result, index) => {
          const need = index < heading.length ? 3 : 4.5
          expect(result.contrast, `"${title}" dòng ${index} @ ${width}`).toBeGreaterThanOrEqual(
            need,
          )
        })
        const [h1, dock, header] = await Promise.all(
          ['.mt-hero h1', '.mt-hero-dock', 'header'].map((selector) =>
            page.locator(selector).boundingBox(),
          ),
        )
        const copy = await page.locator('.mt-hero-copy').boundingBox()
        expect(
          (h1?.y ?? 0) - (header?.height ?? 0),
          `"${title}" dưới header`,
        ).toBeGreaterThanOrEqual(width >= 1280 ? 80 : 0)
        expect((dock?.y ?? 0) - ((copy?.y ?? 0) + (copy?.height ?? 0))).toBeGreaterThanOrEqual(0)
        expect(await overflow(page)).toBeLessThanOrEqual(0)
        await resetMock(request)
      }
    })

    // Ranh giới lớp tối dưới header: không có bước nhảy độ sáng giữa hai hàng điểm ảnh liền nhau.
    test(`ranh giới lớp tối dưới header chuyển đều ở ${width}px`, async ({
      page,
      request,
      browserName,
    }) => {
      // WebKit dither gradient nên một hàng điểm ảnh đơn lẻ lệch tới 10 mức (trang không eyebrow, slogan cũng
      // 6–8). Ngưỡng 10 vẫn bắt được hai lớp tối chồng mép: đo được 11–12 khi bỏ đệm trên của eyebrow.
      const limit = browserName === 'webkit' ? 10 : 7
      await page.setViewportSize({ width, height: 900 })
      const hero = await openHero(page, request, 'Biển Xanh', 'Nghỉ ngơi thư thái.')
      await page.addStyleTag({ content: `${WHITE_HERO} ${HIDE_HERO_TEXT}` })
      const copy = await page.locator('.mt-hero-copy').boundingBox()
      const header = (await page.locator('header').boundingBox())?.height ?? 0
      const top = header - 16
      const columns = [8, Math.floor(width / 3)]
      const strips = await readRegions(
        page,
        await hero.screenshot({ scale: 'css' }),
        columns.map((x) => ({ x, y: top, width: 1, height: (copy?.y ?? 0) - top })),
      )
      for (const strip of strips) {
        const green = strip.all.filter((_, at) => at % 4 === 1)
        const steps = green.slice(1).map((value, at) => Math.abs(value - (green[at] ?? value)))
        expect(Math.max(...steps), `bước lớn nhất @ ${width}`).toBeLessThanOrEqual(limit)
      }
    })
  }

  test('dữ liệu ngắn ở desktop, không eyebrow, slogan: khối chữ giữ vị trí đã nghiệm thu', async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    const hero = await openHero(page, request, 'Biển Xanh', 'Nghỉ ngơi thư thái bên bờ biển.', {
      heroEyebrow: null,
      heroSlogan: null,
    })
    expect(Math.round((await hero.boundingBox())?.height ?? 0)).toBe(572)
    const dock = await page.locator('.mt-hero-dock').boundingBox()
    const copy = await page.locator('.mt-hero-copy').boundingBox()
    // Khối chữ ở giữa khoảng trống giữa header và thanh tìm phòng.
    const above = (copy?.y ?? 0) - 76
    const below = (dock?.y ?? 0) - ((copy?.y ?? 0) + (copy?.height ?? 0)) - 40
    expect(Math.abs(above - below)).toBeLessThanOrEqual(1)
    expect(Math.round(dock?.y ?? 0)).toBe(448)
  })

  // Header trên ảnh banner: nền trong suốt, chỉ một gradient kem rất nhẹ tắt hẳn ngay dưới header.
  for (const width of [390, 1440]) {
    test(`header trên banner chỉ có lớp sáng nhẹ ở ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/')
      await expect(page.locator('.mt-hero h1')).toBeVisible()
      const layers = await page.locator('header.mt-header').evaluate((header) => {
        const own = getComputedStyle(header)
        const scrim = getComputedStyle(header, '::before')
        const effects = [header, ...header.querySelectorAll('*')].flatMap((node) => {
          const style = getComputedStyle(node)
          return [style.textShadow, style.filter, style.backdropFilter || 'none']
        })
        return {
          background: [own.backgroundColor, own.backgroundImage],
          gradient: scrim.backgroundImage,
          below: parseFloat(scrim.bottom),
          effects: [...new Set(effects)],
        }
      })
      expect(layers.background).toEqual(['rgba(0, 0, 0, 0)', 'none'])
      const alphas = [...layers.gradient.matchAll(/rgba\(251, 247, 241, ([\d.]+)\)/g)].map((m) =>
        Number(m[1]),
      )
      expect(Math.max(...alphas)).toBeLessThanOrEqual(0.15)
      expect(Math.min(...alphas)).toBe(0)
      expect(layers.below).toBe(-16)
      expect(layers.effects).toEqual(['none'])
      // Chờ request ảnh xong để không tính vào số lời gọi PMS của test kế tiếp.
      await page.waitForLoadState('networkidle')
    })
  }

  // Quyết định PO (ADR 021): không làm mềm mép ảnh. Banner và ảnh vị trí giữ mép rõ, khối vị trí giữ nền dải.
  for (const width of [390, 1440]) {
    test(`ảnh giữ mép nguyên bản ở ${width}px`, async ({ page, request }) => {
      await useDemoData(request)
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/')
      await expect(page.locator('main [aria-busy=true]')).toHaveCount(0)
      const location = section(page, 'home-location')
      await expect(location).toHaveCSS('background-color', 'rgb(235, 235, 230)')
      const masks = await page
        .locator('.mt-hero, .mt-hero-image, [aria-labelledby="home-location"] *, main article img')
        .evaluateAll((list) =>
          list.map((node) => {
            const style = getComputedStyle(node)
            return style.maskImage || style.getPropertyValue('-webkit-mask-image')
          }),
        )
      expect(new Set(masks)).toEqual(new Set(['none']))
      await page.waitForLoadState('networkidle')
    })
  }

  test('một lượt render gọi PMS tối đa 6 lần, mỗi operation đọc một lần', async ({ request }) => {
    expect((await request.get('/')).status()).toBe(200)
    const requests = await pmsRequests(request)
    expect(count(requests, 'getSiteConfig')).toBe(1)
    expect(count(requests, 'getWebsiteContent')).toBe(1)
    expect(count(requests, 'listRoomTypes')).toBe(1)
    expect(count(requests, 'getRoomType')).toBe(2)
    expect(requests.length).toBeLessThanOrEqual(6)
  })

  test('bàn phím đi qua liên kết trong trang theo thứ tự nhìn thấy', async ({
    page,
    browserName,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await expect(page.locator('main article')).toHaveCount(2)
    const expected = await page
      .locator('main a[href]')
      .evaluateAll((list) => list.map((item) => item.getAttribute('href')))
    const visited: string[] = []
    // WebKit trên macOS chỉ đưa Tab tới liên kết khi giữ Option.
    const key = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'
    for (let step = 0; step < 40 && visited.length < expected.length; step += 1) {
      await page.keyboard.press(key)
      const href = await page.evaluate(() =>
        document.activeElement?.closest('main')
          ? document.activeElement.getAttribute('href')
          : null,
      )
      if (href) {
        visited.push(href)
        const focused = page.locator(':focus')
        const visible = await focused.evaluate((item) => {
          const ring = (node: Element | null) =>
            !!node &&
            (getComputedStyle(node).outlineStyle !== 'none' ||
              getComputedStyle(node).boxShadow !== 'none')
          return ring(item) || ring(item.closest('article'))
        })
        expect(visible, `focus nhìn thấy ở ${href}`).toBe(true)
      }
    }
    expect(visited).toEqual(expected)
  })

  const long = (length: number) => 'Khu nghỉ dưỡng ven biển '.repeat(30).slice(0, length).trim()

  for (const width of [320, 390, 768, 1440]) {
    test(`nội dung dài ở ${width}px: không cuộn ngang, khối tìm phòng không đè chữ`, async ({
      page,
      request,
    }) => {
      await enqueue(
        request,
        'getSiteConfig',
        siteConfigScenario({
          hotelName: long(60),
          tagline: long(120),
          contact: { phone: '', email: '', address: 'D'.repeat(80) },
        }),
        500,
      )
      await enqueue(
        request,
        'getWebsiteContent',
        contentScenario({
          heroTitle: long(80),
          heroEyebrow: long(50),
          heroSlogan: `${long(29)}\n${long(30)}`,
          aboutText: `${'M'.repeat(90)}\n\n${long(480)}`,
          highlights: [long(60), 'W'.repeat(60), long(60), long(60), 'Năm', 'Sáu'],
          amenities: Array.from({ length: 6 }, (_, index) => ({
            icon: 'WIFI',
            title: index === 1 ? 'W'.repeat(40) : long(40),
            description: index === 2 ? 'D'.repeat(80) : long(80),
          })),
        }),
        500,
      )
      const rooms: { roomTypes: Record<string, unknown>[] } = fixture('room-types.localized-vi')
      await enqueue(
        request,
        'listRoomTypes',
        json({
          ...rooms,
          roomTypes: rooms.roomTypes.map((room) => ({
            ...room,
            name: 'N'.repeat(70),
            coverImage: null,
          })),
        }),
        500,
      )
      await page.setViewportSize({ width, height: 800 })
      for (const path of ['/', '/en']) {
        await page.goto(path)
        await expect(page.locator('main article')).toHaveCount(2)
        await expect(section(page, 'home-highlights').getByRole('listitem')).toHaveCount(4)
        expect(await overflow(page), `${path} @ ${width}`).toBeLessThanOrEqual(0)
        const gaps = await page.evaluate(() => {
          const hero = document.querySelector('.mt-hero')
          const title = hero?.querySelector('h1')
          const text = title?.parentElement?.getBoundingClientRect()
          const dock = hero?.lastElementChild?.getBoundingClientRect()
          const header = document.querySelector('header')?.getBoundingClientRect()
          if (!title || !text || !dock || !header) return undefined
          return {
            belowHeader: title.getBoundingClientRect().top - header.bottom,
            aboveDock: dock.top - text.bottom,
          }
        })
        expect(gaps?.belowHeader).toBeGreaterThanOrEqual(0)
        expect(gaps?.aboveDock).toBeGreaterThanOrEqual(0)
      }
    })
  }
})

test.describe('SEO', () => {
  const head = async (request: APIRequestContext, path: string, headers = {}) => {
    const response = await request.get(path, { headers })
    const html = await response.text()
    return html.slice(0, html.indexOf('</head>'))
  }
  const AGENTS = [
    'Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/140 Safari/537.36',
    'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  ]

  for (const [path, canonical, locale, description] of [
    ['/', E2E_ORIGIN, 'vi_VN', 'Khách sạn boutique nhỏ'],
    ['/en', `${E2E_ORIGIN}/en`, 'en_US', 'A small boutique hotel'],
  ]) {
    test(`${path}: thẻ nằm trong <head>, URL tuyệt đối theo canonical origin`, async ({
      request,
    }) => {
      for (const agent of AGENTS) {
        const tags = await head(request, path ?? '/', {
          'User-Agent': agent,
          'X-Forwarded-Host': 'evil.example',
        })
        expect(tags).toContain('<title>Sunrise Boutique Hotel</title>')
        expect(tags).toContain(`<meta name="description" content="${description}`)
        expect(tags).toContain('<meta name="robots" content="index, follow"/>')
        expect(tags).toContain(`<link rel="canonical" href="${canonical}"/>`)
        for (const [lang, url] of [
          ['vi', E2E_ORIGIN],
          ['en', `${E2E_ORIGIN}/en`],
          ['x-default', E2E_ORIGIN],
        ]) {
          expect(tags).toContain(`<link rel="alternate" hrefLang="${lang}" href="${url}"/>`)
        }
        expect(tags).toContain(`<meta property="og:url" content="${canonical}"/>`)
        expect(tags).toContain('<meta property="og:site_name" content="Sunrise Boutique Hotel"/>')
        expect(tags).toContain(`<meta property="og:locale" content="${locale}"/>`)
        expect(tags).not.toContain('evil.example')
      }
    })
  }

  test('sitemap chỉ có trang công khai, không gọi PMS; robots trỏ đúng sitemap', async ({
    request,
  }) => {
    await enqueue(request, 'getSiteConfig', { kind: 'disconnect' })
    const sitemap = await request.get('/sitemap.xml')
    expect(sitemap.status()).toBe(200)
    const xml = await sitemap.text()
    expect([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1])).toEqual([
      `${E2E_ORIGIN}/`,
      `${E2E_ORIGIN}/en`,
    ])
    expect(xml).not.toMatch(/booking|preview|rooms/)
    expect(await pmsRequests(request)).toEqual([])
    const robots = await (await request.get('/robots.txt')).text()
    expect(robots).toContain('Allow: /')
    expect(robots).toContain('Disallow: /api/')
    expect(robots).toContain(`Sitemap: ${E2E_ORIGIN}/sitemap.xml`)
  })

  test('đường dẫn giao dịch mang X-Robots-Tag; trang công khai thì không', async ({ request }) => {
    for (const path of [
      '/booking',
      '/en/booking/result',
      '/manage-booking',
      '/en/manage-booking',
    ]) {
      const response = await request.get(path)
      expect(response.headers()['x-robots-tag'], path).toBe('noindex, nofollow, noarchive')
    }
    for (const path of ['/', '/en', '/sitemap.xml']) {
      expect((await request.get(path)).headers()['x-robots-tag'], path).toBeUndefined()
    }
  })

  test('tạm gián đoạn toàn trang: noindex, không canonical', async ({ request }) => {
    await enqueue(request, 'getSiteConfig', { kind: 'fixture', fixture: 'error.not-found' })
    const tags = await head(request, '/')
    expect(tags).toContain('<meta name="robots" content="noindex, nofollow"/>')
    expect(tags).not.toContain('rel="canonical"')
  })

  test('mã ảnh mẫu của fixture không lọt vào metadata', async ({ request }) => {
    expect(await head(request, '/')).not.toContain(IMAGE_ID)
  })
})
