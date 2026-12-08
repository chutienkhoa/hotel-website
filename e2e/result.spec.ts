import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import en from '../messages/en.json'
import vi from '../messages/vi.json'
import { E2E_ORIGIN, MOCK_PMS_ORIGIN, SECRET_SENTINEL } from './support/env'
import { enqueue, resetMock, useDemoData as showDemoData } from './support/mock-control'
import { fixture } from './support/pms-contract'
import { expectBankLogo } from './support/bank-logo'
import { decodeDownloadedQr } from './support/qr-decode'
import type { MockRequest } from './support/mock-pms/server.mjs'
import { stubTurnstile, TURNSTILE_SCRIPT_URL } from './support/turnstile'

// Gửi đặt phòng, kết quả và khôi phục (FE-07 M4, M5: S4, S5, S6, S8, S9, S10, S11; TP7-22…25) trên bản build
// production, PMS là mock. Kết quả của mock KHÔNG chứng minh hành vi ghi của PMS thật.
const DESKTOP = { width: 1440, height: 900 }

const DAY = 86_400_000
const start = Date.parse(new Date().toISOString().slice(0, 10)) + 31 * DAY
const day = (offset: number) => new Date(start + offset * DAY).toISOString().slice(0, 10)
const query = `checkIn=${day(0)}&checkOut=${day(2)}&adults=2&children=0&room=double-room:1&room=family-room:1`
const checkout = vi.booking.checkout
const guest = {
  fullName: 'Kiểm Thử Khách',
  email: 'e2e.guest@example.com',
  phone: '090 123 4567',
}
/** Mã đặt phòng của fixture canonical. */
const REFERENCE = '7K3M9Q2XDA'

let network = 0
let sentAt = 0

/**
 * Website nhận tối đa 15 lượt gửi mỗi phút cho cả server (ADR 032) và cả tệp này dùng chung một server: các lượt gửi
 * cách nhau như thao tác thật. 60 000 / 15 = 4 000 ms là mức tối thiểu để không vượt; khoảng cách 4 100 ms trước đây gần
 * như không có biên (độ trễ từng lần bấm làm 16 lượt rơi vào cùng một cửa sổ, kết quả là `429` "Bạn đã thao tác quá
 * nhiều" lúc có lúc không), nên cộng 15% biên an toàn.
 */
const SUBMIT_SPACING_MS = Math.ceil((60_000 / 15) * 1.15)
async function pace() {
  const wait = sentAt + SUBMIT_SPACING_MS - Date.now()
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait))
  sentAt = Date.now()
}

/** Nút trong nội dung trang: ở tiếng Việt, nút gửi và nút đặt phòng của header cùng tên. */
const action = (page: Page, name: string) =>
  page.locator('main').getByRole('button', { name, exact: true })

async function send(page: Page, name: string) {
  await pace()
  await action(page, name).click()
}

test.beforeEach(async ({ request, page }) => {
  await stubTurnstile(page.context())
  await resetMock(request)
  await showDemoData(request, { bookingOpen: true })
  // Mỗi ca một địa chỉ khách riêng để giới hạn của website không dồn giữa các ca.
  network += 1
  await page.context().setExtraHTTPHeaders({
    'x-client-ip': `10.${(process.pid % 200) + 1}.${Math.floor(network / 250) + 40}.${(network % 250) + 1}`,
  })
})

test.afterEach(async ({ request }) => {
  await resetMock(request)
})

const requests = async (request: APIRequestContext): Promise<MockRequest[]> =>
  (await request.get(`${MOCK_PMS_ORIGIN}/__mock/requests`)).json()

const calls = async (request: APIRequestContext, operation: string) =>
  (await requests(request)).filter((item) => item.operation === operation)

const count = async (request: APIRequestContext, operation: string) =>
  (await calls(request, operation)).length

const keys = async (request: APIRequestContext) =>
  (await calls(request, 'submitBooking')).map((item) => item.headers['idempotency-key'])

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
    api: [] as string[],
  }
  page.on('request', (item) => {
    const headers = item.headers()
    seen.urls.push(item.url())
    if (item.url().includes('/api/booking/')) seen.api.push(new URL(item.url()).pathname)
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
const main = (page: Page) => page.locator('main')
const field = (page: Page, label: string) => page.getByLabel(new RegExp(`^${label}`))
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const heading = (page: Page, name: string) => page.getByRole('heading', { name, exact: true })
const headerBook = (page: Page, name: string) =>
  page.getByRole('banner').getByRole('button', { name, exact: true })
const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)

/**
 * Lượt báo giá KẾ TIẾP của mock trả theo chế độ, cọc hay giá cần thử, trên giá trình diễn của tiêu chí tệp này.
 * Xóa danh sách request đã ghi và mọi kịch bản đang chờ.
 */
async function quoteAs(request: APIRequestContext, change: { mode?: 'REQUEST'; extra?: number }) {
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
  const base: { quote: { total: string; bookingMode: string } } = await asked.json()
  await forget(request)
  if (change.mode) base.quote.bookingMode = change.mode
  if (change.extra) base.quote.total = String(Number(base.quote.total) + change.extra)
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

/** Kết quả tìm → báo giá → thông tin khách → xem lại, đã đồng ý. */
async function toConsented(page: Page, messages: typeof vi = vi, prefix = '') {
  const text = messages.booking.checkout
  await open(page, `${prefix}/rooms?${query}`)
  await panel(page).getByRole('button', { name: messages.booking.selection.submit }).click()
  await panel(page).getByRole('link', { name: text.actions.start }).click()
  await expect(page).toHaveURL(`${E2E_ORIGIN}${prefix}/booking?${query}`)
  await field(page, text.guest.fullName).fill(guest.fullName)
  await field(page, text.guest.email).fill(guest.email)
  await field(page, text.guest.phone).fill(guest.phone)
  await button(page, text.actions.continue).click()
  await expect(page.getByRole('heading', { level: 1, name: text.pageTitle.review })).toBeVisible()
  await page.getByRole('checkbox').check()
}

async function noGuestDataStored(page: Page) {
  const stored = await page.evaluate(() =>
    JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie]),
  )
  expect(stored).not.toContain('e2e.guest')
  const cookies = await page.context().cookies()
  expect(cookies.every((cookie) => cookie.httpOnly && cookie.name === 'hb_attempt')).toBe(true)
}

