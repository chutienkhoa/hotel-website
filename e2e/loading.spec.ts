import { expect, test, type Page } from '@playwright/test'
import en from '../messages/en.json'
import vi from '../messages/vi.json'
import { stubMap } from './support/map'
import { enqueue, resetMock, useDemoData } from './support/mock-control'
import { stubTurnstile } from './support/turnstile'

// Chuyển trang client-side: trang đang mở giữ nguyên, chỉ thêm spinner giữa màn hình; trang mới thay vào khi đã
// đủ dữ liệu. Bản build production, PMS là mock được làm chậm hoặc trả lỗi.
const DESKTOP = { width: 1440, height: 900 }
const TABLET = { width: 820, height: 1180 }
const MOBILE = { width: 390, height: 844 }
const SLOW = { kind: 'delay', ms: 2500 } as const

test.beforeEach(async ({ context, request }) => {
  await stubMap(context)
  await stubTurnstile(context)
  await useDemoData(request)
})
test.afterEach(async ({ request }) => {
  await resetMock(request)
})

const spinner = (page: Page) => page.getByRole('progressbar')
const busy = (page: Page) => page.locator('main [aria-busy=true]')
const menu = (page: Page, href: string) =>
  page.locator(`header nav a[href="${href}"]`).filter({ visible: true })
const menuOpener = (page: Page, messages: typeof vi) =>
  page.locator(`header button[aria-label="${messages.shell.menu.open}"]`)
const footerLanguage = (page: Page, locale: 'vi' | 'en') =>
  page.locator(`footer a[hreflang="${locale}"]`).filter({ visible: true })
const at = (path: string) => (url: URL) => url.pathname === path

async function open(page: Page, path: string) {
  await page.goto(path)
  await page.waitForLoadState('networkidle')
  await expect(busy(page)).toHaveCount(0)
}

/** Request tải tài liệu, request tải trước và lỗi JavaScript, tính từ lúc gọi. */
function watch(page: Page) {
  const documents: string[] = []
  const prefetches: string[] = []
  const errors: string[] = []
  page.on('request', (request) => {
    const headers = request.headers()
    if (request.resourceType() === 'document' && request.frame() === page.mainFrame()) {
      documents.push(request.url())
    }
    if (headers['next-router-prefetch'] || headers['next-router-segment-prefetch']) {
      prefetches.push(request.url())
    }
  })
  page.on('pageerror', (error) => errors.push(String(error)))
  return { documents, prefetches, errors }
}

type Frame = {
  path: string
  heading: string
  /** Mọi tiêu đề, đoạn chữ và ảnh có lúc bắt đầu ghi vẫn còn thấy trên trang. */
  kept: boolean
  busy: number
  empty: boolean
  spinner: boolean
  shell: boolean
}

/** Ghi trạng thái màn hình ở MỖI khung hình, từ bây giờ. Chỉ giữ các lần đổi. */
const record = (page: Page) =>
  page.evaluate(() => {
    const main = document.querySelector('main') as HTMLElement
    const nodes = [...main.querySelectorAll('h1, h2, h3, p, img')].filter(
      (node) => node.getClientRects().length > 0,
    )
    const shell = [document.querySelector('header'), document.querySelector('footer')]
    const frames: unknown[] = []
    let last = ''
    Object.assign(window, { __frames: frames })
    const sample = () => {
      const frame = {
        path: location.pathname,
        heading: document.querySelector('main h1')?.textContent ?? '',
        kept: nodes.every((node) => node.isConnected && node.getClientRects().length > 0),
        busy: document.querySelectorAll('main [aria-busy=true]').length,
        empty: (document.querySelector('main') as HTMLElement).innerText.trim() === '',
        spinner: document.querySelector('.mt-spinner') !== null,
        shell:
          shell[0] === document.querySelector('header') &&
          shell[1] === document.querySelector('footer') &&
          shell.every((node) => (node?.getClientRects().length ?? 0) > 0),
      }
      const key = JSON.stringify(frame)
      if (key !== last) frames.push(frame)
      last = key
      requestAnimationFrame(sample)
    }
    sample()
  })
/** Các lần đổi đã ghi; chờ thêm hai khung hình để lần đổi cuối được ghi. */
const recorded = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<Frame[]>((resolve) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() =>
            resolve((window as unknown as { __frames: Frame[] }).__frames),
          ),
        ),
      ),
  )

