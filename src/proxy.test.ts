// @vitest-environment node
import { NextRequest } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const config = vi.hoisted(() => ({ allowedHosts: ['hotel.test.invalid'], broken: false }))

vi.mock('./lib/config/server', () => ({
  getServerConfig: () => {
    if (config.broken) throw new Error('config')
    return { allowedHosts: config.allowedHosts }
  },
}))

import proxy from './proxy'

const request = (path: string, headers: Record<string, string> = {}) =>
  new NextRequest(`http://hotel.test.invalid${path}`, {
    headers: { host: 'hotel.test.invalid', ...headers },
  })

describe('proxy: đối chiếu Host (FE-09 M2)', () => {
  beforeEach(() => {
    config.broken = false
  })

  it.each(['/', '/en/rooms', '/api/booking/quote', '/media/gallery/x'])(
    '%s: Host lạ bị từ chối 400, no-store',
    (path) => {
      const response = proxy(request(path, { host: 'evil.test.invalid' }))
      expect(response.status).toBe(400)
      expect(response.headers.get('cache-control')).toBe('no-store')
    },
  )

  it('X-Forwarded-Host lạ bị từ chối dù Host hợp lệ', () => {
    expect(proxy(request('/api/contact', { 'x-forwarded-host': 'evil.test.invalid' })).status).toBe(
      400,
    )
  })

  it('kiểm tra sức khỏe không bị đối chiếu (HTTP/1.0 không có Host)', () => {
    const response = proxy(request('/api/health', { host: 'evil.test.invalid' }))
    expect(response.status).not.toBe(400)
  })

  it('API và ảnh với Host hợp lệ đi tiếp, không qua i18n', () => {
    for (const path of ['/api/booking/quote', '/media/gallery/x']) {
      const response = proxy(request(path))
      expect(response.status).toBe(200)
      expect(response.headers.get('x-middleware-next')).toBe('1')
      expect(response.headers.get('x-middleware-rewrite')).toBeNull()
    }
  })

  it('trang với Host hợp lệ vẫn qua i18n như cũ', () => {
    expect(proxy(request('/en')).status).not.toBe(400)
  })

  it('cấu hình lỗi thì không chặn ở đây (trang cấu hình lỗi xử lý)', () => {
    config.broken = true
    expect(proxy(request('/', { host: 'evil.test.invalid' })).status).not.toBe(400)
  })
})
