import { expect, test, type APIRequestContext, type Page, type Route } from '@playwright/test'
import en from '../messages/en.json'
import vi from '../messages/vi.json'
import { E2E_ORIGIN, MOCK_PMS_ORIGIN } from './support/env'
import { stubMap } from './support/map'
import { enqueue, resetMock } from './support/mock-control'
import type { MockRequest } from './support/mock-pms/server.mjs'

// Quản lý đặt phòng (FE-08) trên bản build production, PMS là mock. Nhóm đầu gọi thẳng các cửa API từ trang web để
// kiểm hành vi thật của trình duyệt (fragment, cookie, header); nhóm sau đi qua giao diện. Các cửa có trần chung mỗi
// phút cho cả website nên ca trình bày thuần dùng câu trả lời dựng sẵn ở trình duyệt.

const TOKEN = 'e2e-link-token-000000000000000000000000000'
/** Dữ liệu chỉ có trong đặt phòng của fixture, không có trong chuỗi giao diện. */
const BOOKING_DATA = /Nguyễn Văn A|Deluxe Double|3\.300\.000/
const SESSION = 'e2e-pms-session-00000000000000000000000000'

let network = 0

test.beforeEach(async ({ request, page }) => {
  await resetMock(request)
  network += 1
  await page.context().setExtraHTTPHeaders({
    'x-client-ip': `10.${(process.pid % 200) + 1}.201.${(network % 250) + 1}`,
  })
})

test.afterEach(async ({ request }) => {
  await resetMock(request)
})

async function pmsCalls(page: Page): Promise<MockRequest[]> {
  const response = await page.request.get(`${MOCK_PMS_ORIGIN}/__mock/requests`)
  const list: MockRequest[] = await response.json()
  return list.filter((item) => item.operation?.includes('Manage'))
}

/** Mọi địa chỉ và header `Referer` mà trình duyệt gửi đi từ lúc này. */
function watchRequests(page: Page): string[] {
  const seen: string[] = []
  page.on('request', (item) => {
    seen.push(`${item.method()} ${item.url()} ${item.headers().referer ?? ''}`)
  })
  return seen
}

const post = (page: Page, action: string, body: object) =>
  page.evaluate(
    async ([name, payload]) => {
      const response = await fetch(`/api/manage-booking/${name}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
      })
      return {
        http: response.status,
        cache: response.headers.get('cache-control'),
        referrer: response.headers.get('referrer-policy'),
        body: (await response.json()) as Record<string, unknown>,
      }
    },
    [action, JSON.stringify(body)] as const,
  )

for (const path of ['/manage-booking', '/en/manage-booking']) {
  test(`${path}: mở liên kết gỡ token khỏi địa chỉ, không gửi token đi đâu, không dùng liên kết`, async ({
    page,
  }) => {
    const seen = watchRequests(page)
    const response = await page.goto(`${path}#token=${TOKEN}`)
    expect(response?.headers()['referrer-policy']).toBe('no-referrer')
    expect(response?.headers()['x-robots-tag']).toContain('noindex')
    await page.waitForLoadState('load')
    await expect.poll(() => page.url()).not.toContain('#')
    // Bộ định tuyến đã chạy (chuyển trang client-side được) mà địa chỉ vẫn sạch.
    await page.locator('footer nav a[href$="/rooms"]').click()
    await expect(page).toHaveURL(/\/rooms$/)
    await page.goBack()
    await expect(page).toHaveURL(new RegExp(`${path}$`))
    expect(await page.evaluate(() => window.location.hash)).toBe('')
    // Đối chứng: bộ theo dõi thật sự thấy các request của trang. Không địa chỉ hay `Referer` nào mang token.
    expect(seen.length).toBeGreaterThan(3)
    expect(seen.filter((line) => line.includes(TOKEN))).toEqual([])
    expect(seen.filter((line) => line.includes('/api/manage-booking'))).toEqual([])
    expect(
      await page.evaluate(() => JSON.stringify([localStorage, sessionStorage, document.cookie])),
    ).not.toContain(TOKEN)
    expect(await pmsCalls(page)).toEqual([])
  })
}

test('liên kết mở ngay trong tab đang ở trang: fragment cũng bị gỡ', async ({ page }) => {
  await page.goto('/manage-booking')
  await page.waitForLoadState('load')
  await page.evaluate((token) => {
    window.location.hash = `token=${token}`
  }, TOKEN)
  await expect.poll(() => page.evaluate(() => window.location.hash)).toBe('')
  expect(await pmsCalls(page)).toEqual([])
})