/** Trang cũ nguyên vẹn kèm spinner, rồi đổi sang trang mới; không khung chờ, không màn trống. */
async function expectKeptUntilReady(page: Page, from: string, to: string) {
  await expect(page).toHaveURL(at(to))
  await expect(spinner(page)).toHaveCount(0)
  const frames = await recorded(page)
  const old = frames.filter((frame) => frame.path === from)
  const next = frames.filter((frame) => frame.path !== from)
  expect(frames.filter((frame) => frame.busy > 0 || frame.empty || !frame.shell)).toEqual([])
  expect(old.filter((frame) => !frame.kept)).toEqual([])
  expect(old.some((frame) => frame.spinner)).toBe(true)
  expect(new Set(old.map((frame) => frame.heading)).size).toBe(1)
  // Địa chỉ đổi cùng lúc với nội dung: không có khung hình nào mang địa chỉ mới với tiêu đề cũ hay trống.
  const previous = old[0]?.heading
  expect(
    next.filter((frame) => frame.path !== to || !frame.heading || frame.heading === previous),
  ).toEqual([])
  // Đã sang trang mới thì không quay lại trang cũ.
  expect(frames.slice(old.length)).toEqual(next)
  expect(frames.at(-1)?.spinner).toBe(false)
}

const PAGES = [
  // [trang đang mở, trang đích, đọc PMS bị làm chậm]
  ['/about', '/', 'getWebsiteContent'],
  ['/about', '/', 'listRoomTypes'],
  ['/', '/rooms', 'listRoomTypes'],
  ['/rooms', '/rooms/double-room', 'getRoomType'],
  ['/rooms', '/rooms/double-room', 'listRoomTypes'],
  ['/rooms/double-room', '/gallery', 'getWebsiteContent'],
  ['/gallery', '/about', 'getWebsiteContent'],
  ['/about', '/location', 'getWebsiteContent'],
  ['/location', '/contact', 'getWebsiteContent'],
] as const

test.describe('giữ trang đang mở tới khi trang mới sẵn sàng', () => {
  for (const { prefix, locale } of [
    { prefix: '', locale: 'vi' },
    { prefix: '/en', locale: 'en' },
  ]) {
    const path = (target: string) => (target === '/' ? prefix || '/' : `${prefix}${target}`)
    for (const [from, to, slow] of PAGES) {
      test(`${locale}: ${from} → ${to} khi ${slow} chậm`, async ({ page, request }) => {
        await page.setViewportSize(DESKTOP)
        await open(page, path(from))
        const seen = watch(page)
        await record(page)
        await enqueue(request, slow, SLOW, 1)
        const started = Date.now()
        if (to.startsWith('/rooms/')) {
          await page
            .locator(`main a[href="${path(to)}"]`)
            .first()
            .click()
        } else await menu(page, path(to)).click()
        await expect(spinner(page)).toBeVisible()
        await page.waitForTimeout(1200)
        // Giữa lúc chờ: vẫn là trang cũ, chỉ thêm spinner.
        await expect(page).toHaveURL(at(path(from)))
        await expect(spinner(page)).toBeVisible()
        await expect(busy(page)).toHaveCount(0)
        await expectKeptUntilReady(page, path(from), path(to))
        expect(Date.now() - started).toBeGreaterThanOrEqual(SLOW.ms)
        expect(seen.documents).toEqual([])
        expect(seen.prefetches).toEqual([])
        expect(seen.errors).toEqual([])
      })
    }
  }

  for (const [name, size, prefix, messages] of [
    ['tablet vi', TABLET, '', vi],
    ['mobile en', MOBILE, '/en', en],
  ] as const) {
    test(`${name}: menu mobile đóng, trang cũ và spinner hiện ra`, async ({ page, request }) => {
      await page.setViewportSize(size)
      await open(page, `${prefix}/about`)
      await record(page)
      await enqueue(request, 'getWebsiteContent', SLOW, 1)
      await menuOpener(page, messages).click()
      await page
        .getByRole('dialog')
        .getByRole('navigation')
        .locator(`a[href="${prefix}/contact"]`)
        .click()
      await expect(page.locator('dialog[open]')).toHaveCount(0)
      await expect(spinner(page)).toBeVisible()
      await expectKeptUntilReady(page, `${prefix}/about`, `${prefix}/contact`)
    })
  }

  test('đổi ngôn ngữ ở chân trang: trang cũ giữ nguyên tới khi có bản mới', async ({
    page,
    request,
  }) => {
    await page.setViewportSize(DESKTOP)
    await open(page, '/about')
    const seen = watch(page)
    const title = (await page.locator('main h1').textContent()) ?? ''
    await enqueue(request, 'getSiteConfig', SLOW, 1)
    await footerLanguage(page, 'en').click()
    await expect(spinner(page)).toBeVisible()
    await page.waitForTimeout(1200)
    await expect(page).toHaveURL(at('/about'))
    await expect(page.locator('main h1')).toHaveText(title)
    await expect(busy(page)).toHaveCount(0)
    await expect(page).toHaveURL(at('/en/about'))
    await expect(page.locator('main h1')).not.toHaveText(title)
    await expect(spinner(page)).toHaveCount(0)
    await expect(busy(page)).toHaveCount(0)
    expect(seen.documents).toEqual([])
    expect(seen.errors).toEqual([])
  })

  test('đổi ngôn ngữ trong menu mobile: hộp thoại đóng, spinner hiện', async ({
    page,
    request,
  }) => {
    await page.setViewportSize(MOBILE)
    await open(page, '/gallery')
    await enqueue(request, 'getSiteConfig', SLOW, 1)
    await menuOpener(page, vi).click()
    await page.getByRole('dialog').getByRole('link', { name: vi.shell.language.en }).click()
    await expect(page.locator('dialog[open]')).toHaveCount(0)
    await expect(spinner(page)).toBeVisible()
    await expect(page.locator('main h1')).toHaveText(vi.gallery.title)
    await expect(page.locator('main h1')).toHaveText(en.gallery.title)
    await expect(spinner(page)).toHaveCount(0)
  })
})

