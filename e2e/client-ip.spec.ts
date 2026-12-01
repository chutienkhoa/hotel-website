import { expect, test, type APIRequestContext } from '@playwright/test'
import { E2E_ORIGIN, MOCK_PMS_ORIGIN } from './support/env'
import { resetMock } from './support/mock-control'
import type { MockRequest } from './support/mock-pms/server.mjs'

// Địa chỉ khách từ website tới PMS trên BẢN BUILD PRODUCTION (FE-06.1, AC-F6-20, 21, 25). E2E đóng vai reverse
// proxy: gửi header cấu hình `x-client-ip`; mọi header chuyển tiếp khác là của "trình duyệt" và phải vô tác dụng.

const SPOOFED = {
  'x-forwarded-for': '198.51.100.66',
  'x-real-ip': '198.51.100.67',
  forwarded: 'for=198.51.100.68',
  'true-client-ip': '198.51.100.69',
}

const calls = async (request: APIRequestContext): Promise<MockRequest[]> =>
  (await request.get(`${MOCK_PMS_ORIGIN}/__mock/requests`)).json()

/** `operation địa-chỉ`, đã sắp xếp: so được giữa lúc chạy một mình và lúc chạy đồng thời. */
const summary = (requests: MockRequest[], ip: string | undefined) =>
  requests
    .filter((item) => item.headers['x-forwarded-for'] === ip)
    .map((item) => `${item.operation} ${item.url}`)
    .sort()

async function visit(request: APIRequestContext, path: string, ip?: string) {
  const response = await request.get(path, {
    headers: { ...SPOOFED, ...(ip === undefined ? {} : { 'x-client-ip': ip }) },
  })
  expect(response.status(), path).toBe(200)
  return response.text()
}

test.afterEach(async ({ request }) => {
  await resetMock(request)
})

const CLIENTS = [
  { ip: '203.0.113.11', path: '/' },
  { ip: '203.0.113.12', path: '/rooms' },
  { ip: '2001:db8:0:7::13', path: '/en/contact' },
  { ip: '203.0.113.14', path: '/gallery' },
]

test('mỗi lời gọi PMS mang đúng địa chỉ của khách đó, kể cả khi đồng thời', async ({ request }) => {
  const alone: Record<string, string[]> = {}
  for (const { ip, path } of CLIENTS) {
    await resetMock(request)
    await visit(request, path, ip)
    const seen = await calls(request)
    expect(seen.length, path).toBeGreaterThan(0)
    expect(summary(seen, ip), `${path} chạy một mình`).toHaveLength(seen.length)
    alone[ip] = summary(seen, ip)
  }

  await resetMock(request)
  const rounds = 5
  for (let round = 0; round < rounds; round += 1) {
    await Promise.all(CLIENTS.map(({ ip, path }) => visit(request, path, ip)))
  }
  const together = await calls(request)
  for (const { ip, path } of CLIENTS) {
    const expected = Array.from({ length: rounds }, () => alone[ip] ?? []).flat()
    expect(summary(together, ip), `${path} đồng thời`).toEqual(expected.sort())
  }
  expect(together).toHaveLength(
    rounds * Object.values(alone).reduce((total, list) => total + list.length, 0),
  )
})

test('không có header cấu hình thì không gửi địa chỉ nào; header trình duyệt tự khai bị bỏ', async ({
  request,
}) => {
  await resetMock(request)
  for (const path of ['/', '/rooms', '/sitemap.xml']) await visit(request, path)
  await visit(request, '/rooms', '203.0.113.11, 198.51.100.1')
  const seen = await calls(request)
  expect(seen.length).toBeGreaterThan(0)
  expect(summary(seen, undefined)).toHaveLength(seen.length)
})

test('sitemap, biểu mẫu liên hệ và ảnh trực tiếp mang địa chỉ khách; bộ tối ưu ảnh thì không', async ({
  request,
}) => {
  const ip = '203.0.113.21'
  const html = await visit(request, '/rooms', ip)
  // Đường dẫn ảnh nằm trong `url=` của bộ tối ưu nên đã mã hóa.
  const plain = html.replace(/%2F/gi, '/').replace(/%3F/gi, '?').replace(/%3D/gi, '=')
  const image = /\/media\/room-types\/[a-z0-9-]+\/[0-9a-f-]{36}\?v=\d+/.exec(plain)?.[0]
  expect(image, 'trang danh mục có ảnh phòng').toBeTruthy()
  // Phiên bản chưa dùng ở đâu: cả hai đường đều phải hỏi PMS, không lấy từ bộ đệm.
  const direct = String(image).replace(/v=\d+/, 'v=987001')
  const optimized = String(image).replace(/v=\d+/, 'v=987002')

  await resetMock(request)
  await visit(request, '/sitemap.xml', ip)
  expect((await request.get(direct, { headers: { 'x-client-ip': ip } })).status()).toBe(200)
  const sent = await request.post('/api/contact', {
    headers: { ...SPOOFED, 'x-client-ip': ip, origin: E2E_ORIGIN },
    data: {
      submissionId: '3f0c9b1e-6d2a-4a4e-9b51-2b7f0a6d4c77',
      locale: 'vi',
      fullName: 'Khách Kiểm Thử',
      email: 'guest@example.com',
      subject: 'ROOMS',
      message: 'Cho tôi hỏi về phòng gia đình.',
      website: '',
      elapsedMs: 8_000,
    },
  })
  expect(sent.status()).toBe(202)
  const seen = await calls(request)
  expect(seen.map((item) => item.operation)).toEqual(
    expect.arrayContaining(['listRoomTypes', 'getRoomTypeImage', 'sendContactInquiry']),
  )
  expect(summary(seen, ip)).toHaveLength(seen.length)
  expect(await sent.text()).not.toContain(ip)

  await resetMock(request)
  const viaOptimizer = await request.get(
    `/_next/image?url=${encodeURIComponent(optimized)}&w=640&q=75`,
    { headers: { ...SPOOFED, 'x-client-ip': ip } },
  )
  expect(viaOptimizer.status()).toBeLessThan(600)
  const images = await calls(request)
  expect(images.map((item) => item.operation)).toEqual(['getRoomTypeImage'])
  expect(images[0]?.headers['x-forwarded-for']).toBeUndefined()
})

test('chuyển trang trong website (trình duyệt) cũng mang địa chỉ khách', async ({ browser }) => {
  const ip = '2001:db8::44'
  const context = await browser.newContext({ extraHTTPHeaders: { 'x-client-ip': ip } })
  const page = await context.newPage()
  await page.goto(`${E2E_ORIGIN}/`)
  await page.waitForLoadState('networkidle')
  await resetMock(context.request)
  await page.locator('header nav a[href="/rooms"]').filter({ visible: true }).click()
  await page.waitForURL('**/rooms')
  await page.waitForLoadState('networkidle')
  const seen = (await calls(context.request)).filter((item) => !item.operation?.endsWith('Image'))
  expect(seen.map((item) => item.operation)).toContain('listRoomTypes')
  expect(summary(seen, ip)).toHaveLength(seen.length)
  await context.close()
})
