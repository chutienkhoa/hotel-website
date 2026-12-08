import { expect, test, type APIRequestContext, type Locator, type Page } from '@playwright/test'
import en from '../messages/en.json'
import vi from '../messages/vi.json'
import { E2E_ORIGIN, MOCK_PMS_ORIGIN, SECRET_SENTINEL } from './support/env'
import {
  enqueue,
  resetMock,
  siteConfigScenario,
  useDemoData as showDemoData,
} from './support/mock-control'
import type { MockRequest, MockScenario } from './support/mock-pms/server.mjs'

// Tìm phòng, chọn nhiều phòng và báo giá (FE-06) trên bản build production, PMS là mock.
const DESKTOP = { width: 1440, height: 900 }
const MOBILE = { width: 390, height: 844 }
const TABLET = { width: 768, height: 1024 }

const DAY = 86_400_000
/** Một Thứ Hai sau hơn ba tuần: giá đêm của mock cố định theo thứ. */
const monday = (() => {
  let time = Date.parse(new Date().toISOString().slice(0, 10)) + 22 * DAY
  while (new Date(time).getUTCDay() !== 1) time += DAY
  return time
})()
const day = (offset: number) => new Date(monday + offset * DAY).toISOString().slice(0, 10)
const IN = day(3) // Thứ Năm: đêm Thứ Sáu, Thứ Bảy đắt hơn
const OUT = day(6)

const query = (extra = '', adults = 2) =>
  `checkIn=${IN}&checkOut=${OUT}&adults=${adults}&children=0${extra}`

let network = 0

test.beforeEach(async ({ request, page }) => {
  await resetMock(request)
  await openDemo(request)
  // Mỗi ca một địa chỉ khách riêng (E2E đóng vai reverse proxy) để giới hạn của website không dồn giữa các ca.
  network += 1
  await page.context().setExtraHTTPHeaders({
    'x-client-ip': `10.${process.pid % 200}.${Math.floor(network / 250)}.${(network % 250) + 1}`,
  })
})

test.afterEach(async ({ request }) => {
  await resetMock(request)
})

const pmsRequests = async (request: APIRequestContext): Promise<MockRequest[]> =>
  (await request.get(`${MOCK_PMS_ORIGIN}/__mock/requests`)).json()

const openDemo = (request: APIRequestContext) => showDemoData(request, { bookingOpen: true })

/** Chỉ xóa nhật ký, giữ chế độ trình diễn. */
async function forget(request: APIRequestContext) {
  await resetMock(request)
  await openDemo(request)
}

/** Lời gọi dữ liệu (ngân sách FE-06/03); ảnh có bộ đếm riêng và tùy bộ đệm của trình duyệt. */
const operations = async (request: APIRequestContext) =>
  (await pmsRequests(request))
    .map((item) => item.operation)
    .filter((name) => !name?.endsWith('Image'))
    .sort()

/**
 * Back, Forward dùng cache router (FE-05 `02-technical-design.md` mục 11.8, TP5-29): số lời gọi PMS là 0 khi mục lịch sử
 * còn trong cache, hoặc đúng một lần đọc danh sách loại phòng và một lần tìm phòng khi phải dựng lại. WebKit chọn một
 * trong hai tùy thời điểm (đo: khi chạy lặp trên bản HEAD không đổi, ca này lúc đạt lúc lỗi), nên yêu cầu "đúng hai lời gọi"
 * không phải hợp đồng. Hợp đồng là: giao diện đúng (đã kiểm ở các dòng trước), không có thao tác nào ngoài hai thao tác
 * đọc này và không thao tác nào lặp lại (không báo giá, không tìm hai lần).
 */
async function withinSearchBudget(request: APIRequestContext) {
  const seen = await operations(request)
  expect(seen.filter((name) => name !== 'listRoomTypes' && name !== 'searchAvailability')).toEqual(
    [],
  )
  expect(new Set(seen).size).toBe(seen.length)
}

function watch(page: Page) {
  const seen = { documents: [] as string[], prefetches: [] as string[], errors: [] as string[] }
  page.on('request', (item) => {
    const headers = item.headers()
    if (item.resourceType() === 'document' && item.frame() === page.mainFrame()) {
      seen.documents.push(item.url())
    }
    if (headers['next-router-prefetch'] || headers['next-router-segment-prefetch']) {
      seen.prefetches.push(item.url())
    }
  })
  page.on('pageerror', (error) => seen.errors.push(error.message))
  page.on('console', (message) => {
    // Lỗi 4xx, 5xx cố ý của ca thử được trình duyệt ghi lại; chỉ giữ lỗi của ứng dụng.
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

const field = (page: Page, label: string) =>
  page.locator('main form button[aria-haspopup="dialog"]').filter({ hasText: label })
const cell = (page: Page, iso: string) =>
  page.locator(`[role="dialog"], dialog[open]`).locator(`[data-day="${iso}"] button`)

/** Mở ô ngày nhận và chọn khoảng ngày; lùi tới tháng sau khi cần. */
async function pickRange(page: Page, messages: typeof vi, from = IN, to = OUT) {
  await field(page, messages.search.checkIn).click()
  await expect(page.locator('[data-day] button').first()).toBeVisible()
  const previous = page.getByRole('button', { name: messages.search.previousMonth })
  while (await previous.isEnabled()) await previous.click()
  for (const iso of [from, to]) {
    for (let step = 0; step < 14 && (await cell(page, iso).count()) === 0; step += 1) {
      await page.getByRole('button', { name: messages.search.nextMonth }).click()
    }
    await cell(page, iso).first().click()
  }
  await page.getByRole('button', { name: messages.search.done, exact: true }).click()
}

const rows = (page: Page) => page.locator('main article[data-slug]')
const row = (page: Page, slug: string) => page.locator(`main article[data-slug="${slug}"]`)
const increase = (page: Page, slug: string) =>
  row(page, slug).getByRole('button', { name: /^(Tăng|Increase) / })
const panel = (page: Page) => page.locator('main aside')
const quoteButton = (page: Page, messages: typeof vi) =>
  panel(page).getByRole('button', { name: messages.booking.selection.submit })

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)

const digits = (text: string) => text.replace(/\D/g, '')

const json = (body: unknown, status = 200): MockScenario => ({
  kind: 'raw',
  status,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})
const fixture = (name: string, headers?: Record<string, string>): MockScenario => ({
  kind: 'fixture',
  fixture: name,
  headers,
})

const nightly = (rates: string[]) => rates.map((rate, index) => ({ date: day(3 + index), rate }))
const offer = (roomTypeCode: string, over: object = {}) => ({
  roomTypeCode,
  soldOut: false,
  availableQuantity: 2,
  maxSelectable: 2,
  nightlyBreakdown: nightly(['1000000', '1200000', '1200000']),
  subtotal: '3400000',
  ...over,
})
const availability = (...roomTypes: object[]) => json({ currency: 'VND', roomTypes })

const quoted = (over: object = {}) =>
  json(
    {
      quote: {
        quoteId: 'a1b2c3d4-0000-4000-8000-000000000002',
        currency: 'VND',
        total: '3400000',
        bookingMode: 'INSTANT',
        cancellationPolicy: { revision: 2, freeCancellationHours: 24, text: 'Hủy trước 24 giờ' },
        deposit: {
          policyRevision: 4,
          type: 'NONE',
          required: false,
          requiredAmount: '0',
          currency: 'VND',
          depositDeadlineHours: 24,
          graceMinutes: 30,
          text: 'Không yêu cầu đặt cọc.',
        },
        rooms: [
          {
            roomTypeCode: 'DBL',
            quantity: 1,
            nightlyBreakdown: nightly(['1000000', '1200000', '1200000']),
          },
        ],
        expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
        ...over,
      },
    },
    201,
  )

for (const { locale, messages, prefix } of [
  { locale: 'vi', messages: vi, prefix: '' },
  { locale: 'en', messages: en, prefix: '/en' },
]) {
  test(`tìm từ trang chủ, chọn hai loại phòng và lấy báo giá (${locale})`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize(DESKTOP)
    const seen = watch(page)
    await open(page, prefix || '/')
    await pickRange(page, messages)
    await field(page, messages.search.guests).click()
    await page.getByRole('button', { name: /^(Tăng Người lớn|Increase Adults)$/ }).click()
    await page.getByRole('button', { name: messages.search.done, exact: true }).click()
    await forget(request)
    seen.documents.length = 0
    await page.getByRole('button', { name: messages.search.submit, exact: true }).click()

    await expect(page).toHaveURL(`${E2E_ORIGIN}${prefix}/rooms?${query('', 3)}`)
    await expect(rows(page)).toHaveCount(3)
    // Chuyển trang client-side: không tải tài liệu, không tải trước; N + 3 lời gọi (N = 3).
    expect(seen.documents).toEqual([])
    expect(seen.prefetches).toEqual([])
    expect(await operations(request)).toEqual([
      'getRoomType',
      'getRoomType',
      'getRoomType',
      'getSiteConfig',
      'listRoomTypes',
      'searchAvailability',
    ])
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `${E2E_ORIGIN}${prefix}/rooms`,
    )
    // Thứ Năm 1.000.000 + hai đêm cuối tuần 1.200.000: thẻ phòng hiện trung bình 3.400.000 / 3 đêm.
    await expect(row(page, 'double-room')).toContainText(messages.booking.results.averagePrice)
    await expect(row(page, 'double-room')).toContainText(messages.booking.results.averageUnit)
    await expect(row(page, 'double-room')).toContainText(
      locale === 'vi' ? '1.133.333' : '1,133,333',
    )
    await expect(
      rows(page).getByRole('button', { name: new RegExp(messages.booking.results.nightly) }),
    ).toHaveCount(0)
    await expect(rows(page).getByRole('table')).toHaveCount(0)

    await expect(quoteButton(page, messages)).toBeDisabled()
    await forget(request)
    await increase(page, 'double-room').click()
    await increase(page, 'family-room').click()
    await expect(page).toHaveURL(
      `${E2E_ORIGIN}${prefix}/rooms?${query('&room=double-room:1&room=family-room:1', 3)}`,
    )
    expect(await operations(request)).toEqual([])
    await expect(row(page, 'double-room')).toHaveAttribute('data-selected', 'true')

    await quoteButton(page, messages).click()
    await expect(
      panel(page).getByRole('heading', { name: messages.booking.quote.title }),
    ).toBeVisible()
    // (3.400.000 + 4.900.000) do mock tính; website chỉ hiện.
    await expect(panel(page)).toContainText(locale === 'vi' ? '8.300.000' : '8,300,000')
    await expect(panel(page)).toContainText(messages.booking.results.modeInstant)
    await expect(panel(page)).toContainText('Hủy trước 24 giờ: miễn phí')
    await expect(panel(page)).toContainText('Không yêu cầu đặt cọc.')
    await expect(
      panel(page).getByRole('link', { name: messages.booking.quote.contact }),
    ).toHaveAttribute('href', /^tel:/)
    if (locale === 'en') {
      await expect(panel(page)).toContainText(en.content.legalFallback)
    }
    // Mọi ngôn ngữ như nhau: báo giá không đọc thêm bản dịch chính sách chưa duyệt.
    expect(await operations(request)).toEqual(['createQuote', 'listRoomTypes'])

    const html = await page.content()
    expect(html).not.toContain(SECRET_SENTINEL)
    expect(html).not.toMatch(/roomTypeCode|"DBL"|"FAM"/)
    expect(page.url()).not.toContain('a1b2c3d4')
    expect(seen.errors).toEqual([])
  })
}

