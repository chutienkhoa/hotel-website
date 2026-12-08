// Điều khiển mock PMS đang chạy cho E2E (webServer của Playwright), qua cổng điều khiển của mock.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { APIRequestContext } from '@playwright/test'
import type { MockScenario } from './mock-pms/server.mjs'
import { MOCK_PMS_ORIGIN } from './env'

export async function resetMock(request: APIRequestContext): Promise<void> {
  await request.post(`${MOCK_PMS_ORIGIN}/__mock/reset`)
}

/** Bật dữ liệu trình diễn theo M01 cho tới lần `resetMock` kế tiếp. `bookingOpen`: mở đặt phòng trực tuyến. */
export async function useDemoData(
  request: APIRequestContext,
  { bookingOpen = false } = {},
): Promise<void> {
  const query = bookingOpen ? '?booking=open' : ''
  const response = await request.post(`${MOCK_PMS_ORIGIN}/__mock/demo${query}`)
  if (!response.ok()) throw new Error(`Mock từ chối chế độ trình diễn: ${response.status()}`)
}

/** Áp kịch bản cho nhiều request kế tiếp; test phải gọi `resetMock` sau khi dùng. */
export async function enqueue(
  request: APIRequestContext,
  operation: string,
  scenario: MockScenario,
  times = 20,
): Promise<void> {
  const response = await request.post(`${MOCK_PMS_ORIGIN}/__mock/scenarios`, {
    data: { operation, scenario, times },
  })
  if (!response.ok()) throw new Error(`Mock từ chối kịch bản: ${response.status()}`)
}

/** `site-config` dựng từ fixture canonical, đổi vài trường cho ca thử (không sửa fixture). */
export function siteConfigScenario(changes: Record<string, unknown>): MockScenario {
  const fixture: Record<string, unknown> = JSON.parse(
    readFileSync(
      join(
        process.cwd(),
        'docs/development/contracts/public-api-v1/fixtures/site-config.localized-vi.json',
      ),
      'utf8',
    ),
  )
  return {
    kind: 'raw',
    status: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...fixture, ...changes }),
  }
}
