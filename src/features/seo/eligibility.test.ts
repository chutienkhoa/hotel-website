// @vitest-environment node
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadEligibility, pageMetadata } from './eligibility'

const mocks = vi.hoisted(() => ({ config: vi.fn(), readiness: vi.fn() }))
vi.mock('@/lib/config/server', () => ({ getServerConfig: mocks.config }))
vi.mock('@/lib/pms', () => ({ getLocalizationReadiness: mocks.readiness }))
vi.mock('@/lib/request/pms-context', () => ({ pagePmsContext: async () => ({}) }))

// ja: trang chủ, thư viện và mọi phòng đủ; zh-CN: một phòng đủ; ko: chưa có gì.
const READINESS = JSON.parse(
  readFileSync(
    join(
      process.cwd(),
      'docs/development/contracts/public-api-v1/fixtures/localization-readiness.ok.json',
    ),
    'utf8',
  ),
)
const ALL = ['vi', 'en', 'ja', 'zh-CN', 'ko']
const config = (pmsLocalizationVersion: 1 | 2, publishedLocales: string[]) =>
  mocks.config.mockReturnValue({ pmsLocalizationVersion, publishedLocales })

beforeEach(() => {
  mocks.config.mockReset()
  mocks.readiness.mockReset()
  mocks.readiness.mockResolvedValue({ ok: true, data: READINESS })
})

describe('locale được lập chỉ mục (D11)', () => {
  it.each([
    ['hợp đồng cũ', 1, ALL],
    ['chưa công bố locale mới', 2, ['vi', 'en']],
  ] as const)('%s: chỉ vi, en và không đọc PMS', async (_, version, published) => {
    config(version, [...published])
    expect((await loadEligibility())('/')).toEqual(['vi', 'en'])
    expect(mocks.readiness).not.toHaveBeenCalled()
  })

  it('locale đã công bố vào theo từng trang đã dịch đủ', async () => {
    config(2, ALL)
    const eligible = await loadEligibility()
    expect(eligible('/')).toEqual(['vi', 'en', 'ja'])
    expect(eligible('/gallery')).toEqual(['vi', 'en', 'ja'])
    expect(eligible('/privacy')).toEqual(['vi', 'en'])
    expect(eligible('/rooms')).toEqual(['vi', 'en', 'ja'])
    expect(eligible('/rooms/deluxe-double')).toEqual(['vi', 'en', 'ja', 'zh-CN'])
    expect(eligible('/rooms/unknown')).toEqual(['vi', 'en'])
    expect(mocks.readiness).toHaveBeenCalledTimes(1)
  })

  it('locale đủ nội dung nhưng chưa công bố thì không vào', async () => {
    config(2, ['vi', 'en', 'zh-CN'])
    expect((await loadEligibility())('/rooms/deluxe-double')).toEqual(['vi', 'en', 'zh-CN'])
  })

  it('không đọc được mức sẵn sàng thì không quảng bá locale mới', async () => {
    config(2, ALL)
    mocks.readiness.mockResolvedValue({ ok: false, failure: { kind: 'transport' } })
    expect((await loadEligibility())('/')).toEqual(['vi', 'en'])
  })

  it('metadata: trang đủ điều kiện được index và có hreflang đủ; chưa đủ thì noindex', async () => {
    config(2, ALL)
    const page = { path: '/', title: 'T', siteName: 'S' }
    const ready = await pageMetadata({ ...page, locale: 'ja' })
    expect(ready.robots).toEqual({ index: true, follow: true })
    expect(Object.keys(ready.alternates?.languages ?? {})).toEqual(['vi', 'en', 'ja', 'x-default'])
    const missing = await pageMetadata({ ...page, locale: 'ko' })
    expect(missing.robots).toEqual({ index: false, follow: true })
    expect(missing.alternates).toEqual({ canonical: '/ko' })
  })
})
