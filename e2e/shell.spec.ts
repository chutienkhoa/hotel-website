import { expect, test, type Locator, type Page } from '@playwright/test'
import en from '../messages/en.json'
import vi from '../messages/vi.json'
import { SECRET_SENTINEL } from './support/env'
import { stubMap } from './support/map'
import { enqueue, resetMock, siteConfigScenario } from './support/mock-control'
import { stubTurnstile } from './support/turnstile'

// Vỏ website Modern Tropical (FE-03) trên bản build production, PMS là mock từ fixture canonical.
const HOTEL = 'Sunrise Boutique Hotel'
const HERO_TITLE = 'Chào mừng đến Sunrise Boutique Hotel'
const LONG_NAME = 'Khu nghỉ dưỡng Hoàng Hôn Bên Bờ Biển Dương Đông Phú Quốc'
const NAV_KEYS = [
  'home',
  'rooms',
  'gallery',
  'about',
  'location',
  'contact',
  'manageBooking',
] as const
const NAV_PATHS = ['/', '/rooms', '/gallery', '/about', '/location', '/contact', '/manage-booking']
const DESKTOP = { width: 1440, height: 900 }
const MOBILE = { width: 390, height: 844 }

test.beforeEach(async ({ context }) => {
  await stubMap(context)
  await stubTurnstile(context)
})
test.afterEach(async ({ request }) => {
  await resetMock(request)
})

const mainNav = (page: Page, locale: typeof vi) =>
  page.getByRole('navigation', { name: locale.shell.nav.label, exact: true })

async function overflow(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
}

/**
 * Mở bằng bàn phím một nút có `aria-expanded`. Nút chỉ phản hồi sau khi React gắn xong, nên thử lại cho tới
 * khi trạng thái đổi (không bấm lại khi đã mở).
 */
async function openWithKeyboard(button: Locator) {
  await expect(async () => {
    if ((await button.getAttribute('aria-expanded')) !== 'true') await button.press('Enter')
    await expect(button).toHaveAttribute('aria-expanded', 'true', { timeout: 500 })
  }).toPass({ timeout: 10_000 })
}

