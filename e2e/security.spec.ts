import { expect, test } from '@playwright/test'
import { E2E_ORIGIN } from './support/env'

// FE-09 M1, M2 trên bản build production, không cần trình duyệt: header an toàn, đối chiếu Host, CORS đóng.
const get = (request: import('@playwright/test').APIRequestContext, path: string, headers = {}) =>
  request.get(`${E2E_ORIGIN}${path}`, { headers, maxRedirects: 0 })

test.describe('header an toàn (FE-09 M1)', () => {
  for (const path of ['/', '/en', '/api/health', '/robots.txt']) {
    test(`${path}: đủ header nền`, async ({ request }) => {
      const headers = (await get(request, path)).headers()
      expect(headers['x-content-type-options']).toBe('nosniff')
      expect(headers['x-frame-options']).toBe('DENY')
      expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin')
      expect(headers['permissions-policy']).toContain('geolocation=()')
      expect(headers['cross-origin-opener-policy']).toBe('same-origin')
      expect(headers['content-security-policy']).toContain("frame-ancestors 'none'")
      expect(headers['content-security-policy']).not.toContain('unsafe-eval')
      expect(headers['x-powered-by']).toBeUndefined()
    })
  }

  test('quản lý đặt phòng giữ no-referrer và noindex (quy tắc riêng ghi đè quy tắc chung)', async ({
    request,
  }) => {
    for (const path of ['/manage-booking', '/en/manage-booking']) {
      const headers = (await get(request, path)).headers()
      expect(headers['referrer-policy'], path).toBe('no-referrer')
      expect(headers['x-robots-tag'], path).toContain('noindex')
    }
  })

  test('liên kết email cũ /manage: chuyển hướng giữ no-referrer, no-store, noindex', async ({
    request,
  }) => {
    const response = await get(request, '/manage')
    expect(response.status()).toBe(307)
    const headers = response.headers()
    expect(headers['referrer-policy']).toBe('no-referrer')
    expect(headers['cache-control']).toBe('no-store')
    expect(headers['x-robots-tag']).toContain('noindex')
  })

  test('cửa quản lý đặt phòng (API) giữ no-referrer', async ({ request }) => {
    const response = await request.post(`${E2E_ORIGIN}/api/manage-booking/detail`, {
      headers: { 'content-type': 'application/json', origin: 'https://evil.test.invalid' },
      data: '{}',
    })
    expect(response.headers()['referrer-policy']).toBe('no-referrer')
  })

  test('đặt phòng noindex, vẫn có header nền', async ({ request }) => {
    const headers = (await get(request, '/booking')).headers()
    expect(headers['x-robots-tag']).toContain('noindex')
    expect(headers['x-content-type-options']).toBe('nosniff')
  })
})

test.describe('đối chiếu Host (FE-09 M2)', () => {
  test('Host lạ bị từ chối ở trang và API', async ({ request }) => {
    for (const path of ['/', '/en/rooms', '/api/booking/quote']) {
      const response = await get(request, path, { host: 'evil.test.invalid' })
      expect(response.status(), path).toBe(400)
      expect(response.headers()['cache-control']).toBe('no-store')
    }
  })

  test('X-Forwarded-Host lạ bị từ chối dù Host hợp lệ', async ({ request }) => {
    const response = await get(request, '/', { 'x-forwarded-host': 'evil.test.invalid' })
    expect(response.status()).toBe(400)
  })

  test('Host và X-Forwarded-Host trong danh sách vẫn phục vụ bình thường', async ({ request }) => {
    const host = new URL(E2E_ORIGIN).host
    const response = await get(request, '/robots.txt', { host, 'x-forwarded-host': host })
    expect(response.status()).toBe(200)
  })

  test('kiểm tra sức khỏe không bị đối chiếu', async ({ request }) => {
    const response = await get(request, '/api/health', { host: 'evil.test.invalid' })
    expect(response.status()).toBe(200)
  })
})

