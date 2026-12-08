// @vitest-environment node
// Đường dẫn cũ `/manage` của liên kết email chuyển sang `/manage-booking` (FE-08, BE-19 CF-5).
import { NextRequest } from 'next/server'
import { describe, expect, it } from 'vitest'
import proxy, { config } from '@/proxy'
import { legacyManageTarget } from './legacy-link'

const ORIGIN = 'http://localhost:3000'

describe('đích của đường dẫn cũ', () => {
  it.each([
    ['/manage', '/manage-booking'],
    ['/manage/', '/manage-booking'],
    ['/vi/manage', '/manage-booking'],
    ['/en/manage', '/en/manage-booking'],
  ])('%s ⇒ %s', (path, target) => {
    expect(legacyManageTarget(path)).toBe(target)
  })

  it.each([
    '/',
    '/manage-booking',
    '/en/manage-booking',
    '/manage-booking/booking',
    '/manage/booking',
    '/management',
    '/fr/manage',
    '/en/rooms/manage',
    '/Manage',
  ])('%s không phải đường dẫn cũ', (path) => {
    expect(legacyManageTarget(path)).toBeUndefined()
  })
})

describe('proxy', () => {
  const visit = (path: string, method = 'GET') =>
    proxy(new NextRequest(`${ORIGIN}${path}`, { method }))

  it.each([
    ['/manage', '/manage-booking'],
    ['/vi/manage', '/manage-booking'],
    ['/en/manage', '/en/manage-booking'],
  ])('%s: chuyển tạm thời, không cache, không lập chỉ mục, không Referer', (path, target) => {
    for (const method of ['GET', 'HEAD']) {
      const response = visit(path, method)
      expect(response.status).toBe(307)
      // `Location` không kèm `#`: trình duyệt giữ phần `#token` của liên kết.
      expect(response.headers.get('location')).toBe(`${ORIGIN}${target}`)
      expect(response.headers.get('cache-control')).toBe('no-store')
      expect(response.headers.get('referrer-policy')).toBe('no-referrer')
      expect(response.headers.get('x-robots-tag')).toContain('noindex')
      expect(response.headers.get('set-cookie')).toBeNull()
    }
  })

  it('trang chuẩn đi thẳng, không chuyển hướng', () => {
    for (const path of ['/manage-booking', '/en/manage-booking', '/en/rooms']) {
      expect(visit(path).headers.get('location'), path).toBeNull()
    }
  })

  it('đường dẫn cũ nằm trong phạm vi của proxy', () => {
    const matcher = new RegExp(`^${config.matcher}$`)
    for (const path of ['/manage', '/en/manage']) expect(matcher.test(path), path).toBe(true)
  })
})