test('đổi tiêu chí tìm tại chỗ tốn hai lời gọi; Back, Forward tìm lại đúng tiêu chí', async ({
  page,
  request,
}) => {
  await page.setViewportSize(DESKTOP)
  const seen = watch(page)
  await open(page, `/rooms?${query('&room=double-room:1')}`)
  await expect(rows(page)).toHaveCount(3)
  seen.documents.length = 0
  await forget(request)

  await field(page, vi.search.guests).click()
  await page.getByRole('button', { name: 'Tăng Trẻ em' }).click()
  await page.getByRole('button', { name: vi.search.done, exact: true }).click()
  await expect(panel(page)).toContainText(vi.booking.selection.stale.title)
  await expect(quoteButton(page, vi)).toBeDisabled()
  expect(await operations(request)).toEqual([])

  const rsc: string[] = []
  page.on('request', (item) => item.url().includes('_rsc=') && rsc.push(item.url()))
  await page.getByRole('button', { name: vi.search.submit, exact: true }).click()
  const changed = `/rooms?checkIn=${IN}&checkOut=${OUT}&adults=2&children=1&room=double-room:1`
  await expect(page).toHaveURL(`${E2E_ORIGIN}${changed}`)
  await expect(page.locator('main')).toContainText('2 người lớn, 1 trẻ em')
  await expect(quoteButton(page, vi)).toBeEnabled()
  expect(await operations(request)).toEqual(['listRoomTypes', 'searchAvailability'])
  // Mô tả đọc từ lần mở trang vẫn còn.
  await expect(row(page, 'double-room')).toContainText('Lý tưởng cho cặp đôi')

  await forget(request)
  await page.goBack()
  await expect(page).toHaveURL(`${E2E_ORIGIN}/rooms?${query('&room=double-room:1')}`)
  await expect(page.locator('main')).toContainText('2 người lớn, 0 trẻ em')
  await expect(rows(page)).toHaveCount(3)
  await expect.poll(() => operations(request)).toEqual(['listRoomTypes', 'searchAvailability'])
  await forget(request)
  await page.goForward()
  await expect(page.locator('main')).toContainText('2 người lớn, 1 trẻ em')
  await expect.poll(() => operations(request)).toEqual(['listRoomTypes', 'searchAvailability'])
  expect(seen.documents).toEqual([])
  expect(rsc).toEqual([])
  expect(seen.errors).toEqual([])
})

for (const { locale, messages, prefix, one } of [
  { locale: 'vi', messages: vi, prefix: '', one: '1 người lớn, 0 trẻ em' },
  { locale: 'en', messages: en, prefix: '/en', one: '1 adult, 0 children' },
] as const) {
  test(`chỉ đổi số khách, lựa chọn đủ chỗ: áp dụng ngay, 0 lời gọi tìm; vượt sức chứa hoặc đổi ngày thì phải tìm lại (${locale})`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize(DESKTOP)
    const seen = watch(page)
    const stepper = (action: 'decrease' | 'increase', label: string) =>
      page.getByRole('button', {
        name: messages.search[action].replace('{label}', label),
        exact: true,
      })
    const changeGuests = async (action: 'decrease' | 'increase', label: string) => {
      await field(page, messages.search.guests).click()
      await stepper(action, label).click()
      await page.getByRole('button', { name: messages.search.done, exact: true }).click()
    }
    const at = (adults: number, children: number, rooms: string, checkOut = OUT) =>
      `${E2E_ORIGIN}${prefix}/rooms?checkIn=${IN}&checkOut=${checkOut}&adults=${adults}&children=${children}${rooms}`
    const stale = messages.booking.selection.stale.title

    // PO: tìm 2 người lớn, chọn 1 phòng đơn (sức chứa 1), giảm còn 1 người lớn.
    await open(page, `${prefix}/rooms?${query('&room=single-room:1')}`)
    await expect(rows(page)).toHaveCount(3)
    await forget(request)
    seen.documents.length = 0
    await changeGuests('decrease', messages.search.adults)
    await expect(page).toHaveURL(at(1, 0, '&room=single-room:1'))
    await expect(page.locator('main')).toContainText(one)
    await expect(panel(page)).not.toContainText(stale)
    await expect(panel(page)).toContainText('× 1')
    await expect(quoteButton(page, messages)).toBeEnabled()
    expect(await operations(request)).toEqual([])

    // Không tự báo giá; khách bấm thì báo giá mang số khách mới, không tìm lại.
    await quoteButton(page, messages).click()
    // Ngân sách của báo giá giữ nguyên (đọc danh sách loại phòng, cấu hình khi hết bộ đệm); không tìm lại.
    await expect.poll(() => operations(request)).toContain('createQuote')
    expect(await operations(request)).not.toContain('searchAvailability')
    const [quote] = (await pmsRequests(request)).filter((item) => item.operation === 'createQuote')
    expect(JSON.parse(quote!.body)).toMatchObject({ adults: 1, children: 0 })

    // Thêm 1 trẻ em: phòng đơn không đủ chỗ. Giữ "tiêu chí đã đổi", không bỏ phòng, URL giữ tiêu chí đang hiện.
    await forget(request)
    await changeGuests('increase', messages.search.children)
    await expect(panel(page)).toContainText(stale)
    await expect(quoteButton(page, messages)).toBeDisabled()
    await expect(page).toHaveURL(at(1, 0, '&room=single-room:1'))
    // Thêm một phòng đôi: hai loại phòng đủ chỗ cho 2 khách, áp dụng luôn.
    await increase(page, 'double-room').click()
    await expect(panel(page)).not.toContainText(stale)
    await expect(quoteButton(page, messages)).toBeEnabled()
    const fits = at(1, 1, '&room=single-room:1&room=double-room:1')
    await expect(page).toHaveURL(fits)

    // Đổi ngày vẫn phải tìm lại.
    await pickRange(page, messages, IN, day(7))
    await expect(panel(page)).toContainText(stale)
    await expect(quoteButton(page, messages)).toBeDisabled()
    expect(await operations(request)).toEqual([])
    await page.getByRole('button', { name: messages.search.submit, exact: true }).click()
    const later = at(1, 1, '&room=single-room:1&room=double-room:1', day(7))
    await expect(page).toHaveURL(later)
    await expect.poll(() => operations(request)).toEqual(['listRoomTypes', 'searchAvailability'])

    // Back, Forward: số khách đã áp dụng nằm trong mục lịch sử; URL vẫn là nguồn của tiêu chí.
    await forget(request)
    await page.goBack()
    await expect(page).toHaveURL(fits)
    await expect(panel(page)).not.toContainText(stale)
    await expect(quoteButton(page, messages)).toBeEnabled()
    await withinSearchBudget(request)
    await forget(request)
    await page.goForward()
    await expect(page).toHaveURL(later)
    await expect(panel(page)).not.toContainText(stale)
    await withinSearchBudget(request)
    expect(seen.documents).toEqual([])
    expect(seen.errors).toEqual([])
  })
}

test('mobile: chỉ đổi số khách thì thanh dính đáy vẫn lấy được báo giá', async ({
  page,
  request,
}) => {
  await page.setViewportSize(MOBILE)
  const seen = watch(page)
  await open(page, `/rooms?${query('&room=single-room:1')}`)
  await forget(request)
  await field(page, vi.search.guests).click()
  await page.getByRole('button', { name: 'Giảm Người lớn', exact: true }).click()
  await page.getByRole('button', { name: vi.search.done, exact: true }).click()
  await expect(page).toHaveURL(/adults=1&children=0&room=single-room:1$/)
  await expect(page.locator('main')).not.toContainText(vi.booking.selection.stale.title)
  const bar = page.locator('[data-booking-bar]')
  await expect(bar.getByRole('button', { name: vi.booking.selection.submit })).toBeEnabled()
  expect(await operations(request)).toEqual([])
  expect(seen.errors).toEqual([])
})

