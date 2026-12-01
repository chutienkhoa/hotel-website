import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import en from '../messages/en.json'
import vi from '../messages/vi.json'
import { MOCK_PMS_ORIGIN } from './support/env'
import { stubMap } from './support/map'
import { enqueue, resetMock, siteConfigScenario, useDemoData } from './support/mock-control'
import type { MockRequest } from './support/mock-pms/server.mjs'

// Nhóm GN của FE-05: điều hướng client-side, không tải trước, đổi ngôn ngữ, Back/Forward, header lúc chờ
// và trạng thái gián đoạn khi chuyển trang. Bản build production, PMS là mock.
const DESKTOP = { width: 1440, height: 900 }
const MOBILE = { width: 390, height: 844 }
const NAV_PATHS = ['/rooms', '/gallery', '/about', '/location', '/contact', '/manage-booking']
const LOCALES = [
  { locale: 'vi', messages: vi, home: '/', path: (path: string) => path },
  {
    locale: 'en',
    messages: en,
    home: '/en',
    path: (path: string) => (path === '/' ? '/en' : `/en${path}`),
  },
]

test.beforeEach(async ({ context }) => {
  await stubMap(context)
})
test.afterEach(async ({ request }) => {
  await resetMock(request)
})

const pmsCalls = async (request: APIRequestContext): Promise<MockRequest[]> =>
  (await request.get(`${MOCK_PMS_ORIGIN}/__mock/requests`)).json()

/** Ghi mọi request tải tài liệu và tải trước của trang, tính từ lúc gọi. */
function watch(page: Page) {
  const documents: string[] = []
  const prefetches: string[] = []
  page.on('request', (request) => {
    const headers = request.headers()
    // Chỉ tài liệu của trang: khung bản đồ nhúng của trang Vị trí không phải một lần tải lại.
    if (request.resourceType() === 'document' && request.frame() === page.mainFrame()) {
      documents.push(request.url())
    }
    if (headers['next-router-prefetch'] || headers['next-router-segment-prefetch']) {
      prefetches.push(request.url())
    }
  })
  return { documents, prefetches }
}

/** Mở trang và chờ React gắn xong: bộ đổi ngôn ngữ phản hồi nghĩa là liên kết đã do router xử lý. */
async function open(page: Page, path: string) {
  await page.goto(path)
  await page.waitForLoadState('networkidle')
}

/** Đánh dấu tài liệu hiện tại, header và footer, để biết chúng có bị tải lại hay dựng lại không. */
const markShell = (page: Page) =>
  page.evaluate(() => {
    Object.assign(window, {
      __shell: [document.querySelector('header'), document.querySelector('footer')],
    })
  })

const shell = (page: Page) =>
  page.evaluate(() => {
    const kept = (window as unknown as { __shell?: (Element | null)[] }).__shell
    return {
      sameDocument: kept !== undefined,
      sameShell:
        kept?.[0] === document.querySelector('header') &&
        kept?.[1] === document.querySelector('footer'),
    }
  })

async function expectClientNavigation(page: Page, url: string) {
  await expect(page).toHaveURL((current) => current.pathname + current.search === url)
  await expect(page.locator('main')).not.toBeEmpty()
  await expect(page.locator('main [aria-busy=true]')).toHaveCount(0)
  expect(await shell(page)).toEqual({ sameDocument: true, sameShell: true })
}

const languageToggle = (page: Page, messages: typeof vi) =>
  page.locator('header').getByRole('button', { name: new RegExp(messages.shell.language.label) })

/** Chân trang có hai bộ đổi ngôn ngữ cho hai bố cục, chỉ một bộ hiển thị. */
const footerLanguage = (page: Page, locale: 'vi' | 'en') =>
  page.locator(`footer a[hreflang="${locale}"]`).filter({ visible: true })

/** Mục "Trang chủ" của menu desktop (menu mobile có bản riêng, đang ẩn). */
const desktopHome = (page: Page) => page.locator('header nav a[href="/"]').filter({ visible: true })

const menuOpener = (page: Page, messages: typeof vi) =>
  page.locator(`header button[aria-label="${messages.shell.menu.open}"]`)

