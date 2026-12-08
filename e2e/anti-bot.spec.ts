import { expect, test, type APIRequestContext, type Locator, type Page } from '@playwright/test'
import en from '../messages/en.json'
import vi from '../messages/vi.json'
import { MOCK_PMS_ORIGIN } from './support/env'
import { stubMap } from './support/map'
import { resetMock, useDemoData } from './support/mock-control'
import type { MockRequest } from './support/mock-pms/server.mjs'
import { stubTurnstile, TURNSTILE_ORIGIN } from './support/turnstile'

// Widget chống bot trên bản build production (FE-09 M4). `api.js` và Siteverify là giả lập; kết quả ở đây không chứng
// minh hành vi của Cloudflare.
const DAY = 86_400_000
const start = Date.parse(new Date().toISOString().slice(0, 10)) + 31 * DAY
const day = (offset: number) => new Date(start + offset * DAY).toISOString().slice(0, 10)
const query = `checkIn=${day(0)}&checkOut=${day(2)}&adults=2&children=0&room=double-room:1`
const WIDTHS = [320, 390, 768, 1440]
const LOCALES = [
  { locale: 'vi', messages: vi, prefix: '' },
  { locale: 'en', messages: en, prefix: '/en' },
]
let network = 0

test.beforeEach(async ({ context, request }) => {
  await stubMap(context)
  await stubTurnstile(context)
  await resetMock(request)
  await useDemoData(request, { bookingOpen: true })
  network += 1
  await context.setExtraHTTPHeaders({
    'x-client-ip': `10.${(process.pid % 200) + 1}.209.${(network % 250) + 1}`,
  })
})
test.afterEach(async ({ request }) => {
  await resetMock(request)
})

const count = async (request: APIRequestContext, operation: string) => {
  const calls: MockRequest[] = await (
    await request.get(`${MOCK_PMS_ORIGIN}/__mock/requests`)
  ).json()
  return calls.filter((item) => item.operation === operation).length
}

const field = (page: Page, label: string) => page.getByLabel(new RegExp(`^${label}`))
const widget = (page: Page) => page.locator('main [data-stub-action]')
const send = (page: Page, name: string) =>
  page.locator('main').getByRole('button', { name, exact: true })

const interactive = (page: Page) =>
  page.addInitScript(() => {
    ;(window as unknown as { __turnstile: string }).__turnstile = 'interactive'
  })

/** Theo dõi lỗi console, vi phạm CSP và request tới Cloudflare. */
function watch(page: Page) {
  const errors: string[] = []
  const provider: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (request) => {
    if (request.url().startsWith(TURNSTILE_ORIGIN)) provider.push(request.url())
  })
  return { errors, provider }
}

/** Widget đang hiện để khách thao tác: ngay trên nút gửi, không tràn ngang, ở mọi bề rộng. */
async function expectPlaced(page: Page, button: string) {
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 })
    // Đổi bề rộng qua ngưỡng 300px thì widget được dựng lại: chờ cỡ khớp khung rồi mới đo.
    await expect
      .poll(() =>
        page.getByTestId('turnstile').evaluate((container) => {
          const size = container.querySelector('[data-stub-size]')?.getAttribute('data-stub-size')
          return size === (container.clientWidth < 300 ? 'compact' : 'flexible')
        }),
      )
      .toBe(true)
    await expect(widget(page)).toHaveCount(1)
    // Khoảng cách theo widget cập nhật sau khi widget dựng lại: chờ câu hướng dẫn hiện rồi mới đo.
    await expect(page.getByTestId('turnstile').locator('+ [role="status"]')).not.toHaveClass(
      'sr-only',
    )
    const box = (await widget(page).boundingBox())!
    const below = (await send(page, button).boundingBox())!
    const gap = below.y - (box.y + box.height)
    expect(gap, `khoảng cách tới nút ở ${width}`).toBeGreaterThanOrEqual(0)
    expect(gap, `khoảng cách tới nút ở ${width}`).toBeLessThanOrEqual(48)
    expect(box.x, `lề trái ở ${width}`).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width, `lề phải ở ${width}`).toBeLessThanOrEqual(width)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
      `cuộn ngang ở ${width}`,
    ).toBeLessThanOrEqual(0)
  }
}

