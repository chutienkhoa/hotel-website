import { expect, test, type APIRequestContext, type Locator, type Page } from '@playwright/test'
import en from '../messages/en.json'
import vi from '../messages/vi.json'
import { E2E_ORIGIN, MOCK_PMS_ORIGIN, SECRET_SENTINEL } from './support/env'
import { enqueue, resetMock, useDemoData as showDemoData } from './support/mock-control'
import type { MockRequest } from './support/mock-pms/server.mjs'
import { stubTurnstile } from './support/turnstile'

// Lối vào đặt phòng, thông tin khách và xem lại (FE-07 M2, M3: S1, S2, S3, S7, S11, D4) trên bản build production,
// PMS là mock. Không ca nào gửi đặt phòng; gửi, kết quả và khôi phục ở `result.spec.ts`.
const DESKTOP = { width: 1440, height: 900 }
const MOBILE = { width: 390, height: 844 }
const TABLET = { width: 768, height: 1024 }

const DAY = 86_400_000
const start = Date.parse(new Date().toISOString().slice(0, 10)) + 24 * DAY
const day = (offset: number) => new Date(start + offset * DAY).toISOString().slice(0, 10)
const query = `checkIn=${day(0)}&checkOut=${day(2)}&adults=2&children=0&room=double-room:1&room=family-room:1`
const checkout = vi.booking.checkout
const guest = {
  fullName: 'Kiểm Thử Khách',
  email: 'e2e.guest@example.com',
  phone: '090 123 4567',
}

const GUEST_PAGE_CALLS = ['getRoomType', 'getRoomType', 'getSiteConfig', 'getWebsiteContent']

let network = 0

test.beforeEach(async ({ request, page }) => {
  await stubTurnstile(page.context())
  await resetMock(request)
  await showDemoData(request, { bookingOpen: true })
  // Mỗi ca một địa chỉ khách riêng để giới hạn của website không dồn giữa các ca.
  network += 1
  await page.context().setExtraHTTPHeaders({
    'x-client-ip': `10.${(process.pid % 200) + 1}.${Math.floor(network / 250) + 3}.${(network % 250) + 1}`,
  })
})

test.afterEach(async ({ request }) => {
  await resetMock(request)
})

const requests = async (request: APIRequestContext): Promise<MockRequest[]> =>
  (await request.get(`${MOCK_PMS_ORIGIN}/__mock/requests`)).json()

const operations = async (request: APIRequestContext) =>
  (await requests(request))
    .map((item) => item.operation)
    .filter((name) => !name?.endsWith('Image'))
    .sort()

const count = async (request: APIRequestContext, operation: string) =>
  (await operations(request)).filter((name) => name === operation).length

async function forget(request: APIRequestContext) {
  await resetMock(request)
  await showDemoData(request, { bookingOpen: true })
}

function watch(page: Page) {
  const seen = {
    documents: [] as string[],
    prefetches: [] as string[],
    errors: [] as string[],
    urls: [] as string[],
  }
  page.on('request', (item) => {
    const headers = item.headers()
    seen.urls.push(item.url())
    if (item.resourceType() === 'document' && item.frame() === page.mainFrame()) {
      seen.documents.push(item.url())
    }
    if (headers['next-router-prefetch'] || headers['next-router-segment-prefetch']) {
      seen.prefetches.push(item.url())
    }
  })
  page.on('pageerror', (error) => seen.errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) {
      seen.errors.push(message.text())
    }
  })
  return seen
}

async function open(page: Page, path: string) {
  await page.goto(path)
  await page.waitForLoadState('networkidle')
}

const panel = (page: Page) => page.locator('main aside')
const bar = (page: Page) => page.locator('[data-booking-bar]')
const field = (page: Page, label: string) => page.getByLabel(new RegExp(`^${label}`))
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)

/**
 * Bấm "Xem tổng giá" ở cột trái. Website nhận tối đa 30 báo giá mỗi phút cho cả server (ADR 032), cả tệp thử có thể
 * chạm trần: khi đó chờ hết thời gian đếm rồi hỏi lại, như khách.
 */
async function askQuote(page: Page, messages: typeof vi = vi) {
  const ask = panel(page).getByRole('button', { name: messages.booking.selection.submit })
  await ask.click()
  const go = panel(page).getByRole('link', { name: messages.booking.checkout.actions.start })
  const limited = panel(page).getByText(messages.booking.limited.title)
  await expect(go.or(limited)).toBeVisible()
  if (await limited.isVisible()) {
    test.setTimeout(120_000)
    await expect(ask).toBeEnabled({ timeout: 65_000 })
    await ask.click()
  }
}

/** Trang kết quả (desktop) → báo giá → trang thông tin khách. */
async function toGuestPage(page: Page, messages: typeof vi = vi, prefix = '') {
  await open(page, `${prefix}/rooms?${query}`)
  await askQuote(page, messages)
  await panel(page).getByRole('link', { name: messages.booking.checkout.actions.start }).click()
  await expect(page).toHaveURL(`${E2E_ORIGIN}${prefix}/booking?${query}`)
  await expect(
    page.getByRole('heading', { level: 1, name: messages.booking.checkout.pageTitle.booking }),
  ).toBeVisible()
}

async function fill(page: Page) {
  await field(page, checkout.guest.fullName).fill(guest.fullName)
  await field(page, checkout.guest.email).fill(guest.email)
  await field(page, checkout.guest.phone).fill(guest.phone)
}