test.describe('chuyển trang client-side', () => {
  for (const { locale, messages, home, path } of LOCALES) {
    test(`header, footer, logo và nút trang 404 không tải lại tài liệu (${locale})`, async ({
      page,
    }) => {
      await page.setViewportSize(DESKTOP)
      await open(page, home)
      const seen = watch(page)
      await markShell(page)
      const header = page.locator('header')
      const footer = page.locator('footer')
      const mainNav = page.getByRole('navigation', { name: messages.shell.nav.label, exact: true })
      for (const target of NAV_PATHS) {
        await mainNav.locator(`a[href="${path(target)}"]`).click()
        await expectClientNavigation(page, path(target))
        await expect(mainNav.locator(`a[href="${path(target)}"]`)).toHaveAttribute(
          'aria-current',
          'page',
        )
      }
      await mainNav.locator(`a[href="${home}"]`).click()
      await expectClientNavigation(page, home)

      for (const target of ['/about', '/privacy', '/terms', '/cancellation-policy']) {
        await footer.locator(`a[href="${path(target)}"]`).click()
        await expectClientNavigation(page, path(target))
      }
      await header.getByRole('link', { name: 'Sunrise Boutique Hotel' }).click()
      await expectClientNavigation(page, home)
      await footer.locator('nav a').nth(1).click()
      await expectClientNavigation(page, path('/rooms'))
      await footer.getByRole('link', { name: 'Sunrise Boutique Hotel' }).click()
      await expectClientNavigation(page, home)

      // Nút của trang chưa dựng (404 trong vỏ): Đặt phòng của tôi.
      const unbuilt = footer.locator(`nav a[href="${path('/manage-booking')}"]`)
      await unbuilt.click()
      await page.locator('main').getByRole('link', { name: messages.states.viewRooms }).click()
      await expectClientNavigation(page, path('/rooms'))
      await unbuilt.click()
      await expectClientNavigation(page, path('/manage-booking'))
      await page.locator('main').getByRole('link', { name: messages.states.backHome }).click()
      await expectClientNavigation(page, home)

      // Nút đặt phòng khi đặt trực tuyến mở (fixture mặc định) dẫn tới trang phòng.
      await header.getByRole('link', { name: messages.shell.cta.book, exact: true }).click()
      await expectClientNavigation(page, path('/rooms'))

      expect(seen.documents).toEqual([])
      expect(seen.prefetches).toEqual([])
      await expect(page.locator('html')).toHaveAttribute('lang', locale)
    })
  }

  test('CTA trong trang chủ không tải lại tài liệu', async ({ page, request }) => {
    await useDemoData(request)
    await page.setViewportSize(DESKTOP)
    await open(page, '/')
    const seen = watch(page)
    const targets = await page
      .locator('main a[href^="/"]')
      .evaluateAll((list) => [...new Set(list.map((item) => item.getAttribute('href') ?? ''))])
    // Xem tất cả phòng, thẻ phòng và nút giới thiệu luôn có với dữ liệu trình diễn.
    expect(targets).toEqual(expect.arrayContaining(['/rooms', '/about']))
    expect(targets.filter((href) => href.startsWith('/rooms/')).length).toBeGreaterThan(0)
    for (const href of targets) {
      await markShell(page)
      await page.locator(`main a[href="${href}"]`).first().click()
      await expectClientNavigation(page, href)
      await page.goBack()
      await expectClientNavigation(page, '/')
    }
    expect(seen.documents).toEqual([])
    expect(seen.prefetches).toEqual([])
  })

  test('menu mobile: chuyển trang không tải lại, hộp thoại đóng', async ({ page }) => {
    await page.setViewportSize(MOBILE)
    await open(page, '/')
    const seen = watch(page)
    await markShell(page)
    const menu = page.getByRole('dialog', { name: vi.shell.menu.title })
    for (const target of ['/rooms', '/contact', '/']) {
      await menuOpener(page, vi).click()
      await menu.getByRole('navigation').locator(`a[href="${target}"]`).click()
      await expect(menu).toBeHidden()
      await expectClientNavigation(page, target)
    }
    expect(seen.documents).toEqual([])
    expect(seen.prefetches).toEqual([])
  })

  test('liên hệ bằng điện thoại vẫn là liên kết thường', async ({ page, request }) => {
    await enqueue(request, 'getSiteConfig', siteConfigScenario({ bookingEnabled: false }))
    await page.setViewportSize(DESKTOP)
    await open(page, '/')
    await expect(
      page.locator('header').getByRole('link', { name: vi.shell.cta.contactToBook }),
    ).toHaveAttribute('href', /^tel:/)
  })
})

