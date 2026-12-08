import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import en from '../messages/en.json'
import vi from '../messages/vi.json'
import { E2E_ORIGIN, MOCK_PMS_ORIGIN, SECRET_SENTINEL } from './support/env'
import { stubMap } from './support/map'
import { enqueue, resetMock, useDemoData } from './support/mock-control'
import { fixture } from './support/pms-contract'
import type { MockRequest, MockScenario } from './support/mock-pms/server.mjs'
import { stubTurnstile } from './support/turnstile'

// Trang Liên hệ (FE-05, M13, ADR 030) trên bản build production. Dữ liệu trình diễn của mock theo khung của M13
// nên số đo so được với mockup (quy về khung 1440). Website giới hạn lời nhắn theo từng khách (2/phút, 5/giờ) và 5/phút
// cho cả server (F9-CON-1), nên chỉ vài ca gửi thật; mọi nhánh còn lại đã có unit test của route.
let network = 0

test.beforeEach(async ({ context }) => {
  await stubMap(context)
  await stubTurnstile(context)
  // Mỗi ca một địa chỉ khách riêng (E2E đóng vai reverse proxy) để giới hạn theo khách không dồn giữa các ca.
  network += 1
  await context.setExtraHTTPHeaders({
    'x-client-ip': `10.${(process.pid % 200) + 1}.202.${(network % 250) + 1}`,
  })
})
test.afterEach(async ({ request }) => {
  await resetMock(request)
})

const calls = async (request: APIRequestContext): Promise<MockRequest[]> =>
  (await request.get(`${MOCK_PMS_ORIGIN}/__mock/requests`)).json()
const sentMessages = async (request: APIRequestContext) =>
  (await calls(request)).filter((item) => item.operation === 'sendContactInquiry')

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

async function open(page: Page, path: string) {
  await page.goto(path)
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => document.fonts.ready)
}

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)

const CARD = 'main form >> xpath=..'
const PHOTO = 'main img[src*="media%2Fgallery"], main img[src*="/media/gallery"]'

async function fill(page: Page, messages: typeof vi) {
  await page.getByLabel(messages.contact.form.fullName).fill('Khách Kiểm Thử')
  await page.getByLabel(messages.contact.form.email).first().fill('guest@example.com')
  await page.getByLabel(messages.contact.form.subject).selectOption('ROOMS')
  await page
    .getByLabel(messages.contact.form.message)
    .fill('Cho tôi hỏi về phòng gia đình.\nCảm ơn.')
}

for (const { locale, messages, path, title, hours } of [
  {
    locale: 'vi',
    messages: vi,
    path: '/contact',
    title: 'Giữ liên lạc cùng chúng tôi',
    hours: 'Hằng ngày, 08:00 – 22:00',
  },
  {
    locale: 'en',
    messages: en,
    path: '/en/contact',
    title: 'Let’s Stay in Touch',
    hours: 'Daily, 08:00 AM – 10:00 PM',
  },
] as const) {
  test(`liên hệ (${locale}): nội dung PMS theo M13, metadata, không lỗi, hai lời gọi`, async ({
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
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(messages.contact.title)
    await expect(page).toHaveTitle(`${messages.shell.nav.contact} | Sunset House`)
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
      messages.shell.nav.contact,
    )
    await expect(page.getByRole('heading', { level: 2 })).toHaveText([
      title,
      messages.contact.form.title,
      messages.contact.support.title,
    ])
    await expect(page.locator('main h3')).toHaveCount(8)
    await expect(page.locator('main')).toContainText(hours)
    await expect(page.locator('main a[href="https://maps.example.com/demo-location"]')).toHaveCount(
      1,
    )
    await expect(page.locator('main a[href="tel:+84900000000"]')).toBeVisible()
    await expect(page.locator('main a[href="mailto:stay@example.com"]')).toBeVisible()
    await expect(page.locator('main iframe')).toHaveCount(0)
    await expect(page.locator('main form')).toHaveCount(1)
    await expect(page.getByRole('button', { name: messages.contact.form.submit })).toBeEnabled()
    for (const image of await page.locator('main img:visible').all()) {
      await image.scrollIntoViewIfNeeded()
      await expect
        .poll(() => image.evaluate((node: HTMLImageElement) => node.naturalWidth))
        .toBeGreaterThan(0)
    }
    expect(errors).toEqual([])
    const reads = (await calls(request)).filter((item) => !item.operation?.endsWith('Image'))
    expect(reads.map((item) => item.operation).sort()).toEqual([
      'getSiteConfig',
      'getWebsiteContent',
    ])
    expect(reads.find((item) => item.operation === 'getWebsiteContent')?.query).toEqual({
      locale,
      include: 'contact',
    })
    expect(await page.content()).not.toContain(SECRET_SENTINEL)
  })
}

