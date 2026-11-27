import { expect, test } from '@playwright/test'
import en from '../messages/en.json'
import vi from '../messages/vi.json'
import { SECRET_SENTINEL } from './support/env'

test.describe('vỏ ứng dụng trên bản build production', () => {
  test('/ phục vụ tiếng Việt (locale mặc định, không tiền tố)', async ({ page }) => {
    const response = await page.goto('/')
    expect(response?.status()).toBe(200)
    await expect(page.locator('html')).toHaveAttribute('lang', 'vi')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(vi.foundation.title)
    await expect(page).toHaveTitle(vi.foundation.title)
  })

  test('/en phục vụ tiếng Anh', async ({ page }) => {
    const response = await page.goto('/en')
    expect(response?.status()).toBe(200)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(en.foundation.title)
  })

  test('/vi chuyển hướng về / (locale mặc định không có tiền tố)', async ({ page }) => {
    await page.goto('/vi')
    expect(new URL(page.url()).pathname).toBe('/')
    await expect(page.locator('html')).toHaveAttribute('lang', 'vi')
  })

  test('locale lạ trả 404, không rơi về locale khác', async ({ request }) => {
    const response = await request.get('/fr', { maxRedirects: 0 })
    expect(response.status()).toBe(404)
  })

  test('không dò ngôn ngữ từ header Accept-Language: / vẫn là tiếng Việt', async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({
      locale: 'en-US',
      extraHTTPHeaders: { 'Accept-Language': 'en-US,en;q=0.9' },
    })
    const page = await context.newPage()
    await page.goto(`${baseURL}/`)
    await expect(page.locator('html')).toHaveAttribute('lang', 'vi')
    await context.close()
  })

  test('liên kết đổi ngôn ngữ chuyển được cả hai chiều', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: vi.foundation.languageEn }).click()
    await expect(page).toHaveURL(/\/en$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')

    await page.getByRole('link', { name: en.foundation.languageVi }).click()
    await expect(page).toHaveURL(/\/$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'vi')
  })

  test('Tailwind được biên dịch: lớp tiện ích áp dụng đúng giá trị', async ({ page }) => {
    await page.goto('/')
    const title = page.getByTestId('foundation-title')
    // text-2xl = 1.5rem = 24px; font-semibold = 600 (Tailwind v4).
    await expect(title).toHaveCSS('font-size', '24px')
    await expect(title).toHaveCSS('font-weight', '600')
  })

  test('phản hồi không chứa khóa bí mật mẫu và đặt noindex cho trang nền tảng', async ({
    request,
  }) => {
    const response = await request.get('/')
    const headers = JSON.stringify(response.headersArray())
    const body = await response.text()
    expect(headers).not.toContain(SECRET_SENTINEL)
    expect(body).not.toContain(SECRET_SENTINEL)
    expect(body).toMatch(/<meta name="robots" content="noindex, nofollow"/)
  })
})