test('GET và HEAD không tới được PMS', async ({ page }) => {
  for (const action of ['lookup', 'exchange', 'detail', 'cancel', 'close']) {
    const get = await page.request.get(`/api/manage-booking/${action}?token=${TOKEN}`)
    const head = await page.request.head(`/api/manage-booking/${action}`)
    expect([action, get.status(), head.status()]).toEqual([action, 405, 405])
  }
  await page.request.head('/manage-booking')
  expect(await pmsCalls(page)).toEqual([])
})

test('phiên trong trình duyệt: cookie HttpOnly chỉ gửi tới cửa quản lý; tải lại, đổi ngôn ngữ, đóng', async ({
  page,
  request,
}) => {
  await enqueue(
    request,
    'exchangeManageToken',
    {
      kind: 'raw',
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionToken: SESSION,
        expiresAt: new Date(Date.now() + 20 * 60_000).toISOString().replace(/\.\d{3}Z$/, 'Z'),
      }),
    },
    1,
  )
  const cookies: string[] = []
  page.on('request', (item) => {
    void item.allHeaders().then((headers) => {
      if (headers.cookie?.includes('hb_manage')) cookies.push(new URL(item.url()).pathname)
    })
  })
  await page.goto('/manage-booking')

  expect(await post(page, 'detail', { locale: 'vi' })).toMatchObject({ body: { status: 'none' } })
  const sent = await post(page, 'lookup', { reference: '7k3m9q2xda', email: 'e2e@example.com' })
  expect(sent).toMatchObject({
    http: 202,
    cache: 'no-store',
    referrer: 'no-referrer',
    body: { status: 'sent' },
  })

  const opened = await post(page, 'exchange', { token: TOKEN })
  expect(opened.body).toEqual({ status: 'ok' })
  const [cookie, ...others] = (await page.context().cookies()).filter((c) => c.name === 'hb_manage')
  expect(others).toEqual([])
  expect(cookie).toMatchObject({
    httpOnly: true,
    sameSite: 'Strict',
    path: '/api/manage-booking',
    // Bản E2E chạy http://localhost; HTTPS mới có `Secure` (kiểm ở test Vitest).
    secure: false,
  })
  expect(cookie!.value).not.toContain(SESSION)
  expect(cookie!.expires - Date.now() / 1000).toBeLessThanOrEqual(20 * 60 + 1)
  expect(await page.evaluate(() => document.cookie)).not.toContain('hb_manage')

  const shown = await post(page, 'detail', { locale: 'vi' })
  expect(shown.body).toMatchObject({ status: 'ok', booking: { reference: '7K3M9Q2XDA' } })
  // Dữ liệu đặt phòng chỉ đi trong phản hồi API: HTML của trang không có.
  await page.reload()
  // Mã mẫu của biểu mẫu trùng mã của fixture nên kiểm bằng tên khách và loại phòng.
  expect(await page.content()).not.toMatch(BOOKING_DATA)
  expect((await post(page, 'detail', { locale: 'vi' })).body.viewId).toBe(shown.body.viewId)
  await page.goto('/en/manage-booking')
  const english = await post(page, 'detail', { locale: 'en' })
  expect(english.body.viewId).toBe(shown.body.viewId)

  expect((await post(page, 'close', {})).body).toEqual({ status: 'closed' })
  expect((await page.context().cookies()).filter((c) => c.name === 'hb_manage')).toEqual([])
  expect((await post(page, 'detail', { locale: 'en' })).body).toEqual({ status: 'none' })

  expect(cookies.length).toBeGreaterThan(0)
  expect(cookies.filter((path) => !path.startsWith('/api/manage-booking/'))).toEqual([])
  const calls = await pmsCalls(page)
  expect(calls.filter((item) => item.operation === 'exchangeManageToken')).toHaveLength(1)
})

// ---- Giao diện (M2, M3) ----

const DESKTOP = { width: 1440, height: 900 }
const manage = vi.manageBooking

async function sessionFor(request: APIRequestContext, token = SESSION, lifetimeMs = 20 * 60_000) {
  await enqueue(
    request,
    'exchangeManageToken',
    {
      kind: 'raw',
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionToken: token,
        expiresAt: new Date(Date.now() + lifetimeMs).toISOString().replace(/\.\d{3}Z$/, 'Z'),
      }),
    },
    1,
  )
}