for (const { locale, messages, prefix } of [
  { locale: 'vi', messages: vi, prefix: '' },
  { locale: 'en', messages: en, prefix: '/en' },
]) {
  test(`từ báo giá tới thông tin khách, kiểm ô rồi sang bước xem lại (${locale})`, async ({
    page,
    request,
  }) => {
    const text = messages.booking.checkout
    await page.setViewportSize(DESKTOP)
    const seen = watch(page)
    await open(page, `${prefix}/rooms?${query}`)
    await panel(page).getByRole('button', { name: messages.booking.selection.submit }).click()
    await expect(
      panel(page).getByRole('link', { name: messages.booking.quote.contact }),
    ).toBeVisible()
    await forget(request)
    seen.documents.length = 0
    await panel(page).getByRole('link', { name: text.actions.start }).click()
    await expect(page).toHaveURL(`${E2E_ORIGIN}${prefix}/booking?${query}`)
    const summary = page.getByRole('region', { name: text.summary.title })
    await expect(summary.getByRole('heading', { level: 3, name: / × 1$/ })).toHaveCount(2)
    await expect(summary.locator('img')).toHaveCount(2)
    await expect(summary).toContainText(
      locale === 'vi' ? 'Phòng chưa được giữ' : 'Rooms are not held',
    )
    await expect(page.getByRole('list', { name: text.stepsLabel })).toContainText(text.steps.review)
    // Một lượt chuyển trang: cấu hình site, nội dung trang Liên hệ và mô tả hai phòng đang đặt.
    expect(await operations(request)).toEqual(GUEST_PAGE_CALLS)

    const next = button(page, text.actions.continue)
    await next.click()
    await expect(field(page, text.guest.fullName)).toBeFocused()
    await expect(page.locator('main')).toContainText(text.guest.errors.phone.required)
    await field(page, text.guest.fullName).fill(guest.fullName)
    await field(page, text.guest.email).fill('sai@dia-chi')
    await field(page, text.guest.phone).fill('123')
    await next.click()
    await expect(field(page, text.guest.email)).toBeFocused()
    await expect(page.locator('main')).toContainText(text.guest.errors.email.invalid)
    await expect(page.locator('main')).toContainText(text.guest.errors.phone.invalid)
    await field(page, text.guest.email).fill(guest.email)
    await field(page, text.guest.phone).fill(guest.phone)
    await forget(request)
    await next.press('Enter')
    await expect(page).toHaveURL(`${E2E_ORIGIN}${prefix}/booking/review?${query}`)
    await expect(page.getByRole('heading', { level: 1, name: text.pageTitle.review })).toBeVisible()
    await expect(page.locator('main')).toContainText(guest.fullName)
    await expect(page.locator('main')).toContainText(text.review.instantNotice)
    await expect(page.locator('main')).toContainText(messages.booking.quote.noDeposit)
    expect(await operations(request)).toEqual(['getSiteConfig', 'getWebsiteContent'])

    // Đồng ý rồi mới bấm được.
    const accept = page.getByRole('checkbox')
    const send = button(page, text.actions.submitInstant)
    await expect(accept).not.toBeChecked()
    await expect(send).toBeDisabled()
    await accept.check()
    await expect(send).toBeEnabled()

    // Quay lại chỉnh sửa: dữ liệu và báo giá còn; không đổi gì thì đi tiếp vẫn giữ đồng ý.
    await page
      .getByRole('link', { name: text.actions.backToEdit })
      .filter({ visible: true })
      .click()
    await expect(page).toHaveURL(`${E2E_ORIGIN}${prefix}/booking?${query}`)
    await expect(field(page, text.guest.email)).toHaveValue(guest.email)
    await button(page, text.actions.continue).click()
    await expect(accept).toBeChecked()
    // Sửa thông tin thì phải đồng ý lại; Forward sau khi sửa không bỏ qua được bước thông tin khách.
    await page.getByRole('link', { name: `${text.actions.edit}: ${text.guest.title}` }).click()
    await field(page, text.guest.fullName).fill('Tên Đã Sửa')
    await page.goBack()
    await expect(page).toHaveURL(`${E2E_ORIGIN}${prefix}/booking?${query}`)
    await expect(field(page, text.guest.fullName)).toHaveValue('Tên Đã Sửa')
    await expect(page.getByRole('checkbox')).toHaveCount(0)
    await button(page, text.actions.continue).click()
    await expect(page.locator('main')).toContainText('Tên Đã Sửa')
    await expect(accept).not.toBeChecked()

    // Liên kết chính sách rồi Back: còn nguyên.
    await accept.check()
    await page.locator('main label').getByRole('link').first().click()
    await expect(page).toHaveURL(`${E2E_ORIGIN}${prefix}/cancellation-policy`)
    await page.goBack()
    await expect(page.locator('main')).toContainText('Tên Đã Sửa')
    await expect(accept).toBeChecked()

    // Thông tin khách không ra khỏi trang: không URL, request, bộ nhớ lưu bền hay cookie; không mở, gửi, đối soát.
    expect(seen.urls.join('\n')).not.toContain('e2e.guest')
    expect(seen.urls.join('\n')).not.toMatch(/\/api\/booking\/(attempt|submit|status)/)
    const stored = await page.evaluate(() =>
      JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie]),
    )
    expect(stored).not.toContain('e2e.guest')
    expect(await page.context().cookies()).toEqual([])
    expect(await count(request, 'submitBooking')).toBe(0)
    expect(await count(request, 'reconcileBooking')).toBe(0)
    expect(await count(request, 'createQuote')).toBe(0)
    expect(seen.documents).toEqual([])
    expect(seen.prefetches).toEqual([])
    expect(seen.errors).toEqual([])
  })
}