for (const { locale, messages, prefix } of [
  { locale: 'vi', messages: vi, prefix: '' },
  { locale: 'en', messages: en, prefix: '/en' },
]) {
  const text = messages.booking.checkout

  test(`Instant không cọc: đang gửi, kết quả của PMS, tải lại và Back không gửi lại (${locale})`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize(DESKTOP)
    const seen = watch(page)
    await toConsented(page, messages, prefix)
    await forget(request)
    await enqueue(request, 'submitBooking', { kind: 'delay', ms: 4000 }, 1)
    seen.documents.length = 0
    await send(page, text.actions.submitInstant)

    // S4: đang gửi; không còn biểu mẫu hay nút gửi; header không mời đặt phòng mới (G5-Q12).
    await expect(heading(page, text.processing.sendingTitle)).toBeVisible()
    await expect(page).toHaveURL(`${E2E_ORIGIN}${prefix}/booking/result`)
    await expect(action(page, text.actions.submitInstant)).toHaveCount(0)
    await expect(main(page).getByRole('checkbox')).toHaveCount(0)
    await expect(headerBook(page, messages.shell.cta.book)).toBeDisabled()

    // S5-A: chỉ nói đã xác nhận khi PMS trả CONFIRMED.
    await expect(heading(page, text.result.confirmedTitle)).toBeVisible()
    await expect(main(page)).toContainText(REFERENCE)
    await expect(main(page)).toContainText(text.result.statusConfirmed)
    await expect(main(page)).toContainText(text.result.deposit.none)
    // Mockup v02: một summary card, không card kỳ nghỉ; liên kết thường sang Quản lý đặt phòng.
    await expect(main(page).locator('dl')).toHaveCount(1)
    await expect(main(page).getByRole('heading', { name: / × 1$/ })).toHaveCount(0)
    await expect(
      main(page).getByRole('link', { name: text.actions.manageBooking }),
    ).toHaveAttribute('href', `${prefix}/manage-booking`)
    await expect(main(page)).not.toContainText(text.result.deposit.accountNumber)
    await expect(main(page)).not.toContainText(guest.email)
    await expect(
      page.getByRole('banner').getByRole('link', { name: messages.shell.cta.book, exact: true }),
    ).toBeVisible()
    expect(await count(request, 'submitBooking')).toBe(1)
    expect((await requests(request)).map((item) => item.operation)).toEqual(['submitBooking'])
    expect(seen.documents).toEqual([])
    await noGuestDataStored(page)

    // Back: hiện lại kết quả, không có gì để gửi.
    await page.goBack()
    await expect(heading(page, text.result.confirmedTitle)).toBeVisible()
    await expect(action(page, text.actions.submitInstant)).toHaveCount(0)

    // Tải lại: server đọc trạng thái hiện tại bằng cookie.
    await page.reload()
    await expect(heading(page, text.result.confirmedTitle)).toBeVisible()
    await expect(main(page)).toContainText(REFERENCE)
    await expect(main(page).getByRole('heading', { name: / × 1$/ })).toHaveCount(0)
    expect(await count(request, 'submitBooking')).toBe(1)
    expect(await count(request, 'getBookingStatus')).toBe(1)
    expect(await count(request, 'reconcileBooking')).toBe(0)

    // Sang Quản lý đặt phòng: chuyển trang phía trình duyệt, không mang mã theo; Back hiện lại kết quả.
    seen.documents.length = 0
    await main(page).getByRole('link', { name: text.actions.manageBooking }).click()
    await expect(page).toHaveURL(`${E2E_ORIGIN}${prefix}/manage-booking`)
    await expect(button(page, messages.manageBooking.lookup.submit)).toBeVisible()
    await expect(field(page, messages.manageBooking.lookup.reference)).toHaveValue('')
    await page.goBack()
    await expect(heading(page, text.result.confirmedTitle)).toBeVisible()
    expect(seen.documents).toEqual([])
    expect(await count(request, 'submitBooking')).toBe(1)
    expect(seen.urls.join('\n')).not.toContain('e2e.guest')
    expect(seen.prefetches).toEqual([])
    expect(seen.errors).toEqual([])
  })

  test(`Instant có cọc: tài khoản, nội dung chuyển khoản, hạn theo giờ khách sạn, sao chép (${locale})`, async ({
    page,
    request,
    browserName,
  }) => {
    await page.setViewportSize(DESKTOP)
    const seen = watch(page)
    if (browserName === 'chromium') {
      await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
    }
    await toConsented(page, messages, prefix)
    await enqueue(
      request,
      'submitBooking',
      { kind: 'fixture', fixture: 'booking-submit.confirmed.deposit-awaiting' },
      1,
    )
    await send(page, text.actions.submitInstant)
    await expect(heading(page, text.result.confirmedTitle)).toBeVisible()
    await expect(main(page)).toContainText(text.result.statusAwaitingDeposit)
    for (const value of [
      '0123456789',
      'Ngân hàng Ví dụ',
      'Khách sạn Ví dụ',
      'Chi nhánh Nha Trang',
      '7K3M9Q2XDA4B',
      'Asia/Ho_Chi_Minh (GMT+7)',
      '16:30',
      '17:00',
      locale === 'vi' ? '990.000' : '990,000',
    ]) {
      await expect(main(page)).toContainText(value)
    }
    await expect(main(page)).toContainText(text.result.deposit.autoCancel)
    const copy = button(
      page,
      text.actions.copy.replace('{label}', text.result.deposit.transferReference),
    )
    await copy.click()
    if (browserName === 'chromium') {
      await expect(main(page)).toContainText(text.actions.copied)
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('7K3M9Q2XDA4B')
    }
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      expect(await overflow(page), `cuộn ngang ở ${width}`).toBeLessThanOrEqual(0)
    }
    expect(seen.errors).toEqual([])
  })

  test(`yêu cầu đặt phòng: đã tiếp nhận, chưa xác nhận, không chuyển khoản, không hạn (${locale})`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize(DESKTOP)
    const seen = watch(page)
    await quoteAs(request, { mode: 'REQUEST' })
    await open(page, `${prefix}/rooms?${query}`)
    await panel(page).getByRole('button', { name: messages.booking.selection.submit }).click()
    await panel(page).getByRole('link', { name: text.actions.start }).click()
    await field(page, text.guest.fullName).fill(guest.fullName)
    await field(page, text.guest.email).fill(guest.email)
    await field(page, text.guest.phone).fill(guest.phone)
    await button(page, text.actions.continue).click()
    await page.getByRole('checkbox').check()
    await enqueue(request, 'submitBooking', { kind: 'delay', ms: 3000 }, 1)
    await send(page, text.actions.submitRequest)
    await expect(heading(page, text.processing.sendingRequestTitle)).toBeVisible()
    await expect(heading(page, text.result.requestTitle)).toBeVisible()
    await expect(main(page)).toContainText(text.result.requestBadge)
    await expect(main(page)).toContainText(text.result.requestNotice)
    await expect(main(page)).toContainText(REFERENCE)
    await expect(main(page)).not.toContainText(text.result.statusConfirmed)
    await expect(main(page)).not.toContainText(text.result.deposit.title)
    await expect(main(page)).not.toContainText('2026')
    expect(await count(request, 'submitBooking')).toBe(1)
    for (const width of [320, 390, 768]) {
      await page.setViewportSize({ width, height: 900 })
      expect(await overflow(page), `cuộn ngang ở ${width}`).toBeLessThanOrEqual(0)
    }
    expect(seen.errors).toEqual([])
  })
}