async function toReview(page: Page, messages: typeof vi, prefix: string) {
  const text = messages.booking.checkout
  await page.goto(`${prefix}/rooms?${query}`)
  await page.waitForLoadState('networkidle')
  await page
    .locator('main aside')
    .getByRole('button', { name: messages.booking.selection.submit })
    .click()
  await page.locator('main aside').getByRole('link', { name: text.actions.start }).click()
  await field(page, text.guest.fullName).fill('Kiểm Thử Khách')
  await field(page, text.guest.email).fill('e2e.guest@example.com')
  await field(page, text.guest.phone).fill('090 123 4567')
  await page.getByRole('button', { name: text.actions.continue, exact: true }).click()
}

for (const { locale, messages, prefix } of LOCALES) {
  test(`liên hệ (${locale}): script chỉ nạp ở trang cần, widget đúng ngôn ngữ và vị trí`, async ({
    page,
  }) => {
    const seen = watch(page)
    await interactive(page)
    await page.goto(prefix || '/')
    await page.waitForLoadState('networkidle')
    expect(seen.provider).toEqual([])

    await page.goto(`${prefix}/contact`)
    await expect(widget(page)).toHaveAttribute('data-stub-action', 'contact_inquiry')
    await expect(widget(page)).toHaveAttribute('data-stub-language', locale)
    expect(seen.provider).toHaveLength(1)
    await expectPlaced(page, messages.contact.form.submit)
    expect(seen.errors).toEqual([])
  })

  test(`xem lại đặt phòng (${locale}): chuyển trang client-side vẫn chạy dưới CSP, bước thông tin không nạp`, async ({
    page,
  }) => {
    const seen = watch(page)
    await interactive(page)
    await toReview(page, messages, prefix)
    await expect(widget(page)).toHaveAttribute('data-stub-action', 'booking_submit')
    await expect(widget(page)).toHaveAttribute('data-stub-language', locale)
    await page.getByRole('checkbox').check()
    await expectPlaced(page, messages.booking.checkout.actions.submitInstant)
    expect(seen.provider).toHaveLength(1)
    expect(seen.errors).toEqual([])
  })
}

/** Khoảng trống giữa đáy phần tử đứng trước khối xác minh và đỉnh nút gửi. */
const spaceAbove = async (page: Page, previous: Locator, button: string) => {
  const above = (await previous.boundingBox())!
  const below = (await send(page, button).boundingBox())!
  return Math.round(below.y - (above.y + above.height))
}

for (const { locale, messages, prefix } of LOCALES) {
  test(`tự xác minh (${locale}): không widget, không chữ, không khoảng trống thừa`, async ({
    page,
  }) => {
    const idle = async (button: string) => {
      await expect(send(page, button)).toBeEnabled()
      expect((await widget(page).boundingBox())!.height).toBe(0)
      const status = page.locator('main [data-testid="turnstile"] + [role="status"]')
      await expect(status).toHaveText('')
      await expect(status).toHaveClass('sr-only')
    }
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(`${prefix}/contact`)
      await idle(messages.contact.form.submit)
      // Lưới các ô nhập đứng ngay trên nút.
      const fields = page.locator('main form > div.grid')
      const space = await spaceAbove(page, fields, messages.contact.form.submit)
      expect(space, `liên hệ ${width}`).toBe(24)
    }
    await toReview(page, messages, prefix)
    await page.getByRole('checkbox').check()
    await idle(messages.booking.checkout.actions.submitInstant)
    // Phần tử ngay trước khối xác minh: chỉ còn một nhịp `space-y-3` tới hàng nút.
    const summary = page.getByTestId('turnstile').locator('xpath=../preceding-sibling::*[1]')
    const button = messages.booking.checkout.actions.submitInstant
    expect(await spaceAbove(page, summary, button)).toBe(12)
  })
}

