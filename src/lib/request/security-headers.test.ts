import { describe, expect, it } from 'vitest'
import { contentSecurityPolicy, securityHeaders } from './security-headers'

const policy = (development = false) => contentSecurityPolicy({ development })
const directive = (name: string, development = false) =>
  policy(development)
    .split('; ')
    .find((d) => d.startsWith(`${name} `))

describe('Content-Security-Policy (FE-09 M1)', () => {
  it('chặn nhúng trang, plugin và đổi base; chỉ gửi form về cùng origin', () => {
    expect(directive('frame-ancestors')).toBe("frame-ancestors 'none'")
    expect(directive('object-src')).toBe("object-src 'none'")
    expect(directive('base-uri')).toBe("base-uri 'self'")
    expect(directive('form-action')).toBe("form-action 'self'")
  })

  it('mặc định cùng origin; không kiểu, ảnh hay phông bên thứ ba', () => {
    expect(directive('default-src')).toBe("default-src 'self'")
    for (const name of ['style-src', 'img-src', 'font-src']) {
      expect(directive(name), name).not.toMatch(/https?:/)
    }
  })

  it('Turnstile chỉ ở script-src và frame-src (FE-09 M4)', () => {
    expect(directive('script-src')).toBe(
      "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com",
    )
    for (const name of ['connect-src', 'style-src', 'img-src', 'default-src']) {
      expect(directive(name), name).not.toContain('cloudflare')
    }
  })

  it('Google chỉ ở frame-src và connect-src (bản đồ nhúng), không `*` ở đâu cả', () => {
    expect(directive('frame-src')).toBe(
      'frame-src https://www.google.com https://challenges.cloudflare.com',
    )
    expect(directive('connect-src')).toBe("connect-src 'self' https://www.google.com")
    expect(policy()).not.toContain('*')
  })

  it('ảnh cho phép data: và blob: (ảnh QR dựng cục bộ)', () => {
    expect(directive('img-src')).toBe("img-src 'self' data: blob:")
  })

  it('bản chạy thật không có eval hay WebSocket; chỉ `next dev` mới có', () => {
    expect(policy(false)).not.toContain('unsafe-eval')
    expect(directive('script-src', true)).toContain("'unsafe-eval'")
    expect(directive('connect-src', true)).toContain('ws:')
  })
})

describe('securityHeaders', () => {
  const headers = Object.fromEntries(
    securityHeaders({ development: false }).map((h) => [h.key, h.value]),
  )

  it('đủ bộ header nền', () => {
    expect(headers['X-Content-Type-Options']).toBe('nosniff')
    expect(headers['X-Frame-Options']).toBe('DENY')
    expect(headers['Referrer-Policy']).toBe('strict-origin-when-cross-origin')
    expect(headers['Cross-Origin-Opener-Policy']).toBe('same-origin')
    expect(headers['Permissions-Policy']).toContain('camera=()')
    expect(headers['Permissions-Policy']).toContain('geolocation=()')
    // Trình duyệt báo lỗi console với tính năng không còn tồn tại (`interest-cohort`).
    expect(headers['Permissions-Policy']).not.toContain('interest-cohort')
  })

  it('không đặt HSTS (thuộc reverse proxy; website cũng chạy HTTP ở máy phát triển)', () => {
    expect(headers['Strict-Transport-Security']).toBeUndefined()
  })
})