test('trang phục hồi từ bộ đệm router thì tìm lại; báo giá còn hạn được giữ (D4)', async ({
  page,
  request,
}) => {
  await page.setViewportSize(DESKTOP)
  await open(page, `/rooms?${query('&room=double-room:1')}`)
  await quoteButton(page, vi).click()
  await expect(panel(page).getByRole('heading', { name: vi.booking.quote.title })).toBeVisible()
  await row(page, 'double-room')
    .getByRole('link', { name: /Xem chi tiết/ })
    .click()
  // Liên kết chi tiết mang số lượng đang chọn để quay về không mất lựa chọn (STG-WEB-BUG-04, `roomDetailPath`).
  await expect(page).toHaveURL(/\/rooms\/double-room\?room=double-room:1$/)
  await forget(request)
  await page.goBack()
  await expect(panel(page).getByRole('heading', { name: vi.booking.quote.title })).toBeVisible()
  await expect(row(page, 'double-room')).toHaveAttribute('data-selected', 'true')
  // Tìm lại tồn phòng, không tạo báo giá mới.
  await expect.poll(() => operations(request)).toEqual(['listRoomTypes', 'searchAvailability'])
})

test('tải lại và đổi ngôn ngữ giữ tiêu chí và lựa chọn trên URL', async ({ page }) => {
  await page.setViewportSize(DESKTOP)
  await open(page, `/rooms?${query('&room=double-room:2')}`)
  await page.reload()
  await expect(row(page, 'double-room')).toHaveAttribute('data-selected', 'true')
  await expect(panel(page)).toContainText('Phòng đôi × 2')

  await increase(page, 'family-room').click()
  await page
    .locator('header')
    .getByRole('button', { name: new RegExp(vi.shell.language.label) })
    .click()
  await page.locator('header a[hreflang="en"]').filter({ visible: true }).first().click()
  await expect(page).toHaveURL(/\/en\/rooms\?checkIn=/)
  await expect(panel(page)).toContainText('Double Room × 2')
  await expect(panel(page)).toContainText('Family Room × 1')
})

test('lựa chọn trên URL: cắt về số chọn được, bỏ phòng lạ và báo khách; đổi số lượng 0 lời gọi', async ({
  page,
  request,
}) => {
  await page.setViewportSize(DESKTOP)
  await open(page, `/rooms?${query('&room=family-room:9&room=gone:1')}`)
  await expect(panel(page)).toContainText(vi.booking.selection.dropped)
  await expect(panel(page)).toContainText('Phòng gia đình × 2')
  await expect(page).toHaveURL(`${E2E_ORIGIN}/rooms?${query('&room=family-room:2')}`)
  await forget(request)
  await expect(increase(page, 'family-room')).toHaveAttribute('aria-disabled', 'true')
  await row(page, 'family-room')
    .getByRole('button', { name: /^Giảm / })
    .click()
  await panel(page).getByRole('button', { name: 'Bỏ Phòng gia đình' }).click()
  await expect(panel(page)).toContainText(vi.booking.selection.empty)
  expect(await operations(request)).toEqual([])
})

for (const { locale, messages, prefix } of [
  { locale: 'vi', messages: vi, prefix: '' },
  { locale: 'en', messages: en, prefix: '/en' },
]) {
  test(`thông báo lỗi nằm ngay dưới ô tương ứng ở cả bốn nơi (${locale})`, async ({ page }) => {
    const { search } = messages
    const places = [
      { path: prefix || '/', submit: search.submit },
      { path: `${prefix}/rooms`, submit: search.submit },
      { path: `${prefix}/rooms/double-room`, submit: search.check },
      // Trang kết quả: URL thiếu ngày, server dựng sẵn lỗi.
      { path: `${prefix}/rooms?adults=2&children=0`, submit: undefined },
    ]
    for (const { path, submit } of places) {
      await page.setViewportSize(DESKTOP)
      await open(page, path)
      if (submit) await page.locator('main form').getByRole('button', { name: submit }).click()
      for (const width of [1440, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 900 })
        const boxes = []
        for (const [label, text] of [
          [search.checkIn, search.errors.checkInRequired],
          [search.checkOut, search.errors.checkOutRequired],
        ] as const) {
          const input = (await field(page, label).boundingBox())!
          const message = (await page.getByText(text, { exact: true }).boundingBox())!
          const where = `${path} ${width} ${label}`
          expect(message.y, where).toBeGreaterThanOrEqual(input.y + input.height)
          expect(message.y - (input.y + input.height), where).toBeLessThanOrEqual(12)
          expect(message.x, where).toBeGreaterThanOrEqual(input.x - 1)
          expect(message.x + message.width, where).toBeLessThanOrEqual(input.x + input.width + 1)
          boxes.push({ input, message })
        }
        // Hai ô ngày luôn bằng nhau. Khung hẹp ở chi tiết phòng xếp dọc; còn lại đứng cạnh nhau, thông báo ngang hàng.
        const [first, second] = [boxes[0]!, boxes[1]!]
        const where = `${path} ${width}`
        expect(Math.abs(first.input.width - second.input.width), where).toBeLessThanOrEqual(1)
        expect(Math.abs(first.input.height - second.input.height), where).toBeLessThanOrEqual(1)
        if (path.endsWith('/double-room') && width <= 390) {
          expect(second.input.y, where).toBeGreaterThanOrEqual(
            first.message.y + first.message.height,
          )
        } else {
          expect(Math.abs(first.message.y - second.message.y), where).toBeLessThanOrEqual(1)
          expect(Math.abs(first.input.y - second.input.y), where).toBeLessThanOrEqual(1)
        }
        expect(await overflow(page), `${path} ${width}`).toBeLessThanOrEqual(0)
      }
    }
    // Bộ chọn ngày vẫn mở khi bấm nút bên trong (Safari); chọn ngày thì thông báo ngày mất như trước.
    await page.setViewportSize(DESKTOP)
    await open(page, prefix || '/')
    await page.locator('main form').getByRole('button', { name: search.submit }).click()
    await field(page, search.checkIn).click()
    await page.getByRole('button', { name: search.nextMonth }).click()
    await expect(page.locator('[role="dialog"]')).toBeVisible()
    await page.locator('[role="dialog"] [data-day] button:enabled').first().click()
    await expect(page.getByText(search.errors.checkInRequired)).toHaveCount(0)
    await expect(page.getByText(search.errors.checkOutRequired)).toHaveCount(0)
    await expect(page.locator('[role="dialog"]')).toBeVisible()
  })
}

/** Nền `note` của Modern Tropical: màu rê chuột và màu hai đầu khoảng ngày. */
const NOTE = 'rgb(239, 241, 219)'
const CLEAR = 'rgba(0, 0, 0, 0)'
/** Gần hôm nay để luôn nằm trong hai tháng bộ chọn mở ra. */
const soon = (offset: number) => new Date(Date.now() + offset * DAY).toISOString().slice(0, 10)

const look = (target: Locator) =>
  target.evaluate((element) => {
    const style = getComputedStyle(element)
    return { background: style.backgroundColor, line: style.textDecorationLine }
  })
const SELECTED = { background: NOTE, line: 'none' }

