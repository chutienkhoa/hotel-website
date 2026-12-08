import { expect, test } from '@playwright/test'
import { stubMap } from './support/map'
import { resetMock, useDemoData } from './support/mock-control'
import { stubTurnstile } from './support/turnstile'

// FE-09 M1: CSP đang áp dụng không được chặn nguồn nào website thực sự dùng. Mở các trang chính ở VI và EN, kể cả
// khung bản đồ, và đòi không có vi phạm CSP nào (trình duyệt báo qua sự kiện `securitypolicyviolation`).
test.beforeEach(async ({ context, request }) => {
  await stubMap(context)
  await stubTurnstile(context)
  await useDemoData(request)
})
test.afterEach(async ({ request }) => {
  await resetMock(request)
})

const PATHS = ['/', '/rooms', '/gallery', '/location', '/about', '/contact', '/manage-booking']

for (const prefix of ['', '/en']) {
  for (const path of PATHS) {
    const url = `${prefix}${path === '/' ? (prefix ? '' : '/') : path}`
    test(`${url}: không vi phạm CSP`, async ({ page }) => {
      await page.addInitScript(() => {
        ;(window as unknown as { __csp: string[] }).__csp = []
        document.addEventListener('securitypolicyviolation', (event) => {
          ;(window as unknown as { __csp: string[] }).__csp.push(
            `${event.violatedDirective} ${event.blockedURI}`,
          )
        })
      })
      const consoleCsp: string[] = []
      page.on('console', (message) => {
        if (/Content Security Policy/i.test(message.text())) consoleCsp.push(message.text())
      })
      await page.goto(url)
      await page.waitForLoadState('load')
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(500)
      expect(await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp)).toEqual(
        [],
      )
      expect(consoleCsp).toEqual([])
    })
  }
}
