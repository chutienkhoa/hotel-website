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

  describe('lời gọi lại nội bộ của bộ tối ưu ảnh (STG-WEB-BUG-05)', () => {
    // Header Next.js 16.4.6 tạo khi tự gọi lại ảnh trong Docker (`HOSTNAME=0.0.0.0`), đo trên bản standalone.
    const internal = (path: string, forwardedHost = '0.0.0.0') =>
      new NextRequest(`http://hotel.test.invalid${path}`, {
        headers: {
          'x-forwarded-host': forwardedHost,
          'x-forwarded-port': '3000',
          'x-forwarded-proto': 'http',
          'x-forwarded-for': '172.30.0.2',
        },
      })
    const withoutHost = (request: NextRequest) => {
      request.headers.delete('host')
      return request
    }

    it.each(['/media/gallery/x', '/media/room-types/single-room/x'])(
      '%s không Host, X-Forwarded-Host là địa chỉ lắng nghe: đi tiếp',
      (path) => {
        const response = proxy(withoutHost(internal(path)))
        expect(response.status).toBe(200)
        expect(response.headers.get('x-middleware-next')).toBe('1')
      },
    )

    it('Host có mặt thì X-Forwarded-Host vẫn bị đối chiếu ở /media', () => {
      expect(proxy(request('/media/gallery/x', { 'x-forwarded-host': '0.0.0.0' })).status).toBe(400)
      expect(proxy(request('/media/gallery/x', { host: 'evil.test.invalid' })).status).toBe(400)
    })

    it.each(['/', '/en/rooms', '/api/booking/quote', '/media', '/mediax/a'])(
      '%s không Host, X-Forwarded-Host lạ: vẫn bị từ chối',
      (path) => {
        expect(proxy(withoutHost(internal(path))).status).toBe(400)
      },
    )
  })

  it('trang với Host hợp lệ vẫn qua i18n như cũ', () => {
    expect(proxy(request('/en')).status).not.toBe(400)
  })

  it('cấu hình lỗi thì không chặn ở đây (trang cấu hình lỗi xử lý)', () => {
    config.broken = true
    expect(proxy(request('/', { host: 'evil.test.invalid' })).status).not.toBe(400)
  })
})