for (const { locale, messages, prefix } of [
  { locale: 'vi', messages: vi, prefix: '' },
  { locale: 'en', messages: en, prefix: '/en' },
]) {
  for (const viewport of [DESKTOP, MOBILE]) {
    test(`ngày đã chọn giữ nền ở cả bốn nơi, Enter xác nhận (${locale}, ${viewport.width})`, async ({
      page,
      request,
    }) => {
      test.setTimeout(90_000)
      const { search } = messages
      const [from, middle, to] = [soon(5), soon(6), soon(8)]
      const picker = page.locator('[role="dialog"], dialog[open]')
      const day = (iso: string) => cell(page, iso).first()
      const wide = viewport === DESKTOP
      await page.setViewportSize(viewport)
      for (const path of [
        prefix || '/',
        `${prefix}/rooms`,
        `${prefix}/rooms/double-room`,
        `${prefix}/rooms?${query()}`,
      ]) {
        await open(page, path)
        const url = page.url()
        await forget(request)
        await field(page, search.checkIn).click()
        await picker.getByRole('button', { name: search.clear }).click()
        if (wide) {
          // Bảng nổi mở ở tháng của ngày nhận đã có trong URL (`DatePicker.tsx`: `stay.checkIn > today`), mà `query()` ở
          // đường dẫn cuối cách hôm nay 31 ngày; "Xóa" không đổi tháng đang xem. Lùi về tháng đầu để thấy ngày sắp tới.
          const previous = picker.getByRole('button', { name: search.previousMonth })
          while (await previous.isEnabled()) await previous.click()
        }
        await day(from).click()
        // Mới chọn ngày nhận: đã có nền, không bị gạch dù không thể chọn làm ngày trả.
        await page.mouse.move(0, 0)
        expect(await look(day(from)), path).toEqual(SELECTED)
        await day(from).hover({ force: true })
        expect(await look(day(from)), path).toEqual(SELECTED)
        if (wide) {
          await picker.getByRole('button', { name: search.nextMonth }).click()
          await picker.getByRole('button', { name: search.previousMonth }).click()
          expect(await look(day(from)), path).toEqual(SELECTED)
        }
        await page.keyboard.press('Escape')
        await expect(picker).toHaveCount(0)
        await field(page, search.checkOut).click()
        await page.mouse.move(0, 0)
        expect(await look(day(from)), path).toEqual(SELECTED)

        await day(to).click()
        await page.mouse.move(0, 0)
        for (const iso of [from, to]) expect(await look(day(iso)), path).toEqual(SELECTED)
        const between = await look(day(middle))
        expect(between.background, path).not.toBe(NOTE)
        expect(between.background, path).not.toBe(CLEAR)
        for (const iso of [middle, to]) await day(iso).hover()
        expect(await look(day(to)), path).toEqual(SELECTED)
        await day(middle).hover()
        expect(await look(day(middle)), path).toEqual(between)

        // Enter sau khi chọn bằng chuột: như "Xong", không gửi biểu mẫu.
        await page.keyboard.press('Enter')
        await expect(picker).toHaveCount(0)
        await expect(field(page, search.checkOut)).toBeFocused()
        expect(page.url()).toBe(url)
        await field(page, search.checkIn).click()
        await page.mouse.move(0, 0)
        for (const iso of [from, to]) expect(await look(day(iso)), path).toEqual(SELECTED)
        await page.keyboard.press('Escape')
        await expect(field(page, search.checkIn)).toBeFocused()
        await expect(
          page.locator('main form p[role="alert"]').filter({ hasText: /\S/ }),
        ).toHaveCount(0)
        expect(await operations(request), path).toEqual([])
      }
    })
  }

  test(`Enter trong bộ chọn ngày: ô ngày vẫn chọn, nút giữ việc riêng (${locale})`, async ({
    page,
    request,
  }) => {
    const { search } = messages
    await page.setViewportSize(DESKTOP)
    await open(page, prefix || '/')
    await forget(request)
    const picker = page.locator('[role="dialog"]')
    const focused = page.locator('[role="dialog"] [data-day] button:focus')
    const checkIn = field(page, search.checkIn)
    const checkOut = field(page, search.checkOut)

    await checkIn.focus()
    await page.keyboard.press('Enter')
    await expect(focused).toHaveCount(1)
    await page.keyboard.press('ArrowRight')
    // Enter trên ô ngày chọn ngày nhận rồi ngày trả; bộ chọn vẫn mở.
    await page.keyboard.press('Enter')
    await expect(picker).toContainText(search.checkOut)
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    await expect(picker).toBeVisible()
    await expect(checkOut).toContainText(/\d/)
    // Enter lần nữa trên đúng ngày trả đã chọn: như "Xong".
    await page.keyboard.press('Enter')
    await expect(picker).toHaveCount(0)
    await expect(checkOut).toBeFocused()

    await page.keyboard.press('Enter')
    await expect(picker).toBeVisible()
    const caption = picker.locator('[data-day]').first()
    const first = await caption.getAttribute('data-day')
    await picker.getByRole('button', { name: search.nextMonth }).focus()
    await page.keyboard.press('Enter')
    await expect(caption).not.toHaveAttribute('data-day', first!)
    await expect(picker).toBeVisible()
    await picker.getByRole('button', { name: search.clear }).focus()
    await page.keyboard.press('Enter')
    await expect(picker).toBeVisible()
    await expect(checkIn).toContainText(search.selectDate)
    await page.keyboard.press('Escape')
    await expect(picker).toHaveCount(0)

    // Focus trên chính bảng (không phải nút): Enter đóng.
    await checkIn.click()
    await expect(focused).toHaveCount(1)
    await picker.focus()
    await page.keyboard.press('Enter')
    await expect(picker).toHaveCount(0)

    // Chỉ mới chọn ngày nhận bằng chuột: Enter đóng và giữ ngày đó.
    await checkIn.click()
    await cell(page, soon(5)).first().click()
    await page.keyboard.press('Enter')
    await expect(picker).toHaveCount(0)
    await expect(checkIn).toContainText(/\d/)

    expect(new URL(page.url()).pathname).toBe(prefix || '/')
    expect(await operations(request)).toEqual([])
  })
}

test('URL được chuẩn hóa ngay khi mở trực tiếp vẫn giữ Back của router', async ({ page }) => {
  await page.setViewportSize(DESKTOP)
  await open(page, `/rooms?${query('&room=family-room:9&room=double-room:1')}`)
  const normalized = `${E2E_ORIGIN}/rooms?${query('&room=double-room:1&room=family-room:2')}`
  await expect(page).toHaveURL(normalized)
  await row(page, 'double-room')
    .getByRole('link', { name: /Xem chi tiết/ })
    .click()
  // Liên kết chi tiết mang số lượng đang chọn để quay về không mất lựa chọn (STG-WEB-BUG-04, `roomDetailPath`).
  await expect(page).toHaveURL(/\/rooms\/double-room\?room=double-room:1$/)
  await page.goBack()
  await expect(page).toHaveURL(normalized)
  await expect(rows(page)).toHaveCount(3)
  await expect(panel(page)).toContainText('Phòng gia đình × 2')
})

test('PMS báo lỗi trường khi tìm tại chỗ: lỗi dưới thanh và focus tới ô sai', async ({
  page,
  request,
}) => {
  await page.setViewportSize(DESKTOP)
  await open(page, `/rooms?${query()}`)
  await enqueue(request, 'searchAvailability', fixture('error.invalid-input'), 1)
  await page.getByRole('button', { name: vi.search.submit, exact: true }).click()
  await expect(page.getByText(vi.search.errors.checkInPast)).toBeVisible()
  await expect(field(page, vi.search.checkIn)).toBeFocused()
  await expect(rows(page)).toHaveCount(3)
})

test('tiêu chí sai trên URL: lỗi dưới thanh, 0 lời gọi tìm', async ({ page, request }) => {
  await open(page, `/rooms?checkIn=${OUT}&checkOut=${IN}&adults=2&children=0`)
  await expect(page.getByText(vi.search.errors.checkOutOrder)).toBeVisible()
  await expect(rows(page)).toHaveCount(0)
  expect(await operations(request)).toEqual(['getSiteConfig'])
})

test('chỉ kết quả của lượt tìm sau cùng được hiện', async ({ page, request }) => {
  await page.setViewportSize(DESKTOP)
  await open(page, `/rooms?${query()}`)
  await enqueue(request, 'searchAvailability', { kind: 'delay', ms: 2500 }, 1)
  const submit = page.locator('main form button[type="submit"]')
  const addChild = async () => {
    await field(page, vi.search.guests).click()
    await page.getByRole('button', { name: 'Tăng Trẻ em' }).click()
    await page.getByRole('button', { name: vi.search.done, exact: true }).click()
    await submit.click()
  }
  await addChild()
  await expect(page.locator('main')).toContainText(vi.search.searching)
  await addChild()
  await expect(page.locator('main')).toContainText('2 người lớn, 2 trẻ em')
  await page.waitForTimeout(3000)
  await expect(page.locator('main')).toContainText('2 người lớn, 2 trẻ em')
  await expect(page).toHaveURL(/children=2/)
})

test('đổi lựa chọn khi đang lấy báo giá: phản hồi cũ bị bỏ, không bấm lần hai', async ({
  page,
  request,
}) => {
  await page.setViewportSize(DESKTOP)
  await open(page, `/rooms?${query('&room=double-room:1')}`)
  await enqueue(request, 'createQuote', { kind: 'delay', ms: 2000 }, 1)
  const button = panel(page).locator('button[aria-busy="true"]')
  await quoteButton(page, vi).click()
  await expect(button).toBeDisabled()
  await increase(page, 'double-room').click()
  await page.waitForTimeout(2800)
  await expect(panel(page).getByRole('heading', { name: vi.booking.selection.title })).toBeVisible()
  await expect(panel(page)).toContainText('Phòng đôi × 2')
})

test('báo giá hết hạn: không dùng được, chỉ lấy lại khi khách bấm', async ({ page, request }) => {
  await page.setViewportSize(DESKTOP)
  await open(page, `/rooms?${query('&room=double-room:1')}`)
  await enqueue(
    request,
    'createQuote',
    quoted({ expiresAt: new Date(Date.now() + 4000).toISOString() }),
    1,
  )
  await quoteButton(page, vi).click()
  await expect(panel(page)).toContainText(vi.booking.quote.expired.title, { timeout: 10_000 })
  await expect(panel(page).getByRole('button', { name: vi.booking.quote.contact })).toBeDisabled()
  await page.waitForTimeout(1500)
  expect((await operations(request)).filter((name) => name === 'createQuote')).toHaveLength(1)
  await panel(page).getByRole('button', { name: vi.booking.quote.renew }).click()
  await expect(panel(page).getByRole('link', { name: vi.booking.quote.contact })).toBeVisible()
  expect((await operations(request)).filter((name) => name === 'createQuote')).toHaveLength(2)
})

test('giá trong báo giá khác lúc tìm: báo khách và làm mới danh sách một lần', async ({
  page,
  request,
}) => {
  await page.setViewportSize(DESKTOP)
  await open(page, `/rooms?${query('&room=double-room:1')}`)
  await forget(request)
  await enqueue(
    request,
    'createQuote',
    quoted({
      total: '3600000',
      rooms: [
        {
          roomTypeCode: 'DBL',
          quantity: 1,
          nightlyBreakdown: nightly(['1200000', '1200000', '1200000']),
        },
      ],
    }),
    1,
  )
  await quoteButton(page, vi).click()
  await expect(panel(page)).toContainText(vi.booking.quote.priceUpdated.title)
  await expect(panel(page)).toContainText('3.600.000')
  await page.waitForTimeout(800)
  expect(await operations(request)).toEqual([
    'createQuote',
    'listRoomTypes',
    'listRoomTypes',
    'searchAvailability',
  ])
})