test('cọc quá hạn còn gia hạn và cọc chưa rõ không bao giờ thành "không cần cọc"', async ({
  page,
  request,
}) => {
  await page.setViewportSize(DESKTOP)
  await toConsented(page)
  await enqueue(
    request,
    'submitBooking',
    { kind: 'fixture', fixture: 'booking-submit.confirmed.deposit-grace' },
    1,
  )
  await send(page, checkout.actions.submitInstant)
  await expect(main(page)).toContainText(checkout.result.statusDepositOverdue)
  await expect(main(page)).toContainText('4TQ8W2N6B1CZ')

  // Đặt thêm một lượt nữa trên cùng trình duyệt: phải chủ động xác nhận.
  await page.getByRole('link', { name: checkout.actions.viewRooms }).click()
  await expect(page).toHaveURL(`${E2E_ORIGIN}/rooms`)
  await toConsented(page)
  await enqueue(
    request,
    'submitBooking',
    { kind: 'fixture', fixture: 'booking-submit.confirmed' },
    1,
  )
  await send(page, checkout.actions.submitInstant)
  await expect(main(page)).toContainText(checkout.notices.previousBooked)
  await expect(action(page, checkout.actions.submitInstant)).toBeDisabled()
  expect(await count(request, 'submitBooking')).toBe(1)
  await button(page, checkout.actions.bookAnother).click()
  await send(page, checkout.actions.submitInstant)
  await expect(main(page)).toContainText(checkout.result.deposit.unknown)
  await expect(main(page)).not.toContainText(checkout.result.deposit.none)
  expect(await count(request, 'submitBooking')).toBe(2)
})

test('bấm đúp và tab thứ hai mở trang kết quả: một lần gửi, cùng một đặt phòng', async ({
  page,
  request,
}) => {
  await page.setViewportSize(DESKTOP)
  const seen = watch(page)
  await toConsented(page)
  await forget(request)
  await enqueue(request, 'submitBooking', { kind: 'delay', ms: 4000 }, 1)
  await pace()
  await action(page, checkout.actions.submitInstant).dblclick()
  await expect(heading(page, checkout.processing.sendingTitle)).toBeVisible()
  const second = await page.context().newPage()
  await second.goto('/booking/result')
  await expect(heading(page, checkout.result.confirmedTitle)).toBeVisible()
  await expect(heading(second, checkout.result.confirmedTitle)).toBeVisible()
  await expect(main(second)).toContainText(REFERENCE)
  expect(await count(request, 'submitBooking')).toBe(1)
  expect(seen.api.filter((path) => path.endsWith('/submit'))).toHaveLength(1)
  expect(seen.errors).toEqual([])
})

test('PMS đã tạo đặt phòng nhưng mất phản hồi: đối soát cùng khóa tìm lại, không gửi lại', async ({
  page,
  request,
}) => {
  await page.setViewportSize(DESKTOP)
  const seen = watch(page)
  await toConsented(page)
  await forget(request)
  await enqueue(request, 'submitBooking', { kind: 'lost-response' }, 1)
  await send(page, checkout.actions.submitInstant)
  await expect(heading(page, checkout.result.confirmedTitle)).toBeVisible({ timeout: 15_000 })
  await expect(main(page)).toContainText(REFERENCE)
  expect(await count(request, 'submitBooking')).toBe(1)
  const [asked] = await calls(request, 'reconcileBooking')
  expect(new URL(asked!.url, MOCK_PMS_ORIGIN).searchParams.get('idempotencyKey')).toBe(
    (await keys(request))[0],
  )
  expect(seen.errors).toEqual([])
})

test('mất đường tới website sau khi gửi: chưa rõ, rồi kiểm tra ra kết quả', async ({
  page,
  request,
}) => {
  await page.setViewportSize(DESKTOP)
  await toConsented(page)
  await forget(request)
  // Website nhận và xử lý, trình duyệt không nhận được câu trả lời.
  await page.route('**/api/booking/submit', async (route) => {
    await route.fetch()
    await route.abort()
  })
  await send(page, checkout.actions.submitInstant)
  await expect(heading(page, checkout.result.confirmedTitle)).toBeVisible({ timeout: 15_000 })
  expect(await count(request, 'submitBooking')).toBe(1)
})

for (const { locale, messages, prefix } of [
  { locale: 'vi', messages: vi, prefix: '' },
  { locale: 'en', messages: en, prefix: '/en' },
]) {
  const text = messages.booking.checkout
  test(`chưa rõ kết quả, tải lại: không đặt mới, không dữ liệu cũ, kiểm tra lại tới khi có (${locale})`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize(DESKTOP)
    const seen = watch(page)
    await toConsented(page, messages, prefix)
    await forget(request)
    await enqueue(request, 'submitBooking', { kind: 'lost-response' }, 1)
    await enqueue(
      request,
      'reconcileBooking',
      { kind: 'fixture', fixture: 'reconcile.processing' },
      40,
    )
    await send(page, text.actions.submitInstant)

    // S10 khi trang còn nội dung: giá ghi rõ là của báo giá trước đó.
    await expect(heading(page, text.recovery.title)).toBeVisible()
    await expect(main(page)).toContainText(text.recovery.doNotRebookTitle)
    await expect(main(page)).toContainText(text.summary.previousTotal)
    await expect(main(page)).not.toContainText(REFERENCE)
    await expect(button(page, text.actions.check)).toBeVisible()
    await expect(
      main(page).getByRole('link', { name: text.actions.contact, exact: true }),
    ).toBeVisible()
    await expect(button(page, text.actions.resend)).toHaveCount(0)
    await expect(headerBook(page, messages.shell.cta.book)).toBeDisabled()

    await page.reload()
    await expect(heading(page, text.recovery.title)).toBeVisible()
    await expect(headerBook(page, messages.shell.cta.book)).toBeDisabled()
    await expect(main(page)).not.toContainText(text.summary.previousTotal)
    await expect(main(page)).not.toContainText(guest.fullName)

    for (const width of [320, 390, 768]) {
      await page.setViewportSize({ width, height: 900 })
      expect(await overflow(page), `cuộn ngang ở ${width}`).toBeLessThanOrEqual(0)
    }
    // Menu di động: nút đặt phòng cũng bị khóa.
    await page.setViewportSize({ width: 390, height: 844 })
    await button(page, messages.shell.menu.open).click()
    const menu = page.locator('dialog[open]')
    await expect(
      menu.getByRole('button', { name: messages.shell.cta.book, exact: true }),
    ).toBeDisabled()
    await menu.getByRole('button', { name: messages.shell.menu.close }).click()
    await page.setViewportSize(DESKTOP)

    // Rời trang rồi vào lại luồng đặt phòng trong cùng phiên: vẫn là màn chưa rõ.
    await page
      .getByRole('banner')
      .getByRole('link', { name: messages.shell.nav.rooms, exact: true })
      .click()
    await expect(page).toHaveURL(`${E2E_ORIGIN}${prefix}/rooms`)
    await expect(headerBook(page, messages.shell.cta.book)).toBeDisabled()
    await page.goBack()
    await expect(heading(page, text.recovery.title)).toBeVisible()
    expect(await count(request, 'submitBooking')).toBe(1)

    // PMS trả lời được: một lần bấm kiểm tra ra kết quả.
    await request.post(`${MOCK_PMS_ORIGIN}/__mock/scenarios/clear`)
    await button(page, text.actions.check).click()
    await expect(heading(page, text.result.confirmedTitle)).toBeVisible()
    await expect(main(page)).toContainText(REFERENCE)
    expect(await count(request, 'submitBooking')).toBe(1)
    expect(new Set(await keys(request)).size).toBe(1)
    expect(seen.errors).toEqual([])
  })
}