test.describe('không tải trước (PMS giới hạn tần suất)', () => {
  for (const { path, limit } of [
    // Trang chủ: cấu hình, nội dung, danh sách phòng và chi tiết từng phòng của fixture (2).
    { path: '/', limit: 5 },
    { path: '/en', limit: 5 },
    // Danh mục: cấu hình, danh sách và chi tiết từng phòng của fixture (2).
    { path: '/rooms', limit: 4 },
    // Chi tiết: cấu hình, chi tiết phòng và danh sách phòng khác.
    { path: '/rooms/deluxe-double', limit: 3 },
    // Giới thiệu: cấu hình và nội dung.
    { path: '/about', limit: 2 },
    // Vị trí: cấu hình và nội dung.
    { path: '/location', limit: 2 },
    // Liên hệ: cấu hình và nội dung.
    { path: '/contact', limit: 2 },
    // Quyền riêng tư: cấu hình và nội dung. Chính sách hủy: chỉ cấu hình.
    { path: '/privacy', limit: 2 },
    { path: '/cancellation-policy', limit: 1 },
    // Trang chưa dựng: chỉ cấu hình của vỏ.
    { path: '/manage-booking', limit: 2 },
  ]) {
    test(`mở ${path}, cuộn, rê chuột: không request tải trước`, async ({ page, request }) => {
      await page.setViewportSize(DESKTOP)
      const seen = watch(page)
      await open(page, path)
      await page.mouse.wheel(0, 6000)
      for (const link of await page.locator('a[href^="/"]').filter({ visible: true }).all()) {
        await link.hover()
      }
      await page.waitForTimeout(800)
      expect(seen.prefetches).toEqual([])
      // Ảnh chưa cache thêm lời gọi đọc ảnh (phòng, thư viện), tính riêng.
      const calls = (await pmsCalls(request)).filter((call) => !call.operation?.endsWith('Image'))
      expect(calls.length).toBeLessThanOrEqual(limit)
    })
  }

  test('một lần chuyển tới trang chưa dựng tốn tối đa một lời gọi PMS', async ({
    page,
    request,
  }) => {
    await page.setViewportSize(DESKTOP)
    await open(page, '/booking')
    await resetMock(request)
    await page.locator('footer nav a[href="/manage-booking"]').click()
    await expect(page).toHaveURL(/\/manage-booking$/)
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(800)
    expect((await pmsCalls(request)).map((call) => call.operation)).toEqual(['getSiteConfig'])
  })
})

