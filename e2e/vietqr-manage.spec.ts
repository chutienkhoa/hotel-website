import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import en from '../messages/en.json'
import vi from '../messages/vi.json'
import { E2E_ORIGIN } from './support/env'
import { enqueue, resetMock } from './support/mock-control'
import { fixture } from './support/pms-contract'
import { expectBankLogo } from './support/bank-logo'
import { decodeDownloadedQr } from './support/qr-decode'

// Mã QR VietQR trong Quản lý đặt phòng (PMS-WEB-03 M5B) trên bản build production, PMS là mock. Chuỗi QR là dữ liệu
// tổng hợp không thanh toán được; giải mã bằng `jsqr` không chứng minh ứng dụng ngân hàng chấp nhận.
//
// Cửa chi tiết của website có trần chung 30 lượt mỗi phút cho cả server (FE-08/02 mục 10). Tệp này đứng cuối bộ chromium
// và chờ hết phút khi bắt đầu (để lượt của các tệp trước không dồn vào) và khi xong (để các ca kế tiếp không bị tính lượt của nó).

const TOKEN = 'e2e-qr-link-token-000000000000000000000000'
const SESSION = 'e2e-qr-pms-session-00000000000000000000000'
const DESKTOP = { width: 1440, height: 900 }
const manage = vi.manageBooking

let network = 0

test.beforeEach(async ({ request, page }) => {
  await resetMock(request)
  network += 1
  await page.context().setExtraHTTPHeaders({
    'x-client-ip': `10.${(process.pid % 200) + 1}.202.${(network % 250) + 1}`,
  })
  await page.setViewportSize(DESKTOP)
})

test.afterEach(async ({ request }) => {
  await resetMock(request)
})

test.beforeAll(async () => {
  test.setTimeout(90_000)
  await new Promise((resolve) => setTimeout(resolve, 61_000))
})

test.afterAll(async () => {
  test.setTimeout(90_000)
  await new Promise((resolve) => setTimeout(resolve, 61_000))
})

async function sessionFor(request: APIRequestContext) {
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
}

const answer = (request: APIRequestContext, fixtureName: string) =>
  enqueue(request, 'getManageBooking', { kind: 'fixture', fixture: fixtureName }, 1)
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)

/** Mở liên kết rồi tự bấm xác nhận, tới trang chi tiết. */
async function openBooking(page: Page) {
  await page.goto(`/manage-booking#token=${TOKEN}`)
  await button(page, manage.link.confirm).click()
  await expect(page).toHaveURL(/\/manage-booking\/booking$/)
}