test('PMS chưa ghi nhận: gửi lại đúng nội dung, cùng khóa, một đặt phòng', async ({
  page,
  request,
}) => {
  await page.setViewportSize(DESKTOP)
  await toConsented(page)
  await forget(request)
  await enqueue(request, 'submitBooking', { kind: 'disconnect' }, 1)
  await send(page, checkout.actions.submitInstant)
  await expect(button(page, checkout.actions.resend)).toBeVisible()
  await expect(main(page)).toContainText(checkout.recovery.reasons.retryable)
  expect(await count(request, 'submitBooking')).toBe(1)
  await send(page, checkout.actions.resend)
  await expect(heading(page, checkout.result.confirmedTitle)).toBeVisible()
  const sent = await calls(request, 'submitBooking')
  expect(sent).toHaveLength(2)
  expect(sent[1]!.body).toBe(sent[0]!.body)
  expect(new Set(await keys(request)).size).toBe(1)
})

for (const { locale, messages, prefix } of [
  { locale: 'vi', messages: vi, prefix: '' },
  { locale: 'en', messages: en, prefix: '/en' },
]) {
  const text = messages.booking.checkout
  test(`giá đã đổi: không tự lấy báo giá, so cũ và mới, đồng ý lại rồi mới gửi (${locale})`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize(DESKTOP)
    const seen = watch(page)
    await toConsented(page, messages, prefix)
    await forget(request)
    await enqueue(request, 'submitBooking', { kind: 'fixture', fixture: 'error.price-changed' }, 1)
    await send(page, text.actions.submitInstant)

    await expect(heading(page, text.changes.titlePrice)).toBeVisible()
    await expect(main(page)).toContainText(text.refused.nothingBooked)
    await expect(main(page)).toContainText(locale === 'vi' ? '3.400.000' : '₫3,400,000')
    await expect(main(page)).toContainText(guest.fullName)
    await expect(page).toHaveURL(`${E2E_ORIGIN}${prefix}/booking/review?${query}`)
    await expect(main(page).getByRole('checkbox')).toHaveCount(0)
    await expect(main(page)).not.toContainText(/huỷ đặt phòng|Hủy đặt phòng|Cancel booking/)
    expect(await count(request, 'createQuote')).toBe(0)

    await quoteAs(request, { extra: 100_000 })
    await button(page, text.actions.newTerms).click()
    const comparison = page.getByRole('region', { name: text.changes.compareTitle })
    await expect(comparison).toContainText(text.changes.previous)
    await expect(comparison).toContainText(text.changes.current)
    await expect(page.getByRole('checkbox')).not.toBeChecked()
    await expect(action(page, text.actions.submitInstant)).toBeDisabled()
    expect(await count(request, 'submitBooking')).toBe(0)
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      expect(await overflow(page), `cuộn ngang ở ${width}`).toBeLessThanOrEqual(0)
    }
    await page.getByRole('checkbox').check()
    await send(page, text.actions.submitInstant)
    await expect(heading(page, text.result.confirmedTitle)).toBeVisible()
    expect(await count(request, 'submitBooking')).toBe(1)
    expect(seen.errors).toEqual([])
  })

  test(`không đặt được: đúng một nguyên nhân, về chọn phòng, không chỉnh sửa (${locale})`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize(DESKTOP)
    const seen = watch(page)
    await toConsented(page, messages, prefix)
    await enqueue(request, 'submitBooking', { kind: 'fixture', fixture: 'error.sold-out' }, 1)
    await send(page, text.actions.submitInstant)
    await expect(heading(page, text.unavailable.titleSoldOut)).toBeVisible()
    await expect(main(page)).toContainText(text.refused.soldOut)
    await expect(main(page)).not.toContainText(text.refused.capacity)
    await expect(main(page)).not.toContainText(text.refused.notPublished)
    await expect(main(page)).toContainText(guest.fullName)
    await expect(page.getByRole('link', { name: text.actions.backToEdit })).toHaveCount(0)
    await expect(
      page.getByRole('link', { name: `${text.actions.edit}: ${text.guest.title}` }),
    ).toHaveCount(0)
    await expect(
      page.getByRole('banner').getByRole('link', { name: messages.shell.cta.book, exact: true }),
    ).toBeVisible()
    for (const width of [320, 390, 768]) {
      await page.setViewportSize({ width, height: 900 })
      expect(await overflow(page), `cuộn ngang ở ${width}`).toBeLessThanOrEqual(0)
    }
    await page.setViewportSize(DESKTOP)
    await main(page).getByRole('link', { name: text.actions.backToRooms }).click()
    await expect(page).toHaveURL(`${E2E_ORIGIN}${prefix}/rooms?${query}`)
    expect(await count(request, 'submitBooking')).toBe(1)
    expect(seen.errors).toEqual([])
  })
}