// STG-WEB-BUG-01: lỗi hiện lúc rời ô không được làm trượt lượt bấm vào nút bên dưới.
for (const { locale, messages, prefix, size } of [
  { locale: 'vi', messages: vi, prefix: '', size: DESKTOP },
  { locale: 'en', messages: en, prefix: '/en', size: MOBILE },
]) {
  test(`kiểm ô khi rời ô; một lượt bấm nút vẫn được nhận (${locale}, ${size.width})`, async ({
    page,
    request,
  }) => {
    const text = messages.booking.checkout
    const errors = text.guest.errors
    await page.setViewportSize(size)
    const seen = watch(page)
    await open(page, `${prefix}/rooms?${query}`)
    if (size === DESKTOP) {
      await askQuote(page, messages)
      await panel(page).getByRole('link', { name: text.actions.start }).click()
    } else {
      await bar(page).getByRole('button', { name: messages.booking.selection.submit }).click()
      await page.locator('dialog[open]').getByRole('link', { name: text.actions.start }).click()
    }
    await expect(page).toHaveURL(`${E2E_ORIGIN}${prefix}/booking?${query}`)

    const phone = field(page, text.guest.phone)
    await phone.fill('123123123123aaa')
    await expect(phone).not.toHaveAttribute('aria-invalid', 'true')
    await phone.press('Tab')
    await expect(page.locator('#booking-phone-error')).toHaveText(errors.phone.invalid)
    await expect(phone).toHaveCSS('border-top-width', '2px')
    await phone.fill('+81 90-1234-5678')
    await expect(page.locator('#booking-phone-error')).toHaveCount(0)
    await expect(field(page, text.guest.fullName)).toHaveAttribute('maxlength', '100')
    await expect(field(page, text.guest.email)).toHaveAttribute('maxlength', '100')

    // Đang đứng ở ô sai, bấm một lần "Tiếp tục": ở lại, focus ô sai đầu tiên.
    await forget(request)
    await field(page, text.guest.fullName).fill(guest.fullName)
    await phone.fill('0912+345678')
    await button(page, text.actions.continue).click()
    await expect(field(page, text.guest.email)).toBeFocused()
    await expect(page.locator('#booking-email-error')).toHaveText(errors.email.required)
    await expect(page.locator('#booking-phone-error')).toHaveText(errors.phone.invalid)
    await expect(page).toHaveURL(`${E2E_ORIGIN}${prefix}/booking?${query}`)

    await field(page, text.guest.email).fill('guest+booking@example.com')
    await phone.fill('0912 345 678')
    await button(page, text.actions.continue).click()
    await expect(page).toHaveURL(`${E2E_ORIGIN}${prefix}/booking/review?${query}`)
    await expect(page.locator('main')).toContainText('0912 345 678')

    // Lối quay lại nhận ngay lượt bấm đầu dù ô đang đứng vừa thành sai.
    await page
      .getByRole('link', { name: text.actions.backToEdit })
      .filter({ visible: true })
      .click()
    await phone.fill('123')
    await page
      .getByRole('link', { name: text.actions.backToRooms })
      .filter({ visible: true })
      .click()
    await expect(page).toHaveURL(`${E2E_ORIGIN}${prefix}/rooms?${query}`)
    expect(await count(request, 'submitBooking')).toBe(0)
    expect(seen.errors).toEqual([])
    expect(seen.prefetches).toEqual([])
  })
}

test('quay lại kết quả giữ báo giá khi không đổi gì (D4), thông tin khách còn', async ({
  page,
  request,
}) => {
  await page.setViewportSize(DESKTOP)
  const seen = watch(page)
  await toGuestPage(page)
  await fill(page)
  await forget(request)
  // Liên kết của trang.
  await page
    .getByRole('link', { name: checkout.actions.backToRooms })
    .filter({ visible: true })
    .click()
  await expect(page).toHaveURL(`${E2E_ORIGIN}/rooms?${query}`)
  await expect(panel(page).getByRole('heading', { name: vi.booking.quote.title })).toBeVisible()
  expect(await count(request, 'createQuote')).toBe(0)

  await panel(page).getByRole('link', { name: checkout.actions.start }).click()
  await expect(field(page, checkout.guest.email)).toHaveValue(guest.email)
  // Back của trình duyệt (trang phục hồi từ bộ đệm router).
  await page.goBack()
  await expect(panel(page).getByRole('heading', { name: vi.booking.quote.title })).toBeVisible()
  await expect(panel(page).getByRole('link', { name: checkout.actions.start })).toBeVisible()
  await page.goForward()
  await expect(field(page, checkout.guest.fullName)).toHaveValue(guest.fullName)
  expect(await count(request, 'createQuote')).toBe(0)

  // Đổi lựa chọn thì báo giá bỏ: trang đặt phòng cũ không còn dùng được.
  await page.goBack()
  await page
    .locator('main article[data-slug="double-room"]')
    .getByRole('button', { name: /^Tăng / })
    .click()
  await expect(panel(page).getByRole('heading', { name: vi.booking.selection.title })).toBeVisible()
  await page.goForward()
  await expect(
    page.getByRole('heading', { level: 1, name: checkout.states.noSelection.title }),
  ).toBeVisible()
  expect(await count(request, 'createQuote')).toBe(0)
  expect(seen.errors).toEqual([])
})

test('đổi ngôn ngữ: giữ thông tin khách, lấy báo giá mới chỉ khi bấm (D5)', async ({
  page,
  request,
}) => {
  await page.setViewportSize(DESKTOP)
  const seen = watch(page)
  await toGuestPage(page)
  await fill(page)
  await forget(request)
  seen.documents.length = 0
  await page
    .locator('header')
    .getByRole('button', { name: new RegExp(vi.shell.language.label) })
    .click()
  await page.locator('header a[hreflang="en"]').filter({ visible: true }).first().click()
  // Bộ đổi ngôn ngữ mã hóa dấu `:` của tham số `room`; trang đọc cả hai dạng.
  await expect(page).toHaveURL(`${E2E_ORIGIN}/en/booking?${query.replaceAll(':', '%3A')}`)
  const text = en.booking.checkout
  await expect(page.locator('main')).toContainText(text.expired.needTitle)
  await expect(field(page, text.guest.fullName)).toHaveValue(guest.fullName)
  await expect(button(page, text.actions.continue)).toBeDisabled()
  await page.waitForTimeout(800)
  expect(await count(request, 'createQuote')).toBe(0)

  await button(page, text.actions.newQuote).click()
  const summary = page.getByRole('region', { name: text.summary.title })
  await expect(summary).toContainText('Double Room × 1')
  await expect(summary.locator('img')).toHaveCount(2)
  // Mô tả phòng theo ngôn ngữ mới.
  await expect(summary).toContainText('Perfect for couples')
  await expect(button(page, text.actions.continue)).toBeEnabled()
  expect(await count(request, 'createQuote')).toBe(1)
  expect(seen.documents).toEqual([])
  expect(seen.errors).toEqual([])
})

/** Đưa đồng hồ của trình duyệt qua hạn báo giá 15 phút. */
async function expire(page: Page) {
  await page.clock.fastForward('16:00')
  await expect(page.locator('main')).toContainText(checkout.expired.description)
}

