import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { createElement, type ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { renderIntl } from '@/test/render'
import { Link } from './navigation'

const { prefetches } = vi.hoisted(() => ({ prefetches: [] as unknown[] }))
vi.mock('next/navigation', async () => (await import('@/test/navigation-mock')).navigationModule)
// Ghi lại giá trị `prefetch` mà `next/link` nhận được sau lớp bọc của next-intl.
vi.mock('next/link', () => ({
  default: ({
    prefetch,
    href,
    children,
  }: {
    prefetch?: unknown
    href: string
    children?: ReactNode
  }) => {
    prefetches.push(prefetch)
    return createElement('a', { href }, children)
  },
}))

const render = (props: { prefetch?: boolean }) => {
  prefetches.length = 0
  const view = renderIntl(createElement(Link, { href: '/rooms', ...props }, 'Phòng'), 'en')
  return { href: view.container.querySelector('a')?.getAttribute('href'), prefetches }
}

describe('Link dùng chung', () => {
  it('thêm tiền tố locale và mặc định không tải trước', () => {
    expect(render({})).toEqual({ href: '/en/rooms', prefetches: [false] })
  })

  it('nơi gọi truyền `prefetch={undefined}` vẫn không tải trước', () => {
    expect(render({ prefetch: undefined }).prefetches).toEqual([false])
  })

  it('chỉ tải trước khi nơi gọi yêu cầu rõ', () => {
    expect(render({ prefetch: true }).prefetches).toEqual([true])
  })
})

/** Tệp mã sản phẩm trong `src/` (không gồm test và hỗ trợ test). */
function sources(directory = 'src'): { path: string; text: string }[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return entry.name === 'test' ? [] : sources(path)
    if (!/\.tsx?$/.test(entry.name) || /\.test\.tsx?$/.test(entry.name)) return []
    return [{ path, text: readFileSync(path, 'utf8') }]
  })
}

const matching = (pattern: RegExp) =>
  sources()
    .filter(({ text }) => pattern.test(text))
    .map(({ path }) => path)
    .sort()

describe('nguyên tắc điều hướng trong mã nguồn', () => {
  it('`next/link` chỉ dùng ở bộ đổi ngôn ngữ; nơi khác dùng Link chung', () => {
    expect(matching(/from 'next\/link'/)).toEqual([
      'src/templates/modern-tropical/LanguageSwitcher.tsx',
    ])
  })

  it('`next-intl/navigation` chỉ dùng ở src/i18n/navigation.ts', () => {
    expect(matching(/from 'next-intl\/navigation'/)).toEqual(['src/i18n/navigation.ts'])
  })

  it('không nơi nào bật tải trước hay gọi router.prefetch', () => {
    expect(matching(/\.prefetch\(|\sprefetch=\{(?!false\})|\sprefetch(\s*\/?>|\s+\w+=)/)).toEqual(
      [],
    )
  })
})
