import { expect, test, type Page } from '@playwright/test'
import { stubMap } from './support/map'
import { resetMock, useDemoData } from './support/mock-control'
import { stubTurnstile } from './support/turnstile'

// WEB-I18N-01 M3A: ba locale mới mở được bằng địa chỉ (kể cả khi instance chưa công bố), đúng `lang`, chỉ tải phông
// của mình, chưa được lập chỉ mục, không tràn ngang và không vi phạm CSP. PMS giả từ chối `locale` ngoài `vi`, `en`
// như PMS thật, nên trang dựng được cũng chứng minh website chỉ hỏi bằng hai mã đó.
test.beforeEach(async ({ context, request }) => {
  await stubMap(context)
  await stubTurnstile(context)
  await useDemoData(request)
})
test.afterEach(async ({ request }) => {
  await resetMock(request)
})

const CJK = [
  { locale: 'ja', folder: 'jp' },
  { locale: 'zh-CN', folder: 'sc' },
  { locale: 'ko', folder: 'kr' },
] as const

const PATHS = [
  '',
  '/rooms',
  '/gallery',
  '/about',
  '/location',
  '/contact',
  '/privacy',
  '/cancellation-policy',
  '/booking',
  '/manage-booking',
]

const WIDTHS = [1440, 768, 390]

/** Ghi lại yêu cầu phông, vi phạm CSP và lỗi console của trang. */
async function observe(page: Page) {
  const fonts: string[] = []
  const problems: string[] = []
  page.on('request', (request) => {
    const { pathname } = new URL(request.url())
    if (pathname.startsWith('/fonts/noto/')) fonts.push(pathname)
  })
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text())
  })
  return { fonts, problems }
}

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

for (const { locale, folder } of CJK) {
  test(`${locale}: lang, noindex, phông riêng, không tràn ngang`, async ({ page }) => {
    test.slow()
    const { fonts, problems } = await observe(page)
    for (const path of PATHS) {
      await page.setViewportSize({ width: WIDTHS[0]!, height: 900 })
      const response = await page.goto(`/${locale}${path}`)
      expect(response?.status(), path).toBe(200)
      await expect(page.locator('html')).toHaveAttribute('lang', locale)
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
      await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(0)
      await page.evaluate(() => document.fonts.ready)
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 })
        expect(await overflow(page), `${path} ở ${width}`).toBeLessThanOrEqual(0)
      }
    }
    expect(fonts).toContain(`/fonts/noto/v1/${locale}.css`)
    expect(fonts.some((path) => path.startsWith(`/fonts/noto/v1/${folder}/`))).toBe(true)
    const others = fonts.filter(
      (path) => !path.endsWith(`${locale}.css`) && !path.includes(`/${folder}/`),
    )
    expect(others).toEqual([])
    expect(problems).toEqual([])
  })
}

test('vi và en không tải phông CJK; hreflang chỉ gồm phiên bản đủ điều kiện', async ({ page }) => {
  const { fonts } = await observe(page)
  for (const url of ['/', '/en', '/rooms', '/en/rooms']) {
    const response = await page.goto(url)
    // Header `Link` của next-intl đã tắt: nó khai mọi locale.
    expect(response?.headers().link ?? '').not.toContain('hreflang')
    await page.evaluate(() => document.fonts.ready)
    const languages = await page
      .locator('link[rel="alternate"][hreflang]')
      .evaluateAll((links) => links.map((link) => link.getAttribute('hreflang')))
    expect(languages).toEqual(['vi', 'en', 'x-default'])
  }
  expect(fonts).toEqual([])
})

test('sitemap chỉ liệt kê vi và en', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text()
  expect(xml).toContain('/en/rooms')
  for (const prefix of ['/ja', '/zh-CN', '/ko']) expect(xml).not.toContain(prefix)
})

test('đổi từ tiếng Nhật về tiếng Anh giữ trang, tham số và không tải lại tài liệu', async ({
  page,
}) => {
  await page.goto('/ja/rooms?adults=2')
  await page.evaluate(() => ((window as unknown as { __kept: boolean }).__kept = true))
  const english = page
    .getByRole('contentinfo')
    .getByRole('link', { name: 'English' })
    .filter({ visible: true })
  // Ngay sau khi tải, liên kết còn là bản chờ chưa mang tham số: đợi bản đầy đủ rồi mới bấm.
  await expect(english).toHaveAttribute('href', '/en/rooms?adults=2')
  await english.click()
  await expect(page).toHaveURL('/en/rooms?adults=2')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  expect(await page.evaluate(() => (window as unknown as { __kept: boolean }).__kept)).toBe(true)
})