test('báo giá hết hạn: khóa tiếp tục, giữ dữ liệu, giá cũ ghi rõ, chỉ lấy lại khi bấm', async ({
  page,
  request,
}) => {
  await page.setViewportSize(DESKTOP)
  await page.clock.install()
  const seen = watch(page)
  await toGuestPage(page)
  await fill(page)
  await forget(request)
  await expire(page)
  await expect(button(page, checkout.actions.continue)).toBeDisabled()
  const summary = page.getByRole('region', { name: checkout.summary.title })
  await expect(summary).toContainText(checkout.summary.previousTotal)
  await page.clock.fastForward('05:00')
  expect(await count(request, 'createQuote')).toBe(0)

  await button(page, checkout.actions.newQuote).click()
  await expect(page.locator('main')).toContainText(checkout.expired.newTitle)
  await expect(page.locator('main')).toContainText('Giá theo báo giá trước đó:')
  await expect(page.locator('main')).toContainText('Tổng mới:')
  await expect(button(page, checkout.actions.continue)).toBeEnabled()
  await expect(field(page, checkout.guest.email)).toHaveValue(guest.email)
  expect(await count(request, 'createQuote')).toBe(1)
  expect(seen.errors).toEqual([])
})

test('lấy báo giá mới bị giới hạn rồi gián đoạn: đếm giây, thử lại theo thao tác', async ({
  page,
  request,
}) => {
  await page.setViewportSize(DESKTOP)
  await page.clock.install()
  await toGuestPage(page)
  await fill(page)
  await forget(request)
  await expire(page)
  await enqueue(request, 'createQuote', { kind: 'fixture', fixture: 'error.rate-limited' }, 1)
  await button(page, checkout.actions.newQuote).click()
  await expect(page.getByRole('heading', { name: checkout.states.limited.title })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Thử lại sau \d+ giây$/ })).toBeDisabled()
  expect(await count(request, 'createQuote')).toBe(1)
  await page.clock.fastForward('00:05')

  await enqueue(request, 'createQuote', { kind: 'disconnect' }, 1)
  await button(page, checkout.actions.retry).click()
  await expect(page.getByRole('heading', { name: checkout.states.outage.title })).toBeVisible()
  await expect(page.locator('main')).toContainText(checkout.states.outage.dataKept)
  await page.waitForTimeout(800)
  expect(await count(request, 'createQuote')).toBe(2)

  await button(page, checkout.actions.retry).click()
  await expect(button(page, checkout.actions.continue)).toBeEnabled()
  await expect(field(page, checkout.guest.fullName)).toHaveValue(guest.fullName)
  expect(await count(request, 'createQuote')).toBe(3)
})

for (const { locale, messages, prefix } of [
  { locale: 'vi', messages: vi, prefix: '' },
  { locale: 'en', messages: en, prefix: '/en' },
]) {
  test(`vào thẳng hoặc tải lại khi chưa có báo giá: mời chọn phòng (${locale})`, async ({
    page,
    request,
  }) => {
    const text = messages.booking.checkout
    await page.setViewportSize(DESKTOP)
    const seen = watch(page)
    for (const path of [`${prefix}/booking`, `${prefix}/booking?${query}`]) {
      const response = await page.goto(path)
      expect(response?.status()).toBe(200)
      expect(response?.headers()['x-robots-tag']).toContain('noindex')
      await expect(
        page.getByRole('heading', { level: 1, name: text.states.noSelection.title }),
      ).toBeVisible()
      await expect(page.locator('main form')).toHaveCount(0)
    }
    const review = await page.goto(`${prefix}/booking/review?${query}`)
    expect(review?.status()).toBe(200)
    expect(review?.headers()['x-robots-tag']).toContain('noindex')
    await expect(
      page.getByRole('heading', { level: 1, name: text.states.noSelection.title }),
    ).toBeVisible()
    await expect(page.getByRole('checkbox')).toHaveCount(0)
    expect(await count(request, 'createQuote')).toBe(0)
    expect(await count(request, 'searchAvailability')).toBe(0)
    await page.getByRole('link', { name: text.actions.selectRooms }).click()
    await expect(page).toHaveURL(`${E2E_ORIGIN}${prefix}/rooms?${query}`)
    expect(seen.errors).toEqual([])
  })

  test(`đặt phòng đóng: trạng thái đóng có liên hệ, không biểu mẫu (${locale})`, async ({
    page,
    request,
  }) => {
    const text = messages.booking.checkout
    await resetMock(request)
    await showDemoData(request, { bookingOpen: false })
    await page.setViewportSize(MOBILE)
    await open(page, `${prefix}/booking?${query}`)
    await expect(
      page.getByRole('heading', { level: 1, name: text.states.closed.title }),
    ).toBeVisible()
    await expect(
      page.locator('main').getByRole('link', { name: text.actions.contact }),
    ).toHaveAttribute('href', /^(tel:|mailto:|\/)/)
    await expect(page.locator('main').getByRole('link', { name: text.actions.home })).toBeVisible()
    await expect(page.locator('main form')).toHaveCount(0)
    expect(await overflow(page)).toBeLessThanOrEqual(0)
  })
}

test('mobile: thanh dính đáy mở báo giá từ vùng tổng tiền; tóm tắt thu gọn vẫn thấy hiệu lực', async ({
  page,
}) => {
  await page.setViewportSize(MOBILE)
  const seen = watch(page)
  await open(page, `/rooms?${query}`)
  await bar(page).getByRole('button', { name: vi.booking.selection.submit }).click()
  const sheet = page.locator('dialog[open]')
  await expect(sheet.getByRole('link', { name: checkout.actions.start })).toBeVisible()
  await sheet.getByRole('button', { name: vi.ui.close }).first().click()
  const total = bar(page).getByRole('button', { name: new RegExp(`^${vi.booking.quote.view}`) })
  const box = (await total.boundingBox())!
  expect(box.height).toBeGreaterThanOrEqual(44)
  await total.click()
  await expect(page.locator('dialog[open]')).toContainText(vi.booking.quote.title)
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog[open]')).toHaveCount(0)
  await bar(page).getByRole('link', { name: checkout.actions.start }).click()
  await expect(page).toHaveURL(`${E2E_ORIGIN}/booking?${query}`)

  const summary = page.getByRole('region', { name: checkout.summary.title })
  const toggle = summary.getByRole('button', { name: checkout.summary.expand })
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(summary.getByRole('heading', { level: 3 }).first()).toBeHidden()
  await expect(summary).toContainText('Phòng chưa được giữ')
  await toggle.click()
  await expect(summary.getByRole('heading', { level: 3 }).first()).toBeVisible()
  await expect(summary).toContainText('Phòng chưa được giữ')
  // Nút tiếp tục đứng trên liên kết quay lại.
  const next = (await button(page, checkout.actions.continue).boundingBox())!
  const back = (await page
    .getByRole('link', { name: checkout.actions.backToRooms })
    .filter({ visible: true })
    .boundingBox())!
  expect(next.y).toBeLessThan(back.y)
  expect(seen.documents).toHaveLength(1)
  expect(seen.errors).toEqual([])
})

