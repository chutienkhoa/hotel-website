// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GET } from './route'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('GET /api/health', () => {
  it('trả 200, không cache, không lập chỉ mục', async () => {
    const response = GET()

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ status: 'ok' })
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(response.headers.get('x-robots-tag')).toContain('noindex')
  })

  it('không gọi PMS hay dịch vụ ngoài và không cần cấu hình', () => {
    const fetcher = vi.fn()
    vi.stubGlobal('fetch', fetcher)

    expect(GET().status).toBe(200)
    expect(fetcher).not.toHaveBeenCalled()
  })
})