test('chế độ yêu cầu và đặt cọc', async ({ page, request }) => {
  await page.setViewportSize(DESKTOP)
  await open(page, `/rooms?${query('&room=double-room:1')}`)
  const deposit = {
    policyRevision: 4,
    type: 'PERCENTAGE',
    percentage: '30',
    required: true,
    requiredAmount: '1020000',
    currency: 'VND',
    depositDeadlineHours: 24,
    graceMinutes: 30,
    text: 'Điều khoản cọc của khách sạn',
  }
  await enqueue(request, 'createQuote', quoted({ deposit }), 1)
  await quoteButton(page, vi).click()
  await expect(panel(page)).toContainText('Cần đặt cọc trong 24 giờ sau khi đặt')
  await expect(panel(page)).toContainText('1.020.000')
  await expect(panel(page)).toContainText('Điều khoản cọc của khách sạn')
  await expect(panel(page)).toContainText(vi.booking.quote.transfer)

  await panel(page).getByRole('button', { name: vi.booking.quote.change }).click()
  await enqueue(
    request,
    'createQuote',
    quoted({
      bookingMode: 'REQUEST',
      deposit: { ...deposit, required: false, requiredAmount: '0' },
    }),
    1,
  )
  await quoteButton(page, vi).click()
  await expect(panel(page)).toContainText(vi.booking.results.modeRequest)
  await expect(panel(page)).toContainText(vi.booking.quote.request)
  await expect(panel(page)).not.toContainText('Cần đặt cọc')
})

test('lỗi khi báo giá: sức chứa, quy tắc lưu trú, hết phòng, gián đoạn, giới hạn', async ({
  page,
  request,
}) => {
  await page.setViewportSize(DESKTOP)
  const seen = watch(page)
  await open(page, `/rooms?${query('&room=double-room:1', 5)}`)
  await quoteButton(page, vi).click()
  await expect(panel(page)).toContainText('Các phòng đã chọn không đủ chỗ cho 5 khách')

  await increase(page, 'family-room').click()
  await expect(panel(page)).not.toContainText('không đủ chỗ')
  await enqueue(request, 'createQuote', fixture('error.stay-rule-violation'), 1)
  await quoteButton(page, vi).click()
  await expect(panel(page)).toContainText(/Khách sạn (yêu cầu|nhận)|Cần đặt trước|Mỗi lần đặt/)
  const changeDates = panel(page).getByRole('button', {
    name: vi.booking.results.changeDates,
  })
  if (await changeDates.count()) {
    await changeDates.click()
    await expect(page.locator('[role="dialog"]')).toBeVisible()
    await page.keyboard.press('Escape')
    // Website không tự chặn theo quy tắc: lần gửi sau vẫn đi.
    await increase(page, 'double-room').click()
  }

  await forget(request)
  await enqueue(request, 'createQuote', { kind: 'disconnect' }, 1)
  const retry = panel(page).locator('button', {
    hasText: new RegExp(`${vi.booking.selection.submit}|${vi.states.retry}`),
  })
  await retry.click()
  await expect(panel(page)).toContainText(vi.booking.problems.quoteFailed.title)
  await expect(panel(page)).toContainText('Phòng gia đình × 1')

  await enqueue(request, 'createQuote', fixture('error.rate-limited', { 'Retry-After': '3' }), 1)
  await panel(page).getByRole('button', { name: vi.states.retry }).click()
  await expect(panel(page)).toContainText(vi.booking.limited.title)
  await expect(panel(page).getByRole('button', { name: /Thử lại sau \d giây/ })).toBeDisabled()
  const before = (await operations(request)).length
  await expect(quoteButton(page, vi)).toBeEnabled({ timeout: 8000 })
  expect((await operations(request)).length).toBe(before)
  expect(seen.errors).toEqual([])
})

test('hết phòng khi báo giá: nêu loại phòng và làm mới danh sách', async ({ page, request }) => {
  await page.setViewportSize(DESKTOP)
  await open(page, `/rooms?${query('&room=family-room:1')}`)
  await forget(request)
  await enqueue(
    request,
    'createQuote',
    {
      kind: 'raw',
      status: 409,
      headers: { 'Content-Type': 'application/json', 'X-Request-Id': 'req-sold' },
      body: JSON.stringify({
        error: {
          code: 'SOLD_OUT',
          message: 'Sold out',
          retryable: false,
          fields: [],
          details: { roomTypeCode: 'FAM' },
        },
        requestId: 'req-sold',
      }),
    },
    1,
  )
  await enqueue(
    request,
    'searchAvailability',
    availability(
      offer('DBL'),
      offer('FAM', { soldOut: true, availableQuantity: 0, maxSelectable: 0 }),
    ),
    1,
  )
  await quoteButton(page, vi).click()
  await expect(panel(page)).toContainText('Phòng gia đình không còn đủ phòng')
  await expect(row(page, 'family-room')).toContainText(vi.booking.results.soldOut)
  await expect(panel(page)).toContainText(vi.booking.selection.empty)
})

test('danh sách: hết một loại, hết tất cả, rỗng', async ({ page, request }) => {
  await page.setViewportSize(DESKTOP)
  await enqueue(
    request,
    'searchAvailability',
    availability(offer('SGL', { soldOut: true, availableQuantity: 0, maxSelectable: 0 })),
    1,
  )
  await open(page, `/rooms?${query()}`)
  await expect(page.locator('main')).toContainText(vi.booking.results.allSoldOut.title)
  await expect(row(page, 'single-room')).toContainText(vi.booking.results.soldOut)
  await expect(row(page, 'single-room')).not.toContainText('₫')
  await expect(row(page, 'single-room').getByRole('button')).toHaveCount(0)

  await enqueue(request, 'searchAvailability', availability(), 1)
  await open(page, `/rooms?${query()}`)
  await expect(page.getByRole('heading', { name: vi.booking.results.empty.title })).toBeVisible()
})

test('PMS gián đoạn khi tìm: khối trong vỏ, giữ tiêu chí, thử lại', async ({ page, request }) => {
  await page.setViewportSize(DESKTOP)
  await enqueue(request, 'searchAvailability', { kind: 'disconnect' }, 1)
  await open(page, `/rooms?${query()}`)
  await expect(page.getByRole('heading', { name: vi.states.unavailable.title })).toBeVisible()
  await expect(page.locator('header nav').first()).toBeAttached()
  await expect(field(page, vi.search.checkIn)).toContainText(/\d{2}\/\d{2}\/\d{4}/)
  await forget(request)
  await page.locator('main').getByRole('button', { name: vi.states.retry }).click()
  await expect(rows(page)).toHaveCount(3)
  expect(await operations(request)).toEqual(['listRoomTypes', 'searchAvailability'])
})

test('PMS giới hạn khi tìm: nêu số giây, không tự gọi lại', async ({ page, request }) => {
  await page.setViewportSize(DESKTOP)
  await enqueue(
    request,
    'searchAvailability',
    fixture('error.rate-limited', { 'Retry-After': '3' }),
    1,
  )
  await open(page, `/rooms?${query()}`)
  await expect(page.getByRole('heading', { name: vi.booking.limited.title })).toBeVisible()
  const retry = page.locator('main').getByRole('button', { name: /Thử lại/ })
  await expect(retry).toBeDisabled()
  await expect(retry).toBeEnabled({ timeout: 8000 })
  expect((await operations(request)).filter((n) => n === 'searchAvailability')).toHaveLength(1)
  await retry.click()
  await expect(rows(page)).toHaveCount(3)
})

test('giới hạn của website trên route thật: 429 kèm giây chờ, 0 lời gọi PMS', async ({ request }, {
  project,
}) => {
  // Hai trình duyệt có thể dùng chung một server: mỗi dự án một địa chỉ khách.
  const client = project.name === 'webkit' ? '192.0.2.78' : '192.0.2.77'
  const send = () =>
    request.post('/api/booking/availability', {
      headers: { origin: E2E_ORIGIN, 'x-client-ip': client },
      data: { locale: 'vi', checkIn: IN, checkOut: OUT, adults: 2, children: 0 },
    })
  for (let index = 0; index < 20; index += 1) expect((await send()).status()).toBe(200)
  await forget(request)
  const refused = await send()
  expect(refused.status()).toBe(429)
  expect(Number(refused.headers()['retry-after'])).toBeGreaterThan(0)
  expect(refused.headers()['cache-control']).toBe('no-store')
  expect(await operations(request)).toEqual([])
  expect((await request.get('/api/booking/availability')).status()).toBe(405)
})

test('đặt phòng đóng: ô vô hiệu, có liên hệ, không giá, không gọi tìm', async ({
  page,
  request,
}) => {
  await page.setViewportSize(DESKTOP)
  await enqueue(request, 'getSiteConfig', siteConfigScenario({ bookingEnabled: false }))
  for (const path of ['/', '/rooms', `/rooms?${query()}`, '/rooms/double-room']) {
    await open(page, path)
    await expect(page.locator('main form button[type="submit"]')).toBeDisabled()
    await expect(page.locator('main')).toContainText(vi.states.bookingClosed.title)
    await expect(page.locator('main')).not.toContainText('₫')
  }
  expect((await operations(request)).filter((n) => n === 'searchAvailability')).toEqual([])
})

test('PMS từ chối vì đóng đặt phòng khi tìm', async ({ page, request }) => {
  await enqueue(request, 'searchAvailability', fixture('error.booking-unavailable'), 1)
  await open(page, `/rooms?${query()}`)
  await expect(page.locator('main')).toContainText(vi.states.bookingClosed.title)
  await expect(page.locator('main form button[type="submit"]')).toBeDisabled()
})