test('tablet: tóm tắt mở sẵn dưới biểu mẫu, thu gọn được', async ({ page }) => {
  await page.setViewportSize(TABLET)
  await open(page, `/rooms?${query}`)
  await bar(page).getByRole('button', { name: vi.booking.selection.submit }).click()
  await bar(page).getByRole('link', { name: checkout.actions.start }).click()
  const summary = page.getByRole('region', { name: checkout.summary.title })
  await expect(summary.getByRole('heading', { level: 3 }).first()).toBeVisible()
  const form = (await page.locator('main form').boundingBox())!
  expect((await summary.boundingBox())!.y).toBeGreaterThan(form.y + form.height - 1)
  await summary.getByRole('button', { name: checkout.summary.collapse }).click()
  await expect(summary.getByRole('heading', { level: 3 }).first()).toBeHidden()
})

test('320 → 1440: không cuộn ngang, đích chạm đủ 44, desktop hai cột', async ({ page }) => {
  await page.setViewportSize(DESKTOP)
  await toGuestPage(page)
  await button(page, checkout.actions.continue).click()
  const columns = async () => {
    const form = (await page.locator('main form').boundingBox())!
    const summary = (await page
      .getByRole('region', { name: checkout.summary.title })
      .boundingBox())!
    return summary.x > form.x + form.width - 1
  }
  expect(await columns()).toBe(true)
  // Cột tóm tắt không cuộn riêng: nút tiếp tục tới được bằng cách cuộn trang.
  const next = button(page, checkout.actions.continue)
  expect(
    await next.evaluate((node) => {
      for (let item = node.parentElement; item; item = item.parentElement) {
        if (item !== document.documentElement && item.scrollHeight > item.clientHeight + 1) {
          if (/(auto|scroll)/.test(getComputedStyle(item).overflowY)) return false
        }
      }
      return true
    }),
  ).toBe(true)
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    const expand = page.getByRole('button', { name: checkout.summary.expand })
    if (await expand.isVisible()) await expand.click()
    expect(await overflow(page), `cuộn ngang ở ${width}`).toBeLessThanOrEqual(0)
    const small = await page.locator('main :is(a, button, input, textarea)').evaluateAll((items) =>
      items
        .filter((item) => item.getClientRects().length > 0)
        .map((item) => ({
          name: item.textContent?.trim() || item.getAttribute('aria-label') || item.tagName,
          height: item.getBoundingClientRect().height,
        }))
        .filter((item) => item.height < 43.5),
    )
    expect(small, `đích chạm ở ${width}`).toEqual([])
    if (width < 1280) expect(await columns()).toBe(false)
  }
})

test('trang kết quả ở 320: thanh dính đáy có nút tiếp tục, không cuộn ngang', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await open(page, `/en/rooms?${query}`)
  await bar(page).getByRole('button', { name: en.booking.selection.submit }).click()
  await page.locator('dialog[open]').getByRole('button', { name: en.ui.close }).first().click()
  const go = bar(page).getByRole('link', { name: en.booking.checkout.actions.start })
  await expect(go).toBeVisible()
  expect((await go.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  expect(await overflow(page)).toBeLessThanOrEqual(0)
  const dock = (await bar(page).boundingBox())!
  const edge = (await go.boundingBox())!
  expect(edge.x + edge.width).toBeLessThanOrEqual(dock.x + dock.width)
})

/**
 * Lượt báo giá KẾ TIẾP của mock trả theo chế độ và cọc cần thử, trên giá trình diễn của đúng tiêu chí tệp này. Xóa
 * danh sách request đã ghi.
 */
async function quoteAs(
  request: APIRequestContext,
  change: { mode?: 'REQUEST'; deposit?: boolean; extra?: number },
) {
  const asked = await request.post(`${MOCK_PMS_ORIGIN}/api/public/v1/quotes`, {
    headers: { 'x-pms-service-key': SECRET_SENTINEL },
    data: {
      checkInDate: day(0),
      checkOutDate: day(2),
      adults: 2,
      children: 0,
      rooms: [
        { roomTypeCode: 'DBL', quantity: 1 },
        { roomTypeCode: 'FAM', quantity: 1 },
      ],
    },
  })
  expect(asked.status()).toBe(201)
  const base: {
    quote: {
      quoteId: string
      total: string
      bookingMode: string
      deposit: Record<string, unknown>
    }
  } = await asked.json()
  await forget(request)
  const { quote } = base
  if (change.mode) quote.bookingMode = change.mode
  if (change.deposit) {
    quote.deposit = {
      ...quote.deposit,
      type: 'PERCENTAGE',
      percentage: '50',
      required: true,
      requiredAmount: '1000000',
      text: 'Đặt cọc 50% bằng chuyển khoản.',
    }
  }
  if (change.extra) {
    quote.quoteId = 'a1b2c3d4-0000-4000-8000-000000000002'
    quote.total = String(Number(quote.total) + change.extra)
  }
  await enqueue(
    request,
    'createQuote',
    {
      kind: 'raw',
      status: 201,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(base),
    },
    1,
  )
}

async function toReviewPage(page: Page, messages: typeof vi = vi, prefix = '') {
  await toGuestPage(page, messages, prefix)
  const text = messages.booking.checkout
  await field(page, text.guest.fullName).fill(guest.fullName)
  await field(page, text.guest.email).fill(guest.email)
  await field(page, text.guest.phone).fill(guest.phone)
  await field(page, text.guest.notes).fill('Tầng cao, yên tĩnh.')
  await button(page, text.actions.continue).click()
  await expect(page.getByRole('heading', { level: 1, name: text.pageTitle.review })).toBeVisible()
}

for (const { locale, messages, prefix } of [
  { locale: 'vi', messages: vi, prefix: '' },
  { locale: 'en', messages: en, prefix: '/en' },
]) {
  const text = messages.booking.checkout
  test(`xem lại, Instant có cọc: số tiền và điều kiện của PMS, không ngân hàng (${locale})`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize(DESKTOP)
    const seen = watch(page)
    await quoteAs(request, { deposit: true })
    await toReviewPage(page, messages, prefix)
    const main = page.locator('main')
    await expect(main).toContainText(
      text.summary.depositAmount.replace('{amount}', locale === 'vi' ? '1.000.000' : '₫1,000,000'),
    )
    await expect(main).toContainText('Đặt cọc 50% bằng chuyển khoản.')
    await expect(main).toContainText(messages.booking.quote.transfer)
    await expect(main).not.toContainText(text.result.deposit.accountNumber)
    await expect(main).toContainText(
      locale === 'vi' ? 'điều kiện đặt cọc ở trên' : 'the deposit terms above',
    )
    await expect(button(page, text.actions.submitInstant)).toBeDisabled()
    await page.getByRole('checkbox').check()
    await expect(button(page, text.actions.submitInstant)).toBeEnabled()
    expect(seen.errors).toEqual([])
  })

  test(`xem lại, chế độ yêu cầu: cần khách sạn xác nhận, chưa giữ phòng (${locale})`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize(DESKTOP)
    const seen = watch(page)
    await quoteAs(request, { mode: 'REQUEST' })
    await toReviewPage(page, messages, prefix)
    const main = page.locator('main')
    await expect(main).toContainText(text.review.requestNotice)
    await expect(main).toContainText(messages.booking.quote.request)
    await expect(main).not.toContainText(messages.booking.quote.transfer)
    await expect(button(page, text.actions.submitRequest)).toBeDisabled()
    await page.getByRole('checkbox').check()
    await expect(button(page, text.actions.submitRequest)).toBeEnabled()
    expect(await count(request, 'submitBooking')).toBe(0)
    expect(seen.errors).toEqual([])
  })
}

