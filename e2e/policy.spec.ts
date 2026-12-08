import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import en from '../messages/en.json'
import vi from '../messages/vi.json'
import { E2E_ORIGIN, MOCK_PMS_ORIGIN, SECRET_SENTINEL } from './support/env'
import { stubMap } from './support/map'
import { enqueue, resetMock, siteConfigScenario } from './support/mock-control'
import { fixture } from './support/pms-contract'
import type { MockRequest, MockScenario } from './support/mock-pms/server.mjs'
import { stubTurnstile } from './support/turnstile'

// Ba trang chính sách (FE-05, ADR 031) trên bản build production, PMS là mock dựng từ fixture canonical.
const DESKTOP = { width: 1440, height: 900 }
const KINDS = [
  { kind: 'privacy', path: '/privacy', field: 'privacyText' },
  { kind: 'terms', path: '/terms', field: 'termsText' },
  { kind: 'cancellation', path: '/cancellation-policy', field: undefined },
] as const
const LOCALES = [
  { locale: 'vi', messages: vi, prefix: '' },
  { locale: 'en', messages: en, prefix: '/en' },
] as const

test.beforeEach(async ({ context, request }) => {
  await stubMap(context)
  await stubTurnstile(context)
  await resetMock(request)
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

type Content = { content: Record<string, unknown> } & Record<string, unknown>
/** Nội dung công bố tiếng Việt của fixture với hai văn bản pháp lý thay đổi. */
const legalContent = (changes: Record<string, unknown>) => {
  const base = fixture('website-content.localized-vi') as Content
  return json({ ...base, content: { ...base.content, ...changes } })
}
const published = (kind: (typeof KINDS)[number]): string => {
  if (kind.field === undefined) {
    const site = fixture('site-config.localized-vi') as { cancellationPolicy: { text: string } }
    return site.cancellationPolicy.text
  }
  return (fixture('website-content.localized-vi') as Content).content[kind.field] as string
}

const BODY = 'main article div[class*="space-y-3"]'
const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)

async function open(page: Page, path: string) {
  await page.goto(path)
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => document.fonts.ready)
}

for (const { locale, messages, prefix } of LOCALES) {
  for (const item of KINDS) {
    const path = `${prefix}${item.path}`
    test(`${path}: nội dung công bố, metadata, lời gọi, không cookie, không lỗi`, async ({
      page,
      request,
    }) => {
      await page.setViewportSize(DESKTOP)
      const errors: string[] = []
      page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
      const response = await page.goto(path)
      expect(response?.status()).toBe(200)
      expect(response?.headers()['set-cookie']).toBeUndefined()
      expect(await response?.text()).not.toContain(SECRET_SENTINEL)
      await page.waitForLoadState('networkidle')

      const title = messages.policies[item.kind].title
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
      await expect(page).toHaveTitle(`${title} | Sunrise Boutique Hotel`)
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'index, follow')
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        `${E2E_ORIGIN}${path}`,
      )
      for (const [lang, target] of [
        ['vi', item.path],
        ['en', `/en${item.path}`],
        ['x-default', item.path],
      ]) {
        await expect(page.locator(`link[rel="alternate"][hreflang="${lang}"]`)).toHaveAttribute(
          'href',
          `${E2E_ORIGIN}${target}`,
        )
      }
      await expect(page.locator('html')).toHaveAttribute('lang', locale)
      await expect(page.locator(BODY)).toHaveText(published(item))
      // Fixture chưa có bản dịch: trang tiếng Anh nói rõ và gắn `lang="vi"`.
      if (locale === 'en') {
        await expect(page.locator(BODY)).toHaveAttribute('lang', 'vi')
        await expect(page.getByText(messages.content.legalFallback)).toBeVisible()
      } else {
        await expect(page.getByText(messages.content.legalFallback)).toHaveCount(0)
      }
      await expect(page.getByText(messages.policies.cancellation.bookingNote)).toHaveCount(
        item.kind === 'cancellation' ? 1 : 0,
      )
      await expect(page.locator('header.mt-header')).toHaveCSS('position', 'relative')
      await expect(page.locator('main .mt-hero')).toHaveCount(0)
      // Danh sách chính sách ở chân trang (bộ đổi ngôn ngữ cũng trỏ về trang đang mở nên không tính).
      await expect(
        page
          .locator(`footer ul[aria-label="${messages.shell.footer.policiesLabel}"]`)
          .locator(`a[href="${prefix}${item.path}"]`),
      ).toBeVisible()

      const read = await calls(request)
      expect(read.map((call) => call.operation).sort()).toEqual(
        item.field ? ['getSiteConfig', 'getWebsiteContent'] : ['getSiteConfig'],
      )
      for (const call of read.filter((entry) => entry.operation === 'getWebsiteContent')) {
        // Hợp đồng cũ không có trạng thái duyệt: văn bản pháp lý luôn đọc nguyên bản `vi`.
        expect(call.query).toEqual({ locale: 'vi' })
      }
      expect(await page.context().cookies()).toEqual([])
      expect(errors).toEqual([])
    })
  }
}