test.describe('đổi ngôn ngữ', () => {
  const html = (page: Page) => page.locator('html')

  test('header và footer: không tải lại, giữ trang và tham số, Back/Forward qua hai ngôn ngữ', async ({
    page,
  }) => {
    await page.setViewportSize(DESKTOP)
    await open(page, '/?adults=2')
    const seen = watch(page)
    await markShell(page)

    await languageToggle(page, vi).click()
    await page.locator('header').getByRole('link', { name: vi.shell.language.en }).click()
    await expect(page).toHaveURL(/\/en\?adults=2$/)
    await expect(html(page)).toHaveAttribute('lang', 'en')
    await expect(html(page)).toHaveClass(/theme-modern-tropical/)
    await expect(html(page)).toHaveAttribute('style', /--/)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/en$/)
    await expect(page.locator('header nav a').first()).toHaveText(en.shell.nav.home)
    await expect(languageToggle(page, en)).toHaveAttribute('aria-expanded', 'false')

    const vietnamese = page.locator('footer').getByRole('link', { name: en.shell.language.vi })
    await expect(vietnamese).toHaveAttribute('href', '/?adults=2')
    await vietnamese.click()
    await expect(page).toHaveURL(/localhost:\d+\/\?adults=2$/)
    await expect(html(page)).toHaveAttribute('lang', 'vi')
    await expect(page.locator('header nav a').first()).toHaveText(vi.shell.nav.home)
    // Như khi tải lại trước đây: sang ngôn ngữ khác thì về đầu trang.
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)

    await page.goBack()
    await expect(page).toHaveURL(/\/en\?adults=2$/)
    await expect(html(page)).toHaveAttribute('lang', 'en')
    await expect(page.locator('header nav a').first()).toHaveText(en.shell.nav.home)
    await page.goForward()
    await expect(page).toHaveURL(/localhost:\d+\/\?adults=2$/)
    await expect(html(page)).toHaveAttribute('lang', 'vi')
    await expect(page.locator('header nav a').first()).toHaveText(vi.shell.nav.home)

    // Cùng tài liệu (không tải lại); vỏ được dựng lại theo locale.
    expect((await shell(page)).sameDocument).toBe(true)
    expect(seen.documents).toEqual([])
    expect(seen.prefetches).toEqual([])
  })

  test('trang chưa dựng: đổi ngôn ngữ giữ đường dẫn; tiếng Việt không qua /vi', async ({
    page,
  }) => {
    await page.setViewportSize(DESKTOP)
    await open(page, '/location/anh?adults=2')
    const paths: string[] = []
    page.on('request', (request) => paths.push(new URL(request.url()).pathname))
    const seen = watch(page)
    await footerLanguage(page, 'en').click()
    await expect(page).toHaveURL(/\/en\/location\/anh\?adults=2$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(en.states.notFound.title)
    await footerLanguage(page, 'vi').click()
    await expect(page).toHaveURL(/localhost:\d+\/location\/anh\?adults=2$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(vi.states.notFound.title)
    expect(paths.filter((path) => path === '/vi' || path.startsWith('/vi/'))).toEqual([])
    expect(seen.documents).toEqual([])
  })

  test('chọn lại ngôn ngữ đang dùng: danh sách đóng, không tải lại', async ({ page }) => {
    await page.setViewportSize(DESKTOP)
    await open(page, '/')
    const seen = watch(page)
    await markShell(page)
    await languageToggle(page, vi).click()
    await page.locator('header').getByRole('link', { name: vi.shell.language.vi }).click()
    await expect(languageToggle(page, vi)).toHaveAttribute('aria-expanded', 'false')
    await expect(languageToggle(page, vi)).toBeFocused()
    await expectClientNavigation(page, '/')
    expect(seen.documents).toEqual([])
  })

  test('menu mobile: đổi ngôn ngữ không tải lại, hộp thoại đóng, trang cuộn được', async ({
    page,
  }) => {
    await page.setViewportSize(MOBILE)
    await open(page, '/')
    const seen = watch(page)
    await markShell(page)
    await menuOpener(page, vi).click()
    await page.getByRole('dialog').getByRole('link', { name: vi.shell.language.en }).click()
    await expect(page).toHaveURL(/\/en$/)
    await expect(html(page)).toHaveAttribute('lang', 'en')
    await expect(page.locator('dialog[open]')).toHaveCount(0)
    await page.mouse.wheel(0, 600)
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)

    await menuOpener(page, en).click()
    await page.getByRole('dialog').getByRole('link', { name: en.shell.language.en }).click()
    await expect(page.locator('dialog[open]')).toHaveCount(0)

    await menuOpener(page, en).click()
    await page.goBack()
    await expect(page).toHaveURL(/localhost:\d+\/$/)
    await expect(html(page)).toHaveAttribute('lang', 'vi')
    await expect(page.locator('dialog[open]')).toHaveCount(0)
    expect((await shell(page)).sameDocument).toBe(true)
    expect(seen.documents).toEqual([])
  })
})

test.describe('Back và Forward', () => {
  test('cùng ngôn ngữ: đúng URL và nội dung, Back khôi phục vị trí cuộn, không tải lại', async ({
    page,
    request,
  }) => {
    await useDemoData(request)
    await page.setViewportSize(DESKTOP)
    await open(page, '/')
    await expect(page.locator('main [aria-busy=true]')).toHaveCount(0)
    const seen = watch(page)
    await markShell(page)
    const link = page.locator('footer nav a[href="/about"]')
    await link.scrollIntoViewIfNeeded()
    const left = await page.evaluate(() => window.scrollY)
    expect(left).toBeGreaterThan(0)
    await link.click()
    await expectClientNavigation(page, '/about')
    await page.goBack()
    await expectClientNavigation(page, '/')
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(left)
    await page.goForward()
    await expectClientNavigation(page, '/about')
    expect(seen.documents).toEqual([])
  })
})