test('chi tiết phòng: kiểm tra tại chỗ rồi "Chọn phòng này"', async ({ page, request }) => {
  await page.setViewportSize(DESKTOP)
  const seen = watch(page)
  await open(page, '/rooms/double-room')
  const stay = page.getByRole('region', { name: vi.rooms.stay.title })
  await pickRange(page, vi)
  await forget(request)
  await enqueue(request, 'searchAvailability', { kind: 'disconnect' }, 1)
  await stay.getByRole('button', { name: vi.search.check }).click()
  await expect(stay).toContainText(vi.booking.stayCheck.failed.title)
  await enqueue(
    request,
    'searchAvailability',
    availability(offer('DBL', { soldOut: true, maxSelectable: 0 })),
    1,
  )
  await stay.getByRole('button', { name: vi.states.retry }).click()
  await expect(stay).toContainText(vi.booking.results.soldOut)
  await stay.getByRole('button', { name: vi.booking.results.changeDates }).click()
  await expect(page.locator('[role="dialog"]')).toBeVisible()
  await cell(page, day(4)).first().click()
  await page.getByRole('button', { name: vi.search.done, exact: true }).click()

  await enqueue(request, 'searchAvailability', availability(offer('SGL')), 1)
  await stay.getByRole('button', { name: vi.search.check }).click()
  await expect(stay).toContainText(vi.booking.stayCheck.notListed)

  await pickRange(page, vi)
  await forget(request)
  await stay.getByRole('button', { name: vi.search.check }).click()
  await expect(stay).toContainText('3.400.000')
  await expect(stay).toContainText(vi.booking.results.available)
  expect(await operations(request)).toEqual(['listRoomTypes', 'searchAvailability'])
  await expect(stay.getByRole('link', { name: vi.rooms.contactHotel })).toBeVisible()
  seen.documents.length = 0
  await stay.getByRole('button', { name: vi.booking.stayCheck.choose }).click()
  await expect(page).toHaveURL(`${E2E_ORIGIN}/rooms?${query('&room=double-room:1')}`)
  await expect(panel(page)).toContainText('Phòng đôi × 1')
  expect(seen.documents).toEqual([])
  expect(seen.errors).toEqual([])
})

// STG-WEB-BUG-04: số lượng đã chọn đi cùng link "Xem chi tiết" và trở về danh sách qua "Chọn phòng này".
for (const { locale, messages, prefix, double } of [
  { locale: 'vi', messages: vi, prefix: '', double: 'Phòng đôi' },
  { locale: 'en', messages: en, prefix: '/en', double: 'Double Room' },
]) {
  test(`chi tiết phòng giữ số lượng đã chọn khi quay về danh sách (${locale})`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize(DESKTOP)
    const seen = watch(page)
    const many = availability(offer('DBL', { availableQuantity: 5, maxSelectable: 5 }))
    await enqueue(request, 'searchAvailability', many, 1)
    await open(page, `${prefix}/rooms?${query('&room=double-room:3')}`)
    await expect(panel(page)).toContainText(`${double} × 3`)

    // Link chi tiết mang đúng số lượng; ngày và số khách do trang chi tiết quyết định.
    await row(page, 'double-room')
      .getByRole('link', { name: new RegExp(messages.booking.results.details) })
      .click()
    await expect(page).toHaveURL(`${E2E_ORIGIN}${prefix}/rooms/double-room?room=double-room:3`)
    const stay = page.getByRole('region', { name: messages.rooms.stay.title })
    await pickRange(page, messages, day(4), day(7))
    await forget(request)
    await enqueue(request, 'searchAvailability', many, 2)
    await stay.getByRole('button', { name: messages.search.check }).click()
    await expect(stay).toContainText(messages.booking.results.available)
    seen.documents.length = 0
    await stay.getByRole('button', { name: messages.booking.stayCheck.choose }).click()

    // Ngày mới, số lượng cũ; danh sách tìm lại với ngày mới (không dùng giá cũ).
    const next = `checkIn=${day(4)}&checkOut=${day(7)}&adults=2&children=0&room=double-room:3`
    await expect(page).toHaveURL(`${E2E_ORIGIN}${prefix}/rooms?${next}`)
    await expect(panel(page)).toContainText(`${double} × 3`)
    await expect(row(page, 'double-room').locator('output')).toHaveText('3')
    await expect(row(page, 'double-room')).toHaveAttribute('data-selected', 'true')
    expect(seen.documents).toEqual([])
    expect(seen.errors).toEqual([])
    const searches = (await pmsRequests(request)).filter(
      (r) => r.operation === 'searchAvailability',
    )
    expect(searches.length).toBeGreaterThanOrEqual(2)
  })

  test(`chi tiết phòng: số lượng cũ vượt phòng trống mới thì cắt và báo (${locale})`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize(DESKTOP)
    await open(page, `${prefix}/rooms/double-room?room=double-room:3`)
    const stay = page.getByRole('region', { name: messages.rooms.stay.title })
    await pickRange(page, messages)
    await forget(request)
    // Chi tiết thấy còn 2; danh sách tìm lại cũng chỉ còn 2.
    await enqueue(request, 'searchAvailability', availability(offer('DBL')), 2)
    await stay.getByRole('button', { name: messages.search.check }).click()
    await expect(stay).toContainText(messages.booking.results.available)
    await stay.getByRole('button', { name: messages.booking.stayCheck.choose }).click()
    await expect(page).toHaveURL(`${E2E_ORIGIN}${prefix}/rooms?${query('&room=double-room:2')}`)
    await expect(panel(page)).toContainText(`${double} × 2`)
    await expect(panel(page)).toContainText(messages.booking.selection.dropped)
    await expect(row(page, 'double-room').locator('output')).toHaveText('2')
  })
}

test('chi tiết phòng: hết phòng thì không có nút chọn; vào thẳng hoặc số lượng 0 thì chọn 1', async ({
  page,
  request,
}) => {
  await page.setViewportSize(DESKTOP)
  await open(page, '/rooms/double-room?room=double-room:3')
  const stay = page.getByRole('region', { name: vi.rooms.stay.title })
  await pickRange(page, vi)
  await forget(request)
  await enqueue(
    request,
    'searchAvailability',
    availability(offer('DBL', { soldOut: true, maxSelectable: 0 })),
    1,
  )
  await stay.getByRole('button', { name: vi.search.check }).click()
  await expect(stay).toContainText(vi.booking.results.soldOut)
  await expect(stay.getByRole('button', { name: vi.booking.stayCheck.choose })).toHaveCount(0)

  // Tham số sai dạng hoặc số lượng 0 coi như chưa chọn.
  for (const bad of ['room=double-room:0', 'room=double-room:x', 'room=family-room:2']) {
    await open(page, `/rooms/double-room?${bad}`)
    await pickRange(page, vi)
    await forget(request)
    await enqueue(request, 'searchAvailability', availability(offer('DBL')), 2)
    await stay.getByRole('button', { name: vi.search.check }).click()
    await expect(stay).toContainText(vi.booking.results.available)
    await stay.getByRole('button', { name: vi.booking.stayCheck.choose }).click()
    await expect(page).toHaveURL(`${E2E_ORIGIN}/rooms?${query('&room=double-room:1')}`)
  }
})

test('bộ chọn ngày bằng bàn phím: mở, di chuyển, chọn, Escape trả focus', async ({ page }) => {
  await page.setViewportSize(DESKTOP)
  await open(page, `/rooms?${query()}`)
  const checkIn = field(page, vi.search.checkIn)
  await checkIn.focus()
  await page.keyboard.press('Enter')
  const popover = page.locator('[role="dialog"]')
  await expect(popover).toBeVisible()
  await expect(cell(page, IN).first()).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(cell(page, day(4)).first()).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(popover).toContainText(vi.search.checkOut)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Space')
  await expect(field(page, vi.search.checkOut)).toContainText(
    day(11).split('-').reverse().join('/'),
  )
  await page.keyboard.press('Escape')
  await expect(popover).toHaveCount(0)
  await expect(field(page, vi.search.checkOut)).toBeFocused()
})

const stayOf = (rates: string[], extra = '') =>
  `checkIn=${IN}&checkOut=${day(3 + rates.length)}&adults=2&children=0${extra}`

for (const { locale, messages, prefix } of [
  { locale: 'vi', messages: vi, prefix: '' },
  { locale: 'en', messages: en, prefix: '/en' },
]) {
  for (const { label, rates, subtotal, average } of [
    { label: 'một đêm', rates: ['1000000'], subtotal: '1000000', average: '1000000' },
    {
      label: 'bảy đêm cùng giá',
      rates: Array<string>(7).fill('1000000'),
      subtotal: '7000000',
      average: '1000000',
    },
    {
      label: 'giá đổi theo đêm',
      rates: ['1000000', '1200000', '1500000'],
      subtotal: '3700000',
      average: '1233333',
    },
  ]) {
    test(`thẻ phòng: giá trung bình một đêm, ${label}, nhiều loại phòng (${locale})`, async ({
      page,
      request,
    }) => {
      const text = messages.booking.results
      await page.setViewportSize(DESKTOP)
      const seen = watch(page)
      const nights = nightly(rates)
      await enqueue(
        request,
        'searchAvailability',
        availability(
          offer('DBL', { nightlyBreakdown: nights, subtotal }),
          offer('FAM', { nightlyBreakdown: nights, subtotal }),
        ),
        1,
      )
      await open(page, `${prefix}/rooms?${stayOf(rates)}`)
      await expect(rows(page)).toHaveCount(2)
      for (const slug of ['double-room', 'family-room']) {
        const card = row(page, slug)
        await expect(card.getByText(text.averagePrice, { exact: true })).toBeVisible()
        await expect(card.getByText(text.averageUnit, { exact: true })).toBeVisible()
        const price = card.locator('p', { hasText: text.averagePrice }).locator('span').nth(1)
        expect(digits(await price.innerText())).toBe(average)
        await expect(price).toHaveCSS('font-size', '22px')
        await expect(card).not.toContainText(text.stayPrice)
        await expect(card.getByRole('table')).toHaveCount(0)
        await expect(card.getByRole('button', { name: new RegExp(text.nightly) })).toHaveCount(0)
        await expect(increase(page, slug)).toBeVisible()
      }
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 })
        expect(await overflow(page), `cuộn ngang ở ${width}`).toBeLessThanOrEqual(0)
        for (const slug of ['double-room', 'family-room']) {
          // Giá và bộ chọn số lượng nằm trong thẻ, không đè lên nhau.
          const card = (await row(page, slug).boundingBox())!
          const price = (await row(page, slug)
            .locator('p', { hasText: text.averagePrice })
            .boundingBox())!
          const add = (await increase(page, slug).boundingBox())!
          for (const box of [price, add]) {
            expect(box.x, `tràn trái ở ${width}`).toBeGreaterThanOrEqual(card.x)
            expect(box.x + box.width, `tràn phải ở ${width}`).toBeLessThanOrEqual(
              card.x + card.width + 0.5,
            )
          }
          const apart =
            add.x >= price.x + price.width - 0.5 || add.y >= price.y + price.height - 0.5
          expect(apart, `đè nhau ở ${width}`).toBe(true)
        }
      }
      expect(seen.errors).toEqual([])
    })
  }
}

