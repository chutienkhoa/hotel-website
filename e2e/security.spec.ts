import { spawn, type ChildProcess } from 'node:child_process'
import { rmSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test, type APIRequestContext } from '@playwright/test'
import { E2E_ORIGIN, VALID_CONFIG_ENV } from './support/env'
import { resetMock, useDemoData } from './support/mock-control'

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

// STG-WEB-BUG-05: trên STAGING, server lắng nghe `0.0.0.0` (Docker `HOSTNAME`) và `ALLOWED_HOSTS` chỉ có host công
// khai. Bộ tối ưu ảnh tự gọi lại `/media/*` không có `Host`, với `X-Forwarded-Host: 0.0.0.0`; trước khi sửa, mọi ảnh
// PMS qua `/_next/image` trả 400. Server chung của E2E lắng nghe `localhost` nên không tái hiện được: ca này chạy tiến
// trình `next start` thật trên bản build production, cấu hình host như STAGING, đóng vai Caddy khi gửi request.
const STAGING_HOST = 'hotel-staging.test.invalid'
const STAGING_PORT = 3398
const STAGING_SERVER = `http://127.0.0.1:${STAGING_PORT}`
const nextBin = join(process.cwd(), 'node_modules', 'next', 'dist', 'bin', 'next')

const viaCaddy = (request: APIRequestContext, path: string, headers: Record<string, string> = {}) =>
  request.get(`${STAGING_SERVER}${path}`, {
    headers: {
      host: STAGING_HOST,
      'x-forwarded-host': STAGING_HOST,
      'x-forwarded-proto': 'https',
      'x-client-ip': '203.0.113.31',
      ...headers,
    },
    maxRedirects: 0,
  })

/** URL `/_next/image` của ảnh trong trang (mỗi ảnh một lần, bề rộng nhỏ nhất), đã bỏ mã hóa HTML. */
function optimizedImages(html: string, prefix: string): string[] {
  const smallest = new Map<string, number>()
  for (const [, url, width] of html.matchAll(
    /\/_next\/image\?url=([^&"]+)&amp;w=(\d+)&amp;q=75/g,
  )) {
    if (!url || !decodeURIComponent(url).startsWith(prefix)) continue
    smallest.set(url, Math.min(Number(width), smallest.get(url) ?? Infinity))
  }
  return [...smallest].map(([url, width]) => `/_next/image?url=${url}&w=${width}&q=75`)
}

test.describe('ảnh PMS qua bộ tối ưu, server lắng nghe 0.0.0.0 như STAGING (STG-WEB-BUG-05)', () => {
  let runtimeDir: string | undefined
  let server: ChildProcess | undefined
  let output = ''

  test.beforeAll(async () => {
    const { createRuntimeProject } = await import('./support/temp-project.mjs')
    runtimeDir = createRuntimeProject()
    server = spawn(
      process.execPath,
      [nextBin, 'start', '--hostname', '0.0.0.0', '--port', String(STAGING_PORT)],
      {
        cwd: runtimeDir,
        env: {
          PATH: process.env.PATH ?? '',
          HOME: process.env.HOME ?? '',
          NODE_ENV: 'production',
          NEXT_TELEMETRY_DISABLED: '1',
          ...VALID_CONFIG_ENV,
          CANONICAL_ORIGIN: `https://${STAGING_HOST}`,
          ALLOWED_HOSTS: STAGING_HOST,
        },
      },
    )
    server.stdout?.on('data', (chunk) => (output += String(chunk)))
    server.stderr?.on('data', (chunk) => (output += String(chunk)))
    await expect
      .poll(
        async () => (await fetch(`${STAGING_SERVER}/api/health`).catch(() => undefined))?.status,
        { timeout: 30_000 },
      )
      .toBe(200)
  })

  test.afterAll(() => {
    server?.kill('SIGKILL')
    if (runtimeDir) rmSync(runtimeDir, { recursive: true, force: true })
  })

  test.beforeEach(async ({ request }) => {
    await useDemoData(request)
  })

  test.afterEach(async ({ request }) => {
    await resetMock(request)
  })

  test('About, Gallery, danh mục và chi tiết phòng: ảnh PMS trực tiếp và qua bộ tối ưu đều 200', async ({
    request,
  }) => {
    for (const path of ['/about', '/en/gallery', '/rooms', '/en/rooms/single-room']) {
      const page = await viaCaddy(request, path)
      expect(page.status(), path).toBe(200)
      const images = optimizedImages(await page.text(), '/media/')
      expect(images.length, `${path} có ảnh PMS`).toBeGreaterThan(0)
      for (const image of images) {
        const source = decodeURIComponent(
          new URL(image, STAGING_SERVER).searchParams.get('url') ?? '',
        )
        const direct = await viaCaddy(request, source)
        expect(direct.status(), source).toBe(200)
        expect(direct.headers()['content-type'], source).toBe('image/webp')
        const optimized = await viaCaddy(request, image)
        expect(optimized.status(), image).toBe(200)
        expect(optimized.headers()['content-type'], image).toMatch(/^image\//)
      }
    }
    expect(output).not.toContain('internal image response failed')
  })

  test('ảnh tĩnh của website vẫn qua bộ tối ưu', async ({ request }) => {
    const images = optimizedImages(await (await viaCaddy(request, '/gallery')).text(), '/instance/')
    images.push(
      '/_next/image?url=%2Fimages%2Fmodern-tropical%2Fdecoration%2Fpalm-frond.webp&w=640&q=75',
    )
    for (const image of images) {
      const response = await viaCaddy(request, image)
      expect(response.status(), image).toBe(200)
      expect(response.headers()['content-type'], image).toMatch(/^image\//)
    }
  })

  test('request bên ngoài vẫn bị đối chiếu Host ở trang, API và ảnh', async ({ request }) => {
    const media = '/media/gallery/e0000000-0000-4000-8000-000000000001?v=1'
    for (const path of ['/', '/api/booking/quote', media]) {
      const spoofed: Array<Record<string, string>> = [
        { host: 'evil.test.invalid' },
        { 'x-forwarded-host': 'evil.test.invalid' },
        // Giá trị bộ tối ưu tự điền: khách gửi kèm Host thì vẫn bị từ chối.
        { 'x-forwarded-host': '0.0.0.0' },
        { host: `${STAGING_HOST}:3398`, 'x-forwarded-host': `${STAGING_HOST}:3398` },
      ]
      for (const headers of spoofed) {
        const response = await viaCaddy(request, path, headers)
        expect(response.status(), `${path} ${JSON.stringify(headers)}`).toBe(400)
        expect(response.headers()['cache-control']).toBe('no-store')
      }
    }
    // Bộ tối ưu chỉ phục vụ URL trong allowlist; Host lạ ở chính `/_next/image` không mở được ảnh nào.
    const outside = await viaCaddy(
      request,
      `/_next/image?url=${encodeURIComponent('/api/health')}&w=640&q=75`,
    )
    expect(outside.status()).toBe(400)
  })
})