test.describe('spinner', () => {
  for (const [name, size] of [
    ['desktop', DESKTOP],
    ['tablet', TABLET],
    ['mobile', MOBILE],
  ] as const) {
    test(`${name}: 36px giữa màn hình, không nền, không đổi bố cục, không chặn cuộn`, async ({
      page,
      request,
    }) => {
      await page.setViewportSize(size)
      await open(page, '/about')
      const link = footerLanguage(page, 'en')
      await link.scrollIntoViewIfNeeded()
      const layout = () =>
        page.evaluate(() =>
          ['header', 'main', 'footer'].map((selector) => {
            const box = document.querySelector(selector)?.getBoundingClientRect()
            // `|| 0`: WebKit trả `-0` ở một số lần đo; `toEqual` phân biệt `-0` với `0` (F10-14).
            return (
              box && [box.top + window.scrollY, box.height, box.width].map((value) => value || 0)
            )
          }),
        )
      const before = await layout()
      // 10 s: cuộn bằng bánh xe trên WebKit chậm, 4 s đôi khi hết trước lần đo cuối và vòng đã biến mất (F10-14).
      await enqueue(request, 'getSiteConfig', { kind: 'delay', ms: 10_000 }, 1)
      await link.click()
      await expect(spinner(page)).toBeVisible()
      expect(await layout()).toEqual(before)
      const style = await spinner(page).evaluate((element) => {
        const computed = getComputedStyle(element)
        const probe = document.createElement('i')
        probe.style.color = computed.getPropertyValue('--ds-primary')
        element.parentElement?.append(probe)
        const primary = getComputedStyle(probe).color
        probe.remove()
        return {
          size: [computed.width, computed.height, computed.borderWidth],
          primary: computed.borderRightColor === primary,
          open: computed.borderTopColor,
          animation: [
            computed.animationDuration,
            computed.animationTimingFunction,
            computed.animationIterationCount,
          ],
          background: computed.backgroundColor,
          pointer: computed.pointerEvents,
          effects: [computed.boxShadow, computed.backdropFilter ?? 'none'],
          text: element.textContent,
        }
      })
      expect(style).toEqual({
        size: ['36px', '36px', '3px'],
        primary: true,
        open: 'rgba(0, 0, 0, 0)',
        animation: ['0.85s', 'linear', 'infinite'],
        background: 'rgba(0, 0, 0, 0)',
        pointer: 'none',
        effects: ['none', 'none'],
        text: '',
      })
      // Đang xoay nên đo theo tâm; cuộn đi đâu tâm vẫn giữa màn hình, và trang cuộn được.
      const centre = () =>
        spinner(page).evaluate((element) => {
          const box = element.getBoundingClientRect()
          return [
            Math.round(box.x + box.width / 2 - document.documentElement.clientWidth / 2),
            Math.round(box.y + box.height / 2 - window.innerHeight / 2),
          ]
        })
      expect(await centre()).toEqual([0, 0])
      const low = await page.evaluate(() => window.scrollY)
      expect(low).toBeGreaterThan(0)
      await page.mouse.move(size.width / 2, size.height / 2)
      await page.mouse.wheel(0, -500)
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(low)
      expect(await centre()).toEqual([0, 0])
    })
  }

  test('giảm chuyển động: vòng đứng yên', async ({ page, request }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize(DESKTOP)
    await open(page, '/about')
    await enqueue(request, 'getWebsiteContent', SLOW, 1)
    await menu(page, '/contact').click()
    await expect(spinner(page)).toHaveCSS('animation-name', 'none')
  })
})