test('1440px: bố cục theo M13; chữ, icon theo cỡ của About và Location', async ({
  page,
  request,
}) => {
  await useDemoData(request)
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page, '/en/contact')
  const hero = await box(page, 'main .mt-hero')
  expect(Math.round(hero.height)).toBe(394)
  const intro = await box(page, 'section[aria-labelledby="contact-intro"]')
  const card = await box(page, CARD)
  const photo = await box(page, PHOTO)
  const frame = await page
    .locator(PHOTO)
    .first()
    .evaluate((node) => {
      const rect = node.parentElement!.getBoundingClientRect()
      return { width: rect.width, height: rect.height }
    })
  // Khung chung 72…1368; hai cột 526 : 690, khe 52; thẻ ngang hàng mục giới thiệu.
  expect(intro.x).toBeCloseTo(72, 0)
  expect(card.x + card.width).toBeCloseTo(1368, 0)
  expect(card.x - (intro.x + intro.width)).toBeCloseTo(52, 0)
  expect(intro.width / card.width).toBeCloseTo(526 / 690, 2)
  expect(Math.abs(card.y - intro.y)).toBeLessThanOrEqual(1)
  expect(Math.abs(photo.x - intro.x)).toBeLessThanOrEqual(1)
  expect(photo.y).toBeGreaterThan(intro.y + intro.height)
  // Ảnh giãn theo thẻ biểu mẫu: mép dưới trùng mép dưới thẻ, ảnh phủ khung không méo (yêu cầu PO 2026-12-03).
  expect(Math.abs(photo.y + photo.height - (card.y + card.height))).toBeLessThanOrEqual(1)
  expect(Math.abs(frame.height - photo.height)).toBeLessThanOrEqual(1)
  await expect(page.locator(PHOTO).first()).toHaveCSS('object-fit', 'cover')
  await expect(page.locator(PHOTO).first()).toHaveCSS('object-position', '50% 50%')
  const size = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((node) => getComputedStyle(node).fontSize)
  expect(await size('#contact-intro')).toBe('32px')
  expect(await size('#contact-form')).toBe('26px')
  expect(await size('main h3')).toBe('22px')
  const submit = await box(page, 'main form button[type="submit"]')
  expect(submit.height).toBeGreaterThanOrEqual(48)
  const form = await box(page, 'main form')
  expect(submit.width).toBeCloseTo(form.width, 0)
  // Họ tên và Email cùng hàng.
  const name = await box(page, '#contact-name')
  const email = await box(page, '#contact-email')
  expect(name.y).toBeCloseTo(email.y, 0)
  // Dải bốn mục: một hàng, cột bằng nhau, vạch ngăn.
  const columns = await page.locator('section[aria-labelledby="contact-support"] li').all()
  expect(columns).toHaveLength(4)
  const boxes = await Promise.all(columns.map((item) => item.boundingBox()))
  for (const item of boxes) expect(item?.y).toBeCloseTo(boxes[0]!.y, 0)
  expect(boxes[1]!.width).toBeCloseTo(boxes[0]!.width, 0)
  // Vạch ngăn nằm ở mép phải của mọi cột trừ cột cuối (`divide-x`).
  await expect(columns[0]).toHaveCSS('border-right-width', '1px')
  await expect(columns[3]).toHaveCSS('border-right-width', '0px')
  expect(await overflow(page)).toBeLessThanOrEqual(0)

  // Thông báo lỗi làm thẻ dài ra: ảnh dài theo, mép trên giữ nguyên, mép dưới vẫn trùng.
  await page.locator('main form button[type="submit"]').click()
  await expect(page.locator('main form [role="alert"]')).toBeVisible()
  const longer = await box(page, CARD)
  const stretched = await box(page, PHOTO)
  expect(longer.height).toBeGreaterThan(card.height)
  // `box` đo theo khung nhìn, mà trang đã cuộn tới khối lỗi: so với mép trên của thẻ.
  expect(stretched.y - longer.y).toBeCloseTo(photo.y - card.y, 0)
  expect(stretched.width).toBeCloseTo(photo.width, 0)
  expect(Math.abs(stretched.y + stretched.height - (longer.y + longer.height))).toBeLessThanOrEqual(
    1,
  )
})