test('xem lại khi báo giá hết hạn: khóa gửi, giữ dữ liệu; báo giá mới khác giá đòi đồng ý lại', async ({
  page,
  request,
}) => {
  await page.setViewportSize(DESKTOP)
  await page.clock.install()
  const seen = watch(page)
  await toReviewPage(page)
  await page.getByRole('checkbox').check()
  await forget(request)
  await expire(page)
  const send = button(page, checkout.actions.submitInstant)
  await expect(send).toBeDisabled()
  await expect(page.getByRole('checkbox')).toHaveCount(0)
  await expect(page.getByRole('region', { name: checkout.summary.title })).toContainText(
    checkout.summary.previousTotal,
  )
  await expect(page.locator('main')).toContainText(guest.fullName)
  await page.clock.fastForward('05:00')
  expect(await count(request, 'createQuote')).toBe(0)

  await quoteAs(request, { extra: 500_000 })
  await button(page, checkout.actions.newQuote).click()
  await expect(page.getByRole('region', { name: checkout.changes.compareTitle })).toContainText(
    checkout.changes.previous,
  )
  await expect(page.getByText(checkout.changes.titlePrice, { exact: true })).toBeVisible()
  await expect(page).toHaveURL(`${E2E_ORIGIN}/booking/review?${query}`)
  await expect(page.getByRole('checkbox')).not.toBeChecked()
  await expect(send).toBeDisabled()
  await expect(page.locator('main label')).toContainText('giá và điều kiện mới')
  expect(await count(request, 'createQuote')).toBe(1)
  expect(await count(request, 'submitBooking')).toBe(0)
  expect(seen.errors).toEqual([])
})

test('đổi ngôn ngữ ở bước xem lại: về thông tin khách, giữ dữ liệu, mời lấy báo giá mới', async ({
  page,
  request,
}) => {
  await page.setViewportSize(DESKTOP)
  const seen = watch(page)
  await toReviewPage(page)
  await forget(request)
  await page
    .locator('header')
    .getByRole('button', { name: new RegExp(vi.shell.language.label) })
    .click()
  await page.locator('header a[hreflang="en"]').filter({ visible: true }).first().click()
  const text = en.booking.checkout
  // Trang xem lại tự đưa về bước thông tin khách của ngôn ngữ mới.
  await expect(page).toHaveURL(`${E2E_ORIGIN}/en/booking?${query}`)
  await expect(page.locator('main')).toContainText(text.expired.needTitle)
  await expect(field(page, text.guest.fullName)).toHaveValue(guest.fullName)
  await expect(field(page, text.guest.notes)).toHaveValue('Tầng cao, yên tĩnh.')
  expect(await count(request, 'createQuote')).toBe(0)
  await button(page, text.actions.newQuote).click()
  await button(page, text.actions.continue).click()
  await expect(page).toHaveURL(`${E2E_ORIGIN}/en/booking/review?${query}`)
  await expect(page.getByRole('checkbox')).not.toBeChecked()
  expect(seen.errors).toEqual([])
})