const answer = (request: APIRequestContext, operation: string, fixture: string, times = 1) =>
  enqueue(request, operation, { kind: 'fixture', fixture }, times)

const heading = (page: Page, name: string) => page.getByRole('heading', { name, exact: true })
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const operations = async (page: Page, operation: string) =>
  (await pmsCalls(page)).filter((item) => item.operation === operation)

/** Mở liên kết rồi tự bấm xác nhận, tới trang chi tiết. */
async function openBooking(page: Page, token = TOKEN) {
  await page.goto(`/manage-booking#token=${token}`)
  await button(page, manage.link.confirm).click()
  await expect(page).toHaveURL(/\/manage-booking\/booking$/)
}

test.describe('giao diện', () => {
  test.beforeEach(async ({ context, page }) => {
    await stubMap(context)
    await page.setViewportSize(DESKTOP)
  })

  test('ảnh loại phòng (PMS-WEB-05): ghép theo mã ở server, ảnh cùng origin, liên kết giữ phiên; dòng không mã dùng ảnh thay thế', async ({
    page,
    request,
  }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text())
    })
    const roomCalls = async (operation: string) => {
      const response = await page.request.get(`${MOCK_PMS_ORIGIN}/__mock/requests`)
      const list: MockRequest[] = await response.json()
      return list.filter((item) => item.operation === operation).length
    }
    await sessionFor(request)
    await answer(request, 'getManageBooking', 'manage-detail.room-type-code-unavailable', 3)
    await page.route(/\/_next\/image\?url=%2Fmedia%2Froom-types/, (route) =>
      route.fulfill({
        contentType: 'image/webp',
        path: 'public/images/modern-tropical/decoration/palm-frond.webp',
      }),
    )
    await openBooking(page)

    const item = (name: string) =>
      page.locator('main li').filter({ has: page.getByRole('heading', { level: 3, name }) })
    const known = item('Deluxe Double')
    const unknown = item('Family Suite')
    const image = known.locator('img')
    await expect(image).toBeVisible()
    // Byte ảnh của mock không giải mã được nên trình duyệt nhận một ảnh có sẵn. Đường thật tới PMS được hỏi riêng bằng
    // `page.request`, không qua `page.route`; không đếm lời gọi PMS vì bộ tối ưu ảnh có thể đã lưu ảnh này.
    await expect
      .poll(() => image.evaluate((node: HTMLImageElement) => node.naturalWidth))
      .toBeGreaterThan(0)
    const source = await image.evaluate((node: HTMLImageElement) => node.currentSrc)
    expect(source).toContain('%2Fmedia%2Froom-types%2Fdeluxe-double%2F')
    expect(new URL(source).origin).toBe(E2E_ORIGIN)
    expect((await page.request.get(source)).status()).toBe(200)
    await expect(unknown.locator('img')).toHaveCount(0)
    await expect(unknown.getByText(vi.ui.imageUnavailable)).toBeAttached()
    await expect(unknown.getByRole('link')).toHaveCount(0)
    expect(await roomCalls('listRoomTypes')).toBe(1)
    expect(await page.content()).not.toContain('DBL-SEA')

    const frame = (await image.boundingBox())!
    expect([Math.round(frame.width), Math.round(frame.height)]).toEqual([240, 180])
    const name = (await known.getByRole('heading').boundingBox())!
    expect(name.x).toBeGreaterThanOrEqual(frame.x + frame.width)

    await page.setViewportSize({ width: 390, height: 800 })
    const narrow = (await image.boundingBox())!
    expect((await known.getByRole('heading').boundingBox())!.y).toBeGreaterThanOrEqual(
      narrow.y + narrow.height,
    )
    expect(await overflow(page)).toBeLessThanOrEqual(0)
    await page.setViewportSize(DESKTOP)

    await known.getByRole('link', { name: manage.detail.viewRoom }).click()
    await expect(page).toHaveURL(/\/rooms\/deluxe-double$/)
    await page.goBack()
    await expect(known.getByRole('link', { name: manage.detail.viewRoom })).toBeVisible()

    await page.goto('/en/manage-booking/booking')
    await expect(
      known.getByRole('link', { name: en.manageBooking.detail.viewRoom }),
    ).toHaveAttribute('href', '/en/rooms/deluxe-double')
    expect(errors).toEqual([])
  })

  test.describe('hạn theo giờ khách sạn (PMS-WEB-08)', () => {
    // Trình duyệt ở múi giờ khác khách sạn: giờ vẫn là giờ khách sạn do PMS nêu, không phải giờ của máy khách.
    test.use({ timezoneId: 'America/Los_Angeles', locale: 'en-US' })

    test('hạn hủy theo `booking.timeZone` của PMS, VI và EN, không theo múi giờ trình duyệt', async ({
      page,
      request,
    }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text())
      })
      expect(await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone)).toBe(
        'America/Los_Angeles',
      )
      await sessionFor(request)
      await answer(request, 'getManageBooking', 'manage-detail.time-zone-other', 2)
      await openBooking(page)
      const deadline = (label: string) =>
        page.locator('dt', { hasText: label }).locator('xpath=..').filter({ visible: true })
      await expect(deadline(manage.detail.freeCancellationUntil)).toContainText(
        '14:00, Th 3, 29/09/2026 (giờ khách sạn, Asia/Singapore (GMT+8))',
      )
      await page.goto('/en/manage-booking/booking')
      await expect(deadline(en.manageBooking.detail.freeCancellationUntil)).toContainText(
        '14:00, Tue, 29 Sep 2026 (hotel time, Asia/Singapore (GMT+8))',
      )
      expect(errors).toEqual([])
    })
  })

  for (const [path, messages] of [
    ['/manage-booking', vi],
    ['/en/manage-booking', en],
  ] as const) {
    test(`${path}: tra cứu → "kiểm tra email", không nhắc lại dữ liệu, một lời gọi`, async ({
      page,
    }) => {
      const t = messages.manageBooking
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text())
      })
      await page.goto(path)
      await expect(heading(page, t.hero.title)).toBeVisible()
      await button(page, t.lookup.submit).click()
      await expect(page.getByRole('alert').first()).toBeFocused()
      await page.getByLabel(t.lookup.reference).fill('7k3m 9q2xda')
      await page.getByLabel(t.lookup.email).fill('e2e.guest@example.com')
      await button(page, t.lookup.submit).click()
      await expect(heading(page, t.sent.title)).toBeFocused()
      await expect(page).toHaveURL(new RegExp(`${path}$`))
      const main = await page.locator('main').innerText()
      expect(main).not.toMatch(/7K3M9Q2XDA|e2e\.guest/)
      expect(await operations(page, 'requestManageLink')).toHaveLength(1)
      await button(page, t.sent.back).click()
      await expect(page.getByLabel(t.lookup.email)).toHaveValue('')
      expect(errors).toEqual([])
    })
  }

  test('liên kết → xác nhận → chi tiết; tải lại, đổi ngôn ngữ, Back; đóng phiên', async ({
    page,
    request,
  }) => {
    await sessionFor(request)
    const seen = watchRequests(page)
    await page.goto(`/manage-booking#token=${TOKEN}`)
    await expect(heading(page, manage.link.title)).toBeFocused()
    expect(await operations(page, 'exchangeManageToken')).toEqual([])
    await button(page, manage.link.confirm).click()
    await expect(page).toHaveURL(/\/manage-booking\/booking$/)
    await expect(
      heading(page, manage.status['deposit-awaiting'].title).or(
        heading(page, manage.status.confirmed.title),
      ),
    ).toBeVisible()
    await expect(page.getByText('7K3M9Q2XDA').filter({ visible: true }).first()).toBeVisible()
    // Dữ liệu đặt phòng chỉ đi trong phản hồi API.
    const html = await (await page.request.get('/manage-booking/booking')).text()
    expect(html).not.toMatch(BOOKING_DATA)

    await page.reload()
    await expect(page.getByText('7K3M9Q2XDA').filter({ visible: true }).first()).toBeVisible()
    await page.locator('footer a[hreflang="en"]').filter({ visible: true }).click()
    await expect(page).toHaveURL(/\/en\/manage-booking\/booking$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(en.manageBooking.detail.title)
    await expect(page.getByText('Wed, 30 Sep 2026').first()).toBeVisible()
    await page.goBack()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(manage.detail.title)
    expect(page.url()).not.toContain(TOKEN)

    await button(page, manage.actions.close).click()
    await expect(heading(page, manage.states.closed.title)).toBeVisible()
    await expect(page.getByText('7K3M9Q2XDA')).toHaveCount(0)
    await page.reload()
    await expect(heading(page, manage.states.unverified.title)).toBeVisible()

    expect(await operations(page, 'exchangeManageToken')).toHaveLength(1)
    // Mỗi lần mở, tải lại, đổi ngôn ngữ, Back đọc đúng một lần: không lời gọi thừa khi chuyển từ trang xác nhận.
    expect(await operations(page, 'getManageBooking')).toHaveLength(4)
    expect(seen.filter((line) => line.includes(TOKEN) || line.includes(SESSION))).toEqual([])
    expect(
      await page.evaluate(() => JSON.stringify([localStorage, sessionStorage, document.cookie])),
    ).not.toMatch(/7K3M9Q2XDA|e2e-/)
  })

  test('vào thẳng chi tiết khi chưa xác minh: không dữ liệu, không gọi PMS', async ({ page }) => {
    await page.goto('/manage-booking/booking')
    await expect(heading(page, manage.states.unverified.title)).toBeVisible()
    await expect(page.getByText('7K3M9Q2XDA')).toHaveCount(0)
    expect(await pmsCalls(page)).toEqual([])
    await page.locator('main').getByRole('link', { name: manage.actions.requestLink }).click()
    await expect(heading(page, manage.lookup.title)).toBeVisible()
  })

  test('hết hạn phiên: dữ liệu đang hiện tự biến mất', async ({ page, request }) => {
    await sessionFor(request, SESSION, 8_000)
    await openBooking(page)
    await expect(page.getByText('7K3M9Q2XDA').filter({ visible: true }).first()).toBeVisible()
    await expect(heading(page, manage.states.expired.title)).toBeVisible({ timeout: 15_000 })
    await expect(page.getByText('7K3M9Q2XDA')).toHaveCount(0)
  })

  test('hủy: bàn phím trong hộp xác nhận; đang gửi thì không đóng được; một lần hủy', async ({
    page,
    request,
  }) => {
    await sessionFor(request)
    await openBooking(page)
    const open = button(page, manage.actions.cancel)
    await open.focus()
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog', { name: manage.cancel.title })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('button', { name: manage.cancel.back })).toBeFocused()
    await expect(dialog).toContainText(manage.cancel.transferWarning)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(open).toBeFocused()
    expect(await operations(page, 'cancelManageBooking')).toEqual([])

    await enqueue(request, 'cancelManageBooking', { kind: 'delay', ms: 2000 }, 1)
    await enqueue(
      request,
      'getManageBooking',
      { kind: 'fixture', fixture: 'manage-detail.cancellable' },
      1,
    )
    await answer(request, 'getManageBooking', 'manage-detail.cancelled')
    await open.click()
    await dialog.getByRole('button', { name: manage.cancel.confirm }).dblclick()
    await expect(dialog).toContainText(manage.cancel.busy)
    await page.keyboard.press('Escape')
    await page.keyboard.press('Escape')
    await expect(dialog).toBeVisible()
    await expect(heading(page, manage.status['cancel-success'].title)).toBeVisible()
    await expect(dialog).toBeHidden()
    await expect(button(page, manage.actions.cancel)).toHaveCount(0)
    await expect(page.getByText(vi.booking.status.CANCELLED).first()).toBeVisible()
    expect(await operations(page, 'cancelManageBooking')).toHaveLength(1)
  })

  test('hủy mất phản hồi: chưa rõ, tải lại vẫn chưa rõ, gửi lại cùng khóa', async ({
    page,
    request,
  }) => {
    await sessionFor(request)
    await openBooking(page)
    await expect(button(page, manage.actions.cancel)).toBeVisible()
    await enqueue(request, 'cancelManageBooking', { kind: 'lost-response' }, 1)
    await button(page, manage.actions.cancel).click()
    await button(page, manage.cancel.confirm).click()
    await expect(page.getByText(manage.outcome.unknown.title)).toBeVisible()
    await expect(heading(page, manage.status['cancel-success'].title)).toHaveCount(0)
    await page.reload()
    await expect(page.getByText(manage.outcome.unknown.title)).toBeVisible()
    expect(await operations(page, 'cancelManageBooking')).toHaveLength(1)

    await enqueue(
      request,
      'getManageBooking',
      { kind: 'fixture', fixture: 'manage-detail.cancellable' },
      1,
    )
    await answer(request, 'getManageBooking', 'manage-detail.cancelled')
    await button(page, manage.actions.resend).click()
    await button(page, manage.cancel.confirm).click()
    await expect(heading(page, manage.status['cancel-success'].title)).toBeVisible()
    const cancels = await operations(page, 'cancelManageBooking')
    expect(cancels).toHaveLength(2)
    expect(cancels[1]!.headers['idempotency-key']).toBe(cancels[0]!.headers['idempotency-key'])
  })

  test('liên kết mới: phiên mới không gửi lại lệnh hủy chưa rõ của phiên cũ', async ({
    page,
    request,
  }) => {
    await sessionFor(request)
    await openBooking(page)
    await expect(button(page, manage.actions.cancel)).toBeVisible()
    await enqueue(request, 'cancelManageBooking', { kind: 'disconnect' }, 1)
    await button(page, manage.actions.cancel).click()
    await button(page, manage.cancel.confirm).click()
    await expect(page.getByText(manage.outcome.unknown.title)).toBeVisible()

    await sessionFor(request, `${SESSION}-2`)
    await openBooking(page, `${TOKEN}-2`)
    await expect(button(page, manage.actions.cancel)).toBeVisible()
    await expect(page.getByText(manage.outcome.unknown.title)).toHaveCount(0)
    await expect(button(page, manage.actions.resend)).toHaveCount(0)
    expect(await operations(page, 'cancelManageBooking')).toHaveLength(1)
  })
})