test('quy tắc lưu trú: nêu giới hạn PMS trả', async ({ page, request }) => {
  await page.setViewportSize(DESKTOP)
  await toConsented(page)
  await enqueue(
    request,
    'submitBooking',
    { kind: 'fixture', fixture: 'error.stay-rule-violation' },
    1,
  )
  await send(page, checkout.actions.submitInstant)
  await expect(heading(page, checkout.unavailable.titleStayRule)).toBeVisible()
  await expect(main(page)).toContainText('2 đêm')
})

test('báo giá hết hạn khi gửi: về xem lại sau khi khách lấy báo giá mới', async ({
  page,
  request,
}) => {
  await page.setViewportSize(DESKTOP)
  await toConsented(page)
  await forget(request)
  await enqueue(request, 'submitBooking', { kind: 'fixture', fixture: 'error.quote-expired' }, 1)
  await send(page, checkout.actions.submitInstant)
  await expect(heading(page, checkout.expired.title)).toBeVisible()
  expect(await count(request, 'createQuote')).toBe(0)
  await button(page, checkout.actions.newQuote).click()
  await expect(page.getByRole('checkbox')).not.toBeChecked()
  await expect(page.locator('main')).toContainText(guest.fullName)
  expect(await count(request, 'submitBooking')).toBe(1)
})

test('quá giới hạn, gián đoạn, đóng đặt phòng: không tự gửi lại', async ({ page, request }) => {
  await page.setViewportSize(DESKTOP)
  await toConsented(page)
  await forget(request)
  await enqueue(request, 'submitBooking', { kind: 'fixture', fixture: 'error.rate-limited' }, 1)
  const submit = action(page, checkout.actions.submitInstant)
  await send(page, checkout.actions.submitInstant)
  await expect(heading(page, checkout.states.limited.title)).toBeVisible()
  await expect(submit).toBeDisabled()
  expect(await count(request, 'submitBooking')).toBe(1)
  // Hết thời gian đếm (mock yêu cầu 2 giây) mới được bấm; không có lượt gửi nào tự phát.
  await expect(submit).toBeEnabled({ timeout: 10_000 })
  expect(await count(request, 'submitBooking')).toBe(1)

  // Website không trả lời được cửa mở lần đặt: chưa gửi gì.
  await page.route('**/api/booking/attempt', (route) => route.abort())
  await submit.click()
  await expect(heading(page, checkout.states.outage.title)).toBeVisible()
  expect(await count(request, 'submitBooking')).toBe(1)
  await page.unroute('**/api/booking/attempt')

  await enqueue(
    request,
    'submitBooking',
    { kind: 'fixture', fixture: 'error.booking-unavailable' },
    1,
  )
  await send(page, checkout.actions.retry)
  await expect(heading(page, checkout.states.closed.title)).toBeVisible()
  await expect(main(page)).not.toContainText(REFERENCE)
  expect(await count(request, 'submitBooking')).toBe(2)
})

for (const { locale, messages, prefix } of [
  { locale: 'vi', messages: vi, prefix: '' },
  { locale: 'en', messages: en, prefix: '/en' },
]) {
  const text = messages.booking.checkout
  test(`vào thẳng trang kết quả: không có gì để hiển thị, noindex (${locale})`, async ({
    page,
    request,
  }) => {
    const seen = watch(page)
    const response = await page.goto(`${prefix}/booking/result?reference=${REFERENCE}&status=ok`)
    expect(response!.status()).toBe(200)
    await expect(heading(page, text.states.noResult.title)).toBeVisible()
    await expect(main(page)).not.toContainText(REFERENCE)
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute('content', /noindex/)
    expect(await count(request, 'submitBooking')).toBe(0)
    expect(await count(request, 'reconcileBooking')).toBe(0)
    expect(seen.errors).toEqual([])
  })
}