for (const { locale, messages, prefix } of [
  { locale: 'vi', messages: vi, prefix: '' },
  { locale: 'en', messages: en, prefix: '/en' },
]) {
  test(`bước xem lại 320 → 1440: bố cục, không cuộn ngang, đích chạm đủ 44 (${locale})`, async ({
    page,
    request,
  }) => {
    const text = messages.booking.checkout
    await page.setViewportSize(DESKTOP)
    await quoteAs(request, { deposit: true })
    await toReviewPage(page, messages, prefix)
    const summary = page.getByRole('region', { name: text.summary.title })
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      expect(await overflow(page), `cuộn ngang ở ${width}`).toBeLessThanOrEqual(0)
      // Liên kết trong câu đồng ý cao đúng một dòng (ca riêng bên dưới).
      const small = await page
        .locator('main :is(a:not(label a), button, label)')
        .evaluateAll((items) =>
          items
            .filter((item) => item.getClientRects().length > 0)
            .map((item) => ({
              name: item.textContent?.trim() || item.getAttribute('aria-label') || item.tagName,
              // Liên kết xuống dòng: lấy mảnh thấp nhất.
              height: Math.min(...[...item.getClientRects()].map((rect) => rect.height)),
            }))
            .filter((item) => item.height < 43.5),
        )
      expect(small, `đích chạm ở ${width}`).toEqual([])
      const info = (await page.getByRole('heading', { name: text.guest.title }).boundingBox())!
      const box = (await summary.boundingBox())!
      if (width >= 1280) {
        expect(box.x).toBeGreaterThan(info.x + 300)
      } else {
        expect(box.y).toBeGreaterThan(info.y)
        const send = (await button(page, text.actions.submitInstant).boundingBox())!
        expect(send.y).toBeGreaterThan(box.y + box.height - 1)
      }
    }
    // Thu gọn được ở màn hẹp; tổng tiền, hiệu lực và ô đồng ý vẫn thấy.
    await page.setViewportSize({ width: 390, height: 844 })
    await summary.getByRole('button', { name: text.summary.collapse }).click()
    await expect(summary.getByRole('heading', { level: 3, name: / × 1$/ }).first()).toBeHidden()
    await expect(summary).toContainText(text.summary.total)
    await expect(summary.getByRole('checkbox')).toBeVisible()
    // Bàn phím: chọn ô đồng ý bằng phím cách.
    await summary.getByRole('checkbox').focus()
    await page.keyboard.press('Space')
    await expect(button(page, text.actions.submitInstant)).toBeEnabled()
  })
}

/** Cỡ chữ và giãn dòng đang hiển thị (px). */
const type = (locator: Locator) =>
  locator.evaluate((node) => {
    const style = getComputedStyle(node)
    return [parseFloat(style.fontSize), Math.round(parseFloat(style.lineHeight) * 10) / 10]
  })

for (const { step, nights } of [
  { step: 'thông tin khách', nights: 'bảng giá từng đêm' },
  { step: 'xem lại', nights: 'chi tiết giá' },
]) {
  test(`chữ của tóm tắt đặt phòng (${step}): cỡ theo quy định, ${nights} không tràn ở 320`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize(DESKTOP)
    await quoteAs(request, { deposit: true })
    if (step === 'xem lại') await toReviewPage(page)
    else await toGuestPage(page)
    const summary = page.getByRole('region', { name: checkout.summary.title })
    // Bước nhập thu gọn sẵn ở mobile: mở một lần, trạng thái giữ qua mọi khung.
    if (step === 'thông tin khách') {
      await page.setViewportSize(MOBILE)
      await summary.getByRole('button', { name: checkout.summary.expand }).click()
    }
    for (const width of [390, 320, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      expect(await type(summary.getByRole('heading', { level: 2 }))).toEqual([
        22,
        expect.any(Number),
      ])
      const room = summary.getByRole('heading', { level: 3, name: / × 1$/ }).first()
      expect((await type(room))[0]).toBe(18)
      await expect(room).toHaveCSS('font-weight', '600')
      expect(await type(summary.getByText(/^Tối đa/).first())).toEqual([15, 22.5])
      expect(await type(summary.getByRole('table').first().locator('td').first())).toEqual([16, 24])
      expect(await type(summary.locator('dl dd').first())).toEqual([16, 24])
      expect(await type(summary.getByText('Đặt cọc 50% bằng chuyển khoản.'))).toEqual([16, 24])
      expect(await type(summary.locator('p[lang], p.whitespace-pre-line').first())).toEqual([
        16, 24,
      ])
      // Tổng tiền giữ cỡ cũ.
      await expect(summary.locator('b.text-\\[22px\\]')).toHaveCSS('font-size', '22px')
      expect(await overflow(page), `cuộn ngang ở ${width}`).toBeLessThanOrEqual(0)
      // Không chữ nào trong tóm tắt vượt khỏi khối.
      const spill = await summary.evaluate((node) => {
        const edge = node.getBoundingClientRect().right + 0.5
        return [...node.querySelectorAll('*')]
          .filter((item) => item.getClientRects().length > 0 && !item.closest('.sr-only, caption'))
          .filter((item) => item.getBoundingClientRect().right > edge)
          .map((item) => item.textContent?.trim().slice(0, 40))
      })
      expect(spill, `tràn khối ở ${width}`).toEqual([])
    }
  })
}