// Đường dẫn cũ trong email (`/manage#token=…`, BE-19 CF-5): chuyển sang trang chuẩn mà không mất token.
test.describe('liên kết email theo đường dẫn cũ', () => {
  // Ký tự của token thật là base64url; phải tới PMS nguyên vẹn.
  const LINK = 'legacy-Link_token-0123456789_ABCdef-ghiJKL'

  test.beforeEach(async ({ context }) => {
    await stubMap(context)
  })

  test('chuyển hướng ở server: 307, header riêng tư, không gửi gì tới PMS', async ({ request }) => {
    for (const [from, to] of [
      ['/manage', '/manage-booking'],
      ['/en/manage', '/en/manage-booking'],
      ['/vi/manage', '/manage-booking'],
    ] as const) {
      for (const method of ['GET', 'HEAD']) {
        const response = await request.fetch(from, { method, maxRedirects: 0 })
        expect([from, response.status()]).toEqual([from, 307])
        expect(new URL(response.headers()['location']!, E2E_ORIGIN).href).toBe(`${E2E_ORIGIN}${to}`)
        expect(response.headers()['cache-control']).toBe('no-store')
        expect(response.headers()['referrer-policy']).toBe('no-referrer')
        expect(response.headers()['x-robots-tag']).toContain('noindex')
      }
    }
    const calls: MockRequest[] = await (
      await request.get(`${MOCK_PMS_ORIGIN}/__mock/requests`)
    ).json()
    expect(calls.filter((item) => item.operation?.includes('Manage'))).toEqual([])
  })

  for (const [from, to, messages] of [
    ['/manage', '/manage-booking', vi],
    ['/en/manage', '/en/manage-booking', en],
    ['/vi/manage', '/manage-booking', vi],
    ['/manage/', '/manage-booking', vi],
  ] as const) {
    test(`${from}#token: sang ${to}, chỉ đổi khi khách bấm, token còn nguyên`, async ({
      page,
      request,
    }) => {
      const t = messages.manageBooking
      await sessionFor(request)
      const seen = watchRequests(page)
      await page.goto(`${from}#token=${LINK}`)
      await expect(heading(page, t.link.title)).toBeVisible()
      await expect(page).toHaveURL(`${E2E_ORIGIN}${to}`)
      expect(await operations(page, 'exchangeManageToken')).toEqual([])
      await button(page, t.link.confirm).click()
      await expect(page).toHaveURL(`${E2E_ORIGIN}${to}/booking`)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(t.detail.title)
      const exchanges = await operations(page, 'exchangeManageToken')
      expect(exchanges).toHaveLength(1)
      expect(JSON.parse(exchanges[0]!.body)).toEqual({ token: LINK })
      // Token không vào địa chỉ, query, `Referer` hay bộ nhớ; lời gọi PMS không mang nó trên đường dẫn.
      expect(seen.filter((line) => line.includes(LINK))).toEqual([])
      expect(exchanges[0]!.url).not.toContain(LINK)
      expect(
        await page.evaluate(() => JSON.stringify([localStorage, sessionStorage, document.cookie])),
      ).not.toContain(LINK)
      await page.goBack()
      expect(page.url()).not.toContain(LINK)
    })
  }

  // PMS trả cùng một câu cho liên kết hết hạn và đã dùng (BE-19).
  for (const [from, messages] of [
    ['/manage', vi],
    ['/en/manage', en],
  ] as const) {
    test(`${from}: liên kết hết hạn, và liên kết đã dùng một lần`, async ({ page, request }) => {
      const t = messages.manageBooking
      // Hết hạn.
      await answer(request, 'exchangeManageToken', 'error.manage-token-invalid')
      await page.goto(`${from}#token=${LINK}`)
      await button(page, t.link.confirm).click()
      await expect(heading(page, t.states.invalid.title)).toBeVisible()
      await expect(page.getByText('7K3M9Q2XDA', { exact: true })).toHaveCount(0)

      // Còn hạn: dùng được một lần; mở lại cùng liên kết thì không dùng được.
      await sessionFor(request)
      await page.goto('about:blank')
      await page.goto(`${from}#token=${LINK}`)
      await button(page, t.link.confirm).click()
      await expect(page).toHaveURL(/\/manage-booking\/booking$/)
      await answer(request, 'exchangeManageToken', 'error.manage-token-invalid')
      await page.goto(`${from}#token=${LINK}`)
      await button(page, t.link.confirm).click()
      await expect(heading(page, t.states.invalid.title)).toBeVisible()
      expect(await operations(page, 'exchangeManageToken')).toHaveLength(3)
    })
  }
})

