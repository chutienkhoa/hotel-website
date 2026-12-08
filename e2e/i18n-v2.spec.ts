import { expect, test, type Page } from '@playwright/test'
import vi from '../messages/vi.json'
import ja from '../messages/ja.json'
import en from '../messages/en.json'
import { MOCK_PMS_ORIGIN } from './support/env'
import { stubMap } from './support/map'
import { resetMock, useDemoData } from './support/mock-control'
import { stubTurnstile } from './support/turnstile'

// WEB-I18N-01 M3B, chỉ chạy với E2E_LOCALIZATION_VERSION=2. PMS giả gắn tiền tố `[locale]` vào chữ trình bày của ba
// locale mới và trả mọi văn bản pháp lý bằng bản `vi` (chưa có bản dịch được duyệt).
test.beforeEach(async ({ context, request }) => {
  await stubMap(context)
  await stubTurnstile(context)
  await useDemoData(request)
})
test.afterEach(async ({ request }) => {
  await resetMock(request)
})

const CJK = ['ja', 'zh-CN', 'ko'] as const
const WIDTHS = [1440, 768, 390]

const marks = async (page: Page) => {
  const text = await page.locator('body').innerText()
  return [...new Set(text.match(/\[(?:ja|zh-CN|ko)\]/g) ?? [])]
}

const hreflang = (page: Page) =>
  page
    .locator('link[rel="alternate"][hreflang]')
    .evaluateAll((links) => links.map((link) => link.getAttribute('hreflang')))

for (const locale of CJK) {
  test(`${locale}: nội dung PMS đúng ngôn ngữ trang, không lẫn ngôn ngữ khác, không tràn ngang`, async ({
    page,
  }) => {
    test.slow()
    const problems: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(message.text())
    })
    const paths = ['', '/rooms', '/gallery', '/about', '/location', '/contact']
    await page.goto(`/${locale}/rooms`)
    const room = await page.locator(`a[href^="/${locale}/rooms/"]`).first().getAttribute('href')
    for (const path of [...paths, room!.slice(locale.length + 1)]) {
      await page.setViewportSize({ width: WIDTHS[0]!, height: 900 })
      const response = await page.goto(`/${locale}${path}`)
      expect(response?.status(), path).toBe(200)
      await expect.poll(() => marks(page), { message: path }).toEqual([`[${locale}]`])
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 })
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        )
        expect(overflow, `${path} ở ${width}`).toBeLessThanOrEqual(0)
      }
    }
    expect(problems).toEqual([])
  })
}

test('văn bản pháp lý chưa duyệt là bản tiếng Việt kèm cảnh báo, không qua tiếng Anh', async ({
  page,
  request,
}) => {
  // Dữ liệu trình diễn không có văn bản pháp lý: dùng fixture canonical.
  await resetMock(request)
  await page.goto('/privacy')
  const original = (await page.locator('p.whitespace-pre-line').first().innerText()).trim()
  await expect(page.getByText(vi.content.legalFallback)).toHaveCount(0)
  for (const [locale, messages] of [
    ['en', en],
    ['ja', ja],
  ] as const) {
    await page.goto(`/${locale}/privacy`)
    await expect(page.getByText(messages.content.legalFallback)).toBeVisible()
    const text = page.locator('[lang="vi"]').filter({ hasText: original.slice(0, 20) })
    await expect(text.first()).toBeVisible()
  }
})

test('đổi ngôn ngữ liên tục luôn hiện đúng nội dung; mọi lời đọc nội dung đều là hợp đồng v2', async ({
  page,
  request,
}) => {
  await page.goto('/rooms')
  // Bấm trước khi hydrate xong thì là điều hướng thường của trình duyệt.
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => ((window as unknown as { __kept: boolean }).__kept = true))
  const switchTo = async (name: string, url: string) => {
    const link = page.getByRole('contentinfo').getByRole('link', { name }).filter({ visible: true })
    await expect(link).toHaveAttribute('href', url)
    await link.click()
    await expect(page).toHaveURL(url)
  }
  for (const [name, url, expected] of [
    ['日本語', '/ja/rooms', ['[ja]']],
    ['한국어', '/ko/rooms', ['[ko]']],
    ['English', '/en/rooms', []],
    ['简体中文', '/zh-CN/rooms', ['[zh-CN]']],
    ['Tiếng Việt', '/rooms', []],
    ['日本語', '/ja/rooms', ['[ja]']],
  ] as const) {
    await switchTo(name, url)
    await expect.poll(() => marks(page), { message: url }).toEqual([...expected])
  }
  expect(await page.evaluate(() => (window as unknown as { __kept: boolean }).__kept)).toBe(true)

  const sent: { operation?: string; query: Record<string, string> }[] = await (
    await request.get(`${MOCK_PMS_ORIGIN}/__mock/requests`)
  ).json()
  const content = sent.filter((item) =>
    ['getSiteConfig', 'getWebsiteContent', 'listRoomTypes', 'getRoomType'].includes(
      item.operation ?? '',
    ),
  )
  expect(content.length).toBeGreaterThan(0)
  expect(content.filter((item) => item.query.localizationVersion !== '2')).toEqual([])
})

test('lập chỉ mục theo mức sẵn sàng của PMS', async ({ page, request }) => {
  // Fixture: trang chủ tiếng Nhật đã đủ, tiếng Hàn chưa.
  await page.goto('/ja')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /^index/)
  expect(await hreflang(page)).toEqual(['vi', 'en', 'ja', 'x-default'])
  await page.goto('/ko')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  expect(await hreflang(page)).toEqual([])
  const xml = await (await request.get('/sitemap.xml')).text()
  expect(xml).toMatch(/<loc>[^<]*\/ja<\/loc>/)
  expect(xml).not.toMatch(/<loc>[^<]*\/ko<\/loc>/)
  expect(xml).not.toMatch(/<loc>[^<]*\/ja\/privacy<\/loc>/)
})