test('báo giá vẫn có giá từng đêm và tổng của PMS, không tính từ giá trung bình', async ({
  page,
  request,
}) => {
  await page.setViewportSize(DESKTOP)
  const rates = ['1000000', '1200000', '1500000']
  await enqueue(
    request,
    'searchAvailability',
    availability(offer('DBL', { nightlyBreakdown: nightly(rates), subtotal: '3700000' })),
    1,
  )
  await enqueue(
    request,
    'createQuote',
    quoted({
      total: '7400000',
      rooms: [{ roomTypeCode: 'DBL', quantity: 2, nightlyBreakdown: nightly(rates) }],
    }),
    1,
  )
  await open(page, `/rooms?${stayOf(rates)}`)
  await expect(row(page, 'double-room')).toContainText('1.233.333')
  await increase(page, 'double-room').click()
  await increase(page, 'double-room').click()
  await quoteButton(page, vi).click()
  await expect(panel(page).getByRole('heading', { name: vi.booking.quote.title })).toBeVisible()
  // Tổng của PMS (7.400.000), không phải 1.233.333 nhân số đêm và số phòng (7.399.998).
  await expect(panel(page)).toContainText('7.400.000')
  await expect(panel(page)).not.toContainText('1.233.333')
  expect(
    (await panel(page).getByRole('table').locator('td').allTextContents()).map(digits),
  ).toEqual(rates)
})

for (const timezoneId of ['Pacific/Kiritimati', 'America/Los_Angeles']) {
  test.describe(`múi giờ ${timezoneId}`, () => {
    test.use({ timezoneId })

    test('cùng ngày, cùng giá, cùng ô lịch', async ({ page }) => {
      await page.setViewportSize(DESKTOP)
      await open(page, `/rooms?${query()}`)
      const [year, month, date] = IN.split('-')
      await expect(field(page, vi.search.checkIn)).toContainText(`Th 5, ${date}/${month}/${year}`)
      await expect(row(page, 'double-room')).toContainText('1.133.333')
      await field(page, vi.search.checkIn).click()
      await expect(cell(page, IN).first()).toHaveText(String(Number(date)))
    })
  })
}

test.describe('không có JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('biểu mẫu của trình duyệt đưa tới trang kết quả dựng ở server', async ({ page }) => {
    await page.goto('/en')
    await page.locator('input[name="checkIn"]').fill(IN)
    await page.locator('input[name="checkOut"]').fill(OUT)
    await page.locator('select[name="adults"]').selectOption('3')
    await page.getByRole('button', { name: en.search.submit }).click()
    await expect(page).toHaveURL(new RegExp(`/en/rooms\\?checkIn=${IN}&checkOut=${OUT}&adults=3`))
    await expect(page.locator('main article[data-slug]')).toHaveCount(3)
    // Giá trung bình một đêm của Double Room (3.400.000 / 3 đêm), dựng ở server.
    await expect(page.locator('main')).toContainText('₫1,133,333')
    await expect(page.locator('main')).toContainText(en.booking.results.averagePrice)
  })
})

for (const width of [320, 390, 768, 1280, 1440]) {
  test(`${width}px: kết quả và báo giá không cuộn ngang`, async ({ page, request }) => {
    await page.setViewportSize({ width, height: 800 })
    // Giá rất lớn.
    await enqueue(
      request,
      'searchAvailability',
      availability(offer('DBL', { subtotal: '123456789012345', maxSelectable: 20 }), offer('FAM')),
      1,
    )
    await open(page, `/rooms?${query('&room=double-room:20', 20)}`)
    await expect(rows(page)).toHaveCount(2)
    expect(await overflow(page)).toBeLessThanOrEqual(0)
    await field(page, vi.search.checkIn).click()
    await expect(page.locator('[data-day] button').first()).toBeVisible()
    expect(await overflow(page)).toBeLessThanOrEqual(0)
    const box = (await page.locator('[data-day] button').first().boundingBox())!
    expect(Math.round(box.height)).toBeGreaterThanOrEqual(44)
    if (width >= 360) expect(Math.round(box.width)).toBeGreaterThanOrEqual(44)
    await page.keyboard.press('Escape')
  })
}

test('mobile: bộ chọn toàn màn hình, thanh dính đáy, báo giá trong tấm trượt', async ({ page }) => {
  await page.setViewportSize(MOBILE)
  await open(page, `/rooms?${query()}`)
  const bar = page.locator('[data-booking-bar]')
  await expect(bar).toHaveCount(0)
  await field(page, vi.search.checkIn).click()
  const full = page.locator('dialog[open]')
  expect(await full.boundingBox()).toMatchObject({ x: 0, y: 0, width: 390 })
  await full.getByRole('button', { name: vi.ui.close }).click()
  await expect(field(page, vi.search.checkIn)).toBeFocused()

  await increase(page, 'double-room').click()
  await expect(bar).toContainText('1 phòng đã chọn')
  await expect(panel(page)).toBeHidden()
  await bar.getByRole('button', { name: vi.booking.selection.submit }).click()
  const sheet = page.locator('dialog[open]')
  await expect(sheet.getByRole('heading', { name: vi.booking.quote.title })).toBeVisible()
  expect((await sheet.boundingBox())!.height).toBeLessThanOrEqual(0.9 * 844 + 1)
  expect(await overflow(page)).toBeLessThanOrEqual(0)
  await sheet.getByRole('button', { name: vi.ui.close }).first().click()
  // Đóng tấm trượt không mất báo giá.
  await expect(bar).toContainText('3.400.000')
  await bar.getByRole('button', { name: vi.booking.quote.view }).click()
  await expect(page.locator('dialog[open]')).toContainText('3.400.000')
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog[open]')).toHaveCount(0)

  // Mục cuối trang không bị thanh che.
  const last = rows(page)
    .last()
    .getByRole('button', { name: /^Tăng / })
  await last.focus()
  const [target, dock] = [await last.boundingBox(), await bar.boundingBox()]
  expect(target!.y + target!.height).toBeLessThanOrEqual(dock!.y + 1)
})

test('tablet: một cột, panel dưới danh sách, thanh dính đáy đưa tới báo giá', async ({ page }) => {
  await page.setViewportSize(TABLET)
  await open(page, `/rooms?${query('&room=double-room:1')}`)
  const [list, aside] = [await rows(page).last().boundingBox(), await panel(page).boundingBox()]
  expect(aside!.y).toBeGreaterThan(list!.y)
  const bar = page.locator('[data-booking-bar]')
  await bar.getByRole('button', { name: vi.booking.selection.submit }).click()
  await expect(panel(page).getByRole('heading', { name: vi.booking.quote.title })).toBeInViewport()
  await expect(page.locator('dialog[open]')).toHaveCount(0)
})

/** Cỡ chữ và giãn dòng đang hiển thị (px). */
const type = (locator: Locator) =>
  locator.evaluate((node) => {
    const style = getComputedStyle(node)
    return [parseFloat(style.fontSize), Math.round(parseFloat(style.lineHeight) * 10) / 10]
  })

/** Chữ của các phần tử vượt mép phải của khối. */
const spill = (block: Locator) =>
  block.evaluate((node) => {
    const edge = node.getBoundingClientRect().right + 0.5
    return [...node.querySelectorAll('*')]
      .filter((item) => item.getClientRects().length > 0 && !item.closest('.sr-only, caption'))
      .filter((item) => item.getBoundingClientRect().right > edge)
      .map((item) => item.textContent?.trim().slice(0, 40))
  })