// PMS-WEB-03 M5B: mã QR VietQR. Phản hồi gửi đặt phòng không có mã; mã đến từ MỘT lần hỏi trạng thái hiện tại. Mọi
// chuỗi QR ở đây là dữ liệu tổng hợp không thanh toán được; giải mã bằng `jsqr` không chứng minh ứng dụng ngân hàng
// chấp nhận.
test.describe('mã QR VietQR (PMS-WEB-03)', () => {
  const FIXTURE_PAYLOAD: string = fixture('booking-status.confirmed.deposit-awaiting-qr').booking
    .deposit.instruction.qr.payload
  const PARTIAL_PAYLOAD = '000201010212SYNTHETIC-PARTIAL-NON-PAYABLE6304ABCD'
  const qrText = { vi: vi.payment.vietQr, en: en.payment.vietQr }
  const imageLabel = (amount: string, locale: 'vi' | 'en' = 'vi') =>
    new RegExp(qrText[locale].imageLabel.replace('{amount}', amount.replace(/\./g, '\\.')))
  const qrSvg = (page: Page) => page.locator('main svg[width="232"]')

  /** Vị trí các tiêu đề cột của thẻ cọc: cùng hàng thì cùng `top`, cùng cột thì cùng `left`. */
  const columnHeadings = (page: Page, title = checkout.result.deposit.title) =>
    page
      .locator('main section', { has: page.getByRole('heading', { name: title }) })
      .last()
      .locator('h3')
      .evaluateAll((nodes) =>
        nodes.map((node) => {
          const box = node.getBoundingClientRect()
          return { top: Math.round(box.top), left: Math.round(box.left) }
        }),
      )

  /** Trạng thái hiện tại sau khi PMS ghi một khoản một phần: còn thiếu 300.000, cùng mã chuyển khoản. */
  const partialStatus = (outstanding = '300000', received = '690000') => {
    const body = fixture('booking-status.confirmed.deposit-awaiting-qr')
    body.booking.deposit.received = received
    body.booking.deposit.outstanding = outstanding
    body.booking.deposit.instruction.qr.payload = PARTIAL_PAYLOAD
    return {
      kind: 'raw' as const,
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }
  }

  async function bookWithDeposit(
    page: Page,
    request: APIRequestContext,
    prefix = '',
    messages = vi,
  ) {
    await toConsented(page, messages, prefix)
    await enqueue(
      request,
      'submitBooking',
      { kind: 'fixture', fixture: 'booking-submit.confirmed.deposit-awaiting' },
      1,
    )
  }

  /** `bank`: tên ngân hàng của nguồn đang hiện (kết quả vừa gửi và trạng thái hiện tại dùng hai fixture khác nhau). */
  const manualTransfer = async (page: Page, bank = 'Ngân hàng Ví dụ') => {
    for (const value of ['0123456789', bank, '7K3M9Q2XDA4B']) {
      await expect(main(page)).toContainText(value)
    }
  }

  test('PMS bật mã: gửi đặt phòng → một lần hỏi trạng thái → mã; một phần, đủ cọc, lỗi đọc', async ({
    page,
    request,
    context,
  }) => {
    // Nhiều bước đọc lại trạng thái, lưu ảnh và giải mã: dài hơn mức 30 giây mặc định, nhất là trên WebKit.
    test.setTimeout(90_000)
    await page.setViewportSize(DESKTOP)
    const seen = watch(page)
    await bookWithDeposit(page, request)
    await current(request, 'confirmed.deposit-awaiting-qr')
    await send(page, checkout.actions.submitInstant)
    await expect(heading(page, checkout.result.confirmedTitle)).toBeVisible()

    // Một lần gửi, một lần hỏi trạng thái; không hỏi lại.
    await expect(page.getByRole('img', { name: imageLabel('990.000') })).toBeVisible()
    await expect(qrSvg(page)).toHaveCount(1)
    await manualTransfer(page, 'Vietcombank')
    // Bố cục ba cột (PO chọn 2026-12-03): chi tiết, chuyển khoản, VietQR cùng một hàng, tiêu đề cùng mép trên.
    const columns = await columnHeadings(page)
    expect(columns).toHaveLength(3)
    expect(new Set(columns.map((item) => item.top)).size).toBe(1)
    expect(new Set(columns.map((item) => item.left)).size).toBe(3)
    await expect(
      button(
        page,
        checkout.actions.copy.replace('{label}', checkout.result.deposit.transferReference),
      ),
    ).toBeVisible()
    expect(await count(request, 'submitBooking')).toBe(1)
    expect(await count(request, 'getBookingStatus')).toBe(1)
    await page.waitForTimeout(3_000)
    expect(await count(request, 'getBookingStatus')).toBe(1)

    // Lưu ảnh: PNG giải ra đúng chuỗi PMS cấp.
    const [first] = await Promise.all([
      page.waitForEvent('download'),
      button(page, qrText.vi.save).click(),
    ])
    expect(first.suggestedFilename()).toBe('vietqr.png')
    expect(await decodeDownloadedQr(context, first)).toBe(FIXTURE_PAYLOAD)
    await expect(main(page)).toContainText(qrText.vi.saved)

    // Một phần đã ghi: tải lại đọc trạng thái mới; mã đổi theo số còn thiếu, mã chuyển khoản không đổi.
    await enqueue(request, 'getBookingStatus', partialStatus(), 1)
    await page.reload()
    await expect(page.getByRole('img', { name: imageLabel('300.000') })).toBeVisible()
    await expect(main(page)).toContainText('7K3M9Q2XDA4B')
    const [second] = await Promise.all([
      page.waitForEvent('download'),
      button(page, qrText.vi.save).click(),
    ])
    expect(await decodeDownloadedQr(context, second)).toBe(PARTIAL_PAYLOAD)

    // Đủ cọc: mã biến mất, không còn hướng dẫn chuyển khoản.
    await current(request, 'confirmed.deposit-paid')
    await page.reload()
    await expect(main(page)).toContainText(vi.manageBooking.deposit.paid.title)
    await expect(qrSvg(page)).toHaveCount(0)
    await expect(main(page)).not.toContainText(checkout.result.deposit.transferTitle)

    // Không đọc được: chưa xác minh, không có mã.
    await enqueue(
      request,
      'getBookingStatus',
      { kind: 'fixture', fixture: 'error.internal-error' },
      1,
    )
    await page.reload()
    await expect(heading(page, checkout.result.unverified.title)).toBeVisible()
    await expect(qrSvg(page)).toHaveCount(0)

    expect(await count(request, 'submitBooking')).toBe(1)
    expect(await count(request, 'reconcileBooking')).toBe(0)
    // Mã không ra URL hay bộ nhớ trình duyệt; ngoài website và mock chỉ có `api.js` của Turnstile (FE-09 M4).
    expect(seen.urls.join('\n')).not.toContain(FIXTURE_PAYLOAD)
    expect(
      seen.urls.every(
        (url) =>
          url === TURNSTILE_SCRIPT_URL ||
          url.startsWith(E2E_ORIGIN) ||
          url.startsWith('data:') ||
          url.startsWith('blob:'),
      ),
    ).toBe(true)
    expect(
      await page.evaluate(() =>
        JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie]),
      ),
    ).not.toContain('SYNTHETIC')
    expect(seen.errors).toEqual([])
  })

  test('PMS tắt cờ hoặc chưa nâng cấp (trạng thái không có `qr`): không mã, chuyển khoản bằng chữ như cũ', async ({
    page,
    request,
  }) => {
    await page.setViewportSize(DESKTOP)
    const seen = watch(page)
    await bookWithDeposit(page, request)
    await send(page, checkout.actions.submitInstant)
    await expect(heading(page, checkout.result.confirmedTitle)).toBeVisible()
    await manualTransfer(page)
    await expect(qrSvg(page)).toHaveCount(0)
    await expect(button(page, qrText.vi.save)).toHaveCount(0)
    // Không mã: hai cột, không chừa cột thứ ba.
    const twoColumns = await columnHeadings(page)
    expect(twoColumns).toHaveLength(2)
    expect(new Set(twoColumns.map((item) => item.top)).size).toBe(1)
    expect(await count(request, 'submitBooking')).toBe(1)
    expect(await count(request, 'getBookingStatus')).toBe(1)
    expect(seen.errors).toEqual([])
  })

  test('hỏi trạng thái sau khi đặt thất bại: giữ kết quả đặt phòng và chuyển khoản bằng chữ, không mã, không gửi lại', async ({
    page,
    request,
  }) => {
    await page.setViewportSize(DESKTOP)
    const seen = watch(page)
    await bookWithDeposit(page, request)
    await enqueue(
      request,
      'getBookingStatus',
      { kind: 'fixture', fixture: 'error.internal-error' },
      1,
    )
    await send(page, checkout.actions.submitInstant)
    await expect(heading(page, checkout.result.confirmedTitle)).toBeVisible()
    await expect(main(page)).toContainText(REFERENCE)
    await manualTransfer(page)
    await expect(qrSvg(page)).toHaveCount(0)
    await page.waitForTimeout(3_000)
    expect(await count(request, 'submitBooking')).toBe(1)
    expect(await count(request, 'getBookingStatus')).toBe(1)
    expect(await count(request, 'reconcileBooking')).toBe(0)
    expect(seen.errors).toEqual([])
  })

  test('không có cọc: không hỏi thêm trạng thái', async ({ page, request }) => {
    await page.setViewportSize(DESKTOP)
    await toConsented(page)
    await forget(request)
    await send(page, checkout.actions.submitInstant)
    await expect(heading(page, checkout.result.confirmedTitle)).toBeVisible()
    expect(await count(request, 'getBookingStatus')).toBe(0)
  })

  // Mã chuyển khoản = mã đặt phòng (PMS-WEB-03, phương án A): đặt phòng mới có mã 10 ký tự. Website hiện, sao chép và
  // vẽ QR đúng giá trị PMS trả; ca 12 ký tự (đặt phòng cũ) là các ca ở trên, dùng fixture gốc.
  for (const locale of ['vi', 'en'] as const) {
    test(`mã chuyển khoản 10 ký tự của đặt phòng mới: hiện, sao chép, QR, lưu ảnh (${locale})`, async ({
      page,
      request,
      context,
      browserName,
    }) => {
      await page.setViewportSize(DESKTOP)
      const seen = watch(page)
      if (browserName === 'chromium') {
        await context.grantPermissions(['clipboard-read', 'clipboard-write'])
      }
      const messages = locale === 'en' ? en : vi
      const text = messages.booking.checkout
      await toConsented(page, messages, locale === 'en' ? '/en' : '')
      await enqueue(
        request,
        'submitBooking',
        { kind: 'fixture', fixture: 'booking-submit.confirmed.deposit-awaiting-public-reference' },
        1,
      )
      const status = 'booking-status.confirmed.deposit-awaiting-qr-public-reference'
      await current(request, status.replace(/^booking-status\./, ''))
      await send(page, text.actions.submitInstant)
      await expect(heading(page, text.result.confirmedTitle)).toBeVisible()
      await expect(qrSvg(page)).toHaveCount(1)
      await expect(main(page)).toContainText('7K3M9Q2XDA')
      await expect(main(page)).not.toContainText('7K3M9Q2XDA4B')
      await expectBankLogo(page, 'VCB')

      await button(
        page,
        text.actions.copy.replace('{label}', text.result.deposit.transferReference),
      ).click()
      if (browserName === 'chromium') {
        await expect(main(page)).toContainText(text.actions.copied)
        expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('7K3M9Q2XDA')
      }

      const [download] = await Promise.all([
        page.waitForEvent('download'),
        button(page, qrText[locale].save).click(),
      ])
      expect(await decodeDownloadedQr(context, download)).toBe(
        fixture(status).booking.deposit.instruction.qr.payload,
      )
      expect(await count(request, 'submitBooking')).toBe(1)
      expect(await count(request, 'getBookingStatus')).toBe(1)
      expect(seen.errors).toEqual([])
    })
  }

  // Logo ngân hàng (PMS-WEB-03): theo `recipient.bankCode` của lần hỏi trạng thái hiện tại (cùng lần lấy mã QR). Fixture
  // của PMS là Vietcombank (`VCB`); các mã khác đổi trên bản sao fixture, tên ngân hàng giữ nguyên để chứng minh website
  // chọn logo theo mã, không theo tên.
  for (const [label, source, code, shown, locale] of [
    ['VCB có VietQR', 'confirmed.deposit-awaiting-qr-bank-code', undefined, 'VCB', 'vi'],
    ['MB không VietQR (cờ tắt)', 'confirmed.deposit-awaiting-bank-code', 'MB', 'MB', 'vi'],
    ['ACB có VietQR, EN', 'confirmed.deposit-awaiting-qr-bank-code', 'ACB', 'ACB', 'en'],
    ['TCB gia hạn', 'confirmed.deposit-grace-qr-bank-code', 'TCB', 'TCB', 'vi'],
    ['mã chưa có logo', 'confirmed.deposit-awaiting-bank-code', 'ZZBANK', 'generic', 'vi'],
    [
      'ngân hàng khác (không mã)',
      'confirmed.deposit-awaiting-other-bank',
      undefined,
      'generic',
      'en',
    ],
  ] as const) {
    test(`logo ngân hàng: ${label}`, async ({ page, request }) => {
      await page.setViewportSize(DESKTOP)
      const seen = watch(page)
      const messages = locale === 'en' ? en : vi
      await bookWithDeposit(page, request, locale === 'en' ? '/en' : '', messages)
      const body = fixture(`booking-status.${source}`)
      if (code) body.booking.deposit.instruction.recipient.bankCode = code
      await enqueue(
        request,
        'getBookingStatus',
        {
          kind: 'raw',
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        },
        1,
      )
      await send(page, messages.booking.checkout.actions.submitInstant)
      // Đặt phòng trong thời gian gia hạn (GRACE) đổi tiêu đề khi lần hỏi trạng thái về (`Result.tsx`: `overdue`), nên
      // chờ "thành công" ở ca này là chạy đua với lần hỏi đó: lúc đạt lúc lỗi tùy ai tới trước.
      const title = source.includes('grace')
        ? messages.manageBooking.status['deposit-grace'].title
        : messages.booking.checkout.result.confirmedTitle
      await expect(heading(page, title)).toBeVisible()
      await expectBankLogo(page, shown)
      await expect(main(page)).toContainText(body.booking.deposit.instruction.recipient.bankName)
      for (const width of [320, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 })
        expect(await overflow(page), `cuộn ngang ở ${width}`).toBeLessThanOrEqual(0)
      }
      expect(
        seen.urls.filter(
          (url) =>
            !/^(data:|blob:)/.test(url) &&
            !url.startsWith(E2E_ORIGIN) &&
            url !== TURNSTILE_SCRIPT_URL,
        ),
      ).toEqual([])
      expect(seen.errors).toEqual([])
    })
  }

  test('EN: mã, số tiền và nút lưu theo ngôn ngữ; không tràn ngang ở 320, 390, 768, 1440', async ({
    page,
    request,
  }) => {
    await page.setViewportSize(DESKTOP)
    const seen = watch(page)
    await bookWithDeposit(page, request, '/en', en)
    await current(request, 'confirmed.deposit-awaiting-qr')
    await send(page, en.booking.checkout.actions.submitInstant)
    await expect(heading(page, en.booking.checkout.result.confirmedTitle)).toBeVisible()
    await expect(page.getByRole('img', { name: imageLabel('₫990,000', 'en') })).toBeVisible()
    await expect(button(page, qrText.en.save)).toBeVisible()
    await expect(main(page)).toContainText(qrText.en.manualFallback)
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      expect(await overflow(page), `cuộn ngang ở ${width}`).toBeLessThanOrEqual(0)
      const box = await qrSvg(page).boundingBox()
      expect(box?.width ?? 0, `QR ở ${width}`).toBeGreaterThanOrEqual(width === 320 ? 200 : 232)
      // QR vuông; số cột theo bề rộng: một (hẹp), hai kèm QR ở hàng sau (vừa), ba (rộng).
      expect(
        Math.abs((box?.width ?? 0) - (box?.height ?? 1)),
        `QR vuông ở ${width}`,
      ).toBeLessThanOrEqual(1)
      const columns = await columnHeadings(page, en.booking.checkout.result.deposit.title)
      expect(new Set(columns.map((item) => item.left)).size, `số cột ở ${width}`).toBe(
        width === 1440 ? 3 : width === 768 ? 2 : 1,
      )
    }
    expect(seen.errors).toEqual([])
  })
})