// Văn bản dài sát giới hạn PMS, nhiều đoạn, một chuỗi không khoảng trắng, ký tự đặc biệt và cú pháp HTML, Markdown.
const SPECIAL =
  '<script>window.__injected = 1</script> **đậm** https://example.com & "ngoặc" © – 100%'
const UNBROKEN = 'x'.repeat(600)
const LONG = [
  SPECIAL,
  UNBROKEN,
  ...Array.from({ length: 80 }, (_, index) =>
    `${index + 1}. Mục điều khoản\n- Dòng thứ nhất của mục, đủ dài để xuống dòng trên màn hình hẹp.\n- Dòng thứ hai.`.repeat(
      2,
    ),
  ),
].join('\n\n')

test('văn bản dài và ký tự đặc biệt: chỉ là chữ, giữ xuống dòng, không tràn ngang', async ({
  page,
  request,
}) => {
  await enqueue(request, 'getWebsiteContent', legalContent({ termsText: LONG }))
  await page.setViewportSize(DESKTOP)
  await open(page, '/terms')
  const body = page.locator(BODY)
  await expect(body.locator('p').first()).toHaveText(SPECIAL)
  expect(await body.locator('*:not(p)').count()).toBe(0)
  expect(await page.evaluate(() => '__injected' in window)).toBe(false)
  await expect(body.locator('p')).toHaveCount(82)
  // Xuống dòng đơn hiện thành nhiều dòng.
  await expect(body.locator('p').nth(2)).toHaveCSS('white-space', 'pre-line')
  for (const width of [1440, 1280, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    expect(await overflow(page), `tràn ngang ở ${width}`).toBeLessThanOrEqual(0)
    const box = await page.locator('main article').boundingBox()
    expect(box?.width, `cột ở ${width}`).toBeLessThanOrEqual(680)
    expect(
      Math.abs((box?.x ?? 0) * 2 + (box?.width ?? 0) - width),
      `căn giữa ở ${width}`,
    ).toBeLessThanOrEqual(16)
    await expect(page.locator('main h1')).toHaveCSS(
      'font-size',
      width >= 1280 ? '32px' : width >= 768 ? '30px' : '26px',
    )
    for (const link of await page.locator('main article a').filter({ visible: true }).all()) {
      expect((await link.boundingBox())?.height).toBeGreaterThanOrEqual(44)
    }
  }
})

for (const item of KINDS) {
  test(`${item.path} chưa công bố: thông báo và liên hệ, noindex, ngoài sitemap`, async ({
    page,
    request,
  }) => {
    await enqueue(
      request,
      'getWebsiteContent',
      legalContent({ privacyText: null, termsText: '  ' }),
    )
    if (item.kind === 'cancellation') {
      await enqueue(request, 'getSiteConfig', siteConfigScenario({ cancellationPolicy: null }))
    }
    const response = await page.goto(item.path)
    expect(response?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(vi.policies[item.kind].title)
    await expect(
      page.getByText(
        item.kind === 'cancellation' ? vi.rooms.detail.noPolicy : vi.policies.empty.title,
      ),
    ).toBeVisible()
    await expect(page.locator(BODY)).toHaveCount(0)
    await expect(page.getByText(vi.policies.cancellation.bookingNote)).toHaveCount(0)
    await expect(page.locator('main a[href^="tel:"]')).toBeVisible()
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    expect(await page.locator('main').textContent()).not.toMatch(/miễn phí/i)

    const sitemap = await (await request.get('/sitemap.xml')).text()
    expect(sitemap).not.toContain(`${E2E_ORIGIN}${item.path}<`)
  })
}

test('sitemap có ba trang chính sách khi đã công bố, tối đa ba lời gọi', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text()
  for (const { path } of KINDS) {
    expect(sitemap).toContain(`${E2E_ORIGIN}${path}<`)
    expect(sitemap).toContain(`${E2E_ORIGIN}/en${path}<`)
  }
  expect((await calls(request)).length).toBeLessThanOrEqual(3)
})

for (const item of KINDS) {
  const operation = item.field ? 'getWebsiteContent' : 'getSiteConfig'
  test(`${item.path} PMS lỗi khi tải tài liệu: gián đoạn, 200, noindex, không lộ mã`, async ({
    page,
    request,
  }) => {
    await enqueue(request, operation, { kind: 'fixture', fixture: 'error.internal-error' })
    const response = await page.goto(item.path)
    expect(response?.status()).toBe(200)
    // Nội dung lỗi: khối gián đoạn trong vỏ. Cấu hình site lỗi khi tải tài liệu: gián đoạn toàn trang.
    const title = item.field ? vi.home.unavailable.title : vi.states.unavailable.title
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
    await expect(page.locator('footer')).toHaveCount(item.field ? 1 : 0)
    await expect(page.getByRole('link', { name: vi.states.retry })).toBeVisible()
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    expect(await page.content()).not.toContain('INTERNAL_ERROR')
  })

  test(`${item.path} bị 429 khi chuyển trang: gián đoạn trong vỏ rồi thử lại được`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize(DESKTOP)
    await open(page, '/about')
    await enqueue(request, operation, { kind: 'fixture', fixture: 'error.rate-limited' })
    await page.locator(`footer a[href="${item.path}"]`).click()
    await expect(page).toHaveURL(new RegExp(`${item.path}$`))
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(vi.home.unavailable.title)
    await expect(page.locator('header')).toBeVisible()
    await expect(page.locator('footer')).toBeVisible()
    await resetMock(request)
    await page.locator('main').getByRole('link', { name: vi.states.retry }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(vi.policies[item.kind].title)
  })
}

test('chuyển trang: giữ trang đang mở và hiện spinner, đổi ngôn ngữ và Back không tải lại', async ({
  page,
  request,
}) => {
  await page.setViewportSize(DESKTOP)
  await open(page, '/privacy')
  const documents: string[] = []
  page.on('request', (sent) => sent.resourceType() === 'document' && documents.push(sent.url()))
  await enqueue(request, 'getWebsiteContent', { kind: 'delay', ms: 1500 }, 1)
  await page.locator('footer a[href="/terms"]').click()
  await expect(page.locator('.mt-spinner')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(vi.policies.privacy.title)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(vi.policies.terms.title)
  await expect(page.locator('.mt-spinner')).toHaveCount(0)

  await page.locator('main').getByRole('link', { name: vi.shell.footer.cancellation }).click()
  await expect(page).toHaveURL(/\/cancellation-policy$/)
  await page.locator('footer a[hreflang="en"]').filter({ visible: true }).click()
  await expect(page).toHaveURL(/\/en\/cancellation-policy$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(en.policies.cancellation.title)
  await page.goBack()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(vi.policies.cancellation.title)
  await page.goBack()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(vi.policies.terms.title)
  expect(documents).toEqual([])
  expect(await page.context().cookies()).toEqual([])
})

test('biểu mẫu Liên hệ: liên kết mở tab mới và giữ chữ đang gõ', async ({ page, context }) => {
  for (const { messages, prefix } of LOCALES) {
    await open(page, `${prefix}/contact`)
    const message = page.getByLabel(messages.contact.form.message)
    await message.fill('Lời nhắn đang gõ')
    const [tab] = await Promise.all([
      context.waitForEvent('page'),
      page.getByRole('link', { name: messages.contact.form.privacyLink }).click(),
    ])
    await expect(tab).toHaveURL(`${E2E_ORIGIN}${prefix}/privacy`)
    await expect(tab.getByRole('heading', { level: 1 })).toHaveText(messages.policies.privacy.title)
    await tab.close()
    await expect(message).toHaveValue('Lời nhắn đang gõ')
  }
})

test('biểu mẫu Liên hệ: chưa công bố quyền riêng tư thì không có liên kết', async ({
  page,
  request,
}) => {
  const content = fixture('website-content.localized-vi.contact') as Content
  await enqueue(
    request,
    'getWebsiteContent',
    json({ ...content, content: { ...content.content, privacyText: null } }),
  )
  await open(page, '/contact')
  await expect(page.locator('main form')).toHaveCount(1)
  await expect(page.getByText(vi.contact.form.privacy)).toBeVisible()
  await expect(page.getByRole('link', { name: vi.contact.form.privacyLink })).toHaveCount(0)
})