// Trình bày: chuỗi dài, mọi bề rộng, hai ngôn ngữ. Câu trả lời dựng ở trình duyệt, không tới PMS.
const LONG = 'KhongCoKhoangTrang'.repeat(6)
const POLICY = `Hủy miễn phí đến 24 giờ trước giờ nhận phòng tiêu chuẩn. ${'Sau thời điểm đó, vui lòng liên hệ khách sạn. '.repeat(30)}${LONG}`

const LONG_BOOKING = {
  reference: '7K3M9Q2XDA',
  status: 'CONFIRMED',
  presentation: 'deposit-awaiting',
  guestName: `Nguyễn Thị Phương Thảo ${LONG}`,
  stay: {
    checkIn: '2027-09-29',
    checkOut: '2027-10-06',
    checkInText: 'Th 4, 29/09/2027',
    checkOutText: 'Th 4, 06/10/2027',
    nights: 7,
    adults: 12,
    children: 6,
  },
  rooms: [
    { name: `Phòng Deluxe hướng biển có ban công riêng ${LONG}`, quantity: 2 },
    { name: 'Phòng gia đình', quantity: 1 },
  ],
  total: '1.234.567.000 ₫',
  cancellation: { available: true, policy: { text: POLICY, lang: 'vi' } },
  fromRequest: false,
  deposit: {
    state: 'awaiting',
    total: '1.234.567.000 ₫',
    required: '370.370.100 ₫',
    received: '0 ₫',
    outstanding: '370.370.100 ₫',
    deadline: { text: '17:00 Th 4, 01/09/2027', zone: 'Asia/Ho_Chi_Minh' },
    graceEnds: { text: '17:30 Th 4, 01/09/2027', zone: 'Asia/Ho_Chi_Minh' },
    transfer: {
      reference: '7K3M9Q2XDA4B',
      bankName: `Ngân hàng Thương mại Cổ phần Ngoại thương Việt Nam ${LONG}`,
      accountNumber: '012345678901234567890123456789',
      accountHolder: `CONG TY TRACH NHIEM HUU HAN ${LONG}`,
      branch: 'Chi nhánh Đảo Ngọc',
    },
  },
}