for (const width of [320, 390, 820, 1280]) {
  test(`bố cục ${width}px: thứ tự khối, không cuộn ngang, ô nhập nằm trong thẻ`, async ({
    page,
    request,
  }) => {
    await useDemoData(request)
    await page.setViewportSize({ width, height: 900 })
    for (const path of ['/contact', '/en/contact']) {
      await open(page, path)
      expect(await overflow(page)).toBeLessThanOrEqual(0)
      const intro = await box(page, 'section[aria-labelledby="contact-intro"]')
      const card = await box(page, CARD)
      const photo = await box(page, PHOTO)
      if (width < 1280) {
        expect(card.y).toBeGreaterThanOrEqual(intro.y + intro.height)
        expect(photo.y).toBeGreaterThanOrEqual(card.y + card.height)
        // Một cột: ảnh giữ tỉ lệ M13, không dài theo thẻ.
        expect(photo.width / photo.height).toBeCloseTo(526 / 241, 1)
      } else {
        expect(card.x).toBeGreaterThan(intro.x + intro.width)
        expect(Math.abs(photo.y + photo.height - (card.y + card.height))).toBeLessThanOrEqual(1)
      }
      const outside = await page.locator('main form').evaluate((form) => {
        const bounds = form.getBoundingClientRect()
        return [...form.querySelectorAll('input[type], select, textarea, button, a, label')]
          .filter((node) => !node.closest('[aria-hidden]'))
          .map((node) => node.getBoundingClientRect())
          .filter((item) => item.left < bounds.left - 1 || item.right > bounds.right + 1).length
      })
      expect(outside).toBe(0)
      const name = await box(page, '#contact-name')
      const email = await box(page, '#contact-email')
      if (width < 768) expect(email.y).toBeGreaterThan(name.y + name.height)
      else expect(email.y).toBeCloseTo(name.y, 0)
    }
  })
}

test('gửi lời nhắn: lỗi trường, bấm đúp một lời gọi, báo đã tiếp nhận, không PII ở URL hay bộ nhớ', async ({
  page,
  request,
}) => {
  await useDemoData(request)
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page, '/contact')
  const submit = page.getByRole('button', { name: vi.contact.form.submit })
  await submit.click()
  const summary = page.locator('main form [role="alert"]')
  await expect(summary).toBeFocused()
  await expect(summary.getByRole('link')).toHaveCount(4)
  expect(await sentMessages(request)).toHaveLength(0)

  await fill(page, vi)
  await page.waitForTimeout(3_100)
  // PMS chậm để lần bấm thứ hai rơi vào lúc đang gửi.
  await enqueue(request, 'sendContactInquiry', { kind: 'delay', ms: 700 }, 1)
  await submit.dblclick()
  await expect(page.getByText(vi.contact.result.accepted.title)).toBeVisible()
  const sent = await sentMessages(request)
  expect(sent).toHaveLength(1)
  expect(JSON.parse(sent[0].body)).toMatchObject({
    locale: 'vi',
    fullName: 'Khách Kiểm Thử',
    email: 'guest@example.com',
    subject: 'ROOMS',
    message: 'Cho tôi hỏi về phòng gia đình.\nCảm ơn.',
  })
  expect(new URL(page.url()).search).toBe('')
  expect(
    await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage })),
  ).not.toContain('guest@example.com')
  await page.getByRole('button', { name: vi.contact.result.accepted.again }).click()
  await expect(page.getByLabel(vi.contact.form.fullName)).toHaveValue('')
})

test('máy chủ không gửi được email: báo chưa gửi được kèm điện thoại, email; giữ nội dung', async ({
  page,
  request,
}) => {
  await useDemoData(request)
  await open(page, '/en/contact')
  await fill(page, en)
  await page.waitForTimeout(3_100)
  await enqueue(request, 'sendContactInquiry', {
    kind: 'fixture',
    fixture: 'error.contact-unavailable',
  })
  await page.getByRole('button', { name: en.contact.form.submit }).click()
  const alert = page.locator('main form [role="alert"]')
  await expect(alert).toContainText(en.contact.result.unavailable.description)
  await expect(alert.locator('a[href="tel:+84900000000"]')).toBeVisible()
  await expect(alert.locator('a[href="mailto:stay@example.com"]')).toBeVisible()
  await expect(page.getByText(en.contact.result.accepted.title)).toHaveCount(0)
  await expect(page.getByLabel(en.contact.form.fullName)).toHaveValue('Khách Kiểm Thử')
})

test('biểu mẫu đang tắt: thẻ liên hệ trực tiếp thay biểu mẫu, trang vẫn lập chỉ mục', async ({
  page,
  request,
}) => {
  const content: Record<string, unknown> = fixture('website-content.localized-vi.contact')
  await enqueue(
    request,
    'getWebsiteContent',
    json({
      ...content,
      contact: { ...(content.contact as object), image: null, inquiryAvailable: false },
    }),
  )
  await open(page, '/contact')
  await expect(page.locator('main form')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: vi.contact.direct.title })).toBeVisible()
  await expect(page.getByRole('link', { name: vi.contact.direct.call })).toHaveAttribute(
    'href',
    /^tel:/,
  )
  await expect(page.getByRole('link', { name: vi.contact.direct.email })).toHaveAttribute(
    'href',
    /^mailto:/,
  )
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'index, follow')
})