for (const { locale, messages, prefix } of [
  { locale: 'vi', messages: vi, prefix: '' },
  { locale: 'en', messages: en, prefix: '/en' },
]) {
  for (const deposit of [false, true]) {
    test(`ô đồng ý ${deposit ? 'có' : 'không'} đặt cọc: dòng 24, ô cạnh dòng đầu, liên kết bấm đúng (${locale})`, async ({
      page,
      request,
    }) => {
      const text = messages.booking.checkout
      await page.setViewportSize(DESKTOP)
      if (deposit) await quoteAs(request, { deposit: true })
      await toReviewPage(page, messages, prefix)
      const label = page.locator('main label')
      for (const width of [1440, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 900 })
        await label.scrollIntoViewIfNeeded()
        const found = await label.evaluate((node) => {
          const box = node.querySelector('input')!.getBoundingClientRect()
          const span = node.querySelector('span')!
          const style = getComputedStyle(span)
          const frame = span.getBoundingClientRect()
          const links = [...span.querySelectorAll('a')].flatMap((link) =>
            [...link.getClientRects()].map((rect) => ({
              height: rect.height,
              // Gần mép trên và dưới của vùng bấm vẫn là chính liên kết đó.
              hit: [rect.top + 2, rect.bottom - 2].every((y) =>
                link.contains(document.elementFromPoint(rect.x + rect.width / 2, y)),
              ),
            })),
          )
          return {
            font: style.fontSize,
            line: style.lineHeight,
            lines: frame.height / 24,
            checkbox: [box.width, box.height],
            // Tâm ô so với tâm dòng chữ đầu.
            offset: box.y + box.height / 2 - (frame.y + 12),
            gap: frame.x - box.right,
            label: node.getBoundingClientRect().height,
            links,
          }
        })
        const at = `ở ${width}`
        expect([found.font, found.line], at).toEqual(['16px', '24px'])
        // Chiều cao đoạn là bội của 24: liên kết không đẩy dòng.
        expect(Math.abs(found.lines - Math.round(found.lines)), at).toBeLessThan(0.05)
        expect(found.checkbox, at).toEqual([20, 20])
        expect(Math.abs(found.offset), at).toBeLessThanOrEqual(1)
        expect(found.gap, at).toBeCloseTo(12, 0)
        expect(found.label, at).toBeGreaterThanOrEqual(44)
        expect(found.links.length, at).toBeGreaterThanOrEqual(3)
        for (const link of found.links) {
          expect(link.height, at).toBeGreaterThanOrEqual(23)
          expect(link.hit, at).toBe(true)
        }
        expect(await overflow(page), at).toBeLessThanOrEqual(0)
      }
      // Bàn phím: chọn ô bằng phím cách; ba liên kết nhận focus và mở bằng Enter.
      const accept = page.getByRole('checkbox')
      await accept.focus()
      await page.keyboard.press('Space')
      await expect(button(page, text.actions.submitInstant)).toBeEnabled()
      const links = label.getByRole('link')
      await expect(links).toHaveCount(3)
      for (const index of [0, 1, 2]) {
        await links.nth(index).focus()
        await expect(links.nth(index)).toBeFocused()
      }
      await links.nth(2).press('Enter')
      await expect(page).toHaveURL(`${E2E_ORIGIN}${prefix}/privacy`)
    })
  }
}

/** Phần tử nằm trọn trong khung nhìn và không bị gì che ở giữa. */
const onScreen = (locator: Locator) =>
  locator.evaluate((node) => {
    const box = node.getBoundingClientRect()
    const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
    return box.top >= 0 && box.bottom <= window.innerHeight && node.contains(hit)
  })

for (const height of [900, 560]) {
  test(`báo giá ở /rooms, cao ${height}: tổng tiền và nút tiếp tục luôn nhìn thấy`, async ({
    page,
    request,
    browserName,
  }) => {
    await page.setViewportSize({ width: 1440, height })
    const seen = watch(page)
    await quoteAs(request, { deposit: true })
    await open(page, `/rooms?${query}`)
    await askQuote(page)
    const go = panel(page).getByRole('link', { name: checkout.actions.start })
    const total = panel(page).locator('[data-quote-pinned] b')
    const details = panel(page).locator('[data-quote-details]')
    await expect(go).toBeVisible()
    // Mở hết giá từng đêm để khối dài nhất.
    for (const toggle of await details.getByRole('button', { expanded: false }).all()) {
      await toggle.click()
    }
    // Khối báo giá vừa ló vào màn hình, đã cuộn tới đỉnh khối, và cuộn sâu hơn.
    const top = (await panel(page).boundingBox())!.y + (await page.evaluate(() => window.scrollY))
    for (const scroll of [top - height + 260, top - 16, top + 150]) {
      await page.evaluate((to) => window.scrollTo(0, to), Math.max(0, scroll))
      await expect.poll(() => onScreen(go), { message: `nút ở ${scroll}` }).toBe(true)
      await expect.poll(() => onScreen(total), { message: `tổng ở ${scroll}` }).toBe(true)
    }
    // Chi tiết cuộn riêng khi dài hơn màn hình; nút phụ tới được.
    await page.evaluate((to) => window.scrollTo(0, to), top - 16)
    expect(await details.evaluate((node) => node.scrollHeight > node.clientHeight)).toBe(true)
    // Không thanh cuộn và không chừa chỗ cho nó, kể cả khi rê chuột; chỉ vùng này.
    await details.hover()
    await expect(details).toHaveCSS('overflow-y', 'auto')
    await expect(details).toHaveCSS('scrollbar-width', 'none')
    expect(await details.evaluate((node: HTMLElement) => node.offsetWidth - node.clientWidth)).toBe(
      0,
    )
    await expect(page.locator('html')).toHaveCSS('scrollbar-width', 'auto')
    const offset = () => details.evaluate((node) => node.scrollTop)
    // Chuột hoặc trackpad.
    await details.evaluate((node) => node.scrollTo(0, 0))
    await page.mouse.wheel(0, 200)
    await expect.poll(offset).toBeGreaterThan(0)
    // Bàn phím, từ một mục trong vùng.
    await details.evaluate((node) => node.scrollTo(0, 0))
    await details
      .getByRole('button')
      .first()
      .evaluate((node: HTMLElement) => node.focus({ preventScroll: true }))
    // `PageDown`: WebKit chạy không giao diện không cuộn vùng con bằng phím mũi tên, dù có thanh cuộn hay không.
    await page.keyboard.press('PageDown')
    await expect.poll(offset).toBeGreaterThan(0)
    const change = details.getByRole('button', { name: vi.booking.quote.change })
    await change.scrollIntoViewIfNeeded()
    await expect.poll(() => onScreen(change)).toBe(true)
    await expect.poll(() => onScreen(go)).toBe(true)
    // Bàn phím, khi khối mới ló vào màn hình: mục được focus không nằm khuất sau phần ghim.
    await page.evaluate((to) => window.scrollTo(0, to), Math.max(0, top - height + 260))
    await details.evaluate((node) => node.scrollTo(0, 0))
    await details
      .getByRole('link', { name: vi.booking.quote.cancellationLink })
      .evaluate((node: HTMLElement) => node.focus({ preventScroll: true }))
    // WebKit chỉ đưa phím Tab qua liên kết khi giữ thêm Alt (mặc định của Safari).
    const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'
    await page.keyboard.press(`Shift+${tab}`)
    await page.keyboard.press(tab)
    await page.keyboard.press(tab)
    await expect
      .poll(() => onScreen(details.getByRole('link', { name: vi.booking.quote.contact })))
      .toBe(true)
    expect(await overflow(page)).toBeLessThanOrEqual(0)
    expect(seen.errors).toEqual([])
  })
}