test.describe('vỏ website trên bản build production', () => {
  test('/ phục vụ tiếng Việt với menu, nút đặt phòng và chân trang từ dữ liệu PMS', async ({
    page,
  }) => {
    await page.setViewportSize(DESKTOP)
    const response = await page.goto('/')
    expect(response?.status()).toBe(200)
    await expect(page.locator('html')).toHaveAttribute('lang', 'vi')
    await expect(page).toHaveTitle(HOTEL)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(HERO_TITLE)
    const links = mainNav(page, vi).getByRole('link')
    await expect(links).toHaveText(NAV_KEYS.map((key) => vi.shell.nav[key]))
    expect(await links.evaluateAll((list) => list.map((a) => a.getAttribute('href')))).toEqual(
      NAV_PATHS,
    )
    await expect(links.first()).toHaveAttribute('aria-current', 'page')
    await expect(
      page.locator('header').getByRole('link', { name: vi.shell.cta.book, exact: true }),
    ).toHaveAttribute('href', '/rooms')
    const footer = page.locator('footer')
    await expect(footer).toContainText(HOTEL)
    await expect(footer).toContainText('Nghỉ dưỡng gần biển')
    await expect(footer.getByRole('link', { name: vi.shell.footer.cancellation })).toHaveAttribute(
      'href',
      '/cancellation-policy',
    )
  })

  test('/en phục vụ tiếng Anh với đường dẫn có tiền tố', async ({ page }) => {
    await page.setViewportSize(DESKTOP)
    await page.goto('/en')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    const links = mainNav(page, en).getByRole('link')
    await expect(links).toHaveText(NAV_KEYS.map((key) => en.shell.nav[key]))
    expect(await links.evaluateAll((list) => list.map((a) => a.getAttribute('href')))).toEqual(
      NAV_PATHS.map((path) => (path === '/' ? '/en' : `/en${path}`)),
    )
  })

  test('/vi chuyển hướng về / (locale mặc định không có tiền tố)', async ({ page }) => {
    await page.goto('/vi')
    expect(new URL(page.url()).pathname).toBe('/')
    await expect(page.locator('html')).toHaveAttribute('lang', 'vi')
  })

  test('đường dẫn chưa có trang trả 404 trong vỏ, đúng ngôn ngữ', async ({ page, request }) => {
    expect((await request.get('/fr', { maxRedirects: 0 })).status()).toBe(404)
    const response = await page.goto('/en/khong-co-trang')
    expect(response?.status()).toBe(404)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(en.states.notFound.title)
    await expect(page.locator('footer')).toBeVisible()
  })

  test('không dò ngôn ngữ từ header Accept-Language: / vẫn là tiếng Việt', async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({
      locale: 'en-US',
      extraHTTPHeaders: { 'Accept-Language': 'en-US,en;q=0.9' },
    })
    const page = await context.newPage()
    await page.goto(`${baseURL}/`)
    await expect(page.locator('html')).toHaveAttribute('lang', 'vi')
    await context.close()
  })

  test('đổi ngôn ngữ giữ trang và tham số; về tiếng Việt không qua /vi', async ({ page }) => {
    await page.setViewportSize(DESKTOP)
    await page.goto('/rooms?adults=2')
    const header = page.locator('header')
    const toggle = header.getByRole('button', { name: new RegExp(vi.shell.language.label) })
    await openWithKeyboard(toggle)
    await header.getByRole('link', { name: 'English' }).click()
    await expect(page).toHaveURL(/\/en\/rooms\?adults=2$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')

    const back = page.locator('footer').getByRole('link', { name: 'Tiếng Việt' })
    await expect(back).toHaveAttribute('href', '/rooms?adults=2')
    await back.click()
    await expect(page).toHaveURL(/localhost:\d+\/rooms\?adults=2$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'vi')
  })

  for (const width of [768, 1440]) {
    test(`nút ngôn ngữ ở header và các lựa chọn hiện con trỏ tay ở ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.goto('/')
      const button = page
        .locator('header button[aria-controls]')
        .filter({ hasText: 'VI' })
        .filter({ visible: true })
      // Cả nút và mọi phần bên trong (địa cầu, chữ, mũi tên) đều là vùng bấm.
      await expect(button).toHaveCSS('cursor', 'pointer')
      await expect(button.locator('svg')).toHaveCount(2)
      for (const icon of await button.locator('svg').all()) {
        await expect(icon).toHaveCSS('cursor', 'pointer')
      }
      await openWithKeyboard(button)
      const options = page.locator('header ul[id] a').filter({ visible: true })
      await expect(options).toHaveCount(2)
      for (const option of await options.all()) {
        await expect(option).toHaveCSS('cursor', 'pointer')
      }
    })
  }

  test('danh sách ngôn ngữ đóng bằng Escape và trả focus', async ({ page }) => {
    await page.setViewportSize(DESKTOP)
    await page.goto('/')
    const toggle = page
      .locator('header')
      .getByRole('button', { name: new RegExp(vi.shell.language.label) })
    await openWithKeyboard(toggle)
    await page.keyboard.press('Escape')
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(toggle).toBeFocused()
  })

  test('menu mobile: mở bằng bàn phím, Escape đóng và trả focus, chọn mục thì đóng', async ({
    page,
  }) => {
    await page.setViewportSize(MOBILE)
    await page.goto('/')
    await expect(mainNav(page, vi)).toBeHidden()
    const open = page.getByRole('button', { name: vi.shell.menu.open })
    // Khi hộp thoại mở, nền bị `inert`: tìm nút theo thuộc tính để vẫn đọc được `aria-expanded`.
    const opener = page.locator(`header button[aria-label="${vi.shell.menu.open}"]`)
    await openWithKeyboard(opener)
    const menu = page.getByRole('dialog', { name: vi.shell.menu.title })
    await expect(menu).toBeVisible()
    await expect(menu.getByRole('navigation').getByRole('link')).toHaveCount(NAV_KEYS.length)
    await expect(menu.getByRole('link', { name: vi.shell.cta.book, exact: true })).toBeVisible()
    await expect(menu.getByRole('link', { name: 'English' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(menu).toBeHidden()
    await expect(open).toBeFocused()

    await open.click()
    await menu.getByRole('link', { name: vi.shell.nav.rooms, exact: true }).click()
    await expect(page).toHaveURL(/\/rooms$/)
    await expect(menu).toBeHidden()

    // Quay lại bằng trình duyệt khi menu đang mở: hộp thoại đóng theo trang.
    await open.click()
    await expect(menu).toBeVisible()
    await page.goBack()
    await expect(page).toHaveURL(/localhost:\d+\/$/)
    await expect(menu).toBeHidden()
  })

  test('liên kết bỏ qua là phần tử focus đầu tiên', async ({ page, browserName }) => {
    await page.goto('/')
    // WebKit trên macOS chỉ đưa Tab tới liên kết khi giữ Option.
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab')
    const skip = page.getByRole('link', { name: vi.shell.skipToContent })
    await expect(skip).toBeFocused()
    await expect(skip).toBeVisible()
    await expect(skip).toHaveCSS('outline-style', 'solid')
  })

  test('đặt trực tuyến đóng: nút thành liên hệ bằng điện thoại', async ({ page, request }) => {
    await enqueue(request, 'getSiteConfig', siteConfigScenario({ bookingEnabled: false }))
    await page.setViewportSize(DESKTOP)
    await page.goto('/')
    const action = page.locator('header').getByRole('link', { name: vi.shell.cta.contactToBook })
    await expect(action).toHaveAttribute('href', /^tel:\+?\d+$/)
    await expect(page.getByRole('link', { name: vi.shell.cta.book, exact: true })).toHaveCount(0)
  })

  test('PMS lỗi hoặc chưa xuất bản: tạm gián đoạn, không dữ liệu khách sạn', async ({
    page,
    request,
  }) => {
    for (const fixture of ['error.not-found', 'error.internal-error']) {
      await resetMock(request)
      await enqueue(request, 'getSiteConfig', { kind: 'fixture', fixture })
      await page.goto('/')
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(vi.states.unavailable.title)
      await expect(page.getByRole('link', { name: vi.states.retry })).toBeVisible()
      await expect(page.locator('header, footer, nav')).toHaveCount(0)
      const html = await page.content()
      expect(html).not.toContain(HOTEL)
      expect(html).not.toContain('INTERNAL_ERROR')
    }
    // Hết lỗi thì phục vụ lại ngay, không bản cũ.
    await resetMock(request)
    await page.getByRole('link', { name: vi.states.retry }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(HERO_TITLE)
  })

  test('mã template lạ vẫn dùng Modern Tropical', async ({ page, request }) => {
    await enqueue(request, 'getSiteConfig', siteConfigScenario({ template: 'khong-ho-tro' }))
    await page.goto('/')
    await expect(page.locator('html')).toHaveClass(/theme-modern-tropical/)
    await expect(page.locator('header')).toBeVisible()
  })

  for (const width of [320, 390, 768, 1024, 1280, 1440]) {
    test(`không cuộn ngang ở ${width}px với tên dài và nút liên hệ`, async ({ page, request }) => {
      await enqueue(
        request,
        'getSiteConfig',
        siteConfigScenario({ hotelName: LONG_NAME, bookingEnabled: false }),
      )
      await page.setViewportSize({ width, height: 800 })
      for (const path of ['/', '/en', '/rooms']) {
        await page.goto(path)
        await expect(page.locator('header')).toBeVisible()
        expect(await overflow(page), `${path} @ ${width}`).toBeLessThanOrEqual(0)
      }
      if (width < 1280) {
        await openWithKeyboard(page.locator(`header button[aria-label="${vi.shell.menu.open}"]`))
        await expect(page.getByRole('dialog', { name: vi.shell.menu.title })).toBeVisible()
        expect(await overflow(page)).toBeLessThanOrEqual(0)
      } else {
        await expect(mainNav(page, vi)).toBeVisible()
        // Menu một hàng: mọi mục cùng toạ độ dọc.
        const tops = await mainNav(page, vi)
          .getByRole('link')
          .evaluateAll((list) => list.map((a) => Math.round(a.getBoundingClientRect().top)))
        expect(new Set(tops).size).toBe(1)
      }
    })
  }

  // AC-F3-03: dữ liệu PMS không giới hạn độ dài; chuỗi dài không có khoảng trắng phải ngắt trong chân trang.
  // 1280 kiểm bố cục một hàng, cần chuỗi dài hơn mới chạm giới hạn.
  for (const field of ['hotelName', 'tagline'] as const) {
    for (const { width, length } of [
      { width: 320, length: 40 },
      { width: 1280, length: 120 },
    ]) {
      test(`chân trang ngắt ${field} không có khoảng trắng ở ${width}px, không cuộn ngang`, async ({
        page,
        request,
      }) => {
        const value = 'W'.repeat(length)
        // Test mở nhiều trang, mỗi trang gọi PMS; hàng đợi mặc định (20) để dư.
        await enqueue(request, 'getSiteConfig', siteConfigScenario({ [field]: value }), 500)
        await page.setViewportSize({ width, height: 800 })
        for (const path of ['/', '/en', '/rooms']) {
          await page.goto(path)
          const text = page.locator('footer p').filter({ hasText: value })
          await expect(text).toBeVisible()
          expect(await overflow(page), `${path} @ ${width}`).toBeLessThanOrEqual(0)
          const box = await text.evaluate((p) => ({
            clipped: p.scrollWidth - p.clientWidth,
            right: p.getBoundingClientRect().right,
          }))
          expect(box.clipped).toBeLessThanOrEqual(0)
          expect(box.right).toBeLessThanOrEqual(width)
        }
      })
    }
  }

  test('header theo màn hình: phủ tối chữ trắng trên banner, nền kem ở trang không banner', async ({
    page,
  }) => {
    for (const path of ['/', '/rooms', '/gallery', '/about', '/contact']) {
      await page.goto(path)
      const hero = page.locator('main .mt-hero')
      await expect(hero).toBeVisible()
      test.skip((await hero.getAttribute('data-has-image')) !== 'true', 'máy không có ảnh banner')
      await expect(page.locator('header.mt-header')).toHaveCSS('position', 'fixed')
      await expect(page.locator('header.mt-header')).toHaveCSS(
        'background-color',
        'rgba(0, 0, 0, 0.35)',
      )
      await expect(page.locator('header.mt-header nav a').first()).toHaveCSS(
        'color',
        'rgb(255, 255, 255)',
      )
    }
    await page.goto('/privacy')
    await expect(page.locator('header.mt-header')).toHaveCSS('position', 'relative')
    await expect(page.locator('header.mt-header')).toHaveCSS(
      'background-color',
      'rgb(251, 247, 241)',
    )
  })

  test('phông đóng gói cục bộ, đủ tiếng Việt, không gọi máy chủ ngoài', async ({ page }) => {
    const foreign: string[] = []
    page.on('request', (request) => {
      if (new URL(request.url()).hostname !== 'localhost') foreign.push(request.url())
    })
    await page.setViewportSize(DESKTOP)
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const fonts = await page.evaluate(async () => {
      await document.fonts.ready
      const family = (selector: string) =>
        getComputedStyle(document.querySelector(selector) ?? document.body).fontFamily
      const sample = 'Đặt phòng Phú Quốc ữ ặ Ỡ 1.500.000 ₫'
      const covered = async (list: string, weight: number) => {
        const loaded = await document.fonts.load(`${weight} 20px ${list}`, sample)
        return loaded.length
      }
      return {
        heading: await covered(family('h1'), 600),
        body: await covered(family('body'), 400),
        bodyFamily: family('body'),
      }
    })
    expect(fonts.heading).toBeGreaterThanOrEqual(2)
    expect(fonts.body).toBeGreaterThanOrEqual(2)
    expect(fonts.bodyFamily).toContain('bodyVietnamese')
    // ADR 021: mọi chữ, kể cả tiêu đề, tên khách sạn, nút, ô nhập và footer, dùng phông của thanh menu.
    const used = await page.evaluate(() => {
      const first = (selector: string) =>
        getComputedStyle(document.querySelector(selector) ?? document.documentElement).fontFamily
      return {
        menu: first('header nav a'),
        all: [
          ...new Set(
            [...document.querySelectorAll('body, body *')]
              .filter((node) => !['SCRIPT', 'STYLE', 'TEMPLATE'].includes(node.tagName))
              // Ngoại lệ duy nhất (ADR 027): chữ giới thiệu trên banner dùng phông viết tay.
              .filter((node) => !node.closest('.mt-hero-copy'))
              .map((node) => getComputedStyle(node).fontFamily),
          ),
        ],
      }
    })
    expect(used.menu).toBe(fonts.bodyFamily)
    expect(used.all).toEqual([used.menu])
    // Chữ banner dùng phông viết tay đóng gói cục bộ, đủ dấu tiếng Việt; phông đó không xuất hiện ở nơi khác.
    const script = await page.evaluate(async () => {
      const node = document.querySelector('.mt-hero-copy')
      const family = node ? getComputedStyle(node).fontFamily : ''
      const loaded = await document.fonts.load(`400 24px ${family}`, 'Kỳ nghỉ rạng rỡ ặ ữ Good')
      return { family, loaded: loaded.length }
    })
    expect(script.family).toContain('scriptVietnamese')
    expect(script.loaded).toBeGreaterThanOrEqual(2)
    expect(foreign).toEqual([])
  })

  test('phản hồi không chứa khóa bí mật mẫu; trang không tồn tại đặt noindex', async ({
    request,
  }) => {
    for (const path of ['/', '/contact', '/manage-booking']) {
      const response = await request.get(path)
      const headers = JSON.stringify(response.headersArray())
      const body = await response.text()
      expect(headers).not.toContain(SECRET_SENTINEL)
      expect(body).not.toContain(SECRET_SENTINEL)
      if (path === '/manage-booking') expect(body).toMatch(/<meta name="robots" content="noindex/)
    }
  })
})