for (const { locale, messages, prefix } of [
  { locale: 'vi', messages: vi, prefix: '' },
  { locale: 'en', messages: en, prefix: '/en' },
]) {
  test(`cỡ chữ của báo giá ở /rooms, 1440 → 320 (${locale})`, async ({ page, request }) => {
    const text = messages.booking
    await page.setViewportSize(DESKTOP)
    const seen = watch(page)
    await open(page, `${prefix}/rooms?${query('&room=double-room:1')}`)
    await enqueue(
      request,
      'createQuote',
      quoted({
        total: '123400000',
        deposit: {
          policyRevision: 4,
          type: 'PERCENTAGE',
          percentage: '50',
          required: true,
          requiredAmount: '61700000',
          currency: 'VND',
          depositDeadlineHours: 24,
          graceMinutes: 30,
          text: 'Đặt cọc 50% bằng chuyển khoản.',
        },
      }),
      1,
    )
    await quoteButton(page, messages).click()
    await expect(panel(page).getByRole('heading', { name: text.quote.title })).toBeVisible()
    for (const width of [1440, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 })
      let block = panel(page)
      if (width < 768) {
        const sheet = page.locator('dialog[open]')
        if ((await sheet.count()) === 0) {
          await page
            .locator('[data-booking-bar]')
            .getByRole('button', { name: new RegExp(`^${text.quote.view}`) })
            .click()
        }
        block = sheet
        await expect(sheet.getByRole('heading', { name: text.quote.title })).toBeVisible()
      }
      const at = `ở ${width}`
      const room = block.getByText(/ × 1$/).first()
      // Đổi khung thì khối báo giá dựng lại: mọi lần đọc kiểu chữ đều chờ cho khối mới ổn định.
      const size = (item: Locator) => expect.poll(() => type(item), { message: at })
      await size(room).toEqual([18, 27])
      await expect(room).toHaveCSS('font-weight', '600')
      const toggle = block.getByRole('button', { name: new RegExp(`^${text.results.nightly}:`) })
      await expect(toggle, at).toHaveCSS('font-size', '16px')
      await expect(block.getByText(text.quote.perRoom), at).toHaveCSS('font-size', '15px')
      const nights = block.getByRole('table')
      await size(nights.locator('th').first()).toEqual([16, 24])
      await size(nights.locator('td').first()).toEqual([16, 24])
      await expect(block.getByText(text.results.modeInstant, { exact: true }), at).toHaveCSS(
        'font-size',
        '15px',
      )
      for (const name of [text.quote.cancellation, text.quote.deposit]) {
        const title = block.getByRole('heading', { level: 3, name, exact: true })
        await size(title).toEqual([16, 24])
        await expect(title).toHaveCSS('font-weight', '600')
      }
      for (const words of ['Hủy trước 24 giờ', 'Đặt cọc 50% bằng chuyển khoản.']) {
        await size(block.getByText(words)).toEqual([16, 24])
      }
      const policy = block.getByRole('link', { name: text.quote.cancellationLink })
      await expect(policy, at).toHaveCSS('font-size', '16px')
      // Tổng tiền và nút chính giữ cỡ.
      await expect(block.locator('b', { hasText: /123[.,]400[.,]000/ })).toHaveCSS(
        'font-size',
        '22px',
      )
      const main = block.getByRole('link', { name: text.quote.contact })
      expect((await main.boundingBox())!.height, at).toBeGreaterThanOrEqual(48)
      await expect(main).toHaveCSS('font-size', '16px')
      expect(await spill(block), `tràn khối ${at}`).toEqual([])
      expect(await overflow(page), `cuộn ngang ${at}`).toBeLessThanOrEqual(0)
      if (width === 1440) expect((await panel(page).boundingBox())!.width).toBe(336)
    }
    expect(seen.errors).toEqual([])
  })

  test(`cỡ chữ của kiểm tra kỳ lưu trú ở chi tiết phòng, 1440 → 320 (${locale})`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize(DESKTOP)
    const seen = watch(page)
    await open(page, `${prefix}/rooms/double-room`)
    const stay = page.getByRole('region', { name: messages.rooms.stay.title })
    await pickRange(page, messages)
    await enqueue(
      request,
      'searchAvailability',
      availability(
        offer('DBL', {
          nightlyBreakdown: nightly(['11000000', '12200000', '12200000']),
          subtotal: '35400000',
        }),
      ),
      1,
    )
    await stay.getByRole('button', { name: messages.search.check }).click()
    await expect(stay).toContainText(messages.booking.results.available)
    for (const width of [1440, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 })
      const at = `ở ${width}`
      const title = stay.locator('p', { hasText: messages.booking.stayCheck.nightly })
      expect(await type(title), at).toEqual([16, 24])
      await expect(title).toHaveCSS('font-weight', '600')
      const date = stay.getByRole('table').locator('th').first()
      const price = stay.getByRole('table').locator('td').first()
      expect(await type(date), at).toEqual([16, 24])
      expect(await type(price), at).toEqual([16, 24])
      await expect(price).toHaveCSS('font-weight', '600')
      // Hàng giá một dòng, không đệm thêm.
      expect((await price.boundingBox())!.height, at).toBeLessThanOrEqual(30)
      await expect(stay.locator('b', { hasText: /35[.,]400[.,]000/ })).toHaveCSS(
        'font-size',
        '22px',
      )
      expect(await spill(stay), `tràn khối ${at}`).toEqual([])
      expect(await overflow(page), `cuộn ngang ${at}`).toBeLessThanOrEqual(0)
    }
    expect(seen.errors).toEqual([])
  })
}

const boxOf = async (locator: Locator) => (await locator.boundingBox())!

for (const { locale, messages, prefix } of [
  { locale: 'vi', messages: vi, prefix: '' },
  { locale: 'en', messages: en, prefix: '/en' },
]) {
  test(`chi tiết phòng: cột đặt phòng độc lập, giá đêm tối đa 5 dòng (chưa chọn, 1, 5, 10, 30 đêm; ${locale})`, async ({
    page,
  }) => {
    test.slow()
    const text = messages.booking.stayCheck
    await page.setViewportSize(DESKTOP)
    const seen = watch(page)
    await open(page, `${prefix}/rooms/double-room`)
    const gallery = page.getByRole('group', { name: messages.rooms.gallery.label })
    const stay = page.getByRole('region', { name: messages.rooms.stay.title })
    const tabs = page.getByRole('tablist')
    const rows = stay.getByRole('table').locator('tr')
    const total = stay.locator('b', { hasText: /\d/ })
    const showAll = stay.getByRole('button', { name: text.showAll })
    const showFewer = stay.getByRole('button', { name: text.showFewer })

    // Chưa chọn ngày: hai vùng, cột phải rộng 390 (khoảng 30%); tab nằm ngay dưới ảnh và giới thiệu.
    const intro = await boxOf(page.locator('main h1').locator('..'))
    const photo = await boxOf(gallery)
    const start = await boxOf(tabs)
    const side = await boxOf(stay)
    const below = Math.max(photo.y + photo.height, intro.y + intro.height)
    expect(start.y - below).toBeGreaterThanOrEqual(0)
    expect(start.y - below).toBeLessThanOrEqual(17)
    expect(start.x + start.width).toBeLessThanOrEqual(side.x - 23)
    expect(Math.round(start.width)).toBe(Math.round(intro.x + intro.width - photo.x))
    expect(Math.round(side.width)).toBe(390)
    await expect(stay.getByRole('table')).toHaveCount(0)

    for (const nights of [1, 5, 10, 30]) {
      await pickRange(page, messages, IN, day(3 + nights))
      await stay.getByRole('button', { name: messages.search.check }).click()
      await expect(stay).toContainText(messages.booking.results.available)
      await expect(rows, `${nights} đêm`).toHaveCount(Math.min(nights, 5))
      await expect(showAll).toHaveCount(nights > 5 ? 1 : 0)
      const price = await total.innerText()
      const unmoved = async () => {
        const now = await boxOf(tabs)
        const scrolled = await page.evaluate(() => window.scrollY)
        expect(Math.round(now.y + scrolled), `${nights} đêm: tab đứng yên`).toBe(
          Math.round(start.y),
        )
      }
      await page.evaluate(() => window.scrollTo(0, 0))
      await unmoved()
      if (nights > 5) {
        await showAll.click()
        await expect(rows).toHaveCount(nights)
        await expect(showFewer).toHaveAttribute('aria-expanded', 'true')
        // Tổng của PMS là cho cả kỳ, không đổi theo số dòng đang thấy.
        expect(await total.innerText()).toBe(price)
        const shown = await stay.getByRole('table').locator('td').allInnerTexts()
        expect(shown.reduce((sum, item) => sum + Number(digits(item)), 0)).toBe(
          Number(digits(price)),
        )
        await page.evaluate(() => window.scrollTo(0, 0))
        await unmoved()
        expect((await boxOf(stay)).height).toBeGreaterThan(side.height)
        await showFewer.click()
        await expect(rows).toHaveCount(5)
        expect(await total.innerText()).toBe(price)
        await showAll.click()
      } else {
        const shown = await stay.getByRole('table').locator('td').allInnerTexts()
        expect(shown.reduce((sum, item) => sum + Number(digits(item)), 0)).toBe(
          Number(digits(price)),
        )
      }
      expect(await overflow(page)).toBeLessThanOrEqual(0)
    }

    // Tablet, mobile giữ thứ tự một cột: ảnh, giới thiệu, kiểm tra lưu trú, tab. Đang mở 30 đêm.
    for (const width of [1280, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 })
      const [a, b, c] = [await boxOf(gallery), await boxOf(stay), await boxOf(tabs)]
      if (width >= 1280) {
        expect(c.y).toBeLessThan(b.y + b.height)
        expect(c.x + c.width).toBeLessThanOrEqual(b.x - 23)
      } else {
        const about = await boxOf(page.locator('main h1').locator('..'))
        expect(about.y).toBeGreaterThanOrEqual(a.y + a.height)
        expect(b.y).toBeGreaterThanOrEqual(about.y + about.height)
        expect(c.y).toBeGreaterThanOrEqual(b.y + b.height)
        expect(Math.round(c.width)).toBe(Math.round(b.width))
      }
      // Không còn ảnh phụ trong khối tab; nội dung tab dùng hết bề ngang vùng trái.
      const panels = page.locator('main [role="tabpanel"]')
      await expect(panels.locator('img')).toHaveCount(0)
      await expect(tabs.locator('..').locator('img')).toHaveCount(0)
      const shownPanel = await boxOf(page.getByRole('tabpanel'))
      expect(Math.round(shownPanel.width), `bề ngang nội dung tab ở ${width}`).toBe(
        Math.round(c.width),
      )
      expect(await gallery.locator('img').count()).toBeGreaterThan(0)
      expect(await spill(stay), `tràn khối ở ${width}`).toEqual([])
      expect(await overflow(page), `cuộn ngang ở ${width}`).toBeLessThanOrEqual(0)
    }
    expect(seen.errors).toEqual([])
  })
}