test('nội dung công bố lỗi: liên hệ, thẻ trực tiếp, "Thử lại", HTTP 200, noindex', async ({
  page,
  request,
}) => {
  await enqueue(request, 'getWebsiteContent', { kind: 'fixture', fixture: 'error.internal-error' })
  const response = await page.goto('/contact')
  expect(response?.status()).toBe(200)
  await expect(page.getByText(vi.contact.unavailable.title)).toBeVisible()
  await expect(page.getByRole('link', { name: vi.states.retry })).toBeVisible()
  await expect(page.locator('main form')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: vi.contact.direct.title })).toBeVisible()
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
})

// Không có JavaScript: trang hiện đủ từ HTML máy chủ trả về, và biểu mẫu không thể tự gửi dữ liệu khách.
test('tắt JavaScript: biểu mẫu từ máy chủ dùng POST và nút gửi không bật', async ({
  browser,
  request,
}) => {
  await useDemoData(request)
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL: E2E_ORIGIN })
  const page = await context.newPage()
  await page.goto('/contact')
  const form = page.locator('form[aria-labelledby="contact-form"]')
  await expect(form).toBeVisible()
  await expect(form).toHaveAttribute('method', 'post')
  await expect(form.locator('button[type="submit"]')).toBeDisabled()
  await context.close()
})

test('route gửi: chỉ POST cùng origin, không cache', async ({ request }) => {
  const body = {
    submissionId: '3f0c9b1e-6d2a-4a4e-9b51-2b7f0a6d4c11',
    locale: 'vi',
    fullName: 'Khách',
    email: 'guest@example.com',
    subject: 'OTHER',
    message: 'Nội dung đủ dài để gửi.',
    website: '',
    elapsedMs: 10_000,
  }
  expect((await request.get('/api/contact')).status()).toBe(405)
  for (const origin of ['https://evil.example', 'null']) {
    const response = await request.post('/api/contact', { data: body, headers: { origin } })
    expect(response.status()).toBe(403)
    expect(response.headers()['cache-control']).toBe('no-store')
  }
  expect(await sentMessages(request)).toHaveLength(0)
})

test('sitemap có trang Liên hệ ở cả hai ngôn ngữ', async ({ request }) => {
  await useDemoData(request)
  const sitemap = await (await request.get('/sitemap.xml')).text()
  expect(sitemap).toContain(`<loc>${E2E_ORIGIN}/contact</loc>`)
  expect(sitemap).toContain(`<loc>${E2E_ORIGIN}/en/contact</loc>`)
})

// Chạy cuối, chỉ ở WebKit (project cuối): dùng hết hạn mức 2 lời nhắn/phút của MỘT khách (F9-CON-1). Trần 5/phút cho
// cả server có thể đã bị các ca gửi trước (cả Chromium) dùng một phần trong phút này, nên số lượt được nhận có thể
// ít hơn 2; điều khẳng định là không bao giờ quá 2, lượt cuối bị từ chối kèm `Retry-After` và PMS chỉ nhận lượt đã
// được nhận. Tính độc lập giữa các khách và các con số chính xác do unit test của route kiểm.
test('giới hạn gửi của website: quá hạn mức theo khách trả 429 và không gọi PMS thêm', async ({
  request,
  browserName,
}) => {
  test.skip(browserName !== 'webkit', 'hạn mức dùng chung của server, kiểm một lần ở cuối')
  const responses = []
  for (let index = 0; index < 5; index += 1) {
    responses.push(
      await request.post('/api/contact', {
        headers: { origin: E2E_ORIGIN, 'x-client-ip': '192.0.2.201' },
        data: {
          submissionId: `3f0c9b1e-6d2a-4a4e-9b51-2b7f0a6d4c${String(index).padStart(2, '0')}`,
          locale: 'vi',
          fullName: 'Khách',
          email: 'guest@example.com',
          subject: 'OTHER',
          message: 'Nội dung đủ dài để gửi.',
          website: '',
          elapsedMs: 10_000,
          // Token của Siteverify giả (FE-09 M4): thiếu thì bị 403 trước khi tới hạn mức gửi.
          turnstileToken: `fake|pass|contact_inquiry|limit-${index}`,
        },
      }),
    )
  }
  const statuses = responses.map((response) => response.status())
  const accepted = statuses.filter((status) => status === 202).length
  expect(accepted).toBeLessThanOrEqual(2)
  expect(statuses.at(-1)).toBe(429)
  expect(Number(responses.at(-1)?.headers()['retry-after'])).toBeGreaterThan(0)
  expect(await sentMessages(request)).toHaveLength(accepted)
})