test.describe('CORS đóng', () => {
  test('không cửa nào trả Access-Control-Allow-Origin, kể cả với Origin lạ', async ({
    request,
  }) => {
    for (const path of ['/api/contact', '/api/booking/quote', '/api/manage-booking/detail']) {
      const response = await request.fetch(`${E2E_ORIGIN}${path}`, {
        method: 'OPTIONS',
        headers: { origin: 'https://evil.test.invalid', 'access-control-request-method': 'POST' },
      })
      expect(response.headers()['access-control-allow-origin'], path).toBeUndefined()
    }
  })
})

// Tiêu chí của Issue FE-09 ("gửi từ origin lạ, body quá lớn, URL ảnh ngoài allowlist đều bị từ chối") trên server thật.
// Phần chi tiết của từng cửa nằm ở test đơn vị của handler; đây là bằng chứng ở biên HTTP (WEB-10).
const WRITE_DOORS: Array<{ path: string; maxBytes: number }> = [
  { path: '/api/contact', maxBytes: 16 * 1024 },
  { path: '/api/booking/availability', maxBytes: 8 * 1024 },
  { path: '/api/booking/quote', maxBytes: 8 * 1024 },
  { path: '/api/booking/attempt', maxBytes: 16 * 1024 },
  { path: '/api/booking/submit', maxBytes: 16 * 1024 },
  { path: '/api/booking/status', maxBytes: 16 * 1024 },
  { path: '/api/manage-booking/lookup', maxBytes: 4 * 1024 },
  { path: '/api/manage-booking/detail', maxBytes: 4 * 1024 },
  { path: '/api/manage-booking/cancel', maxBytes: 4 * 1024 },
]

test.describe('cửa ghi từ trình duyệt', () => {
  const post = (
    request: import('@playwright/test').APIRequestContext,
    path: string,
    headers: Record<string, string>,
    data: string,
  ) =>
    request.post(`${E2E_ORIGIN}${path}`, {
      headers: { 'content-type': 'application/json', ...headers },
      data,
    })

  for (const { path } of WRITE_DOORS) {
    test(`${path}: origin lạ hoặc thiếu origin bị từ chối 403`, async ({ request }) => {
      const variants: Array<Record<string, string>> = [{ origin: 'https://evil.test.invalid' }, {}]
      for (const headers of variants) {
        const response = await post(request, path, headers, '{}')
        expect(response.status(), JSON.stringify(headers)).toBe(403)
        expect(response.headers()['cache-control']).toContain('no-store')
      }
    })
  }

  for (const { path, maxBytes } of WRITE_DOORS) {
    test(`${path}: body quá ${maxBytes / 1024} KB bị từ chối 413`, async ({ request }) => {
      const body = JSON.stringify({ pad: 'x'.repeat(maxBytes) })
      const response = await post(request, path, { origin: E2E_ORIGIN }, body)
      expect(response.status()).toBe(413)
    })
  }

  test('Content-Type không phải JSON bị từ chối 415', async ({ request }) => {
    const response = await request.post(`${E2E_ORIGIN}/api/contact`, {
      headers: { 'content-type': 'text/plain', origin: E2E_ORIGIN },
      data: '{}',
    })
    expect(response.status()).toBe(415)
  })
})

test.describe('ảnh ngoài allowlist', () => {
  test('bộ tối ưu ảnh từ chối URL ngoài, ảnh cùng origin ngoài mẫu và địa chỉ nội bộ', async ({
    request,
  }) => {
    for (const url of [
      'https://evil.test.invalid/a.jpg',
      'http://169.254.169.254/latest/meta-data',
      '//evil.test.invalid/a.jpg',
      '/api/health',
      '/media/gallery/x/../../api/health',
    ]) {
      const response = await get(request, `/_next/image?url=${encodeURIComponent(url)}&w=640&q=75`)
      expect(response.status(), url).toBe(400)
    }
  })
})