test('đổi ngôn ngữ trên trang kết quả: vẫn đúng đặt phòng, số tiền theo ngôn ngữ mới', async ({
  page,
  request,
}) => {
  await page.setViewportSize(DESKTOP)
  const seen = watch(page)
  await toConsented(page)
  await enqueue(
    request,
    'submitBooking',
    { kind: 'fixture', fixture: 'booking-submit.confirmed.deposit-awaiting' },
    1,
  )
  await send(page, checkout.actions.submitInstant)
  await expect(main(page)).toContainText('3.300.000')
  await page
    .locator('header')
    .getByRole('button', { name: new RegExp(vi.shell.language.label) })
    .click()
  await page.locator('header a[hreflang="en"]').filter({ visible: true }).first().click()
  await expect(page).toHaveURL(`${E2E_ORIGIN}/en/booking/result`)
  await expect(heading(page, en.booking.checkout.result.confirmedTitle)).toBeVisible()
  await expect(main(page)).toContainText('₫3,300,000')
  // Một lần hỏi lấy mã sau khi đặt (PMS-WEB-03) và một lần đọc lại khi đổi ngôn ngữ.
  expect(await count(request, 'getBookingStatus')).toBe(2)
  expect(await count(request, 'submitBooking')).toBe(1)
  expect(seen.errors).toEqual([])
})