async function stubDetail(page: Page, booking: object = LONG_BOOKING) {
  await page.route('**/api/manage-booking/detail', (route: Route) =>
    route.fulfill({
      json: {
        status: 'ok',
        viewId: 'v'.repeat(22),
        expiresInSeconds: 1200,
        booking,
        cancelUnresolved: false,
      },
    }),
  )
}

const overflow = (page: Page) =>
  page.evaluate(() => {
    const root = document.documentElement
    return root.scrollWidth - root.clientWidth
  })

/** Nút và liên kết đang hiện trong nội dung trang có vùng chạm dưới 44 px (bỏ liên kết nằm trong câu). */
const smallTargets = (page: Page, scope: string) =>
  page.locator(`${scope} button, ${scope} a[href]`).evaluateAll((items) =>
    items
      .filter((item) => item.getClientRects().length > 0 && !item.closest('.sr-only'))
      .map((item) => ({ text: item.textContent?.trim(), box: item.getBoundingClientRect() }))
      .filter(({ box }) => box.width > 1 && box.height < 43.5)
      .map(({ text, box }) => `${text} ${Math.round(box.height)}`),
  )

test.describe('responsive (S11)', () => {
  test.beforeEach(async ({ context }) => {
    await stubMap(context)
  })

  for (const width of [320, 390, 768, 1440]) {
    for (const [prefix, messages] of [
      ['', vi],
      ['/en', en],
    ] as const) {
      test(`${width}px ${prefix || '/'}: không tràn ngang, đủ vùng chạm, hộp xác nhận cuộn được`, async ({
        page,
      }) => {
        const t = messages.manageBooking
        await page.setViewportSize({ width, height: width < 768 ? 640 : 900 })
        await stubDetail(page)

        await page.goto(`${prefix}/manage-booking`)
        await expect(heading(page, t.lookup.title)).toBeVisible()
        expect(await overflow(page)).toBeLessThanOrEqual(0)
        await page.getByLabel(t.lookup.reference).fill('7K3M9Q2XDA')
        await page.getByLabel(t.lookup.email).fill('e2e@example.com')
        await page.route('**/api/manage-booking/lookup', (route) =>
          route.fulfill({ status: 202, json: { status: 'sent' } }),
        )
        await button(page, t.lookup.submit).click()
        await expect(heading(page, t.sent.title)).toBeVisible()
        expect(await overflow(page)).toBeLessThanOrEqual(0)
        expect(await smallTargets(page, 'main')).toEqual([])

        await page.evaluate((token) => {
          window.location.hash = `token=${token}`
        }, TOKEN)
        await expect(heading(page, t.link.title)).toBeVisible()
        expect(await overflow(page)).toBeLessThanOrEqual(0)
        expect(await smallTargets(page, 'main')).toEqual([])

        await page.goto(`${prefix}/manage-booking/booking`)
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(t.detail.title)
        // Mã, nút sao chép và nút đóng phiên có ở mọi bề rộng.
        await expect(
          page.getByText('7K3M9Q2XDA', { exact: true }).filter({ visible: true }),
        ).toHaveCount(1)
        await expect(button(page, t.actions.close)).toBeVisible()
        const stay = button(page, t.detail.stayTitle)
        if (width < 768) {
          await expect(stay).toHaveAttribute('aria-expanded', 'false')
          await stay.click()
        } else {
          await expect(stay).toBeHidden()
        }
        await expect(page.getByText('Th 4, 29/09/2027')).toBeVisible()
        await button(page, t.policy.show).click()
        expect(await overflow(page)).toBeLessThanOrEqual(0)
        expect(await smallTargets(page, 'main')).toEqual([])
        // Hai cột chỉ từ 1280.
        const left = await page.getByRole('heading', { name: t.deposit.title }).boundingBox()
        const right = await page.getByRole('heading', { name: t.policy.title }).boundingBox()
        expect(right!.x > left!.x + 200).toBe(width >= 1280)

        await button(page, t.actions.cancel).click()
        const dialog = page.getByRole('dialog', { name: t.cancel.title })
        const box = (await dialog.boundingBox())!
        expect(box.x).toBeGreaterThanOrEqual(0)
        expect(box.x + box.width).toBeLessThanOrEqual(width)
        expect(box.height).toBeLessThanOrEqual(width < 768 ? 640 : 900)
        expect(
          await dialog.evaluate((node) => node.scrollWidth - node.clientWidth),
        ).toBeLessThanOrEqual(0)
        expect(await smallTargets(page, 'dialog[open]')).toEqual([])
        const confirm = dialog.getByRole('button', { name: t.cancel.confirm })
        await confirm.scrollIntoViewIfNeeded()
        await expect(confirm).toBeInViewport()
      })
    }
  }
})