test('Cloudflare cần khách thao tác: widget và hướng dẫn hiện, xong thì gửi được', async ({
  page,
}) => {
  await interactive(page)
  await page.goto('/contact')
  await expect(page.getByText(vi.antiBot.waiting)).not.toHaveClass('sr-only')
  await expect(send(page, vi.contact.form.submit)).toBeDisabled()
  await widget(page).click()
  await expect(send(page, vi.contact.form.submit)).toBeEnabled()
})

test('widget hẹp dưới 300px dùng cỡ compact, rộng hơn dùng flexible', async ({ page }) => {
  for (const [width, size] of [
    [320, 'compact'],
    [768, 'flexible'],
  ] as const) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/contact')
    await expect(widget(page)).toHaveAttribute('data-stub-size', size)
  }
})

test('chưa xác minh xong: nút gửi khóa và nói bước còn thiếu', async ({ page, request }) => {
  await page.addInitScript(() => {
    ;(window as unknown as { __turnstile: string }).__turnstile = 'wait'
  })
  await page.goto('/contact')
  await expect(widget(page)).toHaveCount(1)
  await expect(send(page, vi.contact.form.submit)).toBeDisabled()
  // Đang tự xác minh: câu này chỉ dành cho trình đọc màn hình.
  await expect(page.getByText(vi.antiBot.waiting)).toHaveClass('sr-only')
  expect(await count(request, 'sendContactInquiry')).toBe(0)
})

test('widget báo lỗi: điện thoại, email, thử lại ra token mới', async ({ page }) => {
  await page.addInitScript(() => {
    ;(window as unknown as { __turnstile: string }).__turnstile = 'error'
  })
  await page.goto('/contact')
  await expect(page.getByText(vi.antiBot.error.title)).toBeVisible()
  await expect(page.locator('main form a[href^="tel:"]')).toBeVisible()
  await expect(send(page, vi.contact.form.submit)).toBeDisabled()
  await page.evaluate(() => {
    ;(window as unknown as { __turnstile: string }).__turnstile = 'pass'
  })
  await page.getByRole('button', { name: vi.antiBot.retry }).click()
  await expect(send(page, vi.contact.form.submit)).toBeEnabled()
  await expect(page.getByText(vi.antiBot.error.title)).toHaveCount(0)
})

test('nhà cung cấp bị chặn: không gửi được, chỉ sang liên hệ khách sạn (VI và EN)', async ({
  page,
}) => {
  await page.route(`${TURNSTILE_ORIGIN}/**`, (route) => route.abort())
  for (const { messages, prefix } of LOCALES) {
    await page.setViewportSize({ width: 320, height: 900 })
    await page.goto(`${prefix}/contact`)
    await expect(page.getByText(messages.antiBot.unavailable.title)).toBeVisible()
    await expect(send(page, messages.contact.form.submit)).toBeDisabled()
    await expect(page.locator('main form a[href^="tel:"]')).toBeVisible()
    await expect(page.locator('main form a[href^="mailto:"]')).toBeVisible()
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    ).toBeLessThanOrEqual(0)
  }
})

test('Siteverify không trả lời được: đặt phòng không gửi, ở lại bước xem lại; xác minh lại thì đặt được', async ({
  page,
  request,
}) => {
  const text = vi.booking.checkout
  await page.addInitScript(() => {
    ;(window as unknown as { __turnstile: string }).__turnstile = 'down'
  })
  await toReview(page, vi, '')
  await page.getByRole('checkbox').check()
  await send(page, text.actions.submitInstant).click()
  await expect(page.getByText(text.notices.challenge.unavailable.title)).toBeVisible()
  expect(await count(request, 'submitBooking')).toBe(0)

  await page.evaluate(() => {
    ;(window as unknown as { __turnstile: string }).__turnstile = 'pass'
  })
  // Rời bước xem lại rồi quay lại để widget dựng mới và phát token tốt.
  await page.getByRole('link', { name: text.actions.backToEdit }).first().click()
  await page.getByRole('button', { name: text.actions.continue, exact: true }).click()
  await page.getByRole('checkbox').check()
  await send(page, text.actions.submitInstant).click()
  await expect(page.getByRole('heading', { name: text.result.confirmedTitle })).toBeVisible()
  expect(await count(request, 'submitBooking')).toBe(1)
})