/** Gửi một yêu cầu đặt phòng và chờ màn "đã tiếp nhận". */
async function sendRequest(
  page: Page,
  request: APIRequestContext,
  messages: typeof vi,
  prefix: string,
) {
  const text = messages.booking.checkout
  await quoteAs(request, { mode: 'REQUEST' })
  await open(page, `${prefix}/rooms?${query}`)
  await panel(page).getByRole('button', { name: messages.booking.selection.submit }).click()
  await panel(page).getByRole('link', { name: text.actions.start }).click()
  await field(page, text.guest.fullName).fill(guest.fullName)
  await field(page, text.guest.email).fill(guest.email)
  await field(page, text.guest.phone).fill(guest.phone)
  await button(page, text.actions.continue).click()
  await page.getByRole('checkbox').check()
  await send(page, text.actions.submitRequest)
  await expect(heading(page, text.result.requestTitle)).toBeVisible()
}

const current = (request: APIRequestContext, name: string) =>
  enqueue(request, 'getBookingStatus', { kind: 'current', fixture: `booking-status.${name}` }, 1)

for (const { locale, messages, prefix } of [
  { locale: 'vi', messages: vi, prefix: '' },
  { locale: 'en', messages: en, prefix: '/en' },
]) {
  const text = messages.booking.checkout

  test(`yêu cầu được duyệt: tải lại hiện trạng thái mới; không đọc được thì chưa xác minh (${locale})`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize(DESKTOP)
    const seen = watch(page)
    await sendRequest(page, request, messages, prefix)

    // PMS chưa đổi: vẫn chờ duyệt.
    await page.reload()
    await expect(heading(page, text.result.requestTitle)).toBeVisible()

    // Khách sạn duyệt: đã xác nhận, không điều khoản cọc.
    await current(request, 'confirmed.no-terms')
    await page.reload()
    await expect(heading(page, text.result.confirmedTitle)).toBeVisible()
    await expect(main(page)).toContainText(REFERENCE)
    await expect(main(page)).toContainText(text.result.statusConfirmed)
    await expect(main(page)).not.toContainText(text.result.requestNotice)
    await expect(main(page)).not.toContainText(text.result.deposit.title)
    await expect(main(page)).not.toContainText(text.result.deposit.none)

    // Không đọc được: không giữ "đã xác nhận".
    await enqueue(
      request,
      'getBookingStatus',
      { kind: 'fixture', fixture: 'booking-status.not-available' },
      1,
    )
    await page.reload()
    await expect(heading(page, text.result.unverified.title)).toBeVisible()
    await expect(main(page)).toContainText(REFERENCE)
    await expect(main(page)).not.toContainText(text.result.statusConfirmed)
    await expect(main(page)).not.toContainText(text.result.requestNotice)
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      expect(await overflow(page), `cuộn ngang ở ${width}`).toBeLessThanOrEqual(0)
    }
    await current(request, 'confirmed.no-terms')
    await button(page, text.actions.check).click()
    await expect(heading(page, text.result.confirmedTitle)).toBeVisible()

    // Không polling: chỉ đọc khi tải lại và khi bấm.
    const reads = await count(request, 'getBookingStatus')
    expect(reads).toBe(4)
    await page.waitForTimeout(3_000)
    expect(await count(request, 'getBookingStatus')).toBe(reads)
    expect(await count(request, 'submitBooking')).toBe(1)
    expect(await count(request, 'reconcileBooking')).toBe(0)
    await noGuestDataStored(page)
    expect(seen.errors).toEqual([])
  })

  test(`trạng thái sau đó: từ chối, hết hạn, hủy do thiếu cọc, đã trả phòng (${locale})`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize(DESKTOP)
    const seen = watch(page)
    await sendRequest(page, request, messages, prefix)
    const wording = messages.manageBooking.status
    for (const [name, view, status] of [
      ['rejected', 'rejected', 'REJECTED'],
      ['expired', 'expired', 'EXPIRED'],
      ['cancelled.deposit-timeout-refund', 'cancelled-deposit-timeout', 'CANCELLED'],
      ['checked-out', 'checked-out', 'CHECKED_OUT'],
    ] as const) {
      await current(request, name)
      await page.reload()
      await expect(heading(page, wording[view].title)).toBeVisible()
      await expect(main(page)).toContainText(messages.booking.status[status])
      await expect(main(page)).toContainText(REFERENCE)
      await expect(main(page)).not.toContainText(text.result.deposit.transferTitle)
      await page.setViewportSize({ width: 320, height: 900 })
      expect(await overflow(page), `cuộn ngang: ${name}`).toBeLessThanOrEqual(0)
      await page.setViewportSize(DESKTOP)
    }
    expect(await count(request, 'submitBooking')).toBe(1)
    expect(seen.errors).toEqual([])
  })
}