test.describe('PMS lỗi trong lúc chuyển trang', () => {
  const rateLimited = { kind: 'fixture', fixture: 'error.rate-limited' } as const

  for (const [name, operations] of [
    ['mọi dữ liệu', ['getSiteConfig', 'getWebsiteContent', 'listRoomTypes']],
    ['cấu hình site', ['getSiteConfig']],
    ['nội dung công bố', ['getWebsiteContent']],
  ] as const) {
    test(`429 ở ${name}: gián đoạn trong vỏ, không để trống, Thử lại được`, async ({
      page,
      request,
    }) => {
      await page.setViewportSize(DESKTOP)
      await open(page, '/about')
      await markShell(page)
      for (const operation of operations) await enqueue(request, operation, rateLimited)
      await desktopHome(page).click()
      await expect(page).toHaveURL(/localhost:\d+\/$/)
      await expect(page.locator('main').getByRole('heading', { level: 1 })).toHaveText(
        vi.home.unavailable.title,
      )
      expect(await shell(page)).toEqual({ sameDocument: true, sameShell: true })
      await expect(page.locator('header.mt-header')).toHaveCSS('position', 'relative')
      expect(await page.content()).not.toContain('RATE_LIMITED')

      await resetMock(request)
      await page.locator('main').getByRole('link', { name: vi.states.retry }).click()
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(
        'Chào mừng đến Sunrise Boutique Hotel',
      )
    })
  }

  test('429 khi đổi ngôn ngữ: trạng thái tạm gián đoạn, không trang trống', async ({
    page,
    request,
  }) => {
    await page.setViewportSize(DESKTOP)
    await open(page, '/about')
    await enqueue(request, 'getSiteConfig', rateLimited)
    await footerLanguage(page, 'en').click()
    await expect(page).toHaveURL(/\/en\/about$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(en.states.unavailable.title)
    await expect(page.getByRole('link', { name: en.states.retry })).toBeVisible()
  })

  test('mở trực tiếp đường dẫn không tồn tại vẫn trả HTTP 404', async ({ request }) => {
    for (const path of ['/manage-booking', '/en/khong-co-trang']) {
      expect((await request.get(path)).status()).toBe(404)
    }
  })
})

test.describe('header trong lúc chờ trang có banner', () => {
  const cases = [MOBILE, DESKTOP].flatMap((size) =>
    (
      [
        ['/', 'getWebsiteContent'],
        ['/rooms', 'listRoomTypes'],
        ['/gallery', 'getWebsiteContent'],
        ['/about', 'getWebsiteContent'],
        ['/location', 'getWebsiteContent'],
        ['/contact', 'getWebsiteContent'],
      ] as const
    ).map(([target, slow]) => ({ size, target, slow })),
  )
  for (const { size, target, slow } of cases) {
    test(`${target}: header giữ kiểu của trang đang mở tới khi trang mới hiện ở ${size.width}px`, async ({
      page,
      request,
    }) => {
      await page.setViewportSize(size)
      // Xuất phát từ trang không banner để chỉ ghi header của trang đích.
      await open(page, '/privacy')
      await enqueue(request, 'getSiteConfig', siteConfigScenario({}), 20)
      await enqueue(request, slow, { kind: 'delay', ms: 2000 }, 1)
      // Ghi lại mọi kiểu header trong suốt lượt chuyển trang.
      await page.evaluate(() => {
        const seen: string[] = []
        Object.assign(window, { __headers: seen })
        const sample = () => {
          const header = document.querySelector('header.mt-header')
          const hero = document.querySelector('.mt-hero')
          if (header) {
            const style = getComputedStyle(header)
            const loading = document.querySelector('main [aria-busy=true]')
            const state = loading ? 'loading' : hero ? 'page' : 'previous'
            const key = `${state} ${style.position} ${style.backgroundColor}`
            if (!seen.includes(key)) seen.push(key)
          }
          requestAnimationFrame(sample)
        }
        sample()
      })
      if (size.width < 1280) {
        await menuOpener(page, vi).click()
        await page
          .getByRole('dialog')
          .getByRole('navigation')
          .locator(`a[href="${target}"]`)
          .click()
      } else {
        await page.locator(`header nav a[href="${target}"]`).filter({ visible: true }).click()
      }
      await expect(page.locator('main .mt-hero h1')).toBeVisible()
      const seen = await page.evaluate(
        () => (window as unknown as { __headers: string[] }).__headers,
      )
      // Trang đang mở (header đặc) rồi thẳng tới trang mới; không có khung chờ ở giữa.
      expect(seen).toHaveLength(2)
      expect(seen[0]).toMatch(/^previous relative /)
      expect(seen[1]).toBe('page absolute rgba(255, 255, 255, 0.15)')
    })
  }
})