test.describe('hủy, lỗi, Back và các trường hợp không chờ', () => {
  test('bấm lại trang đang mở khi đang chờ: hủy, phản hồi tới muộn không đổi trang', async ({
    page,
    request,
  }) => {
    await page.setViewportSize(DESKTOP)
    await open(page, '/rooms')
    await enqueue(request, 'getRoomType', SLOW, 1)
    await page.locator('main a[href="/rooms/double-room"]').first().click()
    await expect(spinner(page)).toBeVisible()
    await menu(page, '/rooms').click()
    await expect(spinner(page)).toHaveCount(0)
    await page.waitForTimeout(3000)
    await expect(page).toHaveURL(at('/rooms'))
    await expect(spinner(page)).toHaveCount(0)
    await expect(page.locator('main h1')).toHaveText(vi.rooms.catalog.title)
  })

  for (const [name, scenario] of [
    ['PMS trả 429', { kind: 'fixture', fixture: 'error.rate-limited' }],
    ['PMS quá thời gian chờ', { kind: 'delay', ms: 6500 }],
  ] as const) {
    test(`${name}: spinner tắt, gián đoạn trong vỏ, không tải lại`, async ({ page, request }) => {
      await page.setViewportSize(DESKTOP)
      await open(page, '/about')
      const seen = watch(page)
      await record(page)
      await enqueue(request, 'listRoomTypes', scenario, 3)
      await menu(page, '/rooms').click()
      await expect(page.locator('main').getByRole('link', { name: vi.states.retry })).toBeVisible({
        timeout: 15_000,
      })
      await expect(spinner(page)).toHaveCount(0)
      const frames = await recorded(page)
      expect(frames.filter((frame) => frame.busy > 0 || frame.empty || !frame.shell)).toEqual([])
      expect(seen.documents).toEqual([])
    })
  }

  test('mạng đứt khi đọc trang mới: router tải cả tài liệu, spinner không treo', async ({
    page,
    context,
  }) => {
    await page.setViewportSize(DESKTOP)
    await open(page, '/about')
    await context.route('**/contact*', (route) =>
      route.request().headers()['rsc'] ? route.abort() : route.continue(),
    )
    const seen = watch(page)
    await menu(page, '/contact').click()
    await expect(page.locator('main h1')).toHaveText(vi.contact.title)
    await expect(spinner(page)).toHaveCount(0)
    expect(seen.documents).toHaveLength(1)
  })

  test('bấm liên tiếp ba trang khi PMS chậm: tới trang cuối, spinner tắt', async ({
    page,
    request,
  }) => {
    await page.setViewportSize(DESKTOP)
    await open(page, '/rooms')
    const seen = watch(page)
    await record(page)
    await enqueue(request, 'getWebsiteContent', SLOW, 3)
    for (const target of ['/about', '/contact', '/gallery']) await menu(page, target).click()
    await expectKeptUntilReady(page, '/rooms', '/gallery')
    expect(seen.documents).toEqual([])
  })

  test('Back khi đang chờ: bỏ đích, về trang trước, spinner tắt', async ({ page, request }) => {
    await page.setViewportSize(DESKTOP)
    await open(page, '/rooms')
    await menu(page, '/about').click()
    await expect(page).toHaveURL(at('/about'))
    await expect(spinner(page)).toHaveCount(0)
    await enqueue(request, 'getWebsiteContent', SLOW, 1)
    await menu(page, '/contact').click()
    await expect(spinner(page)).toBeVisible()
    await page.goBack()
    await expect(page).toHaveURL(at('/rooms'))
    await expect(spinner(page)).toHaveCount(0)
    await page.waitForTimeout(3000)
    await expect(page).toHaveURL(at('/rooms'))
    await expect(page.locator('main h1')).toHaveText(vi.rooms.catalog.title)
  })

  test('Back và Forward: vị trí cuộn giữ đúng, spinner không còn', async ({ page, request }) => {
    await page.setViewportSize({ width: 1440, height: 600 })
    await open(page, '/rooms')
    const card = page.locator('main a[href^="/rooms/"]').last()
    await card.evaluate((element) => element.scrollIntoView({ block: 'end' }))
    const left = await page.evaluate(() => window.scrollY)
    expect(left).toBeGreaterThan(0)
    const href = (await card.getAttribute('href')) ?? ''
    const seen = watch(page)
    await enqueue(request, 'getRoomType', SLOW, 1)
    await card.click()
    await expect(spinner(page)).toBeVisible()
    expect(await page.evaluate(() => window.scrollY)).toBe(left)
    await expect(page).toHaveURL(at(href))
    await expect(spinner(page)).toHaveCount(0)
    // Trang mới hiện từ đầu nội dung (router cuộn tới đầu trang mới, header đặc cao 76px).
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThanOrEqual(76)
    await page.goBack()
    await expect(page).toHaveURL(at('/rooms'))
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(left)
    await expect(spinner(page)).toHaveCount(0)
    await page.goForward()
    await expect(page).toHaveURL(at(href))
    await expect(spinner(page)).toHaveCount(0)
    expect(seen.documents).toEqual([])
  })

  test('trang hiện tại, neo, tab mới và điện thoại không bật spinner', async ({
    page,
    context,
  }) => {
    await page.setViewportSize(DESKTOP)
    await open(page, '/about')
    // Ghi mọi lần spinner được gắn vào trang, kể cả chỉ trong một khung hình.
    await page.evaluate(() => {
      Object.assign(window, { __shown: 0 })
      new MutationObserver(() => {
        if (document.querySelector('.mt-spinner')) Object.assign(window, { __shown: 1 })
      }).observe(document.body, { childList: true, subtree: true })
      // `tel:` không có trình xử lý trong trình duyệt kiểm thử.
      document.addEventListener('click', (event) => {
        if ((event.target as Element).closest('a[href^="tel:"]')) event.preventDefault()
      })
    })
    await menu(page, '/about').click()
    // Router vẫn đọc lại trang hiện tại; chờ xong để lần đó không ghi đè neo ở bước sau.
    await page.waitForTimeout(1000)
    await page.locator('a[href="#main"]').focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/about#main$/)
    await page.goBack()
    await expect(page).toHaveURL(/\/about$/)
    const tab = context.waitForEvent('page')
    await menu(page, '/gallery').click({ modifiers: ['ControlOrMeta'] })
    await (await tab).close()
    await page.locator('header a[href^="tel:"]').filter({ visible: true }).click()
    await page.waitForTimeout(300)
    expect(await page.evaluate(() => (window as unknown as { __shown: number }).__shown)).toBe(0)
    await expect(page).toHaveURL(/\/about$/)
  })

  test('mở trực tiếp: phần phòng khác của trang phòng vẫn stream với khung chờ', async ({
    page,
    request,
  }) => {
    await enqueue(request, 'listRoomTypes', { kind: 'delay', ms: 3000 }, 1)
    await page.goto('/rooms/double-room', { waitUntil: 'commit' })
    await expect(page.locator('main h1')).toBeVisible()
    await expect(busy(page)).toBeVisible()
    await expect(busy(page)).toHaveCount(0)
    await expect(spinner(page)).toHaveCount(0)
  })
})