// ngân hàng chấp nhận.
test.describe('mã QR VietQR (PMS-WEB-03)', () => {
  const FIXTURE_PAYLOAD: string = fixture('manage-detail.deposit-awaiting-qr').booking.deposit
    .instruction.qr.payload
  const PARTIAL_PAYLOAD = '000201010212SYNTHETIC-PARTIAL-NON-PAYABLE6304ABCD'
  const text = { vi: vi.payment.vietQr, en: en.payment.vietQr }
  const label = (amount: string, locale: 'vi' | 'en' = 'vi') =>
    new RegExp(text[locale].imageLabel.replace('{amount}', amount.replace(/\./g, '\\.')))
  const qrSvg = (page: Page) => page.locator('main svg[width="232"]')

  const partial = () => {
    const body = fixture('manage-detail.deposit-awaiting-qr')
    body.booking.deposit.received = '690000'
    body.booking.deposit.outstanding = '300000'
    body.booking.deposit.instruction.qr.payload = PARTIAL_PAYLOAD
    return {
      kind: 'raw' as const,
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }
  }
  const manual = async (page: Page) => {
    for (const value of ['Vietcombank', '0123456789', '7K3M9Q2XDA4B']) {
      await expect(page.locator('main')).toContainText(value)
    }
    await expect(page.getByRole('button', { name: /Sao chép Số tài khoản/ })).toBeVisible()
  }
  const refresh = (page: Page) => button(page, manage.actions.refresh).click()

  /** Thẻ cọc và các tiêu đề cột của nó: cùng hàng thì cùng `top`, cùng cột thì cùng `left`. */
  const depositLayout = (page: Page, title: string) =>
    page
      .locator('main section', { has: page.getByRole('heading', { name: title }) })
      .evaluateAll((sections) => {
        const section = sections[sections.length - 1]
        const box = section.getBoundingClientRect()
        const heading = [...section.querySelectorAll('h3')].map((node) => {
          const rect = node.getBoundingClientRect()
          return { top: Math.round(rect.top), left: Math.round(rect.left) }
        })
        return {
          sections: sections.length,
          width: Math.round(box.width),
          rows: new Set(heading.map((item) => item.top)).size,
          columns: new Set(heading.map((item) => item.left)).size,
          headings: heading.length,
        }
      })

  // Các cửa quản lý có trần chung 30 lời gọi chi tiết mỗi phút cho cả website: một ca đi hết các bước để không dồn lượt.
  test('mã theo phản hồi hiện tại: một phần, PMS ngừng phát, EN và điện thoại, lỗi đọc; lưu ảnh giải ra đúng chuỗi', async ({
    page,
    request,
    context,
  }) => {
    const errors: string[] = []
    const external: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text())
    })
    page.on('request', (item) => {
      if (!/^(data:|blob:)/.test(item.url()) && !item.url().startsWith(E2E_ORIGIN)) {
        external.push(item.url())
      }
    })
    await sessionFor(request)
    await answer(request, 'manage-detail.deposit-awaiting-qr')
    await openBooking(page)

    // Mã hiện cùng số còn thiếu PMS trả; chuyển khoản bằng chữ và nút sao chép nguyên vẹn.
    await expect(page.getByRole('img', { name: label('990.000') })).toBeVisible()
    await expect(qrSvg(page)).toHaveCount(1)
    await manual(page)
    // Thẻ cọc rộng hết bề ngang trang, đúng một thẻ, ba cột cùng hàng (PO duyệt 2026-12-03).
    const wide = await depositLayout(page, manage.deposit.title)
    expect(wide).toMatchObject({ sections: 1, headings: 3, rows: 1, columns: 3 })
    expect(wide.width).toBeGreaterThanOrEqual(1100)
    const [first] = await Promise.all([
      page.waitForEvent('download'),
      button(page, text.vi.save).click(),
    ])
    expect(await decodeDownloadedQr(context, first)).toBe(FIXTURE_PAYLOAD)

    // Một phần đã ghi: "Cập nhật" lấy mã mới theo số còn thiếu mới, mã chuyển khoản không đổi.
    await enqueue(request, 'getManageBooking', partial(), 1)
    await refresh(page)
    await expect(page.getByRole('img', { name: label('300.000') })).toBeVisible()
    await expect(page.locator('main')).toContainText('7K3M9Q2XDA4B')
    const [second] = await Promise.all([
      page.waitForEvent('download'),
      button(page, text.vi.save).click(),
    ])
    expect(await decodeDownloadedQr(context, second)).toBe(PARTIAL_PAYLOAD)

    // PMS ngừng phát mã (tắt cờ, thiếu BIN): mã biến mất, chuyển khoản bằng chữ còn.
    await answer(request, 'manage-detail.deposit-awaiting')
    await refresh(page)
    await expect(qrSvg(page)).toHaveCount(0)
    await manual(page)
    // Không mã: hai cột, không chừa cột thứ ba.
    expect(await depositLayout(page, manage.deposit.title)).toMatchObject({
      sections: 1,
      headings: 2,
      rows: 1,
      columns: 2,
    })

    // Có lại mã, tiếng Anh, mọi cỡ màn hình.
    await answer(request, 'manage-detail.deposit-awaiting-qr')
    await page.goto('/en/manage-booking/booking')
    await expect(page.getByRole('img', { name: label('₫990,000', 'en') })).toBeVisible()
    await expect(button(page, text.en.save)).toBeVisible()
    // Cột theo bề rộng của chính thẻ: 1440 và 1280 ba cột; 768 hai cột, VietQR ở hàng sau; điện thoại một cột.
    const arrangement = { 1440: [1, 3], 1280: [1, 3], 768: [2, 2], 390: [3, 1], 320: [3, 1] }
    for (const width of [320, 390, 768, 1280, 1440] as const) {
      await page.setViewportSize({ width, height: 900 })
      expect(await overflow(page), `cuộn ngang ở ${width}`).toBeLessThanOrEqual(0)
      const box = await qrSvg(page).boundingBox()
      expect(box?.width ?? 0, `QR ở ${width}`).toBeGreaterThanOrEqual(width === 320 ? 200 : 232)
      expect(
        Math.abs((box?.width ?? 0) - (box?.height ?? 1)),
        `QR vuông ở ${width}`,
      ).toBeLessThanOrEqual(1)
      const layout = await depositLayout(page, en.manageBooking.deposit.title)
      expect([layout.rows, layout.columns], `hàng và cột ở ${width}`).toEqual(arrangement[width])
      expect(layout.sections).toBe(1)
    }
    await page.setViewportSize(DESKTOP)

    // Làm mới lỗi: không còn mã cũ (cũng không còn dữ liệu cũ).
    await answer(request, 'error.internal-error')
    await button(page, en.manageBooking.actions.refresh).click()
    await expect(qrSvg(page)).toHaveCount(0)
    await expect(page.locator('main')).not.toContainText('0123456789')
    expect(await page.content()).not.toContain('SYNTHETIC')

    expect(external).toEqual([])
    expect(
      await page.evaluate(() =>
        JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie]),
      ),
    ).not.toContain(FIXTURE_PAYLOAD)
    expect(errors.filter((message) => !/Failed to load resource/.test(message))).toEqual([])
  })

  // Logo ngân hàng (PMS-WEB-03): theo `recipient.bankCode` của chi tiết hiện tại. Một ca, ít lượt đọc chi tiết (trần chung).
  test('logo ngân hàng theo mã của PMS; không mã hoặc mã chưa có logo thì biểu tượng chung', async ({
    page,
    request,
  }) => {
    const external: string[] = []
    page.on('request', (item) => {
      if (!/^(data:|blob:)/.test(item.url()) && !item.url().startsWith(E2E_ORIGIN)) {
        external.push(item.url())
      }
    })
    const coded = (name: string, code?: string) => {
      const body = fixture(name)
      if (code) body.booking.deposit.instruction.recipient.bankCode = code
      return {
        kind: 'raw' as const,
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }
    }
    await sessionFor(request)
    await answer(request, 'manage-detail.deposit-awaiting-qr-bank-code')
    await openBooking(page)
    await expectBankLogo(page, 'VCB')
    await expect(qrSvg(page)).toHaveCount(1)
    await manual(page)

    for (const [name, code, shown, path] of [
      ['manage-detail.deposit-awaiting-bank-code', 'MB', 'MB', '/manage-booking/booking'],
      ['manage-detail.deposit-awaiting-qr-bank-code', 'ACB', 'ACB', '/en/manage-booking/booking'],
      ['manage-detail.deposit-awaiting-bank-code', 'TCB', 'TCB', '/en/manage-booking/booking'],
      ['manage-detail.deposit-awaiting-bank-code', 'ZZBANK', 'generic', '/manage-booking/booking'],
      [
        'manage-detail.deposit-awaiting-other-bank',
        undefined,
        'generic',
        '/manage-booking/booking',
      ],
    ] as const) {
      await enqueue(request, 'getManageBooking', coded(name, code), 1)
      await page.goto(path)
      await expectBankLogo(page, shown)
      await expect(qrSvg(page)).toHaveCount(name.includes('-qr-') ? 1 : 0)
      await expect(page.locator('main')).toContainText(
        fixture(name).booking.deposit.instruction.recipient.bankName,
      )
    }
    for (const width of [320, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      expect(await overflow(page), `cuộn ngang ở ${width}`).toBeLessThanOrEqual(0)
    }
    expect(external).toEqual([])
  })

  // Mã chuyển khoản = mã đặt phòng (PMS-WEB-03, phương án A): đặt phòng mới có mã 10 ký tự; ca 12 ký tự là các ca ở trên.
  test('mã chuyển khoản 10 ký tự của đặt phòng mới: hiện, sao chép, QR, lưu ảnh (VI, EN)', async ({
    page,
    request,
    context,
    browserName,
  }) => {
    if (browserName === 'chromium') {
      await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    }
    const name = 'manage-detail.deposit-awaiting-qr-public-reference'
    await sessionFor(request)
    await answer(request, name)
    await openBooking(page)
    await expect(qrSvg(page)).toHaveCount(1)
    await expect(page.locator('main')).toContainText('7K3M9Q2XDA')
    await expect(page.locator('main')).not.toContainText('7K3M9Q2XDA4B')
    await expectBankLogo(page, 'VCB')
    const copy = (messages: typeof vi) =>
      button(
        page,
        messages.booking.checkout.actions.copy.replace(
          '{label}',
          messages.manageBooking.deposit.transferReference,
        ),
      )
    await copy(vi).click()
    if (browserName === 'chromium') {
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('7K3M9Q2XDA')
    }
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      button(page, text.vi.save).click(),
    ])
    expect(await decodeDownloadedQr(context, download)).toBe(
      fixture(name).booking.deposit.instruction.qr.payload,
    )

    await answer(request, name)
    await page.goto('/en/manage-booking/booking')
    await expect(button(page, text.en.save)).toBeVisible()
    await expect(copy(en)).toBeVisible()
    await expect(page.locator('main')).not.toContainText('7K3M9Q2XDA4B')
  })

  test('chờ hủy và hủy xong: không mã dù PMS còn gửi', async ({ page, request }) => {
    await sessionFor(request)
    const body = fixture('manage-detail.deposit-awaiting-qr')
    body.booking.deposit.state = 'CANCEL_PENDING'
    await enqueue(
      request,
      'getManageBooking',
      {
        kind: 'raw',
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      },
      1,
    )
    await openBooking(page)
    await expect(page.locator('main')).toContainText(manage.status['deposit-cancel-pending'].title)
    await expect(qrSvg(page)).toHaveCount(0)
  })
})
